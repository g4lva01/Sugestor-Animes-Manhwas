from typing import List
from uuid import UUID
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.db import get_connection
from app.recommender import recommend_works

app = FastAPI(title="Sugestor de Animes e Manhwas")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RecommendRequest(BaseModel):
    query: str = Field(..., min_length=1)
    exclude_ids: List[UUID] = Field(default_factory=list)
    limit: int = Field(default=5, ge=3, le=5)


@app.get("/health")
def health_check():
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 AS ok;")
                row = cur.fetchone()
        return {"status": "ok", "db": row["ok"] == 1}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Erro ao conectar no banco: {exc}")


@app.post("/api/recommend")
def recommend(payload: RecommendRequest):
    try:
        with get_connection() as conn:
            return recommend_works(
                conn=conn,
                query=payload.query,
                exclude_ids=payload.exclude_ids,
                limit=payload.limit,
            )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar recomendações: {exc}")