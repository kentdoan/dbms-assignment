-- ============================================================
-- Social network database - PostgreSQL DDL & Mock Data
-- Order: (1) DROP TABLE  (2) CREATE TABLE  (3) ALTER TABLE ADD FK  (4) MOCK DATA
-- ============================================================

-- ------------------------------------------------------------
-- (1) DROP TABLE
-- ------------------------------------------------------------
DROP TABLE IF EXISTS follows     CASCADE;
DROP TABLE IF EXISTS likes       CASCADE;
DROP TABLE IF EXISTS tagged_with CASCADE;
DROP TABLE IF EXISTS comments    CASCADE;
DROP TABLE IF EXISTS hashtags    CASCADE;
DROP TABLE IF EXISTS posts       CASCADE;
DROP TABLE IF EXISTS accounts    CASCADE;
DROP TABLE IF EXISTS users       CASCADE;

DROP TYPE IF EXISTS status_type;
DROP TYPE IF EXISTS role_type;

-- ------------------------------------------------------------
-- (2) CREATE TYPE
-- ------------------------------------------------------------
CREATE TYPE role_type AS ENUM ('user', 'admin');
CREATE TYPE status_type AS ENUM ('active', 'banned');

-- ------------------------------------------------------------
-- (3) CREATE TABLE
-- ------------------------------------------------------------
CREATE TABLE users (
    id          SERIAL       PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    full_name   VARCHAR(100),
    avatar_url  TEXT,
    bio         TEXT
);

-- HAS_PROFILE (1-1): FK user_id is UNIQUE + NOT NULL
CREATE TABLE accounts (
    id             SERIAL       PRIMARY KEY,
    email          VARCHAR(255) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    role           role_type    NOT NULL DEFAULT 'user',
    status         status_type  NOT NULL DEFAULT 'active',
    created_at     TIMESTAMPTZ  DEFAULT NOW(),
    user_id        INT          NOT NULL UNIQUE
);

-- POSTED (1-N): FK user_id
CREATE TABLE posts (
    id          SERIAL       PRIMARY KEY,
    caption     TEXT,
    image_url   TEXT,
    status      status_type  NOT NULL DEFAULT 'active',
    created_at  TIMESTAMPTZ  DEFAULT NOW(),
    user_id     INT          NOT NULL
);

-- ON_POST (1-N) and WRITES_COMMENT (1-N)
CREATE TABLE comments (
    id          SERIAL       PRIMARY KEY,
    content     TEXT         NOT NULL,
    created_at  TIMESTAMPTZ  DEFAULT NOW(),
    post_id     INT          NOT NULL,
    user_id     INT          NOT NULL
);

CREATE TABLE hashtags (
    id        SERIAL        PRIMARY KEY,
    tag_name  VARCHAR(100)  NOT NULL UNIQUE
);

-- TAGGED_WITH (N-M)
CREATE TABLE tagged_with (
    post_id     INT  NOT NULL,
    hashtag_id  INT  NOT NULL,
    PRIMARY KEY (post_id, hashtag_id)
);

-- LIKES (N-M)
CREATE TABLE likes (
    user_id  INT  NOT NULL,
    post_id  INT  NOT NULL,
    PRIMARY KEY (user_id, post_id)
);

-- FOLLOWS (N-M, recursive on users)
CREATE TABLE follows (
    follower_id  INT  NOT NULL,
    followee_id  INT  NOT NULL,
    PRIMARY KEY (follower_id, followee_id),
    CONSTRAINT chk_follows_not_self CHECK (follower_id <> followee_id)
);

-- ------------------------------------------------------------
-- (4) ALTER TABLE ADD FOREIGN KEY
-- ------------------------------------------------------------
ALTER TABLE accounts
    ADD CONSTRAINT fk_accounts_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE posts
    ADD CONSTRAINT fk_posts_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE comments
    ADD CONSTRAINT fk_comments_post
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;

ALTER TABLE comments
    ADD CONSTRAINT fk_comments_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE tagged_with
    ADD CONSTRAINT fk_tagged_with_post
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;

ALTER TABLE tagged_with
    ADD CONSTRAINT fk_tagged_with_hashtag
    FOREIGN KEY (hashtag_id) REFERENCES hashtags(id) ON DELETE CASCADE;

ALTER TABLE likes
    ADD CONSTRAINT fk_likes_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE likes
    ADD CONSTRAINT fk_likes_post
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;

ALTER TABLE follows
    ADD CONSTRAINT fk_follows_follower
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE follows
    ADD CONSTRAINT fk_follows_followee
    FOREIGN KEY (followee_id) REFERENCES users(id) ON DELETE CASCADE;

-- ============================================================
-- (5) MOCK DATA SEEDING
-- Mật khẩu mặc định cho tất cả tài khoản: Password123@
-- Hash: $2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q
-- ============================================================

-- 1. Seed Users
INSERT INTO users (id, username, full_name, avatar_url, bio) VALUES
(1, 'vietduc', 'Đoàn Việt Đức', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde', 'Nhóm trưởng Backend - Đam mê CSDL Polyglot & Neo4j'),
(2, 'minhchau', 'Vũ Minh Châu', 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61', 'Backend Dev - Phụ trách Post & Comments Module'),
(3, 'trungnguyen', 'Nguyễn Trung Nguyên', 'https://images.unsplash.com/photo-1527980965255-d3b416303d12', 'Backend Dev - Phụ trách Feed & Graph Algorithms'),
(4, 'tuananh', 'Nguyễn Tuấn Anh', 'https://images.unsplash.com/photo-1580489944761-15a19d654956', 'Backend Dev - Phụ trách User & Admin Module'),
(5, 'admin', 'Quản trị viên Hệ thống', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e', 'Tài khoản Quản trị cao cấp nhất của hệ thống instaBK'),
(6, 'leminh', 'Trần Lê Minh', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d', 'Thành viên Nhóm 6 L01 - Khoa KH&KT Máy tính HCMUT');

-- 2. Seed Accounts (Liên kết 1-1 với users)
INSERT INTO accounts (id, email, password_hash, role, status, user_id) VALUES
(1, 'vietduc@instabk.vn', '$2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q', 'user', 'active', 1),
(2, 'minhchau@instabk.vn', '$2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q', 'user', 'active', 2),
(3, 'trungnguyen@instabk.vn', '$2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q', 'user', 'active', 3),
(4, 'tuananh@instabk.vn', '$2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q', 'user', 'active', 4),
(5, 'admin@instabk.vn', '$2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q', 'admin', 'active', 5),
(6, 'leminh@instabk.vn', '$2b$10$yh8D8K25s9O1NgvZaE1PlewxOywkYxEx4ukhZIv0bAltFT6o61T4q', 'user', 'active', 6);

-- 3. Seed Hashtags
INSERT INTO hashtags (id, tag_name) VALUES
(1, 'hcmut'),
(2, 'dbms'),
(3, 'travel'),
(4, 'vietnam'),
(5, 'tech'),
(6, 'food');

-- 4. Seed Posts
INSERT INTO posts (id, caption, image_url, status, user_id, created_at) VALUES
(1, 'Bài tập lớn DBMS HK261 kiến trúc Polyglot Persistence tuyệt vời! #hcmut #dbms #tech', 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97', 'active', 1, NOW() - INTERVAL '3 days'),
(2, 'Một ngày tuyệt đẹp tại khuôn viên Đại học Bách Khoa TP.HCM cơ sở 1 Lý Thường Kiệt #hcmut #travel', 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1', 'active', 2, NOW() - INTERVAL '2 days'),
(3, 'Tối ưu hóa truy vấn SQL với EXPLAIN ANALYZE và đồ thị bạn bè Neo4j #dbms #tech', 'https://images.unsplash.com/photo-1555066931-4365d14bab8c', 'active', 3, NOW() - INTERVAL '1 day'),
(4, 'Thưởng thức ẩm thực Sài Gòn sau những giờ học căng thẳng #food #vietnam', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836', 'active', 4, NOW() - INTERVAL '12 hours'),
(5, 'Thông báo bảo trì hệ thống định kỳ vào cuối tuần để nâng cấp cụm cơ sở dữ liệu #tech', 'https://images.unsplash.com/photo-1451187580459-43490279c0fa', 'active', 5, NOW() - INTERVAL '6 hours'),
(6, 'Du lịch biển Vũng Tàu cuối tuần cùng bạn bè sau khi hoàn thành milestone dự án #travel #vietnam', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e', 'active', 1, NOW() - INTERVAL '2 hours');

-- 5. Seed Tagged_with
INSERT INTO tagged_with (post_id, hashtag_id) VALUES
(1, 1), (1, 2), (1, 5),
(2, 1), (2, 3),
(3, 2), (3, 5),
(4, 6), (4, 4),
(5, 5),
(6, 3), (6, 4);

-- 6. Seed Comments
INSERT INTO comments (id, content, post_id, user_id, created_at) VALUES
(1, 'Kiến trúc Polyglot chạy mượt quá anh Đức ơi!', 1, 2, NOW() - INTERVAL '2 days 20 hours'),
(2, 'Phần đồ thị Neo4j kết nối rất ổn định!', 1, 3, NOW() - INTERVAL '2 days 18 hours'),
(3, 'Bách Khoa muôn năm! Góc chụp này đẹp ghê.', 2, 1, NOW() - INTERVAL '1 day 20 hours'),
(4, 'Bài viết rất hữu ích cho các bạn đang làm BTL DBMS.', 3, 1, NOW() - INTERVAL '20 hours'),
(5, 'Quán ăn này ở quận mấy vậy Tuấn Anh?', 4, 3, NOW() - INTERVAL '10 hours'),
(6, 'Đã ghi nhận thông báo từ Quản trị viên.', 5, 1, NOW() - INTERVAL '4 hours');

-- 7. Seed Likes
INSERT INTO likes (user_id, post_id) VALUES
(2, 1), (3, 1), (4, 1), (5, 1), (6, 1),
(1, 2), (3, 2), (4, 2),
(1, 3), (2, 3), (4, 3),
(1, 4), (2, 4), (3, 4),
(1, 5),
(2, 6), (3, 6), (4, 6);

-- 8. Seed Follows
INSERT INTO follows (follower_id, followee_id) VALUES
(1, 2), (1, 3), (1, 4),
(2, 1), (2, 3),
(3, 1), (3, 2), (3, 4),
(4, 1), (4, 3),
(6, 1);

-- Cập nhật chuỗi auto-increment sequences để các thao tác chèn mới tiếp theo không bị xung đột khóa chính
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('accounts_id_seq', (SELECT MAX(id) FROM accounts));
SELECT setval('posts_id_seq', (SELECT MAX(id) FROM posts));
SELECT setval('comments_id_seq', (SELECT MAX(id) FROM comments));
SELECT setval('hashtags_id_seq', (SELECT MAX(id) FROM hashtags));
