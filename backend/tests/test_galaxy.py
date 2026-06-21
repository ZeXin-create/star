from datetime import datetime, timezone

from app.models import Album, Photo, User


def test_galaxy_empty(client):
    response = client.get("/api/galaxy")
    assert response.status_code == 200
    data = response.json()
    assert data["planets"] == []
    assert data["links"] == []


def test_galaxy_public_albums_and_partner_links(client, db_session):
    owner = User(
        email="owner@galaxy.test",
        nickname="星尘旅人",
        password_hash="hash",
        role="user",
    )
    partner = User(
        email="partner@galaxy.test",
        nickname="月光恋人",
        password_hash="hash",
        role="user",
    )
    db_session.add_all([owner, partner])
    db_session.commit()

    album_a = Album(
        user_id=owner.id,
        partner_user_id=partner.id,
        share_id="galaxya111",
        name="我们的夏天",
        star_sentence="若你听见光在呼吸",
        is_public=True,
        view_count=42,
        updated_at=datetime.now(timezone.utc),
    )
    album_b = Album(
        user_id=owner.id,
        partner_user_id=partner.id,
        share_id="galaxyb222",
        name="冬日相册",
        star_sentence="记忆会褪色，但星尘不会",
        is_public=True,
        view_count=10,
        updated_at=datetime.now(timezone.utc),
    )
    db_session.add_all([album_a, album_b])
    db_session.commit()

    db_session.add(
        Photo(
            album_id=album_a.id,
            original_url="/uploads/a.jpg",
            display_url="/uploads/a.jpg",
            order_index=0,
        )
    )
    db_session.commit()

    response = client.get("/api/galaxy")
    assert response.status_code == 200
    data = response.json()

    assert len(data["planets"]) == 3
    planet_ids = {p["id"] for p in data["planets"]}
    assert str(album_a.id) in planet_ids
    assert str(album_b.id) in planet_ids
    assert str(partner.id) in planet_ids

    album_planet = next(p for p in data["planets"] if p["id"] == str(album_a.id))
    assert album_planet["name"] == "我们的夏天"
    assert album_planet["star_sentence"] == "若你听见光在呼吸"
    assert album_planet["share_id"] == "galaxya111"
    assert 0 <= album_planet["activity_level"] <= 1
    assert "x" in album_planet["coordinates"]
    assert album_planet["color"].startswith("#")

    assert len(data["links"]) >= 1
    link_pairs = {tuple(sorted((l["source"], l["target"]))) for l in data["links"]}
    assert tuple(sorted((str(album_a.id), str(album_b.id)))) in link_pairs

    # Coordinates are deterministic
    response_again = client.get("/api/galaxy")
    again_planet = next(
        p for p in response_again.json()["planets"] if p["id"] == str(album_a.id)
    )
    assert again_planet["coordinates"] == album_planet["coordinates"]


def test_galaxy_wishes_create_and_list(client, db_session):
    response = client.post(
        "/api/galaxy/wishes",
        json={
            "wish_text": "愿星河温柔以待",
            "nickname": "匿名旅人",
            "visitor_key": "visitor-test-key-001",
            "trail": {
                "start_x": 1.0,
                "start_y": 2.0,
                "start_z": 3.0,
                "end_x": 4.0,
                "end_y": 5.0,
                "end_z": 6.0,
            },
        },
    )
    assert response.status_code == 201
    wish = response.json()["wish"]
    assert wish["wish_text"] == "愿星河温柔以待"
    assert wish["nickname"] == "匿名旅人"
    assert wish["trail"]["start_x"] == 1.0

    listed = client.get("/api/galaxy/wishes")
    assert listed.status_code == 200
    wishes = listed.json()["wishes"]
    assert len(wishes) == 1
    assert wishes[0]["id"] == wish["id"]


def test_galaxy_wishes_authenticated_user(client, db_session):
    from tests.conftest import create_user, login_user

    create_user(db_session, email="wisher@example.com", nickname="星旅人")
    token = login_user(client, "wisher@example.com")
    response = client.post(
        "/api/galaxy/wishes",
        headers={"Authorization": f"Bearer {token}"},
        json={"wish_text": "和 TA 一起看星星"},
    )
    assert response.status_code == 201
    wish = response.json()["wish"]
    assert wish["nickname"] == "星旅人"
    assert wish["wish_text"] == "和 TA 一起看星星"
