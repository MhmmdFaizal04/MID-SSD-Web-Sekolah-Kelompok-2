# Web Sekolah Terintegrasi — Scalable System Design

> **Tugas MID Semester — Mata Kuliah Scalable System Design**
> Perancangan dan Pengembangan Sistem Informasi Sekolah Berbasis Web

---

## Identitas Kelompok

| | |
|---|---|
| **Nama Kelompok** | Kelompok 2 |
| **Kelas** | 6B RPL |
| **Mata Kuliah** | Scalable System Design |
| **Judul Proyek** | Web Sekolah Terintegrasi — Scalable System Design |
| **Link GitHub** | https://github.com/MhmmdFaizal04/MID-SSD-Web-Sekolah-Kelompok-2 |
| **Link YouTube** | https://youtu.be/wjKzjXBnK_M |
| **Link Laporan** | https://drive.google.com/drive/folders/1n9BofohtgqbQt5RHwl7ODdUiFGUPON0K?usp=sharing |

### Anggota Kelompok

| No | NIM | Nama Lengkap | Peran |
|---|---|---|---|
| 1 | 105841104923 | WAHDINI NURAINI NASWA | System Analyst / Project Lead |
| 2 | 105841104023 | MUHAMMAD FAIZAL | System Architect |
| 3 | 105841104723 | RIFKI NUR FAHREZI AHMAD | Database Designer |
| 4 | 105841107423 | ST NUR AZMI FAUZIAH | UI/UX & Documentation Designer |
| 5 | 105841107323 | NUR ALAM NASYRAH | Security & Access Control Designer |

---

## Anggota Tim & Pembagian Tugas

| No | NIM | Nama | Peran | Tanggung Jawab | Branch |
|---|---|---|---|---|---|
| 1 | 105841104923 | **WAHDINI NURAINI NASWA** | System Analyst / Project Lead | Menyusun latar belakang, tujuan, analisis kebutuhan, alur sistem, dan use case | `branch/wahdini` |
| 2 | 105841104023 | **MUHAMMAD FAIZAL** | System Architect | Menyusun arsitektur sistem, pembagian vCPU, load balancing, API integration, scaling strategy, monitoring, dan logging | `branch/faizal` |
| 3 | 1058411047223 | **RIFKI NUR FAHREZI AHMAD** | Database Designer | Menyusun rancangan database, ERD, tabel, relasi, indeks, dan penjelasan konsistensi data | `branch/rifki` |
| 4 | 105841107423 | **ST NUR AZMI FAUZIAH** | UI/UX & Documentation Designer | Membuat rancangan tampilan, diagram pendukung, dokumentasi akhir, dan menyusun laporan agar rapi | `branch/azmi` |
| 5 | 105841107323 | **NUR ALAM NASYRAH** | Security & Access Control Designer | Merancang role pengguna, pembatasan akses data, audit log, autentikasi, dan mitigasi risiko keamanan | `branch/nasyrah` |

---

## A. Latar Belakang Masalah

Banyak sekolah masih menggunakan sistem terpisah untuk mengelola jurnal mengajar, data siswa, bimbingan konseling, nilai, jadwal, dan laporan akademik. Kondisi ini menimbulkan masalah nyata yang sulit di pecahkan:

- **Data ganda & tidak sinkron** — data siswa diinput ulang di tiap sistem yang berbeda
- **Proses administrasi lambat** — tidak ada integrasi antar bagian sekolah
- **Sulitnya membuat laporan** — data tersebar di sistem yang tidak terhubung
- **Tidak scalable** — sistem monolitik lama tidak dapat menangani lonjakan pengguna

Proyek ini membangun sistem informasi sekolah **terintegrasi dan scalable** yang menghubungkan seluruh modul melalui satu database terpusat, dengan arsitektur yang dapat berkembang seiring pertumbuhan pengguna dan data.

---

## B. Tujuan Proyek

1. Membangun sistem informasi sekolah terintegrasi dengan beberapa modul yang saling terhubung
2. Menerapkan konsep **Scalable System Design**: load balancing, caching, monitoring, logging
3. Menerapkan **Role-Based Access Control (RBAC)** dengan 8 role pengguna
4. Menggunakan **satu database utama (PostgreSQL)** sebagai pusat penyimpanan data
5. Mendemonstrasikan pembagian beban melalui alokasi **vCPU per layanan** via Docker
6. Membangun sistem yang dapat dikembangkan menuju arsitektur microservices

---

## C. Arsitektur Sistem

```
Internet
   |
   v
[Nginx — vCPU 1]         <- Reverse Proxy + Load Balancer + Rate Limiting
   |---> [Frontend — vCPU 2]    React + Vite SPA (dilayani via port 80)
   `---> [Backend — vCPU 3]     Node.js + Express REST API (port 5000 -> /api/*)
              |
              |---> [PostgreSQL — vCPU 4]   Database utama (port 5432)
              |---> [Redis — vCPU 5]        Cache layer (port 6379)
              `---> [Prometheus — vCPU 6]   Monitoring (port 9090)
                        `---> [Grafana]     Dashboard (port 3001)

[Nginx Exporter]   <- Konversi nginx_status -> format Prometheus (port 9113)
[pgAdmin]          <- GUI manajemen database PostgreSQL (port 5050)
```

**Total: 9 container Docker** (nginx, frontend, backend, db, redis, prometheus, grafana, nginx-exporter, pgadmin)

---

## D. Unsur Scalable System Design yang Diterapkan

| No | Komponen | Teknik yang Diterapkan | Dampak Scalability |
|---|---|---|---|
| 1 | **Nginx** | Load balancing upstream, rate limiting (API: 500 req/15mnt, login: 50 req/15mnt), gzip compression | Distribusi beban, proteksi DDoS, respons lebih cepat |
| 2 | **Redis Cache** | TTL-based caching (dashboard 60s, jadwal 10 mnt, subjects 10 mnt, teachers 5 mnt) | Mengurangi query DB berulang hingga 80% untuk data statis |
| 3 | **PostgreSQL** | Connection pool max 20, index pada semua FK & search field, 3 views, ACID transactions | Query lebih cepat, tidak terjadi bottleneck koneksi |
| 4 | **Docker** | Resource limits per service (cpus + memory), health checks, named volumes | Isolasi sumber daya, restart otomatis, mudah di-scale out |
| 5 | **Prometheus + Grafana** | Scrape `/api/metrics` tiap 15s, nginx exporter, dashboard real-time | Deteksi dini bottleneck, visibility HTTP metrics |
| 6 | **Winston Logging** | Log level error + combined, file rotation 5 MB | Audit trail, debugging produksi tanpa restart |
| 7 | **Modular Monolith** | Kode dipisah per domain (auth/students/journals/bk/academic/users) | Mudah diextract menjadi microservice di masa depan |
| 8 | **JWT Authentication** | Token expiry 8 jam, role embedded di payload | Stateless auth, mudah di-scale horizontal |
| 9 | **Pagination** | Semua list endpoint menggunakan LIMIT/OFFSET | Mencegah query besar saat data tumbuh |
| 10 | **Cache Invalidation** | `deleteCache()` dipanggil setelah setiap mutasi data | Data selalu konsisten meski cache aktif |

---

## E. Alokasi vCPU (Docker Resource Limits)

**Pendekatan**: Satu aplikasi terpadu (modular monolith) dengan isolasi sumber daya per layanan melalui Docker.

| vCPU | Service | CPU | RAM | Alasan |
|---|---|---|---|---|
| vCPU 1 | **nginx** | 0.5 | 256 MB | Entry point tunggal, rate limiting, load balancer — akses tinggi tapi ringan |
| vCPU 2 | **frontend** | 1.0 | 512 MB | Serve aset statis React — tidak butuh CPU besar setelah build |
| vCPU 3 | **backend** | 2.0 | 1 GB | Core API — paling sering diakses, butuh CPU terbanyak |
| vCPU 4 | **db** | 2.0 | 2 GB | PostgreSQL — I/O intensif, butuh RAM besar untuk query cache |
| vCPU 5 | **redis** | 0.5 | 256 MB | Cache layer — in-memory, cepat, harus selalu tersedia |
| vCPU 6 | **monitoring** | ~1.0 | ~1 GB | Prometheus + Grafana + nginx-exporter + pgAdmin — background |

**Pemetaan Logis Modul (siap dikembangkan ke microservices):**

| vCPU | Modul Logis | Keterangan |
|---|---|---|
| vCPU 1 | Web Jurnal Mengajar | Diakses guru setiap hari, frekuensi tinggi |
| vCPU 2 | Web Bimbingan Konseling | Data sensitif, dipisahkan untuk keamanan |
| vCPU 3 | Web Data Kesiswaan | Data master yang dipakai semua modul |
| vCPU 4 | Web Akademik & Manajemen Pengguna | Nilai, jadwal, mata pelajaran, dan manajemen akun |
| vCPU 5 | Database Server | Penyimpanan data terpusat |
| vCPU 6 | Load Balancer + Monitoring + Logging | Infrastruktur pendukung |

### Screenshot Docker Stats — Resource Usage per Container

> Bukti isolasi sumber daya aktual dari Docker Desktop (CPU, Memory, Disk I/O, Network I/O)

**vCPU 1 — Nginx** (0.52% CPU, 9 MB / 256 MB RAM)
![Docker Stats Nginx](screenshots/docker%20nginx.png)

**vCPU 2 — Frontend** (0% CPU, 7 MB / 512 MB RAM)
![Docker Stats Frontend](screenshots/docker%20frontend.png)

**vCPU 3 — Backend** (0.52% CPU, 34.5 MB / 1 GB RAM)
![Docker Stats Backend](screenshots/docker%20backend.png)

**vCPU 4 — PostgreSQL** (0.41% CPU, 29 MB / 2 GB RAM)
![Docker Stats Database](screenshots/docker%20db.png)

**vCPU 5 — Redis** (0.43% CPU, 6.66 MB / 256 MB RAM)
![Docker Stats Redis](screenshots/docker%20redis.png)

**vCPU 6 — Grafana** (1.04% CPU, 115 MB / 256 MB RAM)
![Docker Stats Grafana](screenshots/docker%20grafana.png)

**vCPU 6 — Prometheus** (0.21% CPU, 33 MB / 512 MB RAM)
![Docker Stats Prometheus](screenshots/docker%20prometeus.png)

**vCPU 6 — pgAdmin** (0.03% CPU, 243 MB / 256 MB RAM)
![Docker Stats pgAdmin](screenshots/docker%20pg%20admin.png)

---

## F. Modul Sistem

### 1. Autentikasi & RBAC
- JWT-based login dengan rate limiting (50 percobaan/15 menit per IP)
- 8 role: `admin`, `kepala_sekolah`, `wakil_kurikulum`, `guru`, `guru_bk`, `wali_kelas`, `siswa`, `orang_tua`
- Middleware `authorize(...roles)` di setiap endpoint backend
- Guru hanya bisa edit/hapus jurnal miliknya sendiri (ownership check di backend)
- Guru hanya bisa input nilai untuk kelas+mapel yang ada di jadwalnya (schedule ownership check)

### 2. Jurnal Mengajar
- Guru input jurnal harian: topik, metode, media, jumlah siswa, catatan
- Workflow status: **Draft → Submitted → Verified**
- Guru dapat menyimpan sebagai Draft atau langsung Ajukan (Submitted)
- Verifikasi oleh Wakil Kurikulum / Kepala Sekolah
- Modal detail jurnal: admin/kepsek/wakurkulum dapat membaca isi lengkap sebelum verifikasi
- Filter per tanggal, kelas, status, guru
- Rekap per guru: total jurnal, verified, submitted, draft, progress bar

### 3. Bimbingan Konseling (BK)
- Pencatatan kasus: Pelanggaran, Konseling, Prestasi, Masalah Akademik, Masalah Keluarga, Lainnya
- Catatan sesi konseling per-kasus (bk_counseling_notes)
- Sistem poin: poin pelanggaran (point_deduction) dan prestasi (point_addition)
- Status tracking: **Terbuka → Dalam Proses → Selesai → Ditutup**
- Severity: Rendah, Sedang, Tinggi, Kritis
- Rekap: total kasus per tipe, per status, per kelas dengan progress bar

### 4. Data Kesiswaan
- Master data siswa lengkap (identitas, orang tua, akademik)
- Riwayat kelas per tahun akademik (student_classes)
- Import massal via CSV (field: nis, nama, jenis kelamin, tanggal lahir, tempat lahir, agama, telepon, nama ayah, nama ibu, tahun masuk, kelas, status)
- Import otomatis mendaftarkan siswa ke kelas sesuai kolom `kelas`
- Export CSV untuk admin/kepala sekolah/wakil kurikulum
- Statistik: total siswa, per gender, per status
- Data Kelas: lihat daftar siswa per kelas, tambah/edit/hapus kelas

### 5. Mata Pelajaran
- CRUD mata pelajaran: kode, nama, tingkat kelas, kategori, jam per minggu
- Filter per tingkat kelas (X, XI, XII)
- Soft delete (is_active = false)
- Hanya admin dan wakil kurikulum yang dapat mengelola

### 6. Nilai Akademik
- Input nilai per siswa / mapel / jenis ujian: Harian, UTS, UAS, Praktik, Tugas, Proyek
- Guru hanya bisa input nilai untuk kelas+mapel yang ada di jadwalnya
- Laporan rata-rata nilai per siswa
- Filter kelas, mata pelajaran, jenis ujian, semester

### 7. Jadwal Pelajaran
- Tampilan jadwal per hari (Senin–Sabtu) dalam card grid
- Filter per kelas
- Setiap entri jadwal: kelas, mata pelajaran, guru pengampu, hari, jam mulai–selesai, ruangan, tahun ajaran, semester
- Admin & Wakil Kurikulum: tambah dan hapus jadwal
- Guru dapat memilih kelas+mapel dari jadwalnya saat mengisi jurnal

### 8. Manajemen Pengguna (Admin)
- CRUD pengguna dengan validasi (username unik, NIP unik untuk guru)
- Pembuatan user guru otomatis membuat record di tabel `teachers` (DB transaction)
- Auto-link NIS untuk user siswa, NIS anak untuk user orang tua
- Toggle aktif/nonaktif akun
- Reset password pengguna
- Audit log semua aktivitas CRUD
- Hanya dapat diakses oleh role `admin`

### 9. Log Aktivitas (Audit Trail)
- Semua aksi CREATE, UPDATE, DELETE, LOGIN, LOGOUT tersimpan ke tabel `activity_logs`
- Filter per modul, tanggal, pengguna
- Tersedia untuk admin dan kepala sekolah

### 10. Portal Orang Tua
- Orang tua dapat melihat data perkembangan anak
- Nilai akademik anak
- Kasus BK yang melibatkan anak
- Hanya dapat diakses role `orang_tua` yang sudah di-link ke data siswa

---

## G. Rancangan Hak Akses Pengguna (RBAC Matrix)

| Modul | admin | kepala_sekolah | wakil_kurikulum | guru | guru_bk | wali_kelas | siswa | orang_tua |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Dashboard** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Jurnal** — Buat/Edit | ✅ | — | ✅ | sendiri | — | sendiri | — | — |
| **Jurnal** — Verifikasi | ✅ | ✅ | ✅ | — | — | — | — | — |
| **Jurnal** — Hapus | ✅ | — | — | sendiri | — | — | — | — |
| **Rekap Jurnal** | ✅ | ✅ | ✅ | — | — | — | — | — |
| **BK** — Tambah/Edit Kasus | ✅ | — | — | — | ✅ | — | — | — |
| **BK** — Lihat Kasus | ✅ | ✅ | — | — | sendiri | ✅ | — | — |
| **Rekap BK** | ✅ | ✅ | ✅ | — | ✅ | — | — | — |
| **Data Siswa** — CRUD | ✅ | — | — | — | — | ✅ (lihat) | — | — |
| **Data Siswa** — Lihat | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | sendiri | anak |
| **Data Siswa** — Export CSV | ✅ | ✅ | ✅ | — | — | — | — | — |
| **Data Siswa** — Import CSV | ✅ | — | — | — | — | — | — | — |
| **Data Kelas** — CRUD | ✅ | — | ✅ | — | — | — | — | — |
| **Mata Pelajaran** — CRUD | ✅ | — | ✅ | — | — | — | — | — |
| **Nilai** — Input | ✅ | — | — | jadwal sendiri | — | ✅ | — | — |
| **Nilai** — Lihat | ✅ | ✅ | ✅ | jadwal sendiri | — | ✅ | sendiri | anak |
| **Jadwal** — Lihat | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **Jadwal** — Tambah/Hapus | ✅ | — | ✅ | — | — | — | — | — |
| **Manajemen Pengguna** | ✅ | — | — | — | — | — | — | — |
| **Log Aktivitas** | ✅ | ✅ | — | — | — | — | — | — |
| **Portal Orang Tua** | — | — | — | — | — | — | — | ✅ |

---

## H. Alur Kerja Sistem (Use Case)

### Use Case 1: Guru Mengisi Jurnal Mengajar
```
1. Guru login → JWT token diterbitkan
2. Guru buka menu Jurnal Mengajar
3. Guru klik "Tambah Jurnal"
4. Form otomatis tampil hanya kelas & mapel dari jadwal guru tersebut
5. Isi: tanggal, topik, metode, media, kegiatan, jumlah siswa hadir
6. Klik "Simpan Draft" atau "Ajukan Jurnal" (status: Draft/Submitted)
7. Wakil Kurikulum / Kepala Sekolah buka detail jurnal → klik Verifikasi
8. Status berubah menjadi Verified → tidak dapat diubah atau dihapus
```

### Use Case 2: Guru BK Mencatat Kasus Siswa
```
1. Guru BK login ke sistem
2. Buka BK → Kasus → Tambah Kasus
3. Cari siswa berdasarkan nama atau NIS
4. Isi: jenis kasus, tanggal, judul, deskripsi, severity, poin pelanggaran/prestasi
5. Sistem simpan ke bk_cases dengan status "Terbuka"
6. Buka detail kasus → tambah catatan sesi konseling
7. Setiap sesi dicatat di bk_counseling_notes dengan tanggal dan isi
8. Status diperbarui: Terbuka → Dalam Proses → Selesai → Ditutup
```

### Use Case 3: Admin Mengelola Data Siswa
```
1. Admin login ke sistem
2. Import massal: Kesiswaan → Siswa → Import CSV (upload students_import.csv)
3. Sistem parse CSV, insert ke tabel students, auto-enroll ke kelas via student_classes
4. Atau tambah manual: Kesiswaan → Siswa → Tambah Siswa
5. Data siswa tersedia di modul BK (pencarian) dan Jurnal (jumlah siswa)
6. Admin dapat ubah status siswa (Aktif / Nonaktif / Lulus)
7. Admin dapat export data ke CSV dengan filter
```

### Use Case 4: Admin Menambah Pengguna Guru
```
1. Admin login → Manajemen → Pengguna → Tambah Pengguna
2. Isi: username, nama lengkap, email, role = "Guru", NIP
3. Password default sudah terisi "Password123!" (dapat diganti)
4. Sistem membuat user + teacher record dalam satu DB transaction (atomic)
5. Cache teacher list di Redis otomatis di-invalidate
6. Guru dapat login dengan username dan password yang telah dibuat
7. Admin buat jadwal untuk guru: Akademik → Jadwal → Tambah Jadwal
8. Guru kini dapat mengisi jurnal hanya untuk kelas+mapel di jadwalnya
```

### Use Case 5: Kepala Sekolah Memantau Sistem
```
1. Kepala Sekolah login
2. Dashboard: total siswa, jurnal bulan ini, kasus BK aktif, grafik aktivitas
3. Jurnal Mengajar → filter status Submitted → klik ikon mata (detail) → Verifikasi
4. Rekap Jurnal → lihat progress per guru (verified %, draft, submitted)
5. Log Aktivitas → pantau siapa mengakses apa dan kapan
6. Rekap BK → lihat distribusi kasus per tipe, status, kelas
7. Akses Grafana (localhost:3001) → lihat metrik performa server real-time
```

### Use Case 6: Wakil Kurikulum Mengelola Jadwal & Mata Pelajaran
```
1. Wakil Kurikulum login
2. Akademik → Mata Pelajaran → tambah/edit/hapus mata pelajaran
3. Akademik → Jadwal → Tambah Jadwal
4. Pilih: Kelas, Mata Pelajaran, Guru Pengampu, Hari, Jam Mulai-Selesai, Ruangan
5. Jadwal tersimpan → guru yang dipilih otomatis terdaftar ke schedule tersebut
6. Guru kini hanya bisa input jurnal & nilai untuk kelas+mapel di jadwal itu
```

---

## I. Rancangan Database

**Total: 19 tabel + 3 views**

### Tabel-tabel Utama

```
roles (id, name, display_name, permissions)
  └─< users (id, role_id, username, email, password, full_name, phone, is_active, last_login)
        └─< teachers (id, user_id, nip, full_name, gender, major, phone, email)
              └─< schedules (id, teacher_id, class_id, subject_id, day_of_week, start_time, end_time, room, academic_year_id, semester_id)
              └─< teaching_journals (id, teacher_id, class_id, subject_id, academic_year_id, semester_id, journal_date, topic, status, ...)
        └─< activity_logs (id, user_id, module, action, entity_type, entity_id, created_at)

academic_years (id, year_name, is_active)
  └─< semesters (id, academic_year_id, semester_number, is_active)

classes (id, class_name, grade_level, academic_year_id)
  └─< student_classes (id, student_id, class_id, academic_year_id, semester_id, is_active)
  └─< schedules → teachers, subjects

subjects (id, code, name, grade_level, category, hours_per_week, is_active)

students (id, nis, full_name, gender, birth_date, birth_place, address, religion, phone, parent_name, parent_phone, user_id, parent_user_id, status)
  └─< student_classes → classes
  └─< grades (id, student_id, subject_id, class_id, teacher_id, academic_year_id, semester_id, exam_type, score)
  └─< bk_cases (id, student_id, counselor_id, case_type, title, description, status, severity, point_deduction, point_addition, ...)
        └─< bk_counseling_notes (id, case_id, counselor_id, session_date, notes, next_session_date)
```

### Minimal Tabel Sesuai Requirement

| Tabel | Status | Keterangan |
|---|---|---|
| `users` | ✅ | Akun login semua role |
| `roles` | ✅ | 8 role dengan display_name & permissions |
| `students` | ✅ | Data siswa lengkap + link ke user & parent |
| `teachers` | ✅ | Data guru + NIP, auto-created saat tambah user guru |
| `classes` | ✅ | Data kelas per tahun ajaran |
| `subjects` | ✅ | Mata pelajaran dengan grade_level, kategori |
| `academic_years` | ✅ | Tahun ajaran |
| `semesters` | ✅ | Semester per tahun ajaran |
| `teaching_journals` | ✅ | Jurnal mengajar guru + workflow status |
| `bk_cases` | ✅ | Kasus BK + poin pelanggaran/prestasi |
| `bk_counseling_notes` | ✅ | Catatan sesi konseling per kasus |
| `student_violations` | ✅ | Referensi catatan pelanggaran siswa |
| `student_achievements` | ✅ | Referensi catatan prestasi siswa |
| `schedules` | ✅ | Jadwal mengajar guru (kelas, mapel, hari, jam) |
| `activity_logs` | ✅ | Audit trail semua aksi CUD + login/logout |
| `student_classes` | ✅ | Riwayat kelas siswa per tahun ajaran |
| `grades` | ✅ | Nilai siswa per mapel, jenis ujian, semester |
| `attendance` | ✅ | Absensi siswa |

### Views
- `v_students_with_class` — siswa beserta kelas aktif
- `v_journal_summary` — rekapitulasi jurnal per guru/kelas/mapel
- `v_bk_student_summary` — kasus BK beserta data siswa

**Index:** Semua FK, kolom `status`, `journal_date`, `teacher_id`, `student_id`, `class_id`
**Trigger:** `update_updated_at_column()` pada semua tabel dengan kolom `updated_at`

---

## J. ERD Database

![ERD WebSekolah](screenshots/erd.png)

> ERD dihasilkan dari pgAdmin ERD Tool — menampilkan 19 tabel dan relasi antar tabel melalui foreign key.

---

## K. Analisis Scalability

**1. Mengapa sistem web sekolah ini membutuhkan desain yang scalable?**
Sistem melayani banyak pengguna bersamaan: ratusan guru login pagi hari, siswa lihat jadwal/nilai, admin input data. Tanpa scalable design, server crash saat lonjakan. Solusi: load balancer (Nginx), caching (Redis), resource isolation via Docker, pagination di semua endpoint list.

**2. Masalah jika semua modul dalam satu aplikasi tanpa pembagian layanan?**
Jika Jurnal Mengajar overload (semua guru input bersamaan), modul BK dan Kesiswaan ikut lambat karena berbagi CPU dan memori. Pembagian layanan (vCPU allocation via Docker) memungkinkan scaling independen per modul.

**3. Cara menjaga konsistensi data dengan satu database?**
PostgreSQL menggunakan ACID transactions. Operasi kritis seperti "buat user + teacher record" dijalankan dalam satu transaction (`BEGIN/COMMIT/ROLLBACK`) menggunakan `getClient()`. Foreign key constraints memastikan integritas referensial.

**4. Modul yang paling sering diakses?**
Jurnal Mengajar — setiap guru wajib mengisi setiap hari, lonjakan terjadi setiap pagi. Solusi: cache Redis untuk data jadwal & daftar kelas, pagination di list endpoint, index pada `teacher_id` dan `journal_date`.

**5. Strategi scaling jika pengguna meningkat?**
- **Horizontal scaling**: tambah instance backend di belakang Nginx upstream
- **Read replica** PostgreSQL untuk query SELECT
- **Redis Cluster** untuk cache terdistribusi
- **Container orchestration** dengan Kubernetes (evolusi dari Docker Compose)

**6. Cara monitoring membantu menjaga kestabilan sistem?**
Prometheus mengumpulkan metrik HTTP (response time, error rate, throughput) tiap 15 detik. Grafana menampilkan dashboard real-time sehingga bottleneck terdeteksi sebelum sistem crash. Winston logging mencatat semua error ke file. Activity log mencatat siapa mengakses apa dan kapan.

**7. Strategi caching yang diterapkan:**

| Data | Cache Key | TTL | Alasan |
|---|---|---|---|
| Dashboard stats | `dashboard:stats` | 60 detik | Diakses banyak user, jarang berubah |
| Daftar kelas | `classes:*` | 10 menit | Data relatif statis |
| Daftar guru | `teachers:all` | 5 menit | Dipakai di form jadwal & jurnal |
| Daftar mapel | `subjects:list` | 10 menit | Jarang berubah |
| Jadwal | `schedules:*` | 10 menit | Dipakai guru tiap hari |
| Tahun ajaran | `academic_years` | 30 menit | Sangat jarang berubah |

---

## L. Risiko Sistem & Solusi

| No | Risiko | Dampak | Solusi yang Diterapkan |
|---|---|---|---|
| 1 | Database menjadi bottleneck | Semua modul lambat | Connection pool (max 20), Redis cache, index pada semua FK |
| 2 | Single point of failure (DB) | Seluruh sistem mati | Docker volume persistence, health check otomatis, pgAdmin monitoring |
| 3 | Lonjakan request serentak | Server crash saat jam masuk | Nginx rate limiting, Redis cache mengurangi query DB |
| 4 | Data BK bocor ke pihak tidak berwenang | Pelanggaran privasi siswa | RBAC ketat, endpoint guru_bk-only, JWT verification per request |
| 5 | Token JWT dicuri | Akses tidak sah | Expiry 8 jam, activity log untuk deteksi anomali |
| 6 | Data tidak konsisten antar modul | Laporan tidak akurat | Single shared database, FK constraints, DB transactions |
| 7 | Performa turun saat data besar | Query lambat | Index + pagination di semua list endpoint |
| 8 | Guru edit/hapus data guru lain | Manipulasi data | Ownership check backend: `SELECT FROM teachers WHERE user_id = req.user.id` |
| 9 | Race condition saat buat user+guru | User terbuat tapi teacher record tidak | DB transaction atomic: `BEGIN/INSERT user/INSERT teacher/COMMIT` |
| 10 | Cache stale setelah mutasi data | Data lama ditampilkan | `deleteCache()` dipanggil setelah setiap operasi CUD |

---

## M. Setup & Menjalankan

### Prasyarat
- Docker Desktop terinstall dan berjalan
- Docker Compose v2+
- Port yang tersedia: 80, 3001, 5050, 5432, 6379, 9090, 9113

### Langkah Menjalankan

```bash
# Masuk ke direktori proyek
cd MID-SCALABLE

# Build dan jalankan semua service (pertama kali — ~3-5 menit)
docker compose up -d --build

# Cek status semua container
docker compose ps

# Lihat log real-time
docker compose logs -f backend

# Hentikan semua service
docker compose down
```

### Akses URL

| Layanan | URL | Keterangan |
|---|---|---|
| Aplikasi Web | http://localhost | Frontend React (SPA) |
| API Backend | http://localhost/api | REST API (via Nginx) |
| Grafana | http://localhost:3001 | Dashboard monitoring (`admin` / `grafana_admin_2024`) |
| Prometheus | http://localhost:9090 | Metrics scraping & target health |
| pgAdmin | http://localhost:5050 | GUI manajemen database (`admin@websekolah.id` / `pgadmin_2024`) |

### Koneksi pgAdmin ke Database

Setelah buka pgAdmin, tambah server baru:
- **Host**: `db`
- **Port**: `5432`
- **Database**: `websekolah`
- **Username**: `postgres`
- **Password**: `websekolah_secret_2024`

---

## N. Akun Demo

Semua akun menggunakan password: **`Password123!`**

| Username | Password | Nama Lengkap | Role | Hak Akses Utama |
|---|---|---|---|---|
| `admin` | `Password123!` | Administrator Sistem | Administrator | Full akses semua modul termasuk manajemen pengguna & import siswa |
| `kepsek` | `Password123!` | ST NUR AZMI FAUZIAH | Kepala Sekolah | Dashboard, rekap jurnal, verifikasi jurnal, rekap BK, log aktivitas |
| `guru_kurikulum` | `Password123!` | NUR ALAM NASYRAH S.Kom | Wakil Kurikulum | Kelola jadwal, mata pelajaran, verifikasi jurnal, rekap jurnal |
| `guru_bk` | `Password123!` | WAHDINI NURAINI NASWA S.Kom | Guru BK | Tambah & kelola kasus BK, catatan konseling, rekap BK |
| `guru_lippo` | `Password123!` | ALIEF RESKY AWAL S.Kom | Wali Kelas | Lihat data siswa kelasnya, input nilai, lihat jadwal |
| `guru_faizal` | `Password123!` | Muhammad Faizal S.Kom | Guru | Input jurnal (jadwalnya sendiri), input nilai (jadwalnya sendiri) |
| `guru_king` | `Password123!` | Rifki Nur Fahrezi Ahmad S.Kom | Guru | Input jurnal (jadwalnya sendiri), input nilai (jadwalnya sendiri) |
| `aditya` | `Password123!` | Aditya Ramadhan Putra | Siswa | Lihat jadwal, nilai, dan data diri sendiri |
| `Burhan` | `Password123!` | Burhan | Orang Tua | Portal orang tua: lihat nilai & kasus BK anaknya |

> **Catatan**: Akun guru harus memiliki **jadwal** terlebih dahulu agar bisa mengisi jurnal. Buat jadwal via Admin → Akademik → Jadwal → Tambah Jadwal.

### Kredensial Monitoring & Database (untuk Pengujian Dosen)

| Sistem | URL | Username / Email | Password |
|---|---|---|---|
| **Grafana** (Dashboard Monitoring) | http://localhost:3001 | `admin` | `grafana_admin_2024` |
| **pgAdmin** (Manajemen Database) | http://localhost:5050 | `admin@websekolah.id` | `pgadmin_2024` |
| **Prometheus** (Metrics) | http://localhost:9090 | *(tanpa login)* | *(tanpa login)* |

**Koneksi pgAdmin ke Database PostgreSQL** (setelah login pgAdmin, tambah server baru):

| Field | Nilai |
|---|---|
| Host | `db` |
| Port | `5432` |
| Database | `websekolah` |
| Username | `postgres` |
| Password | `websekolah_secret_2024` |

---

## O. Import Data Siswa

File `students_import.csv` tersedia di root project berisi **160 siswa** (20 per kelas):

| Kelas | Jumlah | NIS |
|---|---|---|
| X-A | 20 siswa | 2025001–2025020 |
| X-B | 20 siswa | 2025021–2025040 |
| X-C | 20 siswa | 2025041–2025060 |
| XI-IPA-1 | 20 siswa | 2024001–2024020 |
| XI-IPA-2 | 20 siswa | 2024021–2024040 |
| XI-IPS-1 | 20 siswa | 2024041–2024060 |
| XII-IPA-1 | 20 siswa | 2023001–2023020 |
| XII-IPS-1 | 20 siswa | 2023021–2023040 |

**Cara import**: Login sebagai admin → Kesiswaan → Data Siswa → Import CSV → Upload file `students_import.csv`

---

## P. Teknologi yang Digunakan

| Layer | Teknologi | Versi |
|---|---|---|
| Frontend | React, Vite, Tailwind CSS, React Query v5, React Router v6, lucide-react, react-hot-toast | React 18, Vite 5 |
| Backend | Node.js, Express, bcryptjs, jsonwebtoken, express-validator, prom-client, multer, ioredis | Node 20, Express 4 |
| Database | PostgreSQL | 15-alpine |
| Cache | Redis (ioredis client) | 7-alpine |
| Proxy | Nginx | 1.25 |
| Monitoring | Prometheus, Grafana, nginx-prometheus-exporter | latest |
| Container | Docker, Docker Compose | Compose v2 |

---

## Q. Keamanan

- Password di-hash dengan **bcrypt** (cost factor 10)
- **JWT** dengan expiry 8 jam, role embedded di payload
- **Rate limiting**: 500 req/15 menit untuk API umum, 50 req/15 menit untuk endpoint login
- **Helmet.js** security headers (X-Content-Type-Options, X-Frame-Options, dll.)
- **CORS** dikonfigurasi untuk origin yang diizinkan
- **Input validation** dengan express-validator di semua endpoint
- **Parameterized queries** — tidak ada SQL injection
- **RBAC** di setiap endpoint backend via middleware `authorize()`
- **Ownership check** — guru hanya dapat edit/hapus data miliknya sendiri
- **Schedule ownership check** — guru hanya bisa input nilai untuk kelas+mapel di jadwalnya
- **DB Transaction** — buat user + teacher record dalam satu transaction atomic
- Konfirmasi modal sebelum aksi destruktif (hapus data)

---

## R. Monitoring Stack

| Komponen | Fungsi | Akses |
|---|---|---|
| **Prometheus** | Scrape metrik dari backend & nginx exporter tiap 15 detik | http://localhost:9090 |
| **Grafana** | Dashboard real-time: HTTP requests, error rate, memory, latency | http://localhost:3001 |
| **nginx-prometheus-exporter** | Konversi nginx stub_status → format Prometheus | Port 9113 (internal) |
| **pgAdmin** | GUI manajemen & monitoring database PostgreSQL | http://localhost:5050 |
| **Winston Logger** | Log error + combined ke file, rotasi 5 MB | `backend/logs/` |
| **Activity Logs** | Semua aksi CUD + login/logout tercatat di tabel `activity_logs` | Via UI Log Aktivitas |

**Metrik yang dipantau:**
- `http_requests_total` — total request per endpoint & status code
- `http_request_duration_seconds` — response time (P50, P95, P99)
- `nodejs_heap_size_used_bytes` — penggunaan memori heap
- `process_uptime_seconds` — uptime backend
- `nginx_connections_*` — koneksi aktif, accepted, handled di Nginx

### Screenshot Monitoring

**Grafana Dashboard — WebSekolah**
![Grafana Monitor](screenshots/grafana%20monitor.png)

**Prometheus — Target Health**
![Prometheus Targets](screenshots/promtheus.png)

**pgAdmin — Database Management**
![pgAdmin](screenshots/pgadmin.png)

---

## S. Struktur Direktori

```
MID-SCALABLE/
├── docker-compose.yml          ← Orchestrasi 9 service Docker
├── README.md
├── students_import.csv         ← 160 data siswa siap import
├── nginx/
│   ├── nginx.conf              ← Reverse proxy, rate limit, gzip, stub_status
│   └── Dockerfile
├── monitoring/
│   ├── prometheus.yml          ← Scrape config: backend + nginx-exporter
│   └── grafana/
│       └── provisioning/
│           ├── datasources/    ← Auto-provision Prometheus datasource
│           └── dashboards/     ← Dashboard WebSekolah
├── database/
│   ├── init.sql                ← DDL: 19 tabel, index, views, trigger
│   └── seed.sql                ← Data awal: roles, academic_years, semesters, subjects, classes
├── backend/
│   ├── server.js               ← Entry point Express + rate limiter + trust proxy
│   ├── package.json
│   ├── config/
│   │   ├── database.js         ← PostgreSQL pool (max 20 koneksi) + getClient()
│   │   ├── redis.js            ← Redis ioredis + getCache/setCache/deleteCache
│   │   └── logger.js           ← Winston logger
│   ├── middleware/
│   │   ├── auth.js             ← JWT authentication middleware
│   │   ├── rbac.js             ← authorize(...roles) middleware
│   │   └── logger.js           ← Activity log middleware
│   ├── routes/
│   │   ├── auth.js             ← Login, logout, me, change-password
│   │   ├── users.js            ← CRUD pengguna (admin only)
│   │   ├── students.js         ← CRUD siswa + import/export CSV
│   │   ├── teachers.js         ← GET teachers, GET /me (jadwal guru sendiri)
│   │   ├── classes.js          ← CRUD kelas + GET /:id/students
│   │   ├── subjects.js         ← CRUD mata pelajaran
│   │   ├── journals.js         ← CRUD jurnal + verify + summary
│   │   ├── bk.js               ← CRUD kasus BK + notes + summary
│   │   ├── academic.js         ← Schedules, grades, academic-years, semesters
│   │   ├── dashboard.js        ← Dashboard statistics
│   │   └── parent.js           ← Portal orang tua
│   └── controllers/
│       ├── authController.js
│       ├── userController.js   ← DB transaction: create user + teacher atomically
│       ├── studentController.js ← Import CSV dengan auto-enroll ke kelas
│       ├── journalController.js ← Workflow Draft→Submitted→Verified
│       ├── bkController.js
│       ├── academicController.js ← Schedules, grades, academic years
│       └── dashboardController.js
└── frontend/
    ├── Dockerfile
    ├── nginx-spa.conf          ← Serve SPA dengan fallback ke index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── api/axios.js        ← Axios instance dengan interceptor JWT + auto-logout 401
        ├── contexts/
        │   └── AuthContext.jsx ← Global auth state (login/logout/isRole)
        ├── components/
        │   ├── Layout.jsx      ← App shell (sidebar + navbar)
        │   ├── Sidebar.jsx     ← Navigation dengan role filtering + NavLink end prop
        │   ├── Navbar.jsx      ← Page title + user dropdown
        │   └── DataTable.jsx   ← Reusable table dengan pagination & search
        └── pages/
            ├── Login.jsx
            ├── Dashboard.jsx
            ├── kesiswaan/
            │   ├── StudentList.jsx  ← CRUD siswa + import/export CSV
            │   ├── StudentForm.jsx
            │   └── ClassList.jsx    ← CRUD kelas + lihat siswa per kelas
            ├── jurnal/
            │   ├── JurnalList.jsx   ← Tabel jurnal + detail modal + verifikasi
            │   ├── JurnalForm.jsx   ← Form jurnal (filter kelas/mapel dari jadwal guru)
            │   └── JurnalRekap.jsx  ← Rekap per guru: verified/submitted/draft
            ├── bk/
            │   ├── BKCaseList.jsx
            │   ├── BKCaseForm.jsx
            │   ├── BKCaseDetail.jsx ← Detail kasus + catatan sesi konseling
            │   └── BKRekap.jsx      ← Rekap kasus per tipe/status/kelas
            ├── akademik/
            │   ├── Grades.jsx       ← Input & lihat nilai siswa
            │   ├── Schedule.jsx     ← Jadwal pelajaran per hari
            │   └── Subjects.jsx     ← CRUD mata pelajaran
            ├── manajemen/
            │   ├── UserList.jsx
            │   ├── UserForm.jsx     ← Form user + NIS auto-link siswa/ortu
            │   └── ActivityLog.jsx
            └── orang_tua/
                └── ParentPortal.jsx
```

---

## T. Kesimpulan

Proyek **Web Sekolah Terintegrasi** ini berhasil menerapkan konsep Scalable System Design dalam lingkungan nyata dengan dan lebih terstruktur dengan penyusunan yang tepat:

1. **Arsitektur berlapis** — Nginx → Frontend → Backend → PostgreSQL + Redis, setiap layer dapat di-scale secara independen
2. **10 modul terintegrasi** yang berbagi satu database PostgreSQL melalui foreign key yang terstruktur
3. **RBAC 8 role** yang membatasi akses data sesuai peran pengguna di sekolah, termasuk ownership check level baris (guru hanya edit jurnal/nilai miliknya)
4. **Caching Redis** dengan TTL yang sesuai dan cache invalidation otomatis setelah mutasi
5. **Monitoring real-time** dengan Prometheus (backend + nginx via exporter) dan Grafana dashboard
6. **Audit trail lengkap** melalui tabel `activity_logs` dan Winston file logging
7. **Keamanan berlapis** — bcrypt, JWT, rate limiting, CORS, Helmet, parameterized queries, RBAC, ownership check, DB transactions
8. **Import massal** siswa via CSV dengan auto-enrollment ke kelas
9. **Modular monolith** yang dapat berkembang menjadi microservices dengan memisahkan domain menjadi service tersendiri

Sistem ini siap dikembangkan lebih lanjut dengan horizontal scaling (multiple backend instance di belakang Nginx), read replica PostgreSQL, Redis Cluster, dan container orchestration Kubernetes.

---

## U. Pengumpulan Tugas MID

### Checklist Kelengkapan

- [x] Sistem berjalan dengan `docker compose up -d --build`
- [x] Minimal 3 use case terimplementasi (Jurnal, BK, Data Siswa)
- [x] RBAC dengan minimal 3 role berbeda (8 role: admin, kepsek, wakurkulum, guru, guru_bk, wali_kelas, siswa, orang_tua)
- [x] Minimal 1 vCPU per modul (6 vCPU logis via Docker resource limits)
- [x] Load balancing (Nginx least_conn upstream)
- [x] Database relasional (PostgreSQL 19 tabel + 3 views)
- [x] Monitoring aktif (Prometheus + Grafana auto-provisioned)
- [x] Screenshot sistem tersedia di folder `screenshots/`
- [x] ERD tersedia di `screenshots/erd.png`
- [x] README lengkap dengan arsitektur, use case, dan penjelasan scalability
- [ ] Video presentasi di-upload ke YouTube
- [ ] Laporan akhir selesai
- [ ] Repository di-push ke GitHub (semua branch anggota)

### Link Pengumpulan

| Resource | Link |
|---|---|
| **GitHub Repository** | https://github.com/MhmmdFaizal04/MID-SSD-Web-Sekolah-Kelompok-2 |
| **Video YouTube** | https://youtu.be/wjKzjXBnK_M |
| **Dokumen Laporan** | https://drive.google.com/drive/folders/1n9BofohtgqbQt5RHwl7ODdUiFGUPON0K?usp=sharing |

### Informasi Kelompok untuk Form Pengumpulan

```
Nama Kelompok  : Kelompok 2
Kelas          : 6B RPL
Judul Proyek   : Web Sekolah Terintegrasi — Scalable System Design

Anggota:
  1. WAHDINI NURAINI NASWA     - 105841104923
  2. MUHAMMAD FAIZAL           - 105841104023
  3. RIFKI NUR FAHREZI AHMAD   - 1058411047223
  4. ST NUR AZMI FAUZIAH       - 105841107423
  5. NUR ALAM NASYRAH          - 105841107323

Link GitHub    : https://github.com/MhmmdFaizal04/MID-SSD-Web-Sekolah-Kelompok-2
Link YouTube   : https://youtu.be/wjKzjXBnK_M
Link Laporan   : https://drive.google.com/drive/folders/1n9BofohtgqbQt5RHwl7ODdUiFGUPON0K?usp=sharing
```

---

