# instaBK — Mạng Xã Hội Chia Sẻ Hình Ảnh (DBMS Assignment)

Dự án Bài tập lớn môn **Hệ Quản trị Cơ sở Dữ liệu (DBMS)** — Học kỳ 261 — Trường Đại học Bách Khoa, ĐHQG-HCM (HCMUT).

* **Lớp:** L01 — **Nhóm:** 6
* **Kiến trúc:** 3-Tier Polyglot Persistence Architecture:
  * **Frontend:** React SPA *(chuẩn bị tích hợp)*
  * **Backend:** NestJS 11 TypeScript (REST API)
  * **Relational Database:** PostgreSQL 18 (Prisma ORM)
  * **Graph Database:** Neo4j 5.26 LTS (Bolt Driver)

---

## CẤU TRÚC THƯ MỤC
* **`docker-compose.yml`:** Quản lý toàn bộ hệ sinh thái container (PostgreSQL, Neo4j, Backend App, Init Seeder).
* **`schema.sql`:** DDL khởi tạo PostgreSQL (8 bảng, types, constraints, foreign keys) và Dữ liệu mẫu (Mock data).
* **`neo4j-init.cypher`:** Script Cypher khởi tạo các ràng buộc duy nhất và đồ thị mẫu trên Neo4j.
* **`backend/`:** Toàn bộ mã nguồn Backend NestJS, Prisma 7, Neo4j Driver, và 6 module nghiệp vụ (31 API endpoints).
* **`API_SPECIFICATION.md`:** Đặc tả chi tiết toàn bộ 31 API Endpoints (chuẩn Response Envelope & Error), phân chia 4 thành viên.
* **`docs/`:** Báo cáo kỹ thuật của nhóm biên dịch bằng LaTeX (`docs/main.tex`).

---

## HƯỚNG DẪN KHỞI CHẠY (CHỈ VỚI 1 LỆNH)

Tại thư mục gốc của dự án (`/home/kent/code/dbms-assignment`), thực thi:

```bash
# Khởi chạy toàn bộ hệ thống (PostgreSQL + Neo4j + Tự động nạp Mock Data + Backend App)
docker compose up -d
```

### Các Cổng Dịch Vụ & Giao Diện Quản Trị:
* **Swagger API UI (Trực quan hóa và Test API):** 👉 **`http://localhost:3000/api-docs`**
* **Neo4j Browser (Trực quan hóa Đồ thị mạng xã hội):** 👉 **`http://localhost:7474`** *(User: `neo4j` / Password: `password123`)*
* **PostgreSQL:** `localhost:5432` *(Database: `instabk`, User: `postgres`, Password: `postgres`)*

---

## DANH SÁCH TÀI KHOẢN MẪU (MOCK ACCOUNTS)

Tất cả các tài khoản mẫu dưới đây đều dùng chung mật khẩu: **`Password123@`**

| Email | Username | Họ và tên | Vai trò (Role) | Chức vụ |
| :--- | :--- | :--- | :---: | :--- |
| `vietduc@instabk.vn` | `vietduc` | Đoàn Việt Đức | `user` | Nhóm trưởng / Backend Lead |
| `minhchau@instabk.vn` | `minhchau` | Vũ Minh Châu | `user` | Backend Developer (Post Module) |
| `trungnguyen@instabk.vn`| `trungnguyen` | Nguyễn Trung Nguyên | `user` | Backend Developer (Feed & Like) |
| `tuananh@instabk.vn` | `tuananh` | Nguyễn Tuấn Anh | `user` | Backend Developer (User & Admin) |
| `admin@instabk.vn` | `admin` | Quản trị viên Hệ thống | `admin` | Admin tối cao hệ thống |
| `leminh@instabk.vn` | `leminh` | Trần Lê Minh | `user` | Thành viên nhóm 6 |

---

## QUY TRÌNH INTROSPECTION CSDL VÀO PRISMA (TỰ ĐỘNG HÓA)

Khi có thay đổi trong `schema.sql`:
1. Nạp `schema.sql` vào PostgreSQL:
   ```bash
   docker exec -i instabk_postgres psql -U postgres -d instabk < schema.sql
   ```
2. Để Prisma tự động phân tích và sinh mã `prisma/schema.prisma` từ PostgreSQL (không cần viết tay):
   ```bash
   cd backend
   npx prisma db pull
   npx prisma generate
   ```
