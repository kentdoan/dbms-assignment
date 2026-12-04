// Truy van Do thi Neo4j Cypher: Goi y Ban be (Friend-of-Friends)
// API: GET /api/users/suggestions (userId = 6 - leminh, limit = 5)
// Chay tren Neo4j Browser (http://localhost:7474) hoac cypher-shell

MATCH (u:User {userId: 6})-[:FOLLOWS]->(friend:User)
      -[:FOLLOWS]->(fof:User)
WHERE fof.userId <> 6
  AND NOT (u)-[:FOLLOWS]->(fof)
RETURN fof.userId AS suggestedUserId,
       fof.username AS username,
       COUNT(DISTINCT friend) AS mutualCount
ORDER BY mutualCount DESC, suggestedUserId ASC
LIMIT 5;
