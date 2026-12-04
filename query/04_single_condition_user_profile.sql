-- Loai d: Truy van voi Dieu kien Don (Single Condition)
-- API: GET /api/users/:id (targetUserId = 1)

SELECT u.id,
       u.username,
       u.full_name,
       u.avatar_url,
       u.bio,
       (SELECT COUNT(*)::int
        FROM posts p
        WHERE p.user_id = u.id AND p.status = 'active') AS posts_count,
       (SELECT COUNT(*)::int
        FROM follows f1
        WHERE f1.followee_id = u.id) AS followers_count,
       (SELECT COUNT(*)::int
        FROM follows f2
        WHERE f2.follower_id = u.id) AS following_count
FROM users u
WHERE u.id = 1;
