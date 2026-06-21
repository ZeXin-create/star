from tests.conftest import auth_header, login_user, register_user


def test_zodiac_from_birthday():
    from datetime import date

    from app.constellation import zodiac_from_birthday

    assert zodiac_from_birthday(date(1995, 8, 15)) == "leo"
    assert zodiac_from_birthday(date(2000, 1, 25)) == "aquarius"
    assert zodiac_from_birthday(None) == "leo"


def test_generate_constellation_deterministic_positions():
    import asyncio
    from datetime import date
    from uuid import uuid4

    from app.constellation import generate_constellation

    album_id = uuid4()

    async def run():
        return await generate_constellation(
            album_id=album_id,
            album_name="我们的相册",
            owner_name="小明",
            owner_birthday=date(1995, 8, 15),
            partner_name="小红",
            partner_birthday=date(1996, 3, 21),
            meeting_location="上海外滩",
            anniversary_date=date(2020, 5, 20),
        )

    data = asyncio.run(run())

    assert data["title"]
    assert len(data["stars"]) >= 4
    assert data["edges"]
    assert data["llm_enhanced"] is False
    for star in data["stars"]:
        assert star["story"]
        assert "x" in star and "y" in star and "z" in star

    roles = {s["role"] for s in data["stars"]}
    assert "owner" in roles
    assert "partner" in roles
    assert "heart" in roles
    assert "meeting" in roles
    assert "anniversary" in roles


def test_constellation_serialize_roundtrip():
    from app.constellation import parse_constellation_data, serialize_constellation_data

    payload = {
        "title": "测试",
        "stars": [],
        "edges": [],
        "generated_at": "2026-01-01T00:00:00Z",
    }
    raw = serialize_constellation_data(payload)
    assert parse_constellation_data(raw) == payload


def test_generate_constellation_api(client):
    register_user(client, "constellation@test.com")
    token = login_user(client, "constellation@test.com")

    create = client.post(
        "/api/albums",
        json={"name": "星座相册", "is_public": True},
        headers=auth_header(token),
    )
    assert create.status_code == 201
    album_id = create.json()["album"]["id"]

    client.put(
        f"/api/albums/{album_id}",
        json={
            "meeting_location": "杭州西湖",
            "anniversary_date": "2019-02-14",
        },
        headers=auth_header(token),
    )

    res = client.post(
        f"/api/albums/{album_id}/constellation/generate",
        headers=auth_header(token),
    )
    assert res.status_code == 200
    body = res.json()
    assert body["constellation"]["title"]
    assert len(body["constellation"]["stars"]) >= 3

    get_res = client.get(
        f"/api/albums/{album_id}/constellation",
        headers=auth_header(token),
    )
    assert get_res.status_code == 200
    assert get_res.json()["constellation"]["title"] == body["constellation"]["title"]
