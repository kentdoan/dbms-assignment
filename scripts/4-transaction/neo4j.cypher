// ============================================================================
// CHUYEN DE 4: TRANSACTION MANAGEMENT — NEO4J 5.26 LTS
// Minh hoa Single Transaction PROFILE (NodeUniqueIndexSeek(Locking)),
// Batch Transaction (UNWIND vs Auto-commit), va tu dong Rollback khi loi.
// Cach dung: Copy tung khoi dan vao Neo4j Browser (http://localhost:7474)
//            hoac cypher-shell.
// ============================================================================

// ----------------------------------------------------------------------------
// KICH BAN 1: Single Transaction PROFILE (1 Post + 2 Hashtags)
// Quan sat toan tu NodeUniqueIndexSeek(Locking) va DB Hits
// ----------------------------------------------------------------------------
PROFILE
MERGE (u:User {userId: 1})
CREATE (p:Post {postId: randomUUID(), caption: 'Test single tx clean', createdAt: datetime()})
CREATE (u)-[:POSTED]->(p)
WITH p
UNWIND ['#clean1', '#clean2'] AS tag
MERGE (h:Hashtag {name: tag})
CREATE (p)-[:TAGGED_WITH]->(h)
RETURN p.caption;

// ----------------------------------------------------------------------------
// KICH BAN 2: Batch Transaction (Auto-commit roi rac vs UNWIND trong 1 Tx)
// ----------------------------------------------------------------------------
// 2A. 5 lenh tao Node rieng le o che do Auto-commit
CREATE (:Post {caption: 'Vidu 1'});
CREATE (:Post {caption: 'Vidu 2'});
CREATE (:Post {caption: 'Vidu 3'});
CREATE (:Post {caption: 'Vidu 4'});
CREATE (:Post {caption: 'Vidu 5'});

// 2B. Gom 50 bai viet + 50 quan he POSTED trong 1 Transaction duy nhat bang UNWIND
PROFILE
MATCH (u:User {userId: 1})
UNWIND range(1, 50) AS i
CREATE (p:Post {postId: randomUUID(), caption: 'Neo4j batch ' + i, createdAt: datetime()})
CREATE (u)-[:POSTED]->(p)
RETURN count(p) AS created_posts;

// ----------------------------------------------------------------------------
// KICH BAN 3: Kiem chung Rollback tu dong khi vi pham rang buoc duy nhat
// (Luu y: chay rieng khoi CREATE loi nay truoc, roi chay cau MATCH kiem tra sau)
// ----------------------------------------------------------------------------
// Dam bao rang buoc user_id_unique da ton tai
CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.userId IS UNIQUE;

// Co tinh tao 2 node cung userId = 88888 trong cung 1 lenh -> se bao loi & tu huy
CREATE (u1:User {userId: 88888, username: 'user_tam'})
CREATE (u2:User {userId: 88888, username: 'user_bi_trung'});

// Kiem tra lai: ca node u1 tao truoc do cung da bi rollback (0 rows)
MATCH (u:User {userId: 88888}) RETURN u;

// ----------------------------------------------------------------------------
// BUOC 4: Don dep cac node & hashtag thu nghiem khoi do thi
// ----------------------------------------------------------------------------
MATCH (p:Post)
WHERE p.caption = 'Test single tx clean'
   OR p.caption STARTS WITH 'Vidu '
   OR p.caption STARTS WITH 'Neo4j batch '
DETACH DELETE p;

MATCH (h:Hashtag)
WHERE h.name IN ['#clean1', '#clean2']
DETACH DELETE h;
