-- Loai a: Truy van Them du lieu (Insert)
-- API: POST /api/posts
-- Chay duoc truc tiep tren PostgreSQL (pgAdmin 4 / psql)

BEGIN;

WITH new_post AS (
    INSERT INTO posts (caption, image_url, status, user_id, created_at)
    VALUES (
        'Ky niem ngay hoi Bach Khoa! #hcmut #tech',
        'https://example.com/hcmut.jpg',
        'active',
        2,
        NOW()
    )
    RETURNING id
),
upserted_tags AS (
    INSERT INTO hashtags (tag_name)
    VALUES ('hcmut'), ('tech')
    ON CONFLICT (tag_name) DO NOTHING
)
INSERT INTO tagged_with (post_id, hashtag_id)
SELECT (SELECT id FROM new_post), id
FROM hashtags
WHERE tag_name IN ('hcmut', 'tech')
ON CONFLICT DO NOTHING;

COMMIT;
