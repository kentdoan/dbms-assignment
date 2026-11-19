-- ============================================================================
-- CHUYEN DE 4: TRANSACTION MANAGEMENT — POSTGRESQL 18
-- Thuc nghiem truc tiep tren cac bang cua ung dung instaBK (posts, hashtags,
-- tagged_with): Single Transaction, Batch Transaction vs Auto-commit, Rollback.
-- Cach dung: Copy tung khoi dan vao psql:
--   docker exec -it instabk_postgres psql -U postgres -d instabk
-- ============================================================================

\timing on

-- ----------------------------------------------------------------------------
-- KICH BAN 1: Do do tre Single Commit (1 Post + 2 Hashtags trong 1 Transaction)
-- Quan sat thoi gian COMMIT (dong bo WAL ra dia) chiem ty trong lon nhat.
-- ----------------------------------------------------------------------------
BEGIN;
INSERT INTO posts (user_id, caption)
VALUES (1, 'Test single tx clean')
RETURNING id \gset

INSERT INTO hashtags (tag_name)
VALUES ('#clean1'), ('#clean2')
ON CONFLICT (tag_name) DO NOTHING;

INSERT INTO tagged_with (post_id, hashtag_id)
SELECT :id, id
FROM hashtags
WHERE tag_name IN ('#clean1', '#clean2');
COMMIT;

-- ----------------------------------------------------------------------------
-- KICH BAN 2: So sanh Auto-commit roi rac vs Batch Transaction (50 bai viet)
-- ----------------------------------------------------------------------------
-- 2A. 50 giao dich doc lap (chay tung cau INSERT o che do Auto-commit)
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 1');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 2');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 3');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 4');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 5');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 6');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 7');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 8');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 9');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 10');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 11');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 12');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 13');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 14');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 15');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 16');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 17');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 18');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 19');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 20');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 21');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 22');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 23');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 24');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 25');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 26');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 27');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 28');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 29');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 30');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 31');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 32');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 33');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 34');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 35');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 36');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 37');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 38');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 39');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 40');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 41');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 42');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 43');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 44');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 45');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 46');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 47');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 48');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 49');
INSERT INTO posts (user_id, caption) VALUES (1, 'Post roi 50');

-- 2B. Gom 50 lenh chen trong 1 Transaction duy nhat (chi 1 lan COMMIT WAL)
BEGIN;
DO $$
BEGIN
    FOR i IN 1..50 LOOP
        INSERT INTO posts (user_id, caption) VALUES (1, 'Post gop trong 1 tx ' || i);
    END LOOP;
END $$;
COMMIT;

-- ----------------------------------------------------------------------------
-- KICH BAN 3: Kiem chung co che Rollback khi vi pham khoa ngoai (Atomicity)
-- ----------------------------------------------------------------------------
BEGIN;
INSERT INTO posts (user_id, caption) VALUES (1, 'Bai viet rollback');
-- Co tinh chen user_id = 999999 khong ton tai -> gay loi fk_posts_user
INSERT INTO posts (user_id, caption) VALUES (999999, 'Loi user');
-- Transaction chuyen sang trang thai aborted (instabk=!#), can go ROLLBACK:
ROLLBACK;

-- Kiem tra lai: ban ghi 'Bai viet rollback' khong ton tai (0 rows)
SELECT id, caption FROM posts WHERE caption = 'Bai viet rollback';

-- ----------------------------------------------------------------------------
-- BUOC 4: Don dep du lieu thu nghiem, khoi phuc sequence ve trang thai sach
-- ----------------------------------------------------------------------------
DELETE FROM posts
WHERE caption = 'Test single tx clean'
   OR caption LIKE 'Post roi %'
   OR caption LIKE 'Post gop trong 1 tx %';

DELETE FROM hashtags WHERE tag_name IN ('#clean1', '#clean2');

SELECT setval('posts_id_seq', COALESCE((SELECT MAX(id) FROM posts), 1));
SELECT setval('hashtags_id_seq', COALESCE((SELECT MAX(id) FROM hashtags), 1));

\timing off
