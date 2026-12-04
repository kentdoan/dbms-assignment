-- Loai e: Truy van voi Dieu kien Phuc (Composite Condition)
-- API: GET /api/admin/users (keyword = 'minh', status = 'active', role = 'user')

SELECT a.id,
       a.email,
       a.role,
       a.status,
       a.created_at,
       a.user_id,
       u.username,
       u.full_name,
       u.avatar_url,
       u.bio
FROM accounts a
INNER JOIN users u ON u.id = a.user_id
WHERE (
          a.email ILIKE '%' || 'minh' || '%'
          OR u.username ILIKE '%' || 'minh' || '%'
          OR u.full_name ILIKE '%' || 'minh' || '%'
      )
  AND a.status = 'active'
  AND a.role = 'user'
ORDER BY a.created_at DESC, a.id DESC
LIMIT 10
OFFSET 0;
