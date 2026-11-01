// ============================================================
// instaBK - Neo4j Graph Database Initialization & Mock Data
// ============================================================

// 0. Clean old data if any
MATCH (n) DETACH DELETE n;

// 1. Constraints
CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.userId IS UNIQUE;
CREATE CONSTRAINT post_id_unique IF NOT EXISTS FOR (p:Post) REQUIRE p.postId IS UNIQUE;
CREATE CONSTRAINT hashtag_name_unique IF NOT EXISTS FOR (h:Hashtag) REQUIRE h.name IS UNIQUE;

// 2. Mock Users
MERGE (u:User {userId: 1}) SET u.username = 'vietduc';
MERGE (u:User {userId: 2}) SET u.username = 'minhchau';
MERGE (u:User {userId: 3}) SET u.username = 'trungnguyen';
MERGE (u:User {userId: 4}) SET u.username = 'tuananh';
MERGE (u:User {userId: 5}) SET u.username = 'admin';
MERGE (u:User {userId: 6}) SET u.username = 'leminh';

// 3. Mock Hashtags
MERGE (h:Hashtag {name: 'hcmut'});
MERGE (h:Hashtag {name: 'dbms'});
MERGE (h:Hashtag {name: 'travel'});
MERGE (h:Hashtag {name: 'vietnam'});
MERGE (h:Hashtag {name: 'tech'});
MERGE (h:Hashtag {name: 'food'});

// 4. Mock Posts
MERGE (p:Post {postId: 1});
MERGE (p:Post {postId: 2});
MERGE (p:Post {postId: 3});
MERGE (p:Post {postId: 4});
MERGE (p:Post {postId: 5});
MERGE (p:Post {postId: 6});

// 5. POSTED Relationships
MATCH (u:User {userId: 1}), (p:Post {postId: 1}) MERGE (u)-[:POSTED]->(p);
MATCH (u:User {userId: 2}), (p:Post {postId: 2}) MERGE (u)-[:POSTED]->(p);
MATCH (u:User {userId: 3}), (p:Post {postId: 3}) MERGE (u)-[:POSTED]->(p);
MATCH (u:User {userId: 4}), (p:Post {postId: 4}) MERGE (u)-[:POSTED]->(p);
MATCH (u:User {userId: 5}), (p:Post {postId: 5}) MERGE (u)-[:POSTED]->(p);
MATCH (u:User {userId: 1}), (p:Post {postId: 6}) MERGE (u)-[:POSTED]->(p);

// 6. TAGGED_WITH Relationships
MATCH (p:Post {postId: 1}), (h:Hashtag {name: 'hcmut'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 1}), (h:Hashtag {name: 'dbms'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 1}), (h:Hashtag {name: 'tech'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 2}), (h:Hashtag {name: 'hcmut'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 2}), (h:Hashtag {name: 'travel'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 3}), (h:Hashtag {name: 'dbms'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 3}), (h:Hashtag {name: 'tech'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 4}), (h:Hashtag {name: 'food'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 4}), (h:Hashtag {name: 'vietnam'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 5}), (h:Hashtag {name: 'tech'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 6}), (h:Hashtag {name: 'travel'}) MERGE (p)-[:TAGGED_WITH]->(h);
MATCH (p:Post {postId: 6}), (h:Hashtag {name: 'vietnam'}) MERGE (p)-[:TAGGED_WITH]->(h);

// 7. LIKES Relationships
MATCH (u:User {userId: 2}), (p:Post {postId: 1}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 3}), (p:Post {postId: 1}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 4}), (p:Post {postId: 1}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 5}), (p:Post {postId: 1}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 6}), (p:Post {postId: 1}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 1}), (p:Post {postId: 2}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 3}), (p:Post {postId: 2}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 4}), (p:Post {postId: 2}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 1}), (p:Post {postId: 3}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 2}), (p:Post {postId: 3}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 4}), (p:Post {postId: 3}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 1}), (p:Post {postId: 4}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 2}), (p:Post {postId: 4}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 3}), (p:Post {postId: 4}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 1}), (p:Post {postId: 5}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 2}), (p:Post {postId: 6}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 3}), (p:Post {postId: 6}) MERGE (u)-[:LIKES]->(p);
MATCH (u:User {userId: 4}), (p:Post {postId: 6}) MERGE (u)-[:LIKES]->(p);

// 8. FOLLOWS Relationships
MATCH (u1:User {userId: 1}), (u2:User {userId: 2}) MERGE (u1)-[:FOLLOWS]->(u2);
MATCH (u1:User {userId: 1}), (u3:User {userId: 3}) MERGE (u1)-[:FOLLOWS]->(u3);
MATCH (u1:User {userId: 1}), (u4:User {userId: 4}) MERGE (u1)-[:FOLLOWS]->(u4);
MATCH (u2:User {userId: 2}), (u1:User {userId: 1}) MERGE (u2)-[:FOLLOWS]->(u1);
MATCH (u2:User {userId: 2}), (u3:User {userId: 3}) MERGE (u2)-[:FOLLOWS]->(u3);
MATCH (u3:User {userId: 3}), (u1:User {userId: 1}) MERGE (u3)-[:FOLLOWS]->(u1);
MATCH (u3:User {userId: 3}), (u2:User {userId: 2}) MERGE (u3)-[:FOLLOWS]->(u2);
MATCH (u3:User {userId: 3}), (u4:User {userId: 4}) MERGE (u3)-[:FOLLOWS]->(u4);
MATCH (u4:User {userId: 4}), (u1:User {userId: 1}) MERGE (u4)-[:FOLLOWS]->(u1);
MATCH (u4:User {userId: 4}), (u3:User {userId: 3}) MERGE (u4)-[:FOLLOWS]->(u3);
MATCH (u6:User {userId: 6}), (u1:User {userId: 1}) MERGE (u6)-[:FOLLOWS]->(u1);
