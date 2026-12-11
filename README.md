# DẤU CHÂN DI SẢN — FPT School Huế (AI Educamp 2027)

Nền tảng game giáo dục địa phương kết hợp hệ thống quản lý học tập (LMS) dành cho học sinh THCS (Lớp 6, 7, 8) và giáo viên tại Huế.

## Kiến trúc hiện tại
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Zustand, Canvas 2D / Three.js.
- **Backend**: Express 4 (`server.ts`, `server/app.ts`) tích hợp Vite middleware ở môi trường development và phục vụ bản build tĩnh `dist/` ở môi trường production.
- **Database**: SQLite tích hợp sẵn trong Node.js (`node:sqlite`, tự động khởi tạo schema và 13 lớp chính thức FPT School Huế `6A1..6A6`, `7A1..7A5`, `8A1..8A2` khi khởi chạy lần đầu).
- **Tài nguyên hình ảnh**: Lưu tại `src/dauchandisan/` (7 thư mục chính thức `00 ban do/` .. `08 trang phuc phu kien/`), được `server.ts` phục vụ trực tiếp tại `/dauchandisan` và `vite.config.ts` sao chép sang `dist/dauchandisan` khi build.

## Yêu cầu môi trường
- **Project root**: `.` (thư mục gốc repository)
- **Node.js**: `>= 22.13.0` (bắt buộc để sử dụng module `node:sqlite` tích hợp sẵn)
- **Package manager**: `npm` (sử dụng `package-lock.json`)
- **Build output**: `dist/`

## Cài đặt & Khởi chạy

### 1. Tạo tệp biến môi trường
Sao chép mẫu cấu hình an toàn:
```bash
cp .env.example .env
```
Các biến quan trọng (xem chi tiết trong `.env.example`):
- `PORT=3000`
- `HOST=0.0.0.0`
- `DATABASE_PATH=./data/dau-chan-di-san.sqlite`
- `APP_BASE_URL=http://localhost:3000`

### 2. Cài đặt dependency
```bash
npm install
```

### 3. Chạy môi trường phát triển (Frontend + Backend + SQLite)
```bash
npm run dev
```
Truy cập `http://localhost:3000`.

### 4. Kiểm tra TypeScript & Build Production
```bash
npm run lint
npm run build
```

### 5. Khởi chạy Production (Express + `dist/` + SQLite)
```bash
NODE_ENV=production npm run start
```

## Lưu ý khi import sang nền tảng khác
- **Google Antigravity / VS Code / Windows / Linux (Node.js >= 22.13.0)**: Hỗ trợ đầy đủ cả frontend, Express API và SQLite cục bộ.
- **Hosting tĩnh thuần túy (GitHub Pages, Cloudflare Pages, Netlify/Vercel static-only)**: **Không hỗ trợ trực tiếp** backend Express + SQLite; cần triển khai backend trên môi trường Node.js có ổ đĩa bền vững (Render, Railway, Fly.io, VPS/Docker).
- **Dung lượng repository**: Kho chứa hiện có ~385 MB tài nguyên gốc (bao gồm ảnh tư liệu di sản tại `src/dauchandisan/` và video tham chiếu tại `public/assets/aistudio/`). Một số nền tảng import có giới hạn dung lượng (100–250 MB) cần tăng giới hạn hoặc tách tệp video lớn sang CDN/Object Storage sau khi người dùng phê duyệt.
- **Cơ sở dữ liệu**: Không commit thư mục `data/` hoặc tệp `.sqlite` lên Git (đã cấu hình trong `.gitignore`). Khi triển khai mới, SQLite tự động tạo file mới theo `DATABASE_PATH`.
