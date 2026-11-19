-- ============================================================================
-- CHUYEN DE 3: QUERY PROCESSING & OPTIMIZATION — POSTGRESQL 18
-- Minh hoa Parser/CBO, Join Algorithms (Nested Loop / Hash Join),
-- Home Feed (Join), Explore Feed (LATERAL Subquery) va FoAF 2-hop / 3-hop / 4-hop.
-- Cach dung: Copy tung buoc dan vao psql:
--   docker exec -it instabk_postgres psql -U postgres -d instabk
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BUOC 1: Khoi tao schema co lap & nap du lieu mau (50K users, 200K posts, 500K follows)
-- ----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS demo_qp CASCADE;
CREATE SCHEMA demo_qp;

CREATE TABLE demo_qp.users (
    id          INT PRIMARY KEY,
    username    VARCHAR(50) NOT NULL UNIQUE,
    full_name   VARCHAR(100),
    avatar_url  TEXT
);

CREATE TABLE demo_qp.posts (
    id          INT PRIMARY KEY,
    caption     TEXT,
    image_url   TEXT,
    status      status_type NOT NULL DEFAULT 'active',
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    user_id     INT NOT NULL
);

CREATE TABLE demo_qp.follows (
    follower_id INT NOT NULL,
    followee_id INT NOT NULL,
    PRIMARY KEY (follower_id, followee_id)
);

CREATE TABLE demo_qp.likes (
    user_id INT NOT NULL,
    post_id INT NOT NULL,
    PRIMARY KEY (user_id, post_id)
);

CREATE TABLE demo_qp.comments (
    id      INT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    content TEXT NOT NULL
);

INSERT INTO demo_qp.users (id, username, full_name, avatar_url)
SELECT i,
       CASE WHEN i = 3 THEN 'trungnguyen' ELSE 'user_' || i END,
       'Nguoi dung ' || i,
       'https://cdn.instabk.vn/avatars/' || i || '.jpg'
FROM generate_series(1, 50000) AS s(i);

INSERT INTO demo_qp.posts (id, caption, image_url, status, created_at, user_id)
SELECT i,
       'Bai viet #' || i || ' chia se kien thuc CSDL',
       'https://cdn.instabk.vn/posts/' || i || '.jpg',
       'active'::status_type,
       NOW() - (i || ' seconds')::interval,
       ((i - 1) % 50000) + 1
FROM generate_series(1, 200000) AS s(i);

-- Moi user theo doi 10 user ke tiep (500.000 canh)
INSERT INTO demo_qp.follows (follower_id, followee_id)
SELECT u, ((u + k - 1) % 50000) + 1
FROM generate_series(1, 50000) AS u
CROSS JOIN generate_series(1, 10) AS k;

-- Nap 500.000 likes & 100.000 comments phuc vu Home Feed / Explore Feed
INSERT INTO demo_qp.likes (user_id, post_id)
SELECT ((i - 1) % 50000) + 1,
       ((i * 7) % 200000) + 1
FROM generate_series(1, 500000) AS s(i)
ON CONFLICT DO NOTHING;

INSERT INTO demo_qp.comments (id, post_id, user_id, content)
SELECT i,
       ((i * 3) % 200000) + 1,
       ((i - 1) % 50000) + 1,
       'Binh luan thu ' || i
FROM generate_series(1, 100000) AS s(i);

CREATE INDEX idx_qp_posts_user_created ON demo_qp.posts (user_id, created_at DESC);
CREATE INDEX idx_qp_likes_post         ON demo_qp.likes (post_id);
CREATE INDEX idx_qp_comments_post      ON demo_qp.comments (post_id);

ANALYZE demo_qp.users;
ANALYZE demo_qp.posts;
ANALYZE demo_qp.follows;
ANALYZE demo_qp.likes;
ANALYZE demo_qp.comments;

-- ----------------------------------------------------------------------------
-- BUOC 2: Kich ban 1 — Home Feed (Noi 2 buoc + sap xep top-N heapsort, LIMIT 20)
-- ----------------------------------------------------------------------------
EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id, p.caption, p.created_at, u.username
FROM demo_qp.follows f
JOIN demo_qp.posts p ON p.user_id = f.followee_id
JOIN demo_qp.users u ON u.id = p.user_id
WHERE f.follower_id = 3
  AND p.status = 'active'
ORDER BY p.created_at DESC NULLS LAST, p.id DESC
LIMIT 20;

-- ----------------------------------------------------------------------------
-- BUOC 3: Kich ban 2 — Explore Feed (CROSS JOIN LATERAL / Subquery)
-- ----------------------------------------------------------------------------
EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id, p.caption, u.username,
       engagement.likes_count, engagement.comments_count
FROM demo_qp.posts p
JOIN demo_qp.users u ON u.id = p.user_id
CROSS JOIN LATERAL (
    SELECT
        (SELECT COUNT(*)::int FROM demo_qp.likes l WHERE l.post_id = p.id) AS likes_count,
        (SELECT COUNT(*)::int FROM demo_qp.comments c WHERE c.post_id = p.id) AS comments_count
) engagement
WHERE p.status = 'active'
ORDER BY engagement.likes_count + engagement.comments_count DESC,
         p.created_at DESC NULLS LAST, p.id DESC
LIMIT 20 OFFSET 0;

-- ----------------------------------------------------------------------------
-- BUOC 4: Kich ban 3 — Thong ke tong hop toan cuc (PostgreSQL uu the tuyet doi)
-- ----------------------------------------------------------------------------
EXPLAIN (ANALYZE, BUFFERS)
SELECT status, COUNT(*) AS total_posts
FROM demo_qp.posts
GROUP BY status;

-- ----------------------------------------------------------------------------
-- BUOC 5: Kich ban 4 — Duyet sau nhieu buoc (FoAF 2-hop -> 3-hop -> 4-hop Self-Join)
-- Quan sat thoi gian tang nhanh theo chieu sau duyet do nhieu phep JOIN lap lai
-- ----------------------------------------------------------------------------
-- FoAF 2 buoc (2-hop)
EXPLAIN (ANALYZE, BUFFERS)
SELECT f2.followee_id AS suggested_user_id, COUNT(*) AS mutual_paths
FROM demo_qp.follows f1
JOIN demo_qp.follows f2 ON f1.followee_id = f2.follower_id
WHERE f1.follower_id = 3
  AND f2.followee_id <> 3
  AND NOT EXISTS (
      SELECT 1 FROM demo_qp.follows f_direct
      WHERE f_direct.follower_id = 3 AND f_direct.followee_id = f2.followee_id
  )
GROUP BY f2.followee_id
ORDER BY mutual_paths DESC
LIMIT 10;

-- FoAF 3 buoc (3-hop)
EXPLAIN (ANALYZE, BUFFERS)
SELECT f3.followee_id AS suggested_user_id, COUNT(*) AS mutual_paths
FROM demo_qp.follows f1
JOIN demo_qp.follows f2 ON f1.followee_id = f2.follower_id
JOIN demo_qp.follows f3 ON f2.followee_id = f3.follower_id
WHERE f1.follower_id = 3
  AND f3.followee_id <> 3
  AND NOT EXISTS (
      SELECT 1 FROM demo_qp.follows f_direct
      WHERE f_direct.follower_id = 3 AND f_direct.followee_id = f3.followee_id
  )
GROUP BY f3.followee_id
ORDER BY mutual_paths DESC
LIMIT 10;

-- FoAF 4 buoc (4-hop)
EXPLAIN (ANALYZE, BUFFERS)
SELECT f4.followee_id AS suggested_user_id, COUNT(*) AS mutual_paths
FROM demo_qp.follows f1
JOIN demo_qp.follows f2 ON f1.followee_id = f2.follower_id
JOIN demo_qp.follows f3 ON f2.followee_id = f3.follower_id
JOIN demo_qp.follows f4 ON f3.followee_id = f4.follower_id
WHERE f1.follower_id = 3
  AND f4.followee_id <> 3
  AND NOT EXISTS (
      SELECT 1 FROM demo_qp.follows f_direct
      WHERE f_direct.follower_id = 3 AND f_direct.followee_id = f4.followee_id
  )
GROUP BY f4.followee_id
ORDER BY mutual_paths DESC
LIMIT 10;

-- ----------------------------------------------------------------------------
-- BUOC 6: Don dep schema thuc nghiem sau khi trinh bay xong
-- ----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS demo_qp CASCADE;
