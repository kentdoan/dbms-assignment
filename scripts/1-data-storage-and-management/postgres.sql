-- ============================================================================
-- CHUYEN DE 1: DATA STORAGE AND MANAGEMENT — POSTGRESQL 18
-- Cach dung: Copy tung buoc (hoac chay ca file) trong psql:
--   docker exec -it instabk_postgres psql -U postgres -d instabk
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BUOC 1: Kiem tra thong so luu tru & I/O mac dinh cua PostgreSQL 18
-- ----------------------------------------------------------------------------
SELECT version();
SHOW data_directory;
SHOW block_size;
SHOW shared_buffers;
SHOW io_method;
SHOW io_workers;

-- ----------------------------------------------------------------------------
-- BUOC 2: Tao schema co lap & nap du lieu mau (50K users, 100K posts, 500K follows)
-- ----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS demo_storage CASCADE;
CREATE SCHEMA demo_storage;

CREATE TABLE demo_storage.users (
    id          SERIAL       PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    full_name   VARCHAR(100),
    avatar_url  TEXT,
    bio         TEXT
);

CREATE TABLE demo_storage.posts (
    id          SERIAL       PRIMARY KEY,
    caption     TEXT,
    image_url   TEXT,
    status      status_type  NOT NULL DEFAULT 'active',
    created_at  TIMESTAMPTZ  DEFAULT NOW(),
    user_id     INT          NOT NULL
);

CREATE TABLE demo_storage.follows (
    follower_id  INT  NOT NULL,
    followee_id  INT  NOT NULL,
    PRIMARY KEY (follower_id, followee_id),
    CONSTRAINT chk_follows_not_self CHECK (follower_id <> followee_id)
);

INSERT INTO demo_storage.users (id, username, full_name, avatar_url, bio)
SELECT i,
       'user_' || i,
       'Nguyen Van User ' || i,
       'https://cdn.instabk.vn/avatars/' || i || '.jpg',
       'Thanh vien mang xa hoi chia se hinh anh instaBK tai Dai hoc Bach Khoa TP.HCM (HCMUT) #' || i
FROM generate_series(1, 50000) AS s(i);

INSERT INTO demo_storage.posts (id, caption, image_url, status, created_at, user_id)
SELECT i,
       'Bai viet thu ' || i || ' chia se khoanh khac hoc tap va nghien cuu DBMS tai HCMUT #hcmut #dbms',
       'https://cdn.instabk.vn/posts/' || i || '.jpg',
       'active'::status_type,
       NOW() - (i || ' seconds')::interval,
       ((i - 1) % 50000) + 1
FROM generate_series(1, 100000) AS s(i);

INSERT INTO demo_storage.follows (follower_id, followee_id)
SELECT u, ((u + k - 1) % 50000) + 1
FROM generate_series(1, 50000) AS u
CROSS JOIN generate_series(1, 10) AS k;

VACUUM ANALYZE demo_storage.users;
VACUUM ANALYZE demo_storage.posts;
VACUUM ANALYZE demo_storage.follows;

-- ----------------------------------------------------------------------------
-- BUOC 3: Do dung luong Heap, FSM, VM, Index va duong dan tep vat ly
-- ----------------------------------------------------------------------------
SELECT pg_relation_filepath('demo_storage.users')   AS users_file,
       pg_relation_filepath('demo_storage.posts')   AS posts_file,
       pg_relation_filepath('demo_storage.follows') AS follows_file;

SELECT c.relname AS table_name,
       c.reltuples::bigint AS row_count,
       c.relpages AS heap_pages_8kb,
       pg_relation_size(c.oid) AS heap_bytes,
       pg_relation_size(c.oid, 'fsm') AS fsm_bytes,
       pg_relation_size(c.oid, 'vm') AS vm_bytes,
       pg_indexes_size(c.oid) AS index_bytes,
       pg_total_relation_size(c.oid) AS total_bytes,
       pg_size_pretty(pg_total_relation_size(c.oid)) AS total_pretty
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'demo_storage' AND c.relkind = 'r'
ORDER BY c.relname;

-- ----------------------------------------------------------------------------
-- BUOC 4: Giai phau trang 8KB (Slotted Page) bang pageinspect & kiem chung TOAST
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pageinspect;

SELECT lower, upper, special, pagesize, (upper - lower) AS free_space_bytes
FROM page_header(get_raw_page('demo_storage.users', 0));

SELECT lp, lp_off, lp_len, t_xmin, t_xmax, t_ctid
FROM heap_page_items(get_raw_page('demo_storage.users', 0))
LIMIT 5;

-- Thu nghiem TOAST:
-- 100001: chuoi lap 4810 bytes -> nen noi tuyen xuong ~148 bytes (khong day ra TOAST)
-- 100002: chuoi ngau nhien 6400 bytes -> khong nen duoc -> day sang pg_toast
INSERT INTO demo_storage.posts (id, caption, image_url, status, user_id)
VALUES (
    100001,
    repeat('Kien truc Polyglot Persistence PostgreSQL 18 va Neo4j 5.26 LTS tai HCMUT. ', 65),
    'https://cdn.instabk.vn/posts/100001.jpg',
    'active',
    1
);

INSERT INTO demo_storage.posts (id, caption, image_url, status, user_id)
SELECT 100002,
       string_agg(md5(g::text), ''),
       'https://cdn.instabk.vn/posts/100002.jpg',
       'active',
       1
FROM generate_series(1, 200) AS g;

SELECT id,
       length(caption) AS char_len,
       octet_length(caption) AS raw_bytes,
       pg_column_size(caption) AS stored_bytes
FROM demo_storage.posts
WHERE id IN (1, 100001, 100002);

SELECT c.relname,
       t.relname AS toast_table,
       pg_relation_size(c.reltoastrelid) AS toast_heap_bytes,
       pg_indexes_size(c.reltoastrelid) AS toast_index_bytes
FROM pg_class c
JOIN pg_class t ON t.oid = c.reltoastrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'demo_storage' AND c.relname = 'posts';

-- ----------------------------------------------------------------------------
-- BUOC 5: Hien tuong phinh Heap do MVCC (UPDATE 50K dong) va VACUUM / VACUUM FULL
-- ----------------------------------------------------------------------------
SELECT 'BEFORE_UPDATE' AS phase,
       pg_relation_size('demo_storage.users') AS heap_bytes,
       pg_stat_get_live_tuples('demo_storage.users'::regclass) AS live_tup,
       pg_stat_get_dead_tuples('demo_storage.users'::regclass) AS dead_tup;

UPDATE demo_storage.users SET bio = bio || ' [v2]';
SELECT pg_stat_force_next_flush();
SELECT pg_sleep(0.2);

SELECT 'AFTER_UPDATE_50K' AS phase,
       pg_relation_size('demo_storage.users') AS heap_bytes,
       pg_stat_get_live_tuples('demo_storage.users'::regclass) AS live_tup,
       pg_stat_get_dead_tuples('demo_storage.users'::regclass) AS dead_tup;

VACUUM demo_storage.users;
SELECT pg_stat_force_next_flush();
SELECT pg_sleep(0.2);

SELECT 'AFTER_VACUUM' AS phase,
       pg_relation_size('demo_storage.users') AS heap_bytes,
       pg_stat_get_live_tuples('demo_storage.users'::regclass) AS live_tup,
       pg_stat_get_dead_tuples('demo_storage.users'::regclass) AS dead_tup;

VACUUM FULL demo_storage.users;
SELECT pg_stat_force_next_flush();
SELECT pg_sleep(0.2);

SELECT 'AFTER_VACUUM_FULL' AS phase,
       pg_relation_size('demo_storage.users') AS heap_bytes,
       pg_stat_get_live_tuples('demo_storage.users'::regclass) AS live_tup,
       pg_stat_get_dead_tuples('demo_storage.users'::regclass) AS dead_tup;

-- ----------------------------------------------------------------------------
-- BUOC 6: Kiem tra thong ke I/O (pg_stat_io) voi Asynchronous I/O cua PostgreSQL 18
-- (Goi y: de thay ro read_bytes tu dia, co the restart container truoc khi chay buoc nay)
-- ----------------------------------------------------------------------------
SELECT pg_stat_reset_shared('io');
EXPLAIN (ANALYZE, BUFFERS)
SELECT COUNT(*), AVG(octet_length(caption)) FROM demo_storage.posts;
SELECT pg_stat_force_next_flush();
SELECT pg_sleep(0.1);
SELECT backend_type, object, context, reads, read_bytes, hits
FROM pg_stat_io
WHERE (reads > 0 OR hits > 0) AND object = 'relation'
ORDER BY backend_type, context;

-- ----------------------------------------------------------------------------
-- BUOC 7: Don dep schema thuc nghiem sau khi trinh bay xong
-- ----------------------------------------------------------------------------
DROP SCHEMA IF EXISTS demo_storage CASCADE;
