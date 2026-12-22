# Sugestor de Animes e Manhwas

Motor de recomendação de animes e manhwas baseado em **vibe** (eixos narrativos e tags), com foco em privacidade: histórico de buscas e obras ocultadas ficam apenas no navegador via `localStorage`.

## Stack

- **Backend:** FastAPI, Pydantic, `psycopg`, Uvicorn
- **Banco de dados:** PostgreSQL (Render) com `pg_trgm`, `unaccent` e tabelas `works`, `work_aliases`, `vibe_axes` e `work_tags`
- **Frontend:** React, Vite, TypeScript, Web Speech API (busca por voz opcional)

## Estrutura do projeto

```text
sugestor-animes-manhwas/
├── backend/          # API FastAPI, conexão DB e motor de recomendação
├── database/         # schema.sql e seed_sample.sql
├── frontend/         # Interface React + Vite + persistência local
├── .gitignore
└── README.md