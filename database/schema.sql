-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- 1. Catálogo central de obras
CREATE TABLE works (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    canonical_title VARCHAR(255) NOT NULL,
    canonical_title_norm VARCHAR(255) NOT NULL UNIQUE,
    media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('anime', 'manhwa')),
    status VARCHAR(30) NOT NULL DEFAULT 'unknown'
        CHECK (status IN ('releasing', 'finished', 'hiatus', 'unknown')),
    synopsis TEXT NOT NULL DEFAULT '',
    popularity_score NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (popularity_score >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger para atualizar updated_at automaticamente em UPDATE
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_works_updated_at
BEFORE UPDATE ON works
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- 2. Variações de nomes, idiomas e apelidos (evita duplicar obra)
CREATE TABLE work_aliases (
    id BIGSERIAL PRIMARY KEY,
    work_id UUID NOT NULL REFERENCES works(id) ON DELETE CASCADE,
    alias VARCHAR(255) NOT NULL,
    alias_norm VARCHAR(255) NOT NULL,
    language VARCHAR(12) NOT NULL DEFAULT 'other', -- pt, en, ja, ko, romaji, other
    CONSTRAINT uq_work_alias_norm UNIQUE (work_id, alias_norm)
);

-- 3. Eixos numéricos de vibe (1 a 5) para similaridade e filtros
CREATE TABLE vibe_axes (
    work_id UUID PRIMARY KEY REFERENCES works(id) ON DELETE CASCADE,
    darkness SMALLINT NOT NULL DEFAULT 3 CHECK (darkness BETWEEN 1 AND 5),
    pacing SMALLINT NOT NULL DEFAULT 3 CHECK (pacing BETWEEN 1 AND 5),
    comedy SMALLINT NOT NULL DEFAULT 3 CHECK (comedy BETWEEN 1 AND 5),
    power_fantasy SMALLINT NOT NULL DEFAULT 3 CHECK (power_fantasy BETWEEN 1 AND 5),
    romance_weight SMALLINT NOT NULL DEFAULT 1 CHECK (romance_weight BETWEEN 1 AND 5)
);

-- 4. Tags específicas e peso de relevância
CREATE TABLE work_tags (
    work_id UUID NOT NULL REFERENCES works(id) ON DELETE CASCADE,
    tag_slug VARCHAR(64) NOT NULL,
    weight NUMERIC(4, 2) NOT NULL DEFAULT 1.00 CHECK (weight > 0),
    PRIMARY KEY (work_id, tag_slug)
);

-- Índices para busca textual / fuzzy match (pg_trgm)
CREATE INDEX idx_works_canonical_norm_trgm
    ON works USING GIN (canonical_title_norm gin_trgm_ops);

CREATE INDEX idx_work_aliases_norm_trgm
    ON work_aliases USING GIN (alias_norm gin_trgm_ops);

-- Índices de apoio para filtros e ordenação
CREATE INDEX idx_works_media_type_pop
    ON works (media_type, popularity_score DESC);

CREATE INDEX idx_work_aliases_work_id
    ON work_aliases (work_id);

CREATE INDEX idx_work_tags_tag_slug
    ON work_tags (tag_slug);

CREATE INDEX idx_vibe_axes_filters
    ON vibe_axes (romance_weight, darkness, pacing);