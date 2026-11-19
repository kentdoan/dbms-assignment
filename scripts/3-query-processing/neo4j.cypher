// ============================================================================
// CHUYEN DE 3: QUERY PROCESSING & OPTIMIZATION — NEO4J 5.26 LTS
// Minh hoa Cypher Cost-Based Planner, NodeUniqueIndexSeek, Expand(All),
// VarLengthExpand khi duyet 2-hop, 3-hop va 4-hop bang PROFILE.
// Cach dung: Copy tung khoi dan vao Neo4j Browser (http://localhost:7474)
//            hoac cypher-shell. Su dung nhan rieng :QpUser, :QpPost.
// ============================================================================

// ----------------------------------------------------------------------------
// BUOC 1: Khoi tao rang buoc duy nhat cho do thi thuc nghiem
// ----------------------------------------------------------------------------
CREATE CONSTRAINT qp_user_id_unique IF NOT EXISTS FOR (u:QpUser) REQUIRE u.userId IS UNIQUE;
CREATE CONSTRAINT qp_post_id_unique IF NOT EXISTS FOR (p:QpPost) REQUIRE p.postId IS UNIQUE;

// ----------------------------------------------------------------------------
// BUOC 2: Nap du lieu mo phong (15.000 :QpUser, 30.000 :QpPost, 150.000 :QP_FOLLOWS)
// ----------------------------------------------------------------------------
UNWIND range(1, 15000) AS i
CREATE (:QpUser {
  userId: i,
  username: CASE WHEN i = 3 THEN 'trungnguyen' ELSE 'user_' + toString(i) END
});

UNWIND range(1, 15000) AS i
CREATE (:QpPost {
  postId: i,
  caption: 'Bai viet #' + toString(i) + ' chia se kien thuc CSDL',
  status: 'active',
  createdAt: datetime() - duration({seconds: i})
});

UNWIND range(15001, 30000) AS i
CREATE (:QpPost {
  postId: i,
  caption: 'Bai viet #' + toString(i) + ' chia se kien thuc CSDL',
  status: 'active',
  createdAt: datetime() - duration({seconds: i})
});

UNWIND range(1, 30000) AS i
MATCH (u:QpUser {userId: ((i - 1) % 15000) + 1}), (p:QpPost {postId: i})
CREATE (u)-[:QP_POSTED]->(p);

UNWIND range(1, 15000) AS uId
MATCH (u:QpUser {userId: uId})
UNWIND range(1, 10) AS k
MATCH (f:QpUser {userId: ((uId + k - 1) % 15000) + 1})
CREATE (u)-[:QP_FOLLOWS]->(f);

// ----------------------------------------------------------------------------
// BUOC 3: Kich ban 1 — Home Feed (2-hop + sap xep theo createdAt LIMIT 20)
// Quan sat Projection phai doc thuoc tinh createdAt cua nhieu nut truoc buoc Top
// ----------------------------------------------------------------------------
PROFILE
MATCH (me:QpUser {userId: 3})-[:QP_FOLLOWS]->(f:QpUser)-[:QP_POSTED]->(p:QpPost)
RETURN p.postId, p.caption, p.createdAt, f.username
ORDER BY p.createdAt DESC
LIMIT 20;

// ----------------------------------------------------------------------------
// BUOC 4: Kich ban 2 — Thong ke gom nhom toan cuc theo status (phai quet NodeByLabelScan)
// ----------------------------------------------------------------------------
PROFILE
MATCH (p:QpPost)
RETURN p.status AS status, count(p) AS total_posts;

// ----------------------------------------------------------------------------
// BUOC 5: Kich ban 3 — Duyet do thi nhieu buoc (2-hop -> 3-hop -> 4-hop)
// Quan sat NodeUniqueIndexSeek + VarLengthExpand / Expand(All) khong can JOIN
// ----------------------------------------------------------------------------
// FoAF 2 buoc (2-hop)
PROFILE
MATCH (me:QpUser {userId: 3})-[:QP_FOLLOWS*2..2]->(foaf:QpUser)
WHERE foaf <> me AND NOT (me)-[:QP_FOLLOWS]->(foaf)
RETURN foaf.userId AS suggested_user_id, COUNT(*) AS mutual_paths
ORDER BY mutual_paths DESC
LIMIT 10;

// FoAF 3 buoc (3-hop)
PROFILE
MATCH (me:QpUser {userId: 3})-[:QP_FOLLOWS*3..3]->(foaf:QpUser)
WHERE foaf <> me AND NOT (me)-[:QP_FOLLOWS]->(foaf)
RETURN foaf.userId AS suggested_user_id, COUNT(*) AS mutual_paths
ORDER BY mutual_paths DESC
LIMIT 10;

// FoAF 4 buoc (4-hop)
PROFILE
MATCH (me:QpUser {userId: 3})-[:QP_FOLLOWS*4..4]->(foaf:QpUser)
WHERE foaf <> me AND NOT (me)-[:QP_FOLLOWS]->(foaf)
RETURN foaf.userId AS suggested_user_id, COUNT(*) AS mutual_paths
ORDER BY mutual_paths DESC
LIMIT 10;

// ----------------------------------------------------------------------------
// BUOC 6: Don dep du lieu thuc nghiem sau khi trinh bay xong
// ----------------------------------------------------------------------------
MATCH (n:QpUser) DETACH DELETE n;
MATCH (p:QpPost) DETACH DELETE p;
DROP CONSTRAINT qp_user_id_unique IF EXISTS;
DROP CONSTRAINT qp_post_id_unique IF EXISTS;
