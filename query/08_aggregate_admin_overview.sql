-- Loai h: Truy van Su dung Ham Tong hop (Aggregate Functions)
-- API: GET /api/admin/analytics/overview

-- 1. Nhom va dem theo trang thai voi GROUP BY
SELECT status,
       COUNT(*)::int AS total
FROM accounts
GROUP BY status;

-- 2. Tong hop toan bo chi so Dashboard voi FILTER
SELECT
    (SELECT COUNT(*)::int FROM accounts) AS "totalUsers",
    (SELECT COUNT(*) FILTER (WHERE status = 'active')::int FROM accounts) AS "totalActiveUsers",
    (SELECT COUNT(*) FILTER (WHERE status = 'banned')::int FROM accounts) AS "totalBannedUsers",
    (SELECT COUNT(*)::int FROM posts) AS "totalPosts",
    (SELECT COUNT(*)::int FROM comments) AS "totalComments",
    (SELECT COUNT(*)::int FROM likes) AS "totalLikes";
