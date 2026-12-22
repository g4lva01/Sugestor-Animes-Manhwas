-- Garante extensões antes dos inserts (caso rode isolado)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

WITH inserted_works AS (
    INSERT INTO works (canonical_title, canonical_title_norm, media_type, status, synopsis, popularity_score)
    VALUES
        ('Solo Leveling', 'solo leveling', 'manhwa', 'finished', 'Caçador mais fraco desperta um sistema de evolução contínua.', 99.0),
        ('Tower of God', 'tower of god', 'manhwa', 'releasing', 'Jovem sobe uma torre mortal em busca de quem o abandonou.', 92.0),
        ('Omniscient Reader', 'omniscient reader', 'manhwa', 'releasing', 'Leitor conhece o roteiro de um apocalipse baseado em web novel.', 96.0),
        ('ORB: On the Movements of the Earth', 'orb on the movements of the earth', 'anime', 'finished', 'Conspiração e ciência em torno do heliocentrismo.', 88.0),
        ('Hunter x Hunter', 'hunter x hunter', 'anime', 'hiatus', 'Sistema de poder técnico, arcos densos e reviravoltas.', 97.5),
        ('Berserk', 'berserk', 'anime', 'hiatus', 'Fantasia sombria, tragédia e combate visceral.', 95.0),
        ('Dungeon Meshi', 'dungeon meshi', 'anime', 'finished', 'Grupo explora masmorra cozinhando monstros com humor afiado.', 90.0),
        ('The Beginning After the End', 'the beginning after the end', 'manhwa', 'releasing', 'Reencarnação com foco em treino, magia e drama familiar.', 89.0)
    RETURNING id, canonical_title_norm
)
INSERT INTO work_aliases (work_id, alias, alias_norm, language)
SELECT id, 'Na Honjaman Level-Up', 'na honjaman level up', 'romaji' FROM inserted_works WHERE canonical_title_norm = 'solo leveling'
UNION ALL
SELECT id, 'Sinui Tap', 'sinui tap', 'romaji' FROM inserted_works WHERE canonical_title_norm = 'tower of god'
UNION ALL
SELECT id, 'ORV', 'orv', 'other' FROM inserted_works WHERE canonical_title_norm = 'omniscient reader'
UNION ALL
SELECT id, 'HxH', 'hxh', 'other' FROM inserted_works WHERE canonical_title_norm = 'hunter x hunter'
UNION ALL
SELECT id, 'Delicious in Dungeon', 'delicious in dungeon', 'en' FROM inserted_works WHERE canonical_title_norm = 'dungeon meshi'
UNION ALL
SELECT id, 'TBATE', 'tbate', 'other' FROM inserted_works WHERE canonical_title_norm = 'the beginning after the end';

-- Eixos de vibe (ajustáveis conforme sua curadoria)
INSERT INTO vibe_axes (work_id, darkness, pacing, comedy, power_fantasy, romance_weight)
SELECT id, 4, 4, 1, 5, 1 FROM works WHERE canonical_title_norm = 'solo leveling'
UNION ALL
SELECT id, 4, 3, 2, 3, 2 FROM works WHERE canonical_title_norm = 'tower of god'
UNION ALL
SELECT id, 4, 4, 2, 4, 1 FROM works WHERE canonical_title_norm = 'omniscient reader'
UNION ALL
SELECT id, 5, 3, 1, 1, 1 FROM works WHERE canonical_title_norm = 'orb on the movements of the earth'
UNION ALL
SELECT id, 4, 3, 2, 3, 1 FROM works WHERE canonical_title_norm = 'hunter x hunter'
UNION ALL
SELECT id, 5, 3, 1, 4, 2 FROM works WHERE canonical_title_norm = 'berserk'
UNION ALL
SELECT id, 2, 3, 4, 2, 1 FROM works WHERE canonical_title_norm = 'dungeon meshi'
UNION ALL
SELECT id, 3, 4, 2, 4, 2 FROM works WHERE canonical_title_norm = 'the beginning after the end';

-- Tags principais
INSERT INTO work_tags (work_id, tag_slug, weight)
SELECT id, 'system', 1.5 FROM works WHERE canonical_title_norm = 'solo leveling'
UNION ALL
SELECT id, 'tower', 1.5 FROM works WHERE canonical_title_norm = 'tower of god'
UNION ALL
SELECT id, 'apocalypse', 1.4 FROM works WHERE canonical_title_norm = 'omniscient reader'
UNION ALL
SELECT id, 'psychological', 1.5 FROM works WHERE canonical_title_norm = 'orb on the movements of the earth'
UNION ALL
SELECT id, 'tactical', 1.5 FROM works WHERE canonical_title_norm = 'hunter x hunter'
UNION ALL
SELECT id, 'dark-fantasy', 1.6 FROM works WHERE canonical_title_norm = 'berserk'
UNION ALL
SELECT id, 'comedy', 1.4 FROM works WHERE canonical_title_norm = 'dungeon meshi'
UNION ALL
SELECT id, 'reincarnation', 1.4 FROM works WHERE canonical_title_norm = 'the beginning after the end';