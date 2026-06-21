"""Generate personalized couple constellations with optional LLM stories."""

from __future__ import annotations

import hashlib
import json
import math
import random
import re
from datetime import date, datetime
from typing import Any
from uuid import UUID

import httpx

from app.config import settings

ZODIAC_SIGNS = [
    "aries",
    "taurus",
    "gemini",
    "cancer",
    "leo",
    "virgo",
    "libra",
    "scorpio",
    "sagittarius",
    "capricorn",
    "aquarius",
    "pisces",
]

ZODIAC_LABELS = {
    "aries": "白羊座",
    "taurus": "金牛座",
    "gemini": "双子座",
    "cancer": "巨蟹座",
    "leo": "狮子座",
    "virgo": "处女座",
    "libra": "天秤座",
    "scorpio": "天蝎座",
    "sagittarius": "射手座",
    "capricorn": "摩羯座",
    "aquarius": "水瓶座",
    "pisces": "双鱼座",
}


def zodiac_from_birthday(birthday: date | None) -> str:
    if not birthday:
        return "leo"
    month, day = birthday.month, birthday.day
    if (month == 3 and day >= 21) or (month == 4 and day <= 19):
        return "aries"
    if (month == 4 and day >= 20) or (month == 5 and day <= 20):
        return "taurus"
    if (month == 5 and day >= 21) or (month == 6 and day <= 20):
        return "gemini"
    if (month == 6 and day >= 21) or (month == 7 and day <= 22):
        return "cancer"
    if (month == 7 and day >= 23) or (month == 8 and day <= 22):
        return "leo"
    if (month == 8 and day >= 23) or (month == 9 and day <= 22):
        return "virgo"
    if (month == 9 and day >= 23) or (month == 10 and day <= 22):
        return "libra"
    if (month == 10 and day >= 23) or (month == 11 and day <= 21):
        return "scorpio"
    if (month == 11 and day >= 22) or (month == 12 and day <= 21):
        return "sagittarius"
    if (month == 12 and day >= 22) or (month == 1 and day <= 19):
        return "capricorn"
    if (month == 1 and day >= 20) or (month == 2 and day <= 18):
        return "aquarius"
    return "pisces"


def _seeded_rng(seed: str) -> random.Random:
    digest = hashlib.sha256(seed.encode()).hexdigest()
    return random.Random(int(digest[:16], 16))


def _star_position(seed: str, index: int) -> dict[str, float]:
    rng = _seeded_rng(f"{seed}:pos:{index}")
    theta = rng.uniform(0, 2 * 3.14159265)
    phi = rng.uniform(0.35, 1.15)
    r = rng.uniform(0.55, 1.0)
    return {
        "x": round(r * math.sin(phi) * math.cos(theta), 4),
        "y": round(r * math.cos(phi) * 0.6, 4),
        "z": round(r * math.sin(phi) * math.sin(theta), 4),
    }


def _build_star_nodes(
    album_id: UUID,
    album_name: str,
    owner_name: str,
    owner_birthday: date | None,
    partner_name: str | None,
    partner_birthday: date | None,
    meeting_location: str | None,
    anniversary_date: date | None,
) -> list[dict[str, Any]]:
    seed = str(album_id)
    stars: list[dict[str, Any]] = []

    owner_sign = zodiac_from_birthday(owner_birthday)
    stars.append(
        {
            "id": "owner",
            "role": "owner",
            "label": owner_name,
            "sign": owner_sign,
            "sign_label": ZODIAC_LABELS[owner_sign],
            **_star_position(seed, 0),
        }
    )

    if partner_name:
        partner_sign = zodiac_from_birthday(partner_birthday)
        stars.append(
            {
                "id": "partner",
                "role": "partner",
                "label": partner_name,
                "sign": partner_sign,
                "sign_label": ZODIAC_LABELS[partner_sign],
                **_star_position(seed, 1),
            }
        )

    if meeting_location and meeting_location.strip():
        stars.append(
            {
                "id": "meeting",
                "role": "meeting",
                "label": meeting_location.strip()[:40],
                "sign": None,
                "sign_label": "相遇之地",
                **_star_position(seed, 2),
            }
        )

    if anniversary_date:
        stars.append(
            {
                "id": "anniversary",
                "role": "anniversary",
                "label": anniversary_date.strftime("%Y年%m月%d日"),
                "sign": zodiac_from_birthday(anniversary_date),
                "sign_label": "纪念日",
                **_star_position(seed, 3),
            }
        )

    stars.append(
        {
            "id": "heart",
            "role": "heart",
            "label": album_name[:30] or "缘定之星",
            "sign": None,
            "sign_label": "专属星座",
            "x": 0.0,
            "y": 0.0,
            "z": 0.0,
        }
    )

    return stars


def _build_edges(stars: list[dict[str, Any]]) -> list[list[int]]:
    id_to_idx = {s["id"]: i for i, s in enumerate(stars)}
    edges: list[list[int]] = []
    seen: set[tuple[int, int]] = set()

    def add(a: str, b: str) -> None:
        if a not in id_to_idx or b not in id_to_idx:
            return
        i, j = id_to_idx[a], id_to_idx[b]
        if i == j:
            return
        key = (min(i, j), max(i, j))
        if key in seen:
            return
        seen.add(key)
        edges.append([i, j])

    add("owner", "heart")
    add("partner", "heart")
    add("meeting", "heart")
    add("anniversary", "heart")
    add("owner", "partner")

    if "meeting" in id_to_idx and "owner" in id_to_idx:
        add("owner", "meeting")
    if "anniversary" in id_to_idx and "partner" in id_to_idx:
        add("partner", "anniversary")

    return edges


def _fallback_story(star: dict[str, Any], album_name: str) -> str:
    role = star.get("role")
    label = star.get("label", "")
    sign_label = star.get("sign_label", "")

    templates: dict[str, list[str]] = {
        "owner": [
            f"你是{sign_label}的光，在相册「{album_name}」里写下第一行星语。",
            f"这颗星属于{label}——{sign_label}的温柔，照亮了整片回忆银河。",
        ],
        "partner": [
            f"当{label}出现，{sign_label}的星轨与你不期而遇，从此同频共振。",
            f"伴侣星{label}，{sign_label}守护你们共同命名的每一个明天。",
        ],
        "meeting": [
            f"在{label}，两条轨迹第一次相交，宇宙悄悄为你们留了一盏灯。",
            f"相遇之地{label}——从此，地图上的那个坐标有了心跳。",
        ],
        "anniversary": [
            f"{label}，日历上最亮的一天，每年此刻银河都会为你们闪烁。",
            f"纪念日星{label}，把「在一起」写进时间，也写进星空。",
        ],
        "heart": [
            f"「{album_name}」专属星座的核心——只属于你们，不会被任何星座图复刻。",
            f"缘定之星，汇聚生日、相遇与纪念，编织成独一无二的连线。",
        ],
    }
    options = templates.get(role or "", templates["heart"])
    idx = hash(star.get("id", "")) % len(options)
    return options[idx]


async def _generate_stories_llm(
    stars: list[dict[str, Any]],
    album_name: str,
    meeting_location: str | None,
    anniversary_date: date | None,
) -> dict[str, str] | None:
    if not settings.llm_api_key:
        return None

    star_lines = []
    for s in stars:
        desc = f"- id={s['id']}, 名称={s['label']}, 类型={s['sign_label']}"
        if s.get("sign"):
            desc += f", 星座={s['sign_label']}({s['sign']})"
        star_lines.append(desc)

    context_parts = [f"相册名：{album_name}"]
    if meeting_location:
        context_parts.append(f"相遇地点：{meeting_location}")
    if anniversary_date:
        context_parts.append(f"纪念日：{anniversary_date.isoformat()}")

    prompt = f"""你是一位浪漫的中文文案作者。请为情侣相册生成专属星座故事中每个星点的短句。

{chr(10).join(context_parts)}

星点列表：
{chr(10).join(star_lines)}

要求：
1. 每个星点一段 30-60 字的中文浪漫短句，诗意但不矫情
2. 紧扣该星点的含义（生日星座、相遇地、纪念日或专属核心）
3. 只返回 JSON 对象，键为星点 id，值为故事文本，不要 markdown 或其他内容

示例格式：{{"owner": "...", "partner": "...", "heart": "..."}}"""

    url = f"{settings.llm_base_url.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.llm_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.llm_model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.85,
        "max_tokens": 800,
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
    except (httpx.HTTPError, KeyError, IndexError, json.JSONDecodeError):
        return None

    content = content.strip()
    if content.startswith("```"):
        content = re.sub(r"^```(?:json)?\s*", "", content)
        content = re.sub(r"\s*```$", "", content)

    try:
        parsed = json.loads(content)
        if isinstance(parsed, dict):
            return {str(k): str(v)[:200] for k, v in parsed.items()}
    except json.JSONDecodeError:
        pass
    return None


async def generate_constellation(
    album_id: UUID,
    album_name: str,
    owner_name: str,
    owner_birthday: date | None,
    partner_name: str | None,
    partner_birthday: date | None,
    meeting_location: str | None,
    anniversary_date: date | None,
) -> dict[str, Any]:
    stars = _build_star_nodes(
        album_id,
        album_name,
        owner_name,
        owner_birthday,
        partner_name,
        partner_birthday,
        meeting_location,
        anniversary_date,
    )
    edges = _build_edges(stars)

    llm_stories = await _generate_stories_llm(
        stars, album_name, meeting_location, anniversary_date
    )

    for star in stars:
        sid = star["id"]
        if llm_stories and sid in llm_stories:
            star["story"] = llm_stories[sid]
        else:
            star["story"] = _fallback_story(star, album_name)

    title_seed = _seeded_rng(str(album_id))
    title_options = [
        f"{album_name} · 专属星座",
        "我们的星座故事",
        "只属于我们的星空",
    ]
    if partner_name:
        title_options.insert(0, f"{owner_name} & {partner_name}")

    return {
        "title": title_options[title_seed.randint(0, len(title_options) - 1)],
        "stars": stars,
        "edges": edges,
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "llm_enhanced": llm_stories is not None,
    }


def parse_constellation_data(raw: str | None) -> dict[str, Any] | None:
    if not raw:
        return None
    try:
        data = json.loads(raw)
        if isinstance(data, dict) and "stars" in data:
            return data
    except json.JSONDecodeError:
        pass
    return None


def serialize_constellation_data(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False)
