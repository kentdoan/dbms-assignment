// ============================================================================
// CHUYEN DE 1: DATA STORAGE AND MANAGEMENT — NEO4J 5.26 LTS
// Cach dung: Copy tung khoi lenh dan vao Neo4j Browser (http://localhost:7474)
//            hoac chay bang cypher-shell:
//   docker exec -i instabk_neo4j cypher-shell -u neo4j -p password123
// Script su dung nhan rieng (:SUser, :SPost) de khong anh huong du lieu ung dung.
// ============================================================================

// ----------------------------------------------------------------------------
// BUOC 1: Kiem tra phien ban, dinh dang luu tru (aligned) & Page Cache
// ----------------------------------------------------------------------------
CALL dbms.components() YIELD name, versions, edition RETURN name, versions, edition;

CALL dbms.listConfig() YIELD name, value
WHERE name IN [
  'db.format',
  'server.memory.pagecache.size',
  'db.checkpoint',
  'db.checkpoint.interval.time'
]
RETURN name, value;

// ----------------------------------------------------------------------------
// BUOC 2: Khoi tao rang buoc duy nhat cho tap du lieu thuc nghiem
// ----------------------------------------------------------------------------
CREATE CONSTRAINT suser_id_unique IF NOT EXISTS FOR (u:SUser) REQUIRE u.userId IS UNIQUE;
CREATE CONSTRAINT spost_id_unique IF NOT EXISTS FOR (p:SPost) REQUIRE p.postId IS UNIQUE;

// ----------------------------------------------------------------------------
// BUOC 3: Nap du lieu mo phong (20.000 :SUser, 40.000 :SPost, 200.000 :S_FOLLOWS)
// (Dung UNWIND theo lo 20K de copy-paste chay muot tren ca Neo4j Browser & cypher-shell)
// ----------------------------------------------------------------------------
UNWIND range(1, 20000) AS i
CREATE (:SUser {
  userId: i,
  username: 'user_' + toString(i),
  full_name: 'Nguyen Van User ' + toString(i),
  avatar_url: 'https://cdn.instabk.vn/avatars/' + toString(i) + '.jpg',
  bio: 'Thanh vien mang xa hoi chia se hinh anh instaBK tai Dai hoc Bach Khoa TP.HCM (HCMUT) #' + toString(i)
});

UNWIND range(1, 20000) AS i
CREATE (:SPost {
  postId: i,
  caption: 'Bai viet thu ' + toString(i) + ' chia se khoanh khac hoc tap va nghien cuu DBMS tai HCMUT #hcmut #dbms',
  image_url: 'https://cdn.instabk.vn/posts/' + toString(i) + '.jpg'
});

UNWIND range(20001, 40000) AS i
CREATE (:SPost {
  postId: i,
  caption: 'Bai viet thu ' + toString(i) + ' chia se khoanh khac hoc tap va nghien cuu DBMS tai HCMUT #hcmut #dbms',
  image_url: 'https://cdn.instabk.vn/posts/' + toString(i) + '.jpg'
});

UNWIND range(1, 40000) AS i
MATCH (u:SUser {userId: ((i - 1) % 20000) + 1}), (p:SPost {postId: i})
CREATE (u)-[:S_POSTED]->(p);

UNWIND range(1, 20000) AS uId
MATCH (u:SUser {userId: uId})
UNWIND range(1, 10) AS k
MATCH (f:SUser {userId: ((uId + k - 1) % 20000) + 1})
CREATE (u)-[:S_FOLLOWS]->(f);

// Kiem tra so luong ban ghi da nap
MATCH (u:SUser) WITH count(u) AS s_users
MATCH (p:SPost) WITH s_users, count(p) AS s_posts
MATCH ()-[r1:S_POSTED]->() WITH s_users, s_posts, count(r1) AS s_posted
MATCH ()-[r2:S_FOLLOWS]->()
RETURN s_users, s_posts, s_posted, count(r2) AS s_follows;

// ----------------------------------------------------------------------------
// BUOC 4: Kiem tra kich thuoc cac tep neostore.*.db tren terminal host (neu can):
//   docker exec instabk_neo4j ls -lh /data/databases/neo4j/neostore.*
// (Luu y: chay `docker restart instabk_neo4j` de ep Checkpoint xa page cache ra dia)
// ----------------------------------------------------------------------------

// ----------------------------------------------------------------------------
// BUOC 5: Cap nhat tai cho (In-place update) 20.000 thuoc tinh u.bio
// Sau khi chay xong va checkpoint, kich thuoc nodestore.db & relationshipstore.db
// van giu nguyen, khong sinh phinh du lieu nhu MVCC cua PostgreSQL.
// ----------------------------------------------------------------------------
MATCH (u:SUser)
SET u.bio = u.bio + ' [v2]'
RETURN count(u) AS updated_nodes;

// ----------------------------------------------------------------------------
// BUOC 6: Don dep du lieu thuc nghiem sau khi trinh bay xong
// ----------------------------------------------------------------------------
MATCH (n:SUser) DETACH DELETE n;
MATCH (p:SPost) DETACH DELETE p;
DROP CONSTRAINT suser_id_unique IF EXISTS;
DROP CONSTRAINT spost_id_unique IF EXISTS;
