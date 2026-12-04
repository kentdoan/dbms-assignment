-- Loai g: Truy van Long nhau (Subquery)
-- API: GET /api/feed/explore (currentUserId = 6, limit = 10, offset = 0)

SELECT p.id, p.caption, p.image_url, p.created_at,
       u.id AS author_id, u.username AS author_username,
       u.full_name AS author_full_name, u.avatar_url AS author_avatar_url,
       engagement.likes_count, engagement.comments_count,
       EXISTS (
           SELECT 1
           FROM likes my_like
           WHERE my_like.post_id = p.id
             AND my_like.user_id = 6
       ) AS is_liked
FROM posts p
JOIN users u ON u.id = p.user_id
CROSS JOIN LATERAL (
    SELECT
        (SELECT COUNT(*)::int
         FROM likes l
         WHERE l.post_id = p.id) AS likes_count,
        (SELECT COUNT(*)::int
         FROM comments c
         WHERE c.post_id = p.id) AS comments_count
) engagement
WHERE p.status = 'active'
  AND (engagement.likes_count + engagement.comments_count) >= (
      SELECT COALESCE(AVG(
          (SELECT COUNT(*)::int FROM likes l WHERE l.post_id = sub_p.id) +
          (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = sub_p.id)
      ), 0)
      FROM posts sub_p
      WHERE sub_p.status = 'active'
  )
ORDER BY engagement.likes_count + engagement.comments_count DESC,
         p.created_at DESC NULLS LAST, p.id DESC
LIMIT 10
OFFSET 0;
