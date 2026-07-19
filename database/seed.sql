-- =============================================================
-- WEB SEKOLAH TERINTEGRASI - SEED DATA
-- =============================================================
-- INI DB 
-- Roles
INSERT INTO roles (name, display_name, description, permissions) VALUES
('admin',           'Administrator',      'Akses penuh ke seluruh sistem',
 '{"all": true}'),
('kepala_sekolah',  'Kepala Sekolah',     'Melihat semua laporan dan data sekolah',
 '{"view_all": true, "view_reports": true}'),
('wakil_kurikulum', 'Wakil Kurikulum',    'Mengelola kurikulum, jadwal, dan jurnal',
 '{"journals": ["read","verify"], "schedules": ["all"], "subjects": ["all"]}'),
('guru',            'Guru',               'Mengisi jurnal mengajar dan melihat data kelas',
 '{"journals": ["create","read","update"], "students": ["read"], "grades": ["all"]}'),
('guru_bk',         'Guru BK',            'Mengelola data konseling dan pembinaan siswa',
 '{"bk": ["all"], "students": ["read"]}'),
('wali_kelas',      'Wali Kelas',         'Melihat dan mengelola data siswa di kelasnya',
 '{"students": ["read"], "attendance": ["all"], "grades": ["read"]}'),
('siswa',           'Siswa',              'Melihat data diri, nilai, dan jadwal',
 '{"own_profile": true, "own_grades": true, "schedules": ["read"]}'),
('orang_tua',       'Orang Tua',          'Melihat perkembangan anak',
 '{"child_profile": true, "child_grades": true, "child_bk": ["read"]}');

-- Academic Years
INSERT INTO academic_years (year_name, start_date, end_date, is_active) VALUES
('2022/2023', '2022-07-11', '2023-06-30', FALSE),
('2023/2024', '2023-07-10', '2024-06-30', FALSE),
('2024/2025', '2024-07-15', '2025-06-30', TRUE);

-- Semesters for 2024/2025
INSERT INTO semesters (academic_year_id, semester_number, start_date, end_date, is_active) VALUES
(3, 1, '2024-07-15', '2024-12-20', FALSE),
(3, 2, '2025-01-06', '2025-06-30', TRUE);

-- Subjects
INSERT INTO subjects (code, name, category, grade_level, hours_per_week) VALUES
('MTK10',   'Matematika',                   'Wajib', 10, 4),
('IND10',   'Bahasa Indonesia',             'Wajib', 10, 4),
('ENG10',   'Bahasa Inggris',               'Wajib', 10, 3),
('FIS10',   'Fisika',                       'Wajib', 10, 3),
('KIM10',   'Kimia',                        'Wajib', 10, 3),
('BIO10',   'Biologi',                      'Wajib', 10, 3),
('SEJ10',   'Sejarah Indonesia',            'Wajib', 10, 2),
('PPKN10',  'Pendidikan Kewarganegaraan',   'Wajib', 10, 2),
('PJOK10',  'Pend. Jasmani Olahraga',       'Wajib', 10, 2),
('SBK10',   'Seni Budaya',                  'Wajib', 10, 2),
('MTK11',   'Matematika',                   'Wajib', 11, 4),
('IND11',   'Bahasa Indonesia',             'Wajib', 11, 4),
('ENG11',   'Bahasa Inggris',               'Wajib', 11, 3),
('FIS11',   'Fisika',                       'Wajib', 11, 3),
('KIM11',   'Kimia',                        'Wajib', 11, 3),
('MTK12',   'Matematika',                   'Wajib', 12, 4),
('IND12',   'Bahasa Indonesia',             'Wajib', 12, 4),
('ENG12',   'Bahasa Inggris',               'Wajib', 12, 3);

-- Users (password: Password123! = bcrypt hash)
-- All passwords are "Password123!" for demo
INSERT INTO users (id, username, email, password, full_name, phone, role_id, is_active) VALUES
('00000000-0000-0000-0000-000000000001', 'admin',        'admin@websekolah.id',        '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Administrator Sistem',      '081200000001', 1, TRUE),
('00000000-0000-0000-0000-000000000002', 'kepsek',       'kepsek@websekolah.id',       '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Drs. Hendra Kusuma, M.Pd', '081200000002', 2, TRUE),
('00000000-0000-0000-0000-000000000003', 'wakurkulum',   'kurikulum@websekolah.id',    '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Dra. Siti Rahayu, M.Pd',   '081200000003', 3, TRUE),
('00000000-0000-0000-0000-000000000004', 'guru_andi',    'andi@websekolah.id',         '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Andi Setiawan, S.Pd',       '081200000004', 4, TRUE),
('00000000-0000-0000-0000-000000000005', 'guru_dewi',    'dewi@websekolah.id',         '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Dewi Puspitasari, S.Pd',   '081200000005', 4, TRUE),
('00000000-0000-0000-0000-000000000006', 'guru_bk_rini', 'rini.bk@websekolah.id',     '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Rini Handayani, S.Psi',    '081200000006', 5, TRUE),
('00000000-0000-0000-0000-000000000007', 'guru_bk_budi', 'budi.bk@websekolah.id',     '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Budi Santoso, S.Pd',        '081200000007', 5, TRUE),
('00000000-0000-0000-0000-000000000008', 'wali_kelas_a', 'walikelas10a@websekolah.id', '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Ahmad Fajar, S.Pd',         '081200000008', 6, TRUE),
('00000000-0000-0000-0000-000000000009', 'siswa_budi',   'budi.s@websekolah.id',       '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Budi Prasetyo',             '081200000009', 7, TRUE),
('00000000-0000-0000-0000-000000000010', 'siswa_sari',   'sari.d@websekolah.id',       '$2a$10$AU9l.iFEQsGrNlt3F5.ITup8HCv9spw.taAnZTDrlhPvFit9JV9Cy', 'Sari Dewi',                 '081200000010', 7, TRUE);

-- Teachers
INSERT INTO teachers (id, user_id, nip, full_name, gender, birth_place, birth_date, phone, email, education, major, position, employment_status, join_date, is_active) VALUES
('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', '198501012010011001', 'Andi Setiawan, S.Pd',      'L', 'Makassar',  '1985-01-01', '081200000004', 'andi@websekolah.id',     'S1', 'Pendidikan Matematika',   'Guru Mata Pelajaran', 'PNS',      '2010-07-01', TRUE),
('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000005', '198703152012022001', 'Dewi Puspitasari, S.Pd',   'P', 'Surabaya',  '1987-03-15', '081200000005', 'dewi@websekolah.id',     'S1', 'Pendidikan Bahasa Inggris','Guru Mata Pelajaran', 'PNS',      '2012-07-01', TRUE),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000006', '199002202015032001', 'Rini Handayani, S.Psi',    'P', 'Bandung',   '1990-02-20', '081200000006', 'rini.bk@websekolah.id', 'S1', 'Bimbingan Konseling',     'Guru BK',             'PNS',      '2015-07-01', TRUE),
('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000007', '198812102016041001', 'Budi Santoso, S.Pd',       'L', 'Yogyakarta','1988-12-10', '081200000007', 'budi.bk@websekolah.id', 'S1', 'Bimbingan Konseling',     'Guru BK',             'PNS',      '2016-07-01', TRUE),
('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000008', '199205102017051001', 'Ahmad Fajar, S.Pd',        'L', 'Jakarta',   '1992-05-10', '081200000008', 'walikelas10a@websekolah.id','S1','Pendidikan Fisika',     'Guru Mata Pelajaran', 'Honorer',  '2017-07-01', TRUE);

-- Classes for 2024/2025
INSERT INTO classes (class_name, grade_level, major, academic_year_id, homeroom_teacher_id, capacity, room, is_active) VALUES
('X-A',     10, 'IPA',  3, '10000000-0000-0000-0000-000000000005', 36, 'R101', TRUE),
('X-B',     10, 'IPA',  3, '10000000-0000-0000-0000-000000000001', 36, 'R102', TRUE),
('X-C',     10, 'IPS',  3, '10000000-0000-0000-0000-000000000002', 36, 'R103', TRUE),
('XI-IPA-1',11, 'IPA',  3, '10000000-0000-0000-0000-000000000003', 36, 'R201', TRUE),
('XI-IPA-2',11, 'IPA',  3, '10000000-0000-0000-0000-000000000004', 36, 'R202', TRUE),
('XI-IPS-1',11, 'IPS',  3, NULL, 36, 'R203', TRUE),
('XII-IPA-1',12,'IPA',  3, NULL, 36, 'R301', TRUE),
('XII-IPS-1',12,'IPS',  3, NULL, 36, 'R302', TRUE);

-- Students
INSERT INTO students (id, user_id, nis, nisn, full_name, gender, birth_place, birth_date, religion, address, phone, email, father_name, father_phone, mother_name, mother_phone, status, entry_year) VALUES
('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000009', '2024001', '0091234001', 'Budi Prasetyo',          'L', 'Makassar',   '2008-03-15', 'Islam',     'Jl. Mawar No.1, Makassar',       '081200000009', 'budi.s@websekolah.id',   'Prasetyo',     '081300000001', 'Sunarti',      '081400000001', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000010', '2024002', '0091234002', 'Sari Dewi',              'P', 'Makassar',   '2008-05-20', 'Islam',     'Jl. Melati No.2, Makassar',       '081200000010', 'sari.d@websekolah.id',   'Dewa',         '081300000002', 'Suharti',      '081400000002', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000003', NULL, '2024003', '0091234003', 'Ahmad Rizky Fauzan',     'L', 'Gowa',       '2008-07-10', 'Islam',     'Jl. Dahlia No.3, Gowa',           '081200000011', NULL,                     'Fauzan',       '081300000003', 'Halimah',      '081400000003', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000004', NULL, '2024004', '0091234004', 'Nurul Fadillah',         'P', 'Makassar',   '2008-02-28', 'Islam',     'Jl. Anggrek No.4, Makassar',      '081200000012', NULL,                     'Amir',         '081300000004', 'Fatimah',      '081400000004', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000005', NULL, '2024005', '0091234005', 'Rendi Kurniawan',        'L', 'Bone',       '2008-11-03', 'Islam',     'Jl. Kamboja No.5, Makassar',      '081200000013', NULL,                     'Kurniawan',    '081300000005', 'Rahmawati',    '081400000005', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000006', NULL, '2024006', '0091234006', 'Putri Ayu Lestari',      'P', 'Makassar',   '2008-09-17', 'Kristen',   'Jl. Bougenville No.6, Makassar',  '081200000014', NULL,                     'Lestari',      '081300000006', 'Margaretha',   '081400000006', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000007', NULL, '2024007', '0091234007', 'Ilham Maulana',          'L', 'Pare-pare',  '2008-04-22', 'Islam',     'Jl. Teratai No.7, Makassar',      '081200000015', NULL,                     'Maulana',      '081300000007', 'Nurlaila',     '081400000007', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000008', NULL, '2024008', '0091234008', 'Fitria Ramadhani',       'P', 'Makassar',   '2008-12-01', 'Islam',     'Jl. Kenanga No.8, Makassar',      '081200000016', NULL,                     'Ramadhani',    '081300000008', 'Hartati',      '081400000008', 'Aktif', 2024),
('20000000-0000-0000-0000-000000000009', NULL, '2023001', '0081234001', 'Dimas Arya Pratama',     'L', 'Makassar',   '2007-06-08', 'Islam',     'Jl. Flamboyan No.9, Makassar',    '081200000017', NULL,                     'Arya',         '081300000009', 'Dewanti',      '081400000009', 'Aktif', 2023),
('20000000-0000-0000-0000-000000000010', NULL, '2023002', '0081234002', 'Annisa Putri Rahayu',    'P', 'Gowa',       '2007-08-14', 'Islam',     'Jl. Seruni No.10, Gowa',          '081200000018', NULL,                     'Rahayu',       '081300000010', 'Wahyuni',      '081400000010', 'Aktif', 2023),
('20000000-0000-0000-0000-000000000011', NULL, '2023003', '0081234003', 'Fajar Sidiq Ramadhan',   'L', 'Makassar',   '2007-01-30', 'Islam',     'Jl. Lotus No.11, Makassar',       '081200000019', NULL,                     'Ramadhan',     '081300000011', 'Sumarni',      '081400000011', 'Aktif', 2023),
('20000000-0000-0000-0000-000000000012', NULL, '2022001', '0071234001', 'Kevin Aditya Santoso',   'L', 'Makassar',   '2006-07-19', 'Kristen',   'Jl. Magnolia No.12, Makassar',    '081200000020', NULL,                     'Santoso',      '081300000012', 'Yulia',        '081400000012', 'Aktif', 2022);

-- Student-Class enrollment
INSERT INTO student_classes (student_id, class_id, academic_year_id, semester_id, is_active) VALUES
('20000000-0000-0000-0000-000000000001', 1, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000002', 1, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000003', 1, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000004', 2, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000005', 2, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000006', 3, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000007', 3, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000008', 3, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000009', 4, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000010', 4, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000011', 5, 3, 2, TRUE),
('20000000-0000-0000-0000-000000000012', 7, 3, 2, TRUE);

-- Teacher-Subject assignments
INSERT INTO teacher_subjects (teacher_id, subject_id, academic_year_id) VALUES
('10000000-0000-0000-0000-000000000001', 1,  3),
('10000000-0000-0000-0000-000000000001', 11, 3),
('10000000-0000-0000-0000-000000000002', 3,  3),
('10000000-0000-0000-0000-000000000002', 13, 3),
('10000000-0000-0000-0000-000000000005', 4,  3),
('10000000-0000-0000-0000-000000000005', 14, 3);

-- Teaching Journals sample data
INSERT INTO teaching_journals (id, teacher_id, class_id, subject_id, academic_year_id, semester_id, journal_date, meeting_number, start_time, end_time, topic, teaching_method, activities, student_count, status) VALUES
('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 1, 1, 3, 2, '2025-01-13', 1, '07:30', '09:30', 'Sistem Persamaan Linear Dua Variabel', 'Ceramah, Diskusi', 'Guru menjelaskan konsep SPLDV kemudian siswa mengerjakan latihan soal', 35, 'Verified'),
('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 1, 1, 3, 2, '2025-01-20', 2, '07:30', '09:30', 'Metode Substitusi dan Eliminasi SPLDV',  'Ceramah, Praktik',  'Penjelasan metode substitusi dilanjutkan metode eliminasi dengan contoh soal', 34, 'Verified'),
('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 2, 1, 3, 2, '2025-01-14', 1, '10:00', '12:00', 'Bilangan Berpangkat dan Bentuk Akar',    'Ceramah, Diskusi',  'Materi bilangan berpangkat dan operasi bentuk akar', 36, 'Submitted'),
('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', 1, 3, 3, 2, '2025-01-13', 1, '09:30', '11:00', 'Introduction to Simple Past Tense',      'Communicative',     'Teacher introduced simple past tense through dialogue practice', 35, 'Verified'),
('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002', 3, 3, 3, 2, '2025-01-15', 1, '07:30', '09:00', 'Expressing Opinions in English',         'Discussion',        'Students practice expressing opinions using various expressions', 34, 'Draft');

-- BK Cases sample data
INSERT INTO bk_cases (id, student_id, counselor_id, academic_year_id, semester_id, case_type, case_date, title, description, point_deduction, severity, status, follow_up_action) VALUES
('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000003', 3, 2, 'Pelanggaran', '2025-02-03', 'Tidak Memakai Seragam Lengkap', 'Siswa datang tidak memakai dasi dan topi sekolah selama 3 hari berturut-turut.', 10, 'Rendah',  'Selesai',       'Orang tua dipanggil, siswa diberikan peringatan lisan'),
('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000003', 3, 2, 'Pelanggaran', '2025-02-10', 'Berkelahi dengan Teman Sekelas', 'Siswa terlibat pertengkaran fisik dengan temannya di kantin sekolah.',           25, 'Tinggi',  'Dalam Proses',  'Pemanggilan orang tua, konseling intensif, pembuatan surat pernyataan'),
('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004', 3, 2, 'Masalah Akademik', '2025-01-20', 'Nilai Matematika Rendah Konsisten', 'Siswa mengalami kesulitan dalam memahami materi matematika, nilai UTS dibawah KKM.', 0, 'Sedang', 'Dalam Proses',  'Bimbingan belajar tambahan, koordinasi dengan guru mata pelajaran'),
('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000003', 3, 2, 'Prestasi',   '2025-03-05', 'Juara 1 Olimpiade Matematika Kota', 'Siswa meraih Juara 1 pada Olimpiade Matematika tingkat Kota.',                  0, 'Rendah',  'Selesai',       'Pemberian sertifikat dan penghargaan dari sekolah');

-- Update achievement points in bk_cases
UPDATE bk_cases SET point_addition = 50 WHERE id = '40000000-0000-0000-0000-000000000004';

-- BK Counseling Notes
INSERT INTO bk_counseling_notes (case_id, counselor_id, session_date, session_number, complaints, analysis, action_taken, result, next_session_plan) VALUES
('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', '2025-02-11', 1, 'Siswa mengaku tersinggung ucapan temannya yang merendahkan kemampuan akademiknya.', 'Siswa memiliki masalah kontrol emosi yang perlu dikerjakan. Tekanan akademik menjadi pemicu utama.', 'Konseling individual, diskusi tentang manajemen emosi dan penyelesaian konflik tanpa kekerasan.', 'Siswa mau mengakui kesalahan dan berjanji tidak mengulangi.', 'Sesi kedua bersama kedua belah pihak untuk mediasi'),
('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004', '2025-01-22', 1, 'Siswa merasa tidak mengerti materi matematika sejak awal semester. Takut bertanya di kelas.', 'Siswa mengalami math anxiety. Perlu pendekatan individual dan motivasi belajar.', 'Diskusi hambatan belajar, pemberian motivasi, rencana bimbingan belajar.', 'Siswa terlihat lebih terbuka dan mau mencoba bimbingan tambahan.', 'Monitoring perkembangan nilai, sesi kedua 2 minggu kemudian');

-- Student Violations
INSERT INTO student_violations (student_id, teacher_id, academic_year_id, violation_date, violation_type, description, points, sanction, status) VALUES
('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000003', 3, '2025-02-03', 'Seragam Tidak Lengkap', 'Tidak memakai dasi dan topi selama 3 hari', 10, 'Peringatan lisan, surat peringatan ke orang tua', 'Selesai'),
('20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000003', 3, '2025-02-10', 'Perkelahian',           'Terlibat perkelahian di kantin',            25, 'Skorsing 2 hari, surat perjanjian',                'Aktif'),
('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 3, '2025-01-28', 'Terlambat Masuk',       'Terlambat masuk 3x dalam seminggu',          5, 'Peringatan lisan',                                 'Selesai');

-- Student Achievements
INSERT INTO student_achievements (student_id, teacher_id, achievement_date, achievement_name, category, level, rank, organizer, points) VALUES
('20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000001', '2025-03-05', 'Olimpiade Matematika',         'Akademik',     'Kota',     'Juara 1', 'Dinas Pendidikan Kota',    50),
('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', '2025-02-20', 'Lomba Story Telling',          'Non-Akademik', 'Provinsi', 'Juara 2', 'Dinas Pendidikan Provinsi',40),
('20000000-0000-0000-0000-000000000001', NULL,                                   '2025-03-15', 'Turnamen Futsal Pelajar',      'Olahraga',     'Kota',     'Juara 3', 'KONI Kota',                30),
('20000000-0000-0000-0000-000000000010', NULL,                                   '2025-04-10', 'Lomba Karya Ilmiah Remaja',    'Akademik',     'Provinsi', 'Juara 1', 'LPMP Provinsi',            50);

-- Schedules
INSERT INTO schedules (class_id, subject_id, teacher_id, academic_year_id, semester_id, day_of_week, start_time, end_time, room) VALUES
(1, 1,  '10000000-0000-0000-0000-000000000001', 3, 2, 1, '07:30', '09:30', 'R101'),
(1, 3,  '10000000-0000-0000-0000-000000000002', 3, 2, 1, '09:30', '11:00', 'R101'),
(1, 4,  '10000000-0000-0000-0000-000000000005', 3, 2, 2, '07:30', '09:00', 'LAB1'),
(1, 1,  '10000000-0000-0000-0000-000000000001', 3, 2, 3, '07:30', '09:30', 'R101'),
(1, 3,  '10000000-0000-0000-0000-000000000002', 3, 2, 4, '10:00', '11:30', 'R101'),
(2, 1,  '10000000-0000-0000-0000-000000000001', 3, 2, 1, '10:00', '12:00', 'R102'),
(3, 3,  '10000000-0000-0000-0000-000000000002', 3, 2, 2, '07:30', '09:00', 'R103');

-- Grades
INSERT INTO grades (student_id, subject_id, class_id, teacher_id, academic_year_id, semester_id, exam_type, exam_date, score) VALUES
('20000000-0000-0000-0000-000000000001', 1, 1, '10000000-0000-0000-0000-000000000001', 3, 2, 'Harian', '2025-02-14', 85.0),
('20000000-0000-0000-0000-000000000001', 1, 1, '10000000-0000-0000-0000-000000000001', 3, 2, 'UTS',    '2025-03-10', 78.5),
('20000000-0000-0000-0000-000000000001', 3, 1, '10000000-0000-0000-0000-000000000002', 3, 2, 'Harian', '2025-02-17', 90.0),
('20000000-0000-0000-0000-000000000002', 1, 1, '10000000-0000-0000-0000-000000000001', 3, 2, 'Harian', '2025-02-14', 92.0),
('20000000-0000-0000-0000-000000000002', 1, 1, '10000000-0000-0000-0000-000000000001', 3, 2, 'UTS',    '2025-03-10', 88.0),
('20000000-0000-0000-0000-000000000003', 1, 1, '10000000-0000-0000-0000-000000000001', 3, 2, 'Harian', '2025-02-14', 60.0),
('20000000-0000-0000-0000-000000000003', 1, 1, '10000000-0000-0000-0000-000000000001', 3, 2, 'UTS',    '2025-03-10', 55.0),
('20000000-0000-0000-0000-000000000009', 11, 4, '10000000-0000-0000-0000-000000000001', 3, 2, 'Harian', '2025-02-14', 98.0),
('20000000-0000-0000-0000-000000000009', 11, 4, '10000000-0000-0000-0000-000000000001', 3, 2, 'UTS',    '2025-03-10', 97.0);

-- Activity Logs sample
INSERT INTO activity_logs (user_id, action, module, entity_type, status) VALUES
('00000000-0000-0000-0000-000000000001', 'LOGIN',  'auth',     'session',  'Success'),
('00000000-0000-0000-0000-000000000004', 'LOGIN',  'auth',     'session',  'Success'),
('00000000-0000-0000-0000-000000000004', 'CREATE', 'journals', 'teaching_journal', 'Success'),
('00000000-0000-0000-0000-000000000006', 'LOGIN',  'auth',     'session',  'Success'),
('00000000-0000-0000-0000-000000000006', 'CREATE', 'bk',       'bk_case',  'Success');
