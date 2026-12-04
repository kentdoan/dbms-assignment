-- Loai c: Truy van Cap nhat du lieu (Update)
-- API: PATCH /api/posts/:id
-- Chay sau 01_insert_post.sql de cap nhat caption bai viet moi nhat cua user 2

UPDATE posts
SET caption = 'Cap nhat lai caption ngay hoi Bach Khoa #hcmut'
WHERE id = (SELECT MAX(id) FROM posts WHERE user_id = 2)
  AND user_id = 2
  AND status = 'active'
RETURNING id, caption, image_url, status, user_id, created_at;
