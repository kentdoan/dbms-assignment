-- Loai b: Truy van Xoa du lieu (Delete + Cascade)
-- API: DELETE /api/posts/:id
-- Chay sau 01_insert_post.sql de xoa bai viet moi nhat cua user 2

DELETE FROM posts
WHERE id = (SELECT MAX(id) FROM posts WHERE user_id = 2)
  AND (
      user_id = 2
      OR EXISTS (
          SELECT 1
          FROM accounts
          WHERE user_id = 2
            AND role = 'admin'
      )
  );
