-- Loai f: Truy van Noi nhieu bang (Join)
-- API: GET /api/feed (currentUserId = 6 - leminh, limit = 10, offset = 0)

SELECT p.id, p.caption, p.image_url, p.created_at,
       u.id AS author_id, u.username AS author_username,
       u.full_name AS author_full_name, u.avatar_url AS author_avatar_url,
       (SELECT COUNT(*)::int
        FROM likes l
        WHERE l.post_id = p.id) AS likes_count,
       (SELECT COUNT(*)::int
        FROM comments c
        WHERE c.post_id = p.id) AS comments_count,
       EXISTS (
           SELECT 1
           FROM likes my_like
           WHERE my_like.post_id = p.id
             AND my_like.user_id = 6
       ) AS is_liked
FROM posts p
LEFT JOIN follows f
  ON f.followee_id = p.user_id
 AND f.follower_id = 6
JOIN users u ON u.id = p.user_id
WHERE (f.follower_id = 6 OR p.user_id = 6)
  AND p.status = 'active'
ORDER BY p.created_at DESC NULLS LAST, p.id DESC
LIMIT 10
OFFSET 0;
