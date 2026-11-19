-- ============================================================================
-- CHUYEN DE 2: INDEXING — POSTGRESQL 18
-- Mo phong thuc nghiem Phase A (chua co index phu) vs Phase B (co B-Tree index)
-- va minh hoa GIN Full-text / Trigram.
-- Cach dung: Copy tung buoc dan vao psql:
--   docker exec -it instabk_postgres psql -U postgres -d instabk
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BUOC 1: Khoi tao schema co lap & nap du lieu (100.000 users, ~535.000 follows)
-- Co tinh bo UNIQUE tren username de do Phase A (chua co index phu)
-- ----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS demo_index CASCADE;
CREATE SCHEMA demo_index;

CREATE TABLE demo_index.users (
    id        INT PRIMARY KEY,
    username  VARCHAR(50) NOT NULL,
    full_name VARCHAR(100)
);

CREATE TABLE demo_index.follows (
    follower_id  INT NOT NULL,
    followee_id  INT NOT NULL,
    PRIMARY KEY (follower_id, followee_id),
    CONSTRAINT chk_follows_not_self CHECK (follower_id <> followee_id)
);

INSERT INTO demo_index.users (id, username, full_name)
SELECT i,
       'user_' || lpad(i::text, 6, '0'),
       CASE WHEN i % 10000 = 0 THEN 'Tran Le Minh ' || i ELSE 'Nguoi dung ' || i END
FROM generate_series(1, 100000) AS s(i);

-- Moi nguoi theo doi 5 nguoi ke tiep (500.000 canh)
INSERT INTO demo_index.follows (follower_id, followee_id)
SELECT u, ((u + k - 1) % 100000) + 1
FROM generate_series(1, 100000) AS u
CROSS JOIN generate_series(1, 5) AS k;

-- Tao "tai khoan noi tieng" (user_id = 1) co them 35.000 nguoi theo doi cho Q2
INSERT INTO demo_index.follows (follower_id, followee_id)
SELECT u, 1
FROM generate_series(10, 35009) AS u
ON CONFLICT DO NOTHING;

ANALYZE demo_index.users;
ANALYZE demo_index.follows;

-- ----------------------------------------------------------------------------
-- BUOC 2: PHASE A — Chua tao index phu tren username va followee_id
-- ----------------------------------------------------------------------------
-- Q1: Tim user theo username -> Seq Scan (doc toan bo trang bang users)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM demo_index.users WHERE username = 'user_000123';

-- Q2: Danh sach follower cua tai khoan noi tieng (followee_id = 1) -> Seq Scan
-- (Vi khoa chinh la (follower_id, followee_id), khong dung duoc cho followee_id)
EXPLAIN (ANALYZE, BUFFERS)
SELECT follower_id FROM demo_index.follows WHERE followee_id = 1;

-- ----------------------------------------------------------------------------
-- BUOC 3: PHASE B — Tao hai B-Tree index phu & kiem tra chi phi tao index
-- ----------------------------------------------------------------------------
\timing on
CREATE INDEX idx_users_username   ON demo_index.users (username);
CREATE INDEX idx_follows_followee ON demo_index.follows (followee_id);
\timing off

ANALYZE demo_index.users;
ANALYZE demo_index.follows;

SELECT indexrelname AS index_name,
       pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
WHERE schemaname = 'demo_index'
ORDER BY indexrelname;

-- Chay lai Q1 -> Chuyen sang Index Scan (chi doc ~3-4 trang)
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM demo_index.users WHERE username = 'user_000123';

-- Chay lai Q2 -> Bitmap Index Scan + Bitmap Heap Scan (do chon loc thap ~35%)
EXPLAIN (ANALYZE, BUFFERS)
SELECT follower_id FROM demo_index.follows WHERE followee_id = 1;

-- Q3: Goi y ket ban 2 buoc (Friend-of-Friends) -> Tan dung Index Only Scan tren PK
EXPLAIN (ANALYZE, BUFFERS)
SELECT f2.followee_id AS id, count(*) AS mutual
FROM demo_index.follows f1
JOIN demo_index.follows f2 ON f2.follower_id = f1.followee_id
WHERE f1.follower_id = 42
  AND f2.followee_id <> 42
  AND NOT EXISTS (
      SELECT 1 FROM demo_index.follows x
      WHERE x.follower_id = 42 AND x.followee_id = f2.followee_id
  )
GROUP BY f2.followee_id
ORDER BY mutual DESC, id
LIMIT 10;

-- Q4: So user tiep can duoc trong 3 buoc
EXPLAIN (ANALYZE, BUFFERS)
SELECT count(DISTINCT f3.followee_id) AS reach
FROM demo_index.follows f1
JOIN demo_index.follows f2 ON f2.follower_id = f1.followee_id
JOIN demo_index.follows f3 ON f3.follower_id = f2.followee_id
WHERE f1.follower_id = 42;

-- ----------------------------------------------------------------------------
-- BUOC 4: Minh hoa them GIN (pg_trgm) cho tim kiem chuoi con ILIKE '%minh%'
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_users_fullname_trgm
    ON demo_index.users USING GIN (full_name gin_trgm_ops);
ANALYZE demo_index.users;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, username, full_name
FROM demo_index.users
WHERE full_name ILIKE '%minh%';

-- ----------------------------------------------------------------------------
-- BUOC 5: Don dep schema thuc nghiem sau khi trinh bay xong
-- ----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS demo_index CASCADE;
