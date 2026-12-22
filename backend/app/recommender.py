from typing import Any, Dict, List
from uuid import UUID
from psycopg import Connection

from app.normalize import normalize_text


def extract_simple_filters(query_norm: str) -> Dict[str, Any]:
    filters: Dict[str, Any] = {
        "max_romance": None,
        "min_darkness": None,
        "media_type": None,
    }
    if "sem romance" in query_norm or "sem harem" in query_norm:
        filters["max_romance"] = 2
    if "mais sombrio" in query_norm or "dark" in query_norm:
        filters["min_darkness"] = 4
    if "so manhwa" in query_norm or "apenas manhwa" in query_norm:
        filters["media_type"] = "manhwa"
    elif "so anime" in query_norm or "apenas anime" in query_norm:
        filters["media_type"] = "anime"
    return filters


def find_reference_works(conn: Connection, query_norm: str, limit: int = 2) -> List[Dict[str, Any]]:
    sql = """
    WITH candidates AS (
        SELECT
            w.id,
            w.canonical_title,
            similarity(w.canonical_title_norm, %(q)s) AS sim
        FROM works w
        WHERE similarity(w.canonical_title_norm, %(q)s) >= 0.25
           OR w.canonical_title_norm LIKE %(like_q)s

        UNION ALL

        SELECT
            w.id,
            w.canonical_title,
            similarity(a.alias_norm, %(q)s) * 0.95 AS sim
        FROM work_aliases a
        JOIN works w ON w.id = a.work_id
        WHERE similarity(a.alias_norm, %(q)s) >= 0.25
           OR a.alias_norm LIKE %(like_q)s
    )
    SELECT id, canonical_title, MAX(sim) AS score
    FROM candidates
    GROUP BY id, canonical_title
    ORDER BY score DESC
    LIMIT %(limit)s;
    """
    with conn.cursor() as cur:
        cur.execute(sql, {"q": query_norm, "like_q": f"%{query_norm}%", "limit": limit})
        return list(cur.fetchall())


def recommend_works(
    conn: Connection,
    query: str,
    exclude_ids: List[UUID],
    limit: int = 5,
) -> Dict[str, Any]:
    query_norm = normalize_text(query)
    filters = extract_simple_filters(query_norm)
    refs = find_reference_works(conn, query_norm)
    ref_ids = [r["id"] for r in refs]

    # Evita recomendar de novo o que o usuário já citou ou marcou no localStorage
    excluded = [str(uid) for uid in exclude_ids] + [str(rid) for rid in ref_ids]

    sql = """
    WITH ref_vibe AS (
        SELECT
            COALESCE(AVG(v.darkness), 3.0) AS darkness,
            COALESCE(AVG(v.pacing), 3.0) AS pacing,
            COALESCE(AVG(v.comedy), 2.5) AS comedy,
            COALESCE(AVG(v.power_fantasy), 3.0) AS power_fantasy,
            COALESCE(AVG(v.romance_weight), 1.5) AS romance_weight
        FROM vibe_axes v
        WHERE v.work_id = ANY(%(ref_ids)s::uuid[])
    ),
    ref_tags AS (
        SELECT DISTINCT tag_slug
        FROM work_tags
        WHERE work_id = ANY(%(ref_ids)s::uuid[])
    ),
    scored AS (
        SELECT
            w.id,
            w.canonical_title,
            w.media_type,
            w.status,
            w.popularity_score,
            v.darkness,
            v.pacing,
            v.romance_weight,
            (
                -- Proximidade nos eixos de vibe (máximo ~25)
                GREATEST(0, 25 - (
                    ABS(v.darkness - rv.darkness) +
                    ABS(v.pacing - rv.pacing) +
                    ABS(v.comedy - rv.comedy) +
                    ABS(v.power_fantasy - rv.power_fantasy) +
                    ABS(v.romance_weight - rv.romance_weight)
                ) * 2.5)
                +
                -- Sobreposição de tags
                COALESCE((
                    SELECT SUM(wt.weight) * 8
                    FROM work_tags wt
                    JOIN ref_tags rt ON rt.tag_slug = wt.tag_slug
                    WHERE wt.work_id = w.id
                ), 0)
                +
                -- Leve peso de popularidade
                (w.popularity_score * 0.1)
            ) AS score
        FROM works w
        JOIN vibe_axes v ON v.work_id = w.id
        CROSS JOIN ref_vibe rv
        WHERE NOT (w.id = ANY(%(excluded)s::uuid[]))
          AND (%(max_romance)s::int IS NULL OR v.romance_weight <= %(max_romance)s::int)
          AND (%(min_darkness)s::int IS NULL OR v.darkness >= %(min_darkness)s::int)
          AND (%(media_type)s::text IS NULL OR w.media_type = %(media_type)s::text)
    )
    SELECT id, canonical_title, media_type, status, ROUND(score::numeric, 2) AS score
    FROM scored
    ORDER BY score DESC, popularity_score DESC
    LIMIT %(limit)s;
    """

    with conn.cursor() as cur:
        cur.execute(
            sql,
            {
                "ref_ids": [str(rid) for rid in ref_ids],
                "excluded": excluded,
                "max_romance": filters["max_romance"],
                "min_darkness": filters["min_darkness"],
                "media_type": filters["media_type"],
                "limit": limit,
            },
        )
        rows = list(cur.fetchall())

    ref_label = ", ".join(r["canonical_title"] for r in refs) if refs else "seu pedido geral"
    recommendations = [
        {
            "id": str(row["id"]),
            "title": row["canonical_title"],
            "media_type": row["media_type"],
            "status": row["status"],
            "score": float(row["score"]),
            "reason": f"Alinhado com {ref_label} e seus filtros atuais.",
        }
        for row in rows
    ]

    return {
        "matched_titles": [r["canonical_title"] for r in refs],
        "applied_filters": filters,
        "recommendations": recommendations,
    }