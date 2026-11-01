# KẾ HOẠCH PHÂN CHIA CÔNG VIỆC BACKEND & BÁO CÁO SQL (instaBK)

---

## 1. NGUYÊN TẮC LÀM VIỆC NHÓM & QUY TRÌNH GIT BRANCHING

Để đảm bảo mã nguồn không bị xung đột (conflict) và tiến độ được kiểm soát chặt chẽ, toàn bộ thành viên bắt buộc tuân thủ quy trình sau:

### 1.1. Quy định chia nhánh (Git Branching Strategy)
- **Tuyệt đối KHÔNG commit/push trực tiếp vào nhánh `main`**.
- Mỗi thành viên khi code phải tạo một nhánh riêng (feature branch) tách ra từ nhánh `main` mới nhất:
  - **Đoàn Việt Đức:** `feature/auth-socialgraph`
  - **Vũ Minh Châu:** `feature/post-comments`
  - **Nguyễn Tuấn Anh:** `feature/user-admin`
  - **Nguyễn Trung Nguyên:** `feature/feed-likes`
- Lệnh tạo và chuyển sang nhánh mới:
  ```bash
  git checkout main
  git pull origin main
  git checkout -b <tên-nhánh-của-bạn>
  ```

### 1.2. Quy tắc Commit và Pull Request (PR)
- Viết commit message rõ ràng theo chuẩn Conventional Commits:
  - `feat(post): hiện thực logic tạo bài viết createPost`
  - `feat(user): truy vấn danh sách followers trong PostgreSQL`
  - `fix(feed): tối ưu câu lệnh JOIN cho home feed`
- Sau khi hoàn thành và kiểm thử cục bộ (`npm run build` và test API trên Swagger `http://localhost:3000/api-docs` thành công), push nhánh lên remote repository:
  ```bash
  git push -u origin <tên-nhánh-của-bạn>
  ```
- Tạo **Pull Request (PR)** vào nhánh `main`. Nhóm trưởng (**Đoàn Việt Đức**) sẽ review code, kiểm tra xem có vi phạm cấu trúc chung không trước khi merge vào `main`.

### 1.3. Quy tắc bảo vệ cấu trúc hệ thống (Architecture Invariants)
- **GIỮ NGUYÊN:** Không chỉnh sửa cấu trúc route trong Controllers, DTOs (`create-*.dto.ts`, `update-*.dto.ts`), Response Interceptors, và Decorators đã được chuẩn hóa.
- **VỊ TRÍ LÀM VIỆC:** Từng thành viên chỉ hiện thực logic nghiệp vụ và câu lệnh truy vấn bên trong file `*.service.ts` tương ứng với khung hàm đã có sẵn `// TODO: [Tên thành viên]`.
- Sử dụng **Prisma Client** (`this.prisma.<entity>...`) để thao tác CSDL PostgreSQL hoặc `this.prisma.$queryRaw` khi cần câu SQL nâng cao.

---

## 2. PHÂN CHIA CHI TIẾT 31 API ENDPOINTS

Hệ thống gồm tổng cộng 31 API endpoints, được phân bổ đồng đều cho 4 thành viên Backend theo tỷ lệ **8 - 8 - 8 - 7**:

*Ghi chú: Thành viên **Trần Lê Minh** (MSSV: 2312093) không phụ trách lập trình backend (0 API).*

```
┌────────────────────────────────────────────────────────────────────────┐
│                   PHÂN BỔ 31 BACKEND API ENDPOINTS                     │
├────────────────────────┬──────────────┬───────────────┬────────────────┤
│ Thành viên             │ MSSV         │ Số lượng API  │ Tỷ lệ đảm nhận │
├────────────────────────┼──────────────┼───────────────┼────────────────┤
│ 1. Đoàn Việt Đức (Lead)│ 2310768      │ 8 APIs        │ 25.8%          │
│ 2. Vũ Minh Châu        │ 2310339      │ 8 APIs        │ 25.8%          │
│ 3. Nguyễn Tuấn Anh     │ 2210112      │ 8 APIs        │ 25.8%          │
│ 4. Nguyễn Trung Nguyên │ 2011710      │ 7 APIs        │ 22.6%          │
└────────────────────────┴──────────────┴───────────────┴────────────────┘
```

---

### 2.1. ĐOÀN VIỆT ĐỨC (Backend Lead) — 8 APIs

*Trách nhiệm điều phối:* Khởi tạo dự án Docker compose, PostgreSQL, Neo4j Bolt Driver, Prisma ORM, cấu hình JWT Strategy, chuẩn hóa Envelope phản hồi và rà soát Pull Requests.

| STT API | Method | Endpoint | Chức năng nghiệp vụ | CSDL thao tác | File cần hiện thực |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **1** | `POST` | `/api/auth/register` | Đăng ký tài khoản người dùng mới | PostgreSQL + Neo4j | `src/auth/auth.service.ts` |
| **2** | `POST` | `/api/auth/login` | Đăng nhập hệ thống & cấp JWT | PostgreSQL | `src/auth/auth.service.ts` |
| **3** | `POST` | `/api/auth/refresh` | Cấp mới Access Token bằng Refresh Token | JWT Verify | `src/auth/auth.service.ts` |
| **4** | `POST` | `/api/auth/logout` | Đăng xuất khỏi hệ thống | Cache / Blacklist | `src/auth/auth.service.ts` |
| **5** | `GET` | `/api/auth/me` | Lấy thông tin tài khoản phiên hiện tại | PostgreSQL | `src/auth/auth.service.ts` |
| **10** | `POST` | `/api/users/:id/follow` | Theo dõi người dùng khác | PostgreSQL + Neo4j | `src/user/user.service.ts` |
| **11** | `DELETE`| `/api/users/:id/follow` | Hủy theo dõi người dùng | PostgreSQL + Neo4j | `src/user/user.service.ts` |
| **12** | `GET` | `/api/users/suggestions` | Gợi ý kết bạn đồ thị Friend-of-Friends | **Neo4j Cypher** | `src/user/user.service.ts` |

---

### 2.2. VŨ MINH CHÂU — 8 APIs

*Phạm vi công việc:* Quản trị toàn diện vòng đời bài viết (Posts) và bình luận (Comments), quản lý liên kết thẻ Hashtag, xử lý xóa cascade dữ liệu bài viết.

| STT API | Method | Endpoint | Chức năng nghiệp vụ | CSDL thao tác | File cần hiện thực |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **13** | `POST` | `/api/posts` | Đăng bài viết mới kèm ảnh & hashtags | PostgreSQL + Neo4j | `src/post/post.service.ts` |
| **14** | `GET` | `/api/posts` | Danh sách bài viết công khai (phân trang, search) | PostgreSQL | `src/post/post.service.ts` |
| **15** | `GET` | `/api/posts/:id` | Xem chi tiết bài viết theo ID | PostgreSQL | `src/post/post.service.ts` |
| **16** | `PATCH` | `/api/posts/:id` | Sửa caption bài viết của chính mình | PostgreSQL | `src/post/post.service.ts` |
| **17** | `DELETE`| `/api/posts/:id` | Xóa bài viết (cascade xóa comments, likes) | PostgreSQL + Neo4j | `src/post/post.service.ts` |
| **18** | `GET` | `/api/posts/:id/comments` | Lấy danh sách bình luận của bài viết | PostgreSQL | `src/post/post.service.ts` |
| **19** | `POST` | `/api/posts/:id/comments` | Thêm bình luận mới vào bài viết | PostgreSQL | `src/post/post.service.ts` |
| **20** | `DELETE`| `/api/comments/:id` | Xóa bình luận bài viết | PostgreSQL | `src/post/post.service.ts` |

---

### 2.3. NGUYỄN TUẤN ANH — 8 APIs

*Phạm vi công việc:* Quản lý hồ sơ cá nhân và mạng lưới người theo dõi (Profile & Follows); Quản trị hệ thống (Admin Module) bao gồm kiểm duyệt tài khoản, bài viết và tổng hợp số liệu Dashboard.

| STT API | Method | Endpoint | Chức năng nghiệp vụ | CSDL thao tác | File cần hiện thực |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **6** | `GET` | `/api/users/:id` | Lấy hồ sơ công khai của người dùng | PostgreSQL | `src/user/user.service.ts` |
| **7** | `PATCH` | `/api/users/me` | Cập nhật hồ sơ bản thân (tên, avatar, bio) | PostgreSQL | `src/user/user.service.ts` |
| **8** | `GET` | `/api/users/:id/followers` | Lấy danh sách người theo dõi (Followers) | PostgreSQL | `src/user/user.service.ts` |
| **9** | `GET` | `/api/users/:id/following` | Lấy danh sách đang theo dõi (Following) | PostgreSQL | `src/user/user.service.ts` |
| **28** | `GET` | `/api/admin/users` | Danh sách tài khoản hệ thống (kèm lọc status) | PostgreSQL | `src/admin/admin.service.ts` |
| **29** | `PATCH` | `/api/admin/users/:id/status` | Khóa / Mở khóa tài khoản người dùng | PostgreSQL | `src/admin/admin.service.ts` |
| **30** | `GET` | `/api/admin/posts` | Quản trị danh sách bài viết toàn hệ thống | PostgreSQL | `src/admin/admin.service.ts` |
| **31** | `GET` | `/api/admin/analytics/overview`| Thống kê tổng quan hệ thống Dashboard | PostgreSQL | `src/admin/admin.service.ts` |

---

### 2.4. NGUYỄN TRUNG NGUYÊN — 7 APIs

*Phạm vi công việc:* Tương tác bài viết (Thả tim / Bỏ like); Xây dựng thuật toán bảng tin Timeline Home Feed (kết nối nhiều bảng), bảng tin khám phá thịnh hành Explore và gợi ý bạn bè trên Feed.

| STT API | Method | Endpoint | Chức năng nghiệp vụ | CSDL thao tác | File cần hiện thực |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **21** | `POST` | `/api/posts/:id/like` | Thả tim bài viết | PostgreSQL + Neo4j | `src/interaction/interaction.service.ts` |
| **22** | `DELETE`| `/api/posts/:id/like` | Bỏ thả tim bài viết | PostgreSQL + Neo4j | `src/interaction/interaction.service.ts` |
| **23** | `GET` | `/api/posts/:id/likes` | Danh sách người đã thả tim bài viết | PostgreSQL | `src/interaction/interaction.service.ts` |
| **24** | `GET` | `/api/feed` | Dòng thời gian cá nhân (Home Feed) | PostgreSQL | `src/feed/feed.service.ts` |
| **25** | `GET` | `/api/feed/explore` | Bảng tin khám phá bài viết thịnh hành | PostgreSQL | `src/feed/feed.service.ts` |
| **26** | `GET` | `/api/hashtags/trending`| Top Hashtag thịnh hành | PostgreSQL | `src/feed/feed.service.ts` |
| **27** | `GET` | `/api/feed/suggestions` | Gợi ý bạn bè hiển thị trên Feed | **Neo4j Cypher** | `src/feed/feed.service.ts` |

---

## 3. PHÂN CÔNG BÁO CÁO: HIỆN THỰC 8 LOẠI TRUY VẤN SQL BẮT BUỘC

> [!IMPORTANT]
> **Yêu cầu của Giảng viên môn học:** Trong tài liệu báo cáo LaTeX (`docs/main.tex`), nhóm bắt buộc phải trình bày mục **"Hiện thực 8 loại truy vấn SQL"**.  
> Mặc dù backend sử dụng Prisma ORM để thao tác CSDL, **3 thành viên (Châu, Tuấn Anh, Nguyên)** phải trích xuất và viết câu lệnh SQL thuần tương ứng với API mình phụ trách để đưa vào báo cáo.

Tổng số 8 loại truy vấn được phân chia cụ thể cho 3 thành viên như sau:

| STT | Thành viên phụ trách | Số lượng | Các loại truy vấn SQL phân công | API Endpoint căn cứ để viết SQL |
| :---: | :--- | :---: | :--- | :--- |
| 1 | **Vũ Minh Châu** | **3 loại** | **a.** Insert (Chèn)<br>**b.** Delete (Xóa)<br>**c.** Update (Cập nhật) | `POST /api/posts`<br>`DELETE /api/posts/:id`<br>`PATCH /api/posts/:id` |
| 2 | **Nguyễn Tuấn Anh** | **3 loại** | **d.** Single Condition (Đơn điều kiện)<br>**e.** Composite Condition (Đa điều kiện)<br>**h.** Aggregate Functions (Hàm tổng hợp) | `GET /api/users/:id`<br>`GET /api/admin/users`<br>`GET /api/admin/analytics/overview` |
| 3 | **Nguyễn Trung Nguyên**| **2 loại** | **f.** Join (Kết nối nhiều bảng)<br>**g.** Subquery (Truy vấn con lồng nhau) | `GET /api/feed`<br>`GET /api/feed/explore` |

---

### Chi tiết chỉ định từng câu SQL cần viết vào Báo cáo:

#### 1. Vũ Minh Châu (Phụ trách 3 loại: Insert, Delete, Update)
1. **Loại a — Insert:** Căn cứ API `POST /api/posts`:

2. **Loại b — Delete:** Căn cứ API `DELETE /api/posts/:id`:

3. **Loại c — Update:** Căn cứ API `PATCH /api/posts/:id`:

#### 2. Nguyễn Tuấn Anh (Phụ trách 3 loại: Single Condition, Composite Condition, Aggregate)
4. **Loại d — Query with a single condition:** Căn cứ API `GET /api/users/:id`:

5. **Loại e — Query with a composite condition:** Căn cứ API `GET /api/admin/users`:

6. **Loại h — Query with aggregate functions:** Căn cứ API `GET /api/admin/analytics/overview`:


#### 3. Nguyễn Trung Nguyên (Phụ trách 2 loại: Join, Subquery)
7. **Loại f — Query with a join:** Căn cứ API `GET /api/feed` (Home Feed):

8. **Loại g — Query with a subquery:** Căn cứ API `GET /api/feed/explore`:

**Sau đó các thành viên cần tự mình viết latex trình bày vào báo cáo**

---

## 4. HƯỚNG DẪN CÁC THÀNH VIÊN BẮT ĐẦU CODE & KIỂM THỬ

Toàn bộ hệ thống cơ sở dữ liệu (PostgreSQL, Neo4j, Mock data) và bộ khung Backend (Routes, DTOs, Swagger, JWT) đã được cấu hình sẵn 100%. Các thành viên khi pull code về có thể lựa chọn 1 trong 2 cách sau:

### Cách 1: Quy trình chuẩn cho Developer (KHUYÊN DÙNG — Có Hot Reload & IDE Autocomplete)
*Cách này giúp bạn code trong VS Code, mỗi khi nhấn `Ctrl + S` lưu file là server tự cập nhật trong 1 giây mà không phải chờ build Docker.*

1. **Bước 1: Khởi động 2 Database có sẵn dữ liệu bằng Docker:**
   Tại thư mục gốc dự án:
   ```bash
   docker compose up -d postgres neo4j init-neo4j
   ```
   *(PostgreSQL và Neo4j sẽ tự động tạo bảng và nạp sẵn toàn bộ dữ liệu mẫu).*

2. **Bước 2: Cài đặt thư viện và chạy Backend ở chế độ Dev:**
   Vào thư mục `backend`:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npx prisma generate
   npm run start:dev
   ```

3. **Bước 3: Bắt đầu viết code:**
   - Mở file `*.service.ts` được phân công trong [tasks.md](file:///home/kent/code/dbms-assignment/tasks.md).
   - Tìm các khối `// TODO: [Tên của bạn]`.
   - Sử dụng `this.prisma.<tên_bảng>...` (VS Code sẽ tự động gợi ý các hàm Prisma cực nhanh).
   - Mở trình duyệt vào **`http://localhost:3000/api-docs`** để test trực tiếp trên Swagger.

---

### Cách 2: Chạy 100% bằng Docker Compose
Nếu máy bạn không muốn cài Node.js mà chỉ muốn chạy hoàn toàn bằng Docker:
1. Tại thư mục gốc:
   ```bash
   docker compose up -d
   ```
2. Mở Swagger tại: `http://localhost:3000/api-docs`
3. *Lưu ý:* Mỗi lần sửa code trong file service trên máy host, bạn cần chạy lệnh sau để Docker đóng gói lại code mới:
   ```bash
   docker compose up -d --build app
   ```

---

### Địa chỉ các công cụ hỗ trợ kiểm thử:
- **Swagger Documentation:** `http://localhost:3000/api-docs` (giao diện test 31 API).
- **Neo4j Graph Browser:** `http://localhost:7474` (Tài khoản: `neo4j` / `password123`).
- **PostgreSQL Database:** `localhost:5432` (Database: `instabk`, User: `postgres`, Password: `password123`).

### Biên dịch Báo cáo LaTeX:
Khi biên dịch tài liệu LaTeX (`main.tex`), luôn thực thi lệnh với thư mục đầu ra là `build/`:
```bash
cd docs
latexmk -synctex=1 -interaction=nonstopmode -file-line-error -pdf -outdir=build main.tex
```
File PDF xuất ra tại `docs/build/main.pdf`.

