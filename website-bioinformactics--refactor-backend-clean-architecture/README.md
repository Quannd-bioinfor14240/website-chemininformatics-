# Vietnamese Ginseng AI Database (VGN)

Hệ thống hỗ trợ tra cứu hợp chất tự nhiên, dự đoán dược động học/độc tính (ADMET), và phân tích mạng dược lý (Network Pharmacology) dành cho Sâm Ngọc Linh (*Panax vietnamensis*) và các loài sâm liên quan.

---

## 1. Kiến Trúc Dự Án (Architecture)

Hệ thống được thiết kế theo kiến trúc 3 phân hệ chính:

```mermaid
graph TD
    A[Frontend: React + Vite] <-->|HTTP API| B[Backend: Node.js + Express]
    B <-->|Proxy REST| C[R Microservice: Plumber]
    B <-->|API PUG REST| D[PubChem / External APIs]
```

* **Frontend (React + Vite)**: Hiển thị giao diện người dùng, cấu trúc phân tử 2D (SVG do backend dựng bằng RDKit), mô phỏng 3D phân tử (qua 3Dmol.js) và biểu đồ mạng tương tác protein (Cytoscape.js).
* **Backend (Node.js + Express)**: Trung tâm điều phối dữ liệu, tích hợp các API ngoài (PubChem…), dựng cấu trúc 2D bằng **RDKit (WASM)** và sinh tọa độ 3D bằng **OpenChemLib** khi PubChem thiếu conformer 3D.
* **R Microservice (R Plumber)**: Xử lý các phép tính sinh tin học nặng như phân tích làm giàu sinh học GO/KEGG (qua `clusterProfiler` / `gprofiler2`) và mạng tương tác protein (PPI network kết nối STRING DB).

---

## 2. Nguồn Dữ Liệu

* **Dữ liệu hợp chất** được nạp từ file `species_data.tsv` thông qua lớp `browseDataStore` của backend.
* **Cấu trúc phân tử**:
  * 2D — backend render SVG bằng RDKit từ SMILES (`/api/presets/:id/svg`).
  * 3D — backend lấy SDF 3D từ PubChem; nếu PubChem không có conformer 3D, backend tự sinh bằng OpenChemLib và cache lại (`/api/presets/:id/sdf`).

---

## 3. Hướng Dẫn Cài Đặt & Khởi Chạy Chi Tiết

Mở ba cửa sổ Terminal tương ứng với 3 phân hệ dưới đây để khởi chạy dự án:

### Phân hệ 1: Node.js Backend

```bash
# Di chuyển vào thư mục backend
cd backend

# Cài đặt các thư viện Node.js (chỉ làm lần đầu)
npm install

# Khởi chạy backend server
npm start
```
*Backend chạy tại địa chỉ: <http://localhost:8000>.*

---

### Phân hệ 2: R Microservice

Phân hệ này xử lý các thuật toán sinh tin học chuyên sâu.
```bash
# Di chuyển vào thư mục dịch vụ R
cd r_service

# Cài đặt các thư viện R cần thiết (chỉ làm lần đầu)
Rscript install_packages.R

# Khởi chạy dịch vụ Plumber
Rscript run.R
```
*Dịch vụ R chạy tại địa chỉ: <http://127.0.0.1:8787>.*

---

### Phân hệ 3: React Frontend

```bash
# Di chuyển vào thư mục frontend
cd frontend

# Cài đặt các thư viện Node.js (chỉ làm lần đầu)
npm install

# Khởi chạy Vite dev server
npm run dev
```
*Website chạy tại địa chỉ: <http://localhost:3000> (proxy `/api` → backend cổng 8000).*

---

## 4. Hướng Dẫn Kiểm Tra Các API Chính

Khi backend đang chạy, bạn có thể kiểm tra trực tiếp các Endpoint API qua trình duyệt hoặc `curl`:

1. **Danh sách hợp chất**: <http://localhost:8000/api/presets/>
2. **Cấu trúc 2D (SVG)**: <http://localhost:8000/api/presets/_/svg?smiles=CC(=O)C>
3. **Cấu trúc 3D (SDF)**: <http://localhost:8000/api/presets/VGN-015/sdf>
