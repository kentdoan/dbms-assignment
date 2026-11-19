// ============================================================================
// CHUYEN DE 2: INDEXING — NEO4J 5.26 LTS
// Mo phong Phase A (NodeByLabelScan khi chua co index) vs Phase B (NodeIndexSeek
// voi Range Index), va tinh chat Index-free Adjacency qua Q2, Q3, Q4.
// Cach dung: Copy tung khoi dan vao Neo4j Browser (http://localhost:7474)
//            hoac cypher-shell. Su dung nhan rieng :IdxUser de khong ghi de du lieu app.
// ============================================================================

// ----------------------------------------------------------------------------
// BUOC 1: Khoi tao rang buoc duy nhat tren userId (co tinh KHONG tao index tren username)
// ----------------------------------------------------------------------------
CREATE CONSTRAINT idx_user_id_unique IF NOT EXISTS FOR (u:IdxUser) REQUIRE u.userId IS UNIQUE;

// ----------------------------------------------------------------------------
// BUOC 2: Nap 25.000 :IdxUser & 135.000 quan he :IDX_FOLLOWS (co tai khoan noi tieng userId = 1)
// ----------------------------------------------------------------------------
UNWIND range(1, 25000) AS i
CREATE (:IdxUser {
  userId: i,
  username: 'user_' + substring('000000' + toString(i), size('000000' + toString(i)) - 6)
});

// Moi user theo doi 5 user ke tiep (125.000 canh)
UNWIND range(1, 25000) AS uId
MATCH (u:IdxUser {userId: uId})
UNWIND range(1, 5) AS k
MATCH (f:IdxUser {userId: ((uId + k - 1) % 25000) + 1})
CREATE (u)-[:IDX_FOLLOWS]->(f);

// Them 10.000 follower vao tai khoan noi tieng userId = 1 cho Q2
MATCH (celeb:IdxUser {userId: 1})
UNWIND range(10, 10009) AS fId
MATCH (f:IdxUser {userId: fId})
MERGE (f)-[:IDX_FOLLOWS]->(celeb);

// ----------------------------------------------------------------------------
// BUOC 3: PHASE A — Chua co index tren :IdxUser(username)
// ----------------------------------------------------------------------------
// Q1: Tim theo username -> NodeByLabelScan (phai quet toan bo node :IdxUser)
PROFILE
MATCH (u:IdxUser {username: 'user_000123'})
RETURN u.userId AS id;

// ----------------------------------------------------------------------------
// BUOC 4: PHASE B — Tao Range Index tren :IdxUser(username) & cho index san sang
// ----------------------------------------------------------------------------
CREATE INDEX idx_user_username IF NOT EXISTS FOR (u:IdxUser) ON (u.username);
CALL db.awaitIndexes();
SHOW INDEXES YIELD name, type, labelsOrTypes, properties, state WHERE 'IdxUser' IN labelsOrTypes;

// Chay lai Q1 -> Chuyen sang NodeIndexSeek (~2-3 db hits)
PROFILE
MATCH (u:IdxUser {username: 'user_000123'})
RETURN u.userId AS id;

// Q2: Danh sach follower cua tai khoan noi tieng (dung unique index 1 lan + Expand)
PROFILE
MATCH (:IdxUser {userId: 1})<-[:IDX_FOLLOWS]-(f:IdxUser)
RETURN count(f) AS followers_count;

// Q3: Goi y ket ban 2 buoc (Friend-of-Friends) — Index-free Adjacency + TriadicSelection
PROFILE
MATCH (me:IdxUser {userId: 42})-[:IDX_FOLLOWS]->(f:IdxUser)-[:IDX_FOLLOWS]->(s:IdxUser)
WHERE s <> me AND NOT EXISTS { (me)-[:IDX_FOLLOWS]->(s) }
RETURN s.userId AS id, count(f) AS mutual
ORDER BY mutual DESC, id
LIMIT 10;

// Q4: So user tiep can duoc trong 3 buoc
PROFILE
MATCH (:IdxUser {userId: 42})-[:IDX_FOLLOWS]->()-[:IDX_FOLLOWS]->()-[:IDX_FOLLOWS]->(x:IdxUser)
RETURN count(DISTINCT x) AS reach;

// ----------------------------------------------------------------------------
// BUOC 5: Don dep du lieu thuc nghiem sau khi trinh bay xong
// ----------------------------------------------------------------------------
MATCH (n:IdxUser) DETACH DELETE n;
DROP INDEX idx_user_username IF EXISTS;
DROP CONSTRAINT idx_user_id_unique IF EXISTS;
