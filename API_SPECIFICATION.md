# ĐẶC TẢ CHI TIẾT API & PHÂN CHIA CÔNG VIỆC BACKEND (instaBK)

> **Dự án:** instaBK - Hệ thống mạng xã hội chia sẻ hình ảnh & kết nối bạn bè  
> **Môn học:** Hệ thống Quản trị Cơ sở Dữ liệu (DBMS - CO2013) - HK261  
> **Kiến trúc:** Polyglot Persistence (PostgreSQL 17 + Neo4j 5.26 Bolt Driver + NestJS 11 TypeScript)  
> **Chuẩn Response Envelope:** Kế thừa từ `cybersoft-capstone-backend`  

---

## 1. QUY CHUẨN ĐẦU VÀO VÀ ĐẦU RA (REQUEST & RESPONSE ENVELOPE)

Toàn bộ các API trong hệ thống đều tuân thủ chặt chẽ định dạng chuẩn thống nhất thông qua `ResponseInterceptor` và `HttpExceptionFilter`.

### 1.1. Chuẩn phản hồi thành công (Success Response Envelope)
HTTP Status: `200 OK` hoặc `201 Created`.
```json
{
  "statusCode": 200,
  "message": "Thông điệp phản hồi rõ nghĩa từ hệ thống",
  "content": { ... },
  "dateTime": "2026-11-01T16:00:00.000Z"
}
```

### 1.2. Chuẩn phản hồi lỗi (Error Response Envelope)
HTTP Status: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`.
```json
{
  "statusCode": 400,
  "message": "Mô tả nguyên nhân lỗi hoặc danh sách lỗi validation",
  "content": null,
  "dateTime": "2026-11-01T16:00:00.000Z"
}
```

---

## 2. BẢNG PHÂN CHIA TRÁCH NHIỆM 4 THÀNH VIÊN BACKEND

*Ghi chú: Thành viên **Trần Lê Minh** (MSSV: 2312093) không phụ trách lập trình backend (0 API).*

| STT | Họ và Tên | MSSV | Vai trò | Module đảm nhiệm | Số lượng API | Trọng tâm kỹ thuật & Nghiệp vụ |
| :---: | :--- | :---: | :--- | :--- | :---: | :--- |
| 1 | **Đoàn Việt Đức** *(Trưởng nhóm)* | 2310768 | Backend Lead | `Auth Module`<br>`User Module` *(Follow Graph/Neo4j)* | **8 APIs** | Setup Docker, NestJS, Prisma, Neo4j Bolt, JWT Strategy, Quản lý đồ thị Follow 2 chiều, Concurrency Control |
| 2 | **Vũ Minh Châu** | 2310339 | Backend Dev | `Post Module` *(Bài viết & Bình luận)*<br>`Interaction Module` *(Xóa Comment)* | **8 APIs** | CRUD Bài viết & Hashtags, Transaction lưu trữ, Cascade Deletion bình luận, Ràng buộc khóa ngoại |
| 3 | **Nguyễn Trung Nguyên** | 2011710 | Backend Dev | `Feed Module`<br>`Interaction Module` *(Thả tim / Like)* | **7 APIs** | Timeline Home Feed (JOIN nhiều bảng), Explore Trending, Phân tích EXPLAIN ANALYZE, Gợi ý bạn bè Neo4j |
| 4 | **Nguyễn Tuấn Anh** | 2210112 | Backend Dev | `User Module` *(Hồ sơ cá nhân)*<br>`Admin Module` *(Quản trị & Thống kê)* | **8 APIs** | CRUD Profile, Quản trị viên Khóa/Mở tài khoản, Quản trị bài viết, Báo cáo Aggregations (COUNT, GROUP BY, HAVING) |

---

## 3. DANH MỤC TOÀN BỘ 31 API ENDPOINTS

| STT | Phương thức | Đường dẫn API | Tên chức năng | Use Case | CRUD | DBMS | Người phụ trách |
| :---: | :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| **I** | **AUTH MODULE** | | | | | | **ĐOÀN VIỆT ĐỨC** |
| 1 | `POST` | `/api/auth/register` | Đăng ký tài khoản mới | UC01 | **[C]** | Postgres + Neo4j | Đoàn Việt Đức |
| 2 | `POST` | `/api/auth/login` | Đăng nhập tài khoản | UC01 | **[R]** | PostgreSQL | Đoàn Việt Đức |
| 3 | `POST` | `/api/auth/refresh` | Cấp lại Access Token | UC01 | **[U]** | JWT Verify | Đoàn Việt Đức |
| 4 | `POST` | `/api/auth/logout` | Đăng xuất hệ thống | UC01 | **[U]** | Express Session | Đoàn Việt Đức |
| 5 | `GET` | `/api/auth/me` | Lấy thông tin tài khoản hiện tại | UC01 | **[R]** | PostgreSQL | Đoàn Việt Đức |
| **II**| **USER MODULE** | | | | | | **NGUYỄN TUẤN ANH & ĐOÀN VIỆT ĐỨC** |
| 6 | `GET` | `/api/users/:id` | Lấy hồ sơ công khai người dùng | UC02 | **[R]** | PostgreSQL | Nguyễn Tuấn Anh |
| 7 | `PATCH`| `/api/users/me` | Cập nhật hồ sơ bản thân | UC02 | **[U]** | PostgreSQL | Nguyễn Tuấn Anh |
| 8 | `POST` | `/api/users/:id/follow` | Theo dõi người dùng khác | UC07 | **[C]** | Postgres + Neo4j | Đoàn Việt Đức |
| 9 | `DELETE`| `/api/users/:id/follow`| Hủy theo dõi người dùng | UC07 | **[D]** | Postgres + Neo4j | Đoàn Việt Đức |
| 10 | `GET` | `/api/users/:id/followers` | Danh sách người theo dõi | UC02 | **[R]** | PostgreSQL | Đoàn Việt Đức |
| 11 | `GET` | `/api/users/:id/following` | Danh sách đang theo dõi | UC02 | **[R]** | PostgreSQL | Đoàn Việt Đức |
| **III**| **POST MODULE** | | | | | | **VŨ MINH CHÂU** |
| 12 | `POST` | `/api/posts` | Đăng bài viết + gắn hashtags | UC03 | **[C]** | Postgres + Neo4j | Vũ Minh Châu |
| 13 | `GET` | `/api/posts` | Danh sách bài viết công khai | UC03 | **[R]** | PostgreSQL | Vũ Minh Châu |
| 14 | `GET` | `/api/posts/:id` | Xem chi tiết bài viết | UC03 | **[R]** | PostgreSQL | Vũ Minh Châu |
| 15 | `PATCH`| `/api/posts/:id` | Sửa caption bài viết của mình | UC04 | **[U]** | PostgreSQL | Vũ Minh Châu |
| 16 | `DELETE`| `/api/posts/:id` | Xóa bài viết (cascade delete) | UC13 | **[D]** | Postgres + Neo4j | Vũ Minh Châu |
| 17 | `GET` | `/api/posts/:id/comments` | Lấy danh sách bình luận bài viết | UC06 | **[R]** | PostgreSQL | Vũ Minh Châu |
| 18 | `POST` | `/api/posts/:id/comments` | Thêm bình luận vào bài viết | UC06 | **[C]** | PostgreSQL | Vũ Minh Châu |
| 19 | `GET` | `/api/posts/user/:userId` | Danh sách bài viết theo user | UC03 | **[R]** | PostgreSQL | Vũ Minh Châu |
| **IV**| **INTERACTION MODULE** | | | | | | **NGUYỄN TRUNG NGUYÊN & VŨ MINH CHÂU** |
| 20 | `POST` | `/api/posts/:id/like` | Thả tim bài viết | UC05 | **[C]** | Postgres + Neo4j | Nguyễn Trung Nguyên |
| 21 | `DELETE`| `/api/posts/:id/like` | Bỏ thả tim bài viết | UC05 | **[D]** | Postgres + Neo4j | Nguyễn Trung Nguyên |
| 22 | `GET` | `/api/posts/:id/likes` | Danh sách người thả tim bài viết | UC05 | **[R]** | PostgreSQL | Nguyễn Trung Nguyên |
| 23 | `DELETE`| `/api/comments/:id` | Xóa bình luận | UC06 | **[D]** | PostgreSQL | Vũ Minh Châu |
| **V** | **FEED MODULE** | | | | | | **NGUYỄN TRUNG NGUYÊN** |
| 24 | `GET` | `/api/feed` | Bảng tin cá nhân (Home Feed) | UC08 | **[R]** | PostgreSQL | Nguyễn Trung Nguyên |
| 25 | `GET` | `/api/feed/explore` | Bảng tin khám phá thịnh hành | UC10 | **[R]** | PostgreSQL | Nguyễn Trung Nguyên |
| 26 | `GET` | `/api/hashtags/trending` | Top hashtag thịnh hành nhất | UC10 | **[R]** | PostgreSQL | Nguyễn Trung Nguyên |
| 27 | `GET` | `/api/users/suggestions` | Gợi ý bạn bè qua đồ thị bạn chung | UC09 | **[R]** | **100% Neo4j** | Nguyễn Trung Nguyên |
| **VI**| **ADMIN MODULE** | | | | | | **NGUYỄN TUẤN ANH** |
| 28 | `GET` | `/api/admin/users` | Danh sách tài khoản hệ thống | UC12 | **[R]** | PostgreSQL | Nguyễn Tuấn Anh |
| 29 | `PATCH`| `/api/admin/users/:id/status`| Khóa / Mở khóa tài khoản | UC12 | **[U]** | PostgreSQL | Nguyễn Tuấn Anh |
| 30 | `GET` | `/api/admin/posts` | Quản lý bài viết toàn hệ thống | UC12 | **[R]** | PostgreSQL | Nguyễn Tuấn Anh |
| 31 | `GET` | `/api/admin/analytics/overview` | Thống kê tổng quan Dashboard | UC11 | **[R]** | PostgreSQL | Nguyễn Tuấn Anh |

---

## 4. ĐẶC TẢ CHI TIẾT TỪNG API ENDPOINT

### 4.1. AUTH MODULE (Phụ trách: Đoàn Việt Đức)

#### 1. Đăng ký tài khoản người dùng (`POST /api/auth/register`)
- **Quyền truy cập:** Công khai (`@Public()`)
- **Request Body:**
  ```json
  {
    "email": "vietduc@instabk.vn",
    "username": "vietduc",
    "password": "Password123@",
    "full_name": "Đoàn Việt Đức"
  }
  ```
  *Ràng buộc:* `email` chuẩn RFC 5322, `username` không chứa ký tự đặc biệt, `password` tối thiểu 6 ký tự.
- **Thực thi DBMS:**
  - *PostgreSQL:* Transaction chèn `users (username, full_name)` và `accounts (email, password_hash, role='user', status='active', user_id)`.
  - *Neo4j:* `MERGE (u:User {userId: $userId}) SET u.username = $username`
- **Response Success (201 Created):**
  ```json
  {
    "statusCode": 201,
    "message": "Đăng ký tài khoản thành công",
    "content": {
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi...",
      "user": {
        "id": 1,
        "username": "vietduc",
        "email": "vietduc@instabk.vn",
        "full_name": "Đoàn Việt Đức",
        "role": "user"
      }
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: `{"statusCode": 400, "message": "Email không đúng định dạng", "content": null, "dateTime": "..."}`
  - `409 Conflict`: `{"statusCode": 409, "message": "Email hoặc Username đã tồn tại trong hệ thống", "content": null, "dateTime": "..."}`

#### 2. Đăng nhập hệ thống (`POST /api/auth/login`)
- **Quyền truy cập:** Công khai (`@Public()`)
- **Request Body:**
  ```json
  {
    "email": "vietduc@instabk.vn",
    "password": "Password123@"
  }
  ```
- **Thực thi DBMS:**
  - *PostgreSQL:* `SELECT * FROM accounts a JOIN users u ON a.user_id = u.id WHERE a.email = $email;`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Đăng nhập thành công",
    "content": {
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi...",
      "user": {
        "id": 1,
        "username": "vietduc",
        "email": "vietduc@instabk.vn",
        "full_name": "Đoàn Việt Đức",
        "role": "user"
      }
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: `{"statusCode": 401, "message": "Email hoặc mật khẩu không chính xác", "content": null, "dateTime": "..."}`
  - `403 Forbidden`: `{"statusCode": 403, "message": "Tài khoản của bạn đã bị khóa bởi Quản trị viên", "content": null, "dateTime": "..."}`

#### 3. Làm mới Access Token (`POST /api/auth/refresh`)
- **Request Body:**
  ```json
  {
    "refreshToken": "eyJhbGciOi..."
  }
  ```
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Cấp mới Access Token thành công",
    "content": {
      "accessToken": "eyJhbGciOi..."
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: `{"statusCode": 401, "message": "Refresh token không hợp lệ hoặc đã hết hạn", "content": null, "dateTime": "..."}`

#### 4. Đăng xuất (`POST /api/auth/logout`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Đăng xuất thành công",
    "content": { "success": true },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `401 Unauthorized`.

#### 5. Lấy thông tin tài khoản phiên hiện tại (`GET /api/auth/me`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy thông tin tài khoản hiện tại thành công",
    "content": {
      "id": 1,
      "username": "vietduc",
      "full_name": "Đoàn Việt Đức",
      "avatar_url": null,
      "bio": null,
      "account": {
        "id": 1,
        "email": "vietduc@instabk.vn",
        "role": "user",
        "status": "active",
        "created_at": "2026-11-01T10:00:00.000Z"
      }
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `401 Unauthorized`.

---

### 4.2. USER MODULE (Phụ trách: Nguyễn Tuấn Anh & Đoàn Việt Đức)

#### 6. Xem hồ sơ người dùng (`GET /api/users/:id`) - Phụ trách: Nguyễn Tuấn Anh
- **Quyền truy cập:** Công khai (`@Public()`)
- **Params:** `id` (số nguyên)
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy thông tin hồ sơ người dùng thành công",
    "content": {
      "id": 2,
      "username": "minhchau",
      "full_name": "Vũ Minh Châu",
      "avatar_url": "https://example.com/avatar.jpg",
      "bio": "Đam mê thiết kế CSDL",
      "postsCount": 15,
      "followersCount": 120,
      "followingCount": 45,
      "isFollowing": false
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `404 Not Found`: `{"statusCode": 404, "message": "Không tìm thấy người dùng", "content": null, "dateTime": "..."}`

#### 7. Cập nhật thông tin hồ sơ cá nhân (`PATCH /api/users/me`) - Phụ trách: Nguyễn Tuấn Anh
- **Header:** `Authorization: Bearer <accessToken>`
- **Request Body:**
  ```json
  {
    "full_name": "Đoàn Việt Đức (Updated)",
    "avatar_url": "https://example.com/new-avatar.png",
    "bio": "Backend Engineer @ HCMUT"
  }
  ```
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Cập nhật hồ sơ thành công",
    "content": {
      "id": 1,
      "username": "vietduc",
      "full_name": "Đoàn Việt Đức (Updated)",
      "avatar_url": "https://example.com/new-avatar.png",
      "bio": "Backend Engineer @ HCMUT"
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `401 Unauthorized`, `400 Bad Request`.

#### 8. Theo dõi người dùng khác (`POST /api/users/:id/follow`) - Phụ trách: Đoàn Việt Đức
- **Header:** `Authorization: Bearer <accessToken>`
- **Params:** `id` (ID người muốn follow)
- **Thực thi DBMS:**
  - *PostgreSQL:* `INSERT INTO follows (follower_id, followee_id) VALUES ($myId, $targetId);`
  - *Neo4j:* `MERGE (a:User {userId: $myId}) MERGE (b:User {userId: $targetId}) MERGE (a)-[:FOLLOWS]->(b)`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Theo dõi người dùng thành công",
    "content": { "success": true, "message": "Đã theo dõi người dùng thành công" },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Tự theo dõi chính mình (`follower_id == followee_id`).
  - `404 Not Found`: Không tìm thấy người dùng mục tiêu.
  - `409 Conflict`: Đã theo dõi người này trước đó.

#### 9. Hủy theo dõi người dùng (`DELETE /api/users/:id/follow`) - Phụ trách: Đoàn Việt Đức
- **Header:** `Authorization: Bearer <accessToken>`
- **Params:** `id`
- **Thực thi DBMS:**
  - *PostgreSQL:* `DELETE FROM follows WHERE follower_id = $myId AND followee_id = $targetId;`
  - *Neo4j:* `MATCH (a:User {userId: $myId})-[r:FOLLOWS]->(b:User {userId: $targetId}) DELETE r;`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Bỏ theo dõi người dùng thành công",
    "content": { "success": true, "message": "Đã hủy theo dõi người dùng thành công" },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `404 Not Found`: Chưa từng theo dõi người dùng này.

#### 10. Danh sách người theo dõi (Followers) (`GET /api/users/:id/followers`) - Phụ trách: Đoàn Việt Đức
- **Query Params:** `pageIndex=1&pageSize=10`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy danh sách người theo dõi thành công",
    "content": {
      "total": 1,
      "pageIndex": 1,
      "pageSize": 10,
      "items": [
        { "id": 1, "username": "vietduc", "full_name": "Đoàn Việt Đức", "avatar_url": null }
      ]
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```

#### 11. Danh sách đang theo dõi (Following) (`GET /api/users/:id/following`) - Phụ trách: Đoàn Việt Đức
- **Query Params:** `pageIndex=1&pageSize=10`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy danh sách đang theo dõi thành công",
    "content": {
      "total": 1,
      "pageIndex": 1,
      "pageSize": 10,
      "items": [
        { "id": 2, "username": "minhchau", "full_name": "Vũ Minh Châu", "avatar_url": null }
      ]
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```

---

### 4.3. POST MODULE (Phụ trách: Vũ Minh Châu)

#### 12. Tạo bài viết mới (`POST /api/posts`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Request Body:**
  ```json
  {
    "caption": "Mùa thu Hà Nội tuyệt đẹp! #travel #vietnam",
    "image_url": "https://example.com/hanoi.jpg",
    "hashtags": ["travel", "vietnam"]
  }
  ```
- **Thực thi DBMS:**
  - *PostgreSQL:* Transaction tạo `posts`, upsert `hashtags`, chèn `tagged_with`.
  - *Neo4j:* `MERGE (u:User {userId: $userId}) CREATE (p:Post {postId: $postId}) MERGE (u)-[:POSTED]->(p)` và `MERGE (h:Hashtag {name: $tag}) MERGE (p)-[:TAGGED_WITH]->(h)`.
- **Response Success (201 Created):**
  ```json
  {
    "statusCode": 201,
    "message": "Tạo bài viết thành công",
    "content": {
      "id": 101,
      "caption": "Mùa thu Hà Nội tuyệt đẹp! #travel #vietnam",
      "image_url": "https://example.com/hanoi.jpg",
      "status": "active",
      "created_at": "2026-11-01T16:00:00.000Z",
      "user": { "id": 1, "username": "vietduc", "full_name": "Đoàn Việt Đức", "avatar_url": null },
      "likesCount": 0,
      "commentsCount": 0,
      "hashtags": ["travel", "vietnam"],
      "isLiked": false
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `400 Bad Request`, `401 Unauthorized`.

#### 13. Danh sách bài viết công khai (`GET /api/posts`)
- **Quyền truy cập:** Công khai (`@Public()`)
- **Query Params:** `pageIndex=1&pageSize=10&keyword=Hà Nội`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy danh sách bài viết thành công",
    "content": {
      "total": 1,
      "pageIndex": 1,
      "pageSize": 10,
      "items": [
        {
          "id": 101,
          "caption": "Mùa thu Hà Nội tuyệt đẹp!",
          "image_url": "https://example.com/hanoi.jpg",
          "status": "active",
          "created_at": "2026-11-01T16:00:00.000Z",
          "user": { "id": 1, "username": "vietduc", "full_name": "Đoàn Việt Đức", "avatar_url": null },
          "likesCount": 12,
          "commentsCount": 3,
          "hashtags": ["travel", "vietnam"],
          "isLiked": false
        }
      ]
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```

#### 14. Chi tiết một bài viết (`GET /api/posts/:id`)
- **Response Success (200 OK):** Trả về đối tượng `PostItemDto`.
- **Error Responses:** `404 Not Found`.

#### 15. Chỉnh sửa bài viết (`PATCH /api/posts/:id`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Request Body:**
  ```json
  {
    "caption": "Caption sau khi cập nhật nội dung mới"
  }
  ```
- **Error Responses:** `403 Forbidden` (Nếu không phải tác giả bài viết), `404 Not Found`.

#### 16. Xóa bài viết (`DELETE /api/posts/:id`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Cơ chế:** Kiểm tra tác giả bài viết hoặc tài khoản `admin`. Xóa bản ghi trong `posts` (PostgreSQL tự động cascade xóa `comments`, `likes`, `tagged_with`). Đồng thời xóa node trên Neo4j (`MATCH (p:Post {postId: $postId}) DETACH DELETE p`).
- **Response Success (200 OK):** `{"statusCode": 200, "message": "Xóa bài viết thành công", "content": {"success": true}, "dateTime": "..."}`
- **Error Responses:** `403 Forbidden`, `404 Not Found`.

#### 17. Danh sách bình luận của bài viết (`GET /api/posts/:id/comments`)
- **Query Params:** `pageIndex=1&pageSize=10`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy danh sách bình luận thành công",
    "content": {
      "total": 1,
      "pageIndex": 1,
      "pageSize": 10,
      "items": [
        {
          "id": 1,
          "content": "Ảnh đẹp lắm bạn ơi!",
          "created_at": "2026-11-01T16:05:00.000Z",
          "user": { "id": 2, "username": "minhchau", "full_name": "Vũ Minh Châu", "avatar_url": null }
        }
      ]
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```

#### 18. Thêm bình luận vào bài viết (`POST /api/posts/:id/comments`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Request Body:**
  ```json
  {
    "content": "Ảnh chụp ở góc nào vậy bạn?"
  }
  ```
- **Response Success (201 Created):** Trả về bản ghi bình luận mới tạo kèm thông tin user.
- **Error Responses:** `400 Bad Request` (Nội dung trống), `404 Not Found` (Bài viết không tồn tại).

#### 19. Danh sách bài viết của một người dùng (`GET /api/posts/user/:userId`)
- **Query Params:** `pageIndex=1&pageSize=10`
- **Response Success (200 OK):** Danh sách bài viết của `userId` được chỉ định.

---

### 4.4. INTERACTION MODULE (Phụ trách: Nguyễn Trung Nguyên & Vũ Minh Châu)

#### 20. Thả tim bài viết (`POST /api/posts/:id/like`) - Phụ trách: Nguyễn Trung Nguyên
- **Header:** `Authorization: Bearer <accessToken>`
- **Thực thi DBMS:**
  - *PostgreSQL:* `INSERT INTO likes (user_id, post_id) VALUES ($myId, $postId);`
  - *Neo4j:* `MERGE (u:User {userId: $myId}) MERGE (p:Post {postId: $postId}) MERGE (u)-[:LIKES]->(p)`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Đã thích bài viết thành công",
    "content": { "success": true, "message": "Đã thích bài viết thành công" },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `404 Not Found`: Không tìm thấy bài viết.
  - `409 Conflict`: Đã like bài viết này trước đó.

#### 21. Bỏ thả tim bài viết (`DELETE /api/posts/:id/like`) - Phụ trách: Nguyễn Trung Nguyên
- **Header:** `Authorization: Bearer <accessToken>`
- **Thực thi DBMS:**
  - *PostgreSQL:* `DELETE FROM likes WHERE user_id = $myId AND post_id = $postId;`
  - *Neo4j:* `MATCH (u:User {userId: $myId})-[r:LIKES]->(p:Post {postId: $postId}) DELETE r;`
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Đã bỏ thích bài viết thành công",
    "content": { "success": true, "message": "Đã bỏ thích bài viết thành công" },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `404 Not Found` (Chưa like bài viết này).

#### 22. Danh sách người đã thả tim (`GET /api/posts/:id/likes`) - Phụ trách: Nguyễn Trung Nguyên
- **Query Params:** `pageIndex=1&pageSize=10`
- **Response Success (200 OK):** Trả về danh sách thông tin người dùng đã thả tim bài viết.

#### 23. Xóa bình luận (`DELETE /api/comments/:id`) - Phụ trách: Vũ Minh Châu
- **Header:** `Authorization: Bearer <accessToken>`
- **Quyền hạn:** Chủ bình luận, chủ bài viết, hoặc tài khoản `admin`.
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Đã xóa bình luận thành công",
    "content": { "success": true, "message": "Đã xóa bình luận thành công" },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `403 Forbidden`, `404 Not Found`.

---

### 4.5. FEED MODULE (Phụ trách: Nguyễn Trung Nguyên)

#### 24. Bảng tin cá nhân Home Feed (`GET /api/feed`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Query Params:** `pageIndex=1&pageSize=10`
- **Thực thi DBMS (PostgreSQL Multi-table JOIN):**
  ```sql
  SELECT p.*, u.username, u.full_name, u.avatar_url,
         COUNT(DISTINCT l.user_id) AS likes_count,
         COUNT(DISTINCT c.id) AS comments_count
  FROM posts p
  JOIN users u ON p.user_id = u.id
  JOIN follows f ON f.followee_id = p.user_id
  LEFT JOIN likes l ON l.post_id = p.id
  LEFT JOIN comments c ON c.post_id = p.id
  WHERE (f.follower_id = $myUserId OR p.user_id = $myUserId)
    AND p.status = 'active'
  GROUP BY p.id, u.id
  ORDER BY p.created_at DESC
  LIMIT $pageSize OFFSET $skip;
  ```
- **Response Success (200 OK):** Trả về danh sách bài viết trên timeline của người dùng.

#### 25. Bảng tin khám phá thịnh hành (`GET /api/feed/explore`)
- **Quyền truy cập:** Công khai (`@Public()`)
- **Query Params:** `pageIndex=1&pageSize=10`
- **Thực thi DBMS:** Sắp xếp theo số lượng likes và thời gian đăng mới nhất.
- **Response Success (200 OK):** Danh sách bài viết explore được nhiều người tương tác nhất.

#### 26. Top Hashtag thịnh hành (`GET /api/hashtags/trending`)
- **Quyền truy cập:** Công khai (`@Public()`)
- **Query Params:** `limit=10`
- **Thực thi DBMS (PostgreSQL Aggregation GROUP BY & COUNT):**
  ```sql
  SELECT h.id, h.tag_name, COUNT(tw.post_id) AS posts_count
  FROM hashtags h
  JOIN tagged_with tw ON h.id = tw.hashtag_id
  GROUP BY h.id, h.tag_name
  ORDER BY posts_count DESC
  LIMIT $limit;
  ```
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy danh sách hashtag thịnh hành thành công",
    "content": [
      { "id": 1, "tag_name": "travel", "postsCount": 142 },
      { "id": 2, "tag_name": "vietnam", "postsCount": 98 }
    ],
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```

#### 27. Gợi ý bạn bè qua đồ thị bạn chung (`GET /api/users/suggestions`)
- **Header:** `Authorization: Bearer <accessToken>`
- **Query Params:** `limit=5`
- **Thực thi DBMS (100% Neo4j Bolt Cypher Friend-of-Friends):**
  ```cypher
  MATCH (u:User {userId: $userId})-[:FOLLOWS]->(friend:User)-[:FOLLOWS]->(fof:User)
  WHERE fof.userId <> $userId AND NOT (u)-[:FOLLOWS]->(fof)
  RETURN fof.userId AS suggestedUserId, fof.username AS username, COUNT(friend) AS mutualCount
  ORDER BY mutualCount DESC
  LIMIT $limit
  ```
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy danh sách gợi ý kết bạn thành công",
    "content": [
      {
        "userId": 3,
        "username": "trungnguyen",
        "full_name": "Nguyễn Trung Nguyên",
        "avatar_url": null,
        "mutualFollowersCount": 4
      }
    ],
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```

---

### 4.6. ADMIN MODULE (Phụ trách: Nguyễn Tuấn Anh)

#### 28. Quản lý danh sách tài khoản toàn hệ thống (`GET /api/admin/users`)
- **Quyền hạn:** `@Roles('admin')`
- **Query Params:** `pageIndex=1&pageSize=10&keyword=vietduc`
- **Response Success (200 OK):** Danh sách tất cả tài khoản người dùng kèm `role`, `status`, `email`.
- **Error Responses:** `403 Forbidden` (Nếu không có quyền Admin).

#### 29. Khóa / Kích hoạt lại tài khoản người dùng (`PATCH /api/admin/users/:id/status`)
- **Quyền hạn:** `@Roles('admin')`
- **Params:** `id` (Account ID)
- **Request Body:**
  ```json
  {
    "status": "banned"
  }
  ```
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Cập nhật trạng thái tài khoản thành công",
    "content": {
      "id": 1,
      "email": "user@instabk.vn",
      "status": "banned",
      "message": "Đã cập nhật trạng thái tài khoản thành banned"
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `403 Forbidden`, `404 Not Found`.

#### 30. Quản trị danh sách bài viết toàn hệ thống (`GET /api/admin/posts`)
- **Quyền hạn:** `@Roles('admin')`
- **Query Params:** `pageIndex=1&pageSize=10&keyword=vi_pham`
- **Response Success (200 OK):** Danh sách toàn bộ bài viết (kể cả bài viết đã bị ẩn/banned).

#### 31. Thống kê tổng quan hệ thống Dashboard (`GET /api/admin/analytics/overview`)
- **Quyền hạn:** `@Roles('admin')`
- **Thực thi DBMS (PostgreSQL Aggregation Metrics):**
  Tính toán `COUNT(*)` từ các bảng `accounts`, `posts`, `comments`, `likes`.
- **Response Success (200 OK):**
  ```json
  {
    "statusCode": 200,
    "message": "Lấy dữ liệu thống kê tổng quan thành công",
    "content": {
      "totalUsers": 1500,
      "totalActiveUsers": 1490,
      "totalBannedUsers": 10,
      "totalPosts": 6200,
      "totalComments": 24500,
      "totalLikes": 128000
    },
    "dateTime": "2026-11-01T16:00:00.000Z"
  }
  ```
- **Error Responses:** `403 Forbidden`.

---

## 5. MA TRẬN ÁNH XẠ 8 LOẠI TRUY VẤN SQL BẮT BUỘC ĐỀ TÀI

| STT | Loại truy vấn bắt buộc | API Endpoint minh họa thực tế | Câu lệnh & Tương tác CSDL |
| :---: | :--- | :--- | :--- |
| **a** | **Insert** | `POST /api/auth/register`<br>`POST /api/posts`<br>`POST /api/posts/:id/comments` | `INSERT INTO users`, `accounts`, `posts`, `comments`, `likes`, `follows`, `hashtags`, `tagged_with` |
| **b** | **Delete** | `DELETE /api/posts/:id`<br>`DELETE /api/comments/:id`<br>`DELETE /api/posts/:id/like`<br>`DELETE /api/users/:id/follow` | `DELETE FROM posts` (Cascade delete comments/likes/tagged_with), `DELETE FROM follows`, `DELETE FROM likes` |
| **c** | **Update** | `PATCH /api/users/me`<br>`PATCH /api/posts/:id`<br>`PATCH /api/admin/users/:id/status` | `UPDATE users SET full_name = ...`, `UPDATE posts SET caption = ...`, `UPDATE accounts SET status = ...` |
| **d** | **Query with a single condition** | `POST /api/auth/login`<br>`GET /api/users/:id` | `WHERE email = $email`<br>`WHERE id = $id` |
| **e** | **Query with a composite condition** | `GET /api/feed`<br>`GET /api/admin/users?keyword=...` | `WHERE (f.follower_id = $uid OR p.user_id = $uid) AND p.status = 'active'` |
| **f** | **Query with a join** | `GET /api/feed`<br>`GET /api/posts/:id/comments`<br>`GET /api/admin/users` | `JOIN posts p JOIN follows f JOIN users u`<br>`JOIN comments c JOIN users u` |
| **g** | **Query with a subquery** | `GET /api/feed/explore` | `SELECT ... WHERE p.id IN (SELECT post_id FROM likes GROUP BY post_id ORDER BY COUNT(*) DESC)` |
| **h** | **Query with aggregate functions** | `GET /api/hashtags/trending`<br>`GET /api/admin/analytics/overview` | `COUNT(*)`, `GROUP BY`, `ORDER BY posts_count DESC`, `SUM`, `COUNT(DISTINCT ...)` |
| **+** | **Graph Traversal (NoSQL Neo4j)** | `GET /api/users/suggestions` | Cypher: `MATCH (u:User)-[:FOLLOWS]->(friend)-[:FOLLOWS]->(fof) WHERE NOT (u)-[:FOLLOWS]->(fof)` |
