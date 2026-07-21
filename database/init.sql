-- =============================================================
-- WEB SEKOLAH TERINTEGRASI - DATABASE SCHEMA
-- Scalable System Design - MID SEMESTER
-- PostgreSQL 15
-- =============================================================
-- CREATE DATABASE websekolah;
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
-- SECTION 1: MASTER DATA - ROLES & USERS
-- =============================================================

CREATE TABLE roles (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(50) UNIQUE NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    permissions JSONB DEFAULT '{}',
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_roles_name ON roles(name);

CREATE TABLE users (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username    VARCHAR(50) UNIQUE NOT NULL,
    email       VARCHAR(100) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    full_name   VARCHAR(150) NOT NULL,
    phone       VARCHAR(20),
    avatar_url  VARCHAR(500),
    role_id     INTEGER REFERENCES roles(id) ON DELETE SET NULL,
    is_active   BOOLEAN DEFAULT TRUE,
    last_login  TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_is_active ON users(is_active);

-- =============================================================
-- SECTION 2: MASTER DATA - ACADEMIC STRUCTURE
-- =============================================================

CREATE TABLE academic_years (
    id          SERIAL PRIMARY KEY,
    year_name   VARCHAR(20) UNIQUE NOT NULL,  -- e.g. "2024/2025"
    start_date  DATE NOT NULL,
    end_date    DATE NOT NULL,
    is_active   BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_academic_years_active ON academic_years(is_active);

CREATE TABLE semesters (
    id              SERIAL PRIMARY KEY,
    academic_year_id INTEGER REFERENCES academic_years(id) ON DELETE CASCADE,
    semester_number  INTEGER NOT NULL CHECK (semester_number IN (1, 2)),
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL,
    is_active       BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(academic_year_id, semester_number)
);

CREATE INDEX idx_semesters_academic_year ON semesters(academic_year_id);
CREATE INDEX idx_semesters_active ON semesters(is_active);

-- =============================================================
-- SECTION 3: MASTER DATA - TEACHERS
-- =============================================================

CREATE TABLE teachers (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    nip         VARCHAR(30) UNIQUE NOT NULL,
    full_name   VARCHAR(150) NOT NULL,
    gender      VARCHAR(10) CHECK (gender IN ('L', 'P')),
    birth_place VARCHAR(100),
    birth_date  DATE,
    address     TEXT,
    phone       VARCHAR(20),
    email       VARCHAR(100),
    education   VARCHAR(50),
    major       VARCHAR(100),
    position    VARCHAR(100),          -- jabatan
    employment_status VARCHAR(50),     -- PNS, Honorer, dll
    join_date   DATE,
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_teachers_nip ON teachers(nip);
CREATE INDEX idx_teachers_user_id ON teachers(user_id);
CREATE INDEX idx_teachers_active ON teachers(is_active);

-- =============================================================
-- SECTION 4: MASTER DATA - SUBJECTS
-- =============================================================

CREATE TABLE subjects (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(20) UNIQUE NOT NULL,
    name        VARCHAR(100) NOT NULL,
    category    VARCHAR(50),           -- Wajib, Pilihan, Mulok
    grade_level INTEGER,               -- Tingkat kelas (10, 11, 12)
    hours_per_week INTEGER DEFAULT 2,
    description TEXT,
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_subjects_code ON subjects(code);
CREATE INDEX idx_subjects_grade ON subjects(grade_level);

-- =============================================================
-- SECTION 5: MASTER DATA - CLASSES
-- =============================================================

CREATE TABLE classes (
    id              SERIAL PRIMARY KEY,
    class_name      VARCHAR(20) NOT NULL,    -- e.g. "X-A", "XI-IPA-1"
    grade_level     INTEGER NOT NULL CHECK (grade_level BETWEEN 1 AND 12),
    major           VARCHAR(50),             -- IPA, IPS, Teknik, dll
    academic_year_id INTEGER REFERENCES academic_years(id),
    homeroom_teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    capacity        INTEGER DEFAULT 36,
    room            VARCHAR(20),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_classes_academic_year ON classes(academic_year_id);
CREATE INDEX idx_classes_homeroom ON classes(homeroom_teacher_id);
CREATE INDEX idx_classes_grade ON classes(grade_level);

-- Teacher-Subject assignment
CREATE TABLE teacher_subjects (
    id          SERIAL PRIMARY KEY,
    teacher_id  UUID REFERENCES teachers(id) ON DELETE CASCADE,
    subject_id  INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
    academic_year_id INTEGER REFERENCES academic_years(id),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(teacher_id, subject_id, academic_year_id)
);

-- =============================================================
-- SECTION 6: MASTER DATA - STUDENTS (KESISWAAN)
-- =============================================================

CREATE TABLE students (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    nis         VARCHAR(20) UNIQUE NOT NULL,
    nisn        VARCHAR(20) UNIQUE,
    full_name   VARCHAR(150) NOT NULL,
    gender      VARCHAR(10) CHECK (gender IN ('L', 'P')),
    birth_place VARCHAR(100),
    birth_date  DATE,
    religion    VARCHAR(30),
    address     TEXT,
    rt_rw       VARCHAR(10),
    village     VARCHAR(100),
    district    VARCHAR(100),
    city        VARCHAR(100),
    province    VARCHAR(100),
    postal_code VARCHAR(10),
    phone       VARCHAR(20),
    email       VARCHAR(100),
    photo_url   VARCHAR(500),
    -- Parent info
    father_name VARCHAR(150),
    father_job  VARCHAR(100),
    father_phone VARCHAR(20),
    mother_name VARCHAR(150),
    mother_job  VARCHAR(100),
    mother_phone VARCHAR(20),
    guardian_name VARCHAR(150),
    guardian_phone VARCHAR(20),
    -- Status
    status      VARCHAR(20) DEFAULT 'Aktif' CHECK (status IN ('Aktif', 'Pindah', 'Lulus', 'Keluar', 'Meninggal')),
    entry_year  INTEGER,
    entry_type  VARCHAR(20),           -- Baru, Pindahan
    parent_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_students_nis ON students(nis);
CREATE INDEX idx_students_nisn ON students(nisn);
CREATE INDEX idx_students_name ON students(full_name);
CREATE INDEX idx_students_status ON students(status);

-- Student-Class enrollment per academic year
CREATE TABLE student_classes (
    id              SERIAL PRIMARY KEY,
    student_id      UUID REFERENCES students(id) ON DELETE CASCADE,
    class_id        INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    academic_year_id INTEGER REFERENCES academic_years(id),
    semester_id     INTEGER REFERENCES semesters(id),
    enrolled_at     DATE DEFAULT CURRENT_DATE,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, class_id, academic_year_id)
);

CREATE INDEX idx_student_classes_student ON student_classes(student_id);
CREATE INDEX idx_student_classes_class ON student_classes(class_id);
CREATE INDEX idx_student_classes_year ON student_classes(academic_year_id);

-- =============================================================
-- SECTION 7: MODUL JURNAL MENGAJAR
-- =============================================================

CREATE TABLE teaching_journals (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id      UUID REFERENCES teachers(id) ON DELETE CASCADE,
    class_id        INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    subject_id      INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
    academic_year_id INTEGER REFERENCES academic_years(id),
    semester_id     INTEGER REFERENCES semesters(id),
    journal_date    DATE NOT NULL,
    meeting_number  INTEGER,
    start_time      TIME,
    end_time        TIME,
    topic           VARCHAR(500) NOT NULL,
    learning_objectives TEXT,
    teaching_method VARCHAR(200),      -- Ceramah, Diskusi, Praktikum, dll
    media_used      VARCHAR(200),      -- PPT, Video, Buku, dll
    activities      TEXT,              -- Uraian kegiatan pembelajaran
    student_count   INTEGER,
    absentees       TEXT,              -- Daftar siswa absen (JSON)
    notes           TEXT,
    status          VARCHAR(20) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Submitted', 'Verified')),
    verified_by     UUID REFERENCES users(id),
    verified_at     TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_journals_teacher ON teaching_journals(teacher_id);
CREATE INDEX idx_journals_class ON teaching_journals(class_id);
CREATE INDEX idx_journals_subject ON teaching_journals(subject_id);
CREATE INDEX idx_journals_date ON teaching_journals(journal_date);
CREATE INDEX idx_journals_academic_year ON teaching_journals(academic_year_id);
CREATE INDEX idx_journals_semester ON teaching_journals(semester_id);

-- =============================================================
-- SECTION 8: MODUL BK (BIMBINGAN KONSELING)
-- =============================================================

CREATE TABLE bk_cases (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id      UUID REFERENCES students(id) ON DELETE CASCADE,
    counselor_id    UUID REFERENCES teachers(id) ON DELETE SET NULL,
    academic_year_id INTEGER REFERENCES academic_years(id),
    semester_id     INTEGER REFERENCES semesters(id),
    case_type       VARCHAR(50) CHECK (case_type IN ('Pelanggaran', 'Konseling', 'Prestasi', 'Masalah Keluarga', 'Masalah Akademik', 'Lainnya')),
    case_date       DATE NOT NULL,
    title           VARCHAR(300) NOT NULL,
    description     TEXT NOT NULL,
    point_deduction INTEGER DEFAULT 0,  -- Pengurangan poin (untuk pelanggaran)
    point_addition  INTEGER DEFAULT 0,  -- Penambahan poin (untuk prestasi)
    severity        VARCHAR(20) DEFAULT 'Rendah' CHECK (severity IN ('Rendah', 'Sedang', 'Tinggi', 'Kritis')),
    status          VARCHAR(30) DEFAULT 'Terbuka' CHECK (status IN ('Terbuka', 'Dalam Proses', 'Selesai', 'Ditutup')),
    follow_up_action TEXT,
    follow_up_date  DATE,
    parent_notified BOOLEAN DEFAULT FALSE,
    parent_notified_at TIMESTAMP WITH TIME ZONE,
    notes           TEXT,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_bk_cases_student ON bk_cases(student_id);
CREATE INDEX idx_bk_cases_counselor ON bk_cases(counselor_id);
CREATE INDEX idx_bk_cases_type ON bk_cases(case_type);
CREATE INDEX idx_bk_cases_date ON bk_cases(case_date);
CREATE INDEX idx_bk_cases_status ON bk_cases(status);

CREATE TABLE bk_counseling_notes (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id     UUID REFERENCES bk_cases(id) ON DELETE CASCADE,
    counselor_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
    session_date DATE NOT NULL,
    session_number INTEGER,
    complaints  TEXT,
    analysis    TEXT,
    action_taken TEXT,
    result      TEXT,
    next_session_plan TEXT,
    is_confidential BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_counseling_notes_case ON bk_counseling_notes(case_id);

CREATE TABLE student_violations (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id  UUID REFERENCES students(id) ON DELETE CASCADE,
    teacher_id  UUID REFERENCES teachers(id) ON DELETE SET NULL,
    academic_year_id INTEGER REFERENCES academic_years(id),
    violation_date DATE NOT NULL,
    violation_type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    points      INTEGER DEFAULT 0,
    sanction    TEXT,
    status      VARCHAR(20) DEFAULT 'Aktif' CHECK (status IN ('Aktif', 'Selesai')),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_violations_student ON student_violations(student_id);
CREATE INDEX idx_violations_date ON student_violations(violation_date);

CREATE TABLE student_achievements (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id  UUID REFERENCES students(id) ON DELETE CASCADE,
    teacher_id  UUID REFERENCES teachers(id) ON DELETE SET NULL,
    achievement_date DATE NOT NULL,
    achievement_name VARCHAR(300) NOT NULL,
    category    VARCHAR(50),   -- Akademik, Non-Akademik, Seni, Olahraga
    level       VARCHAR(30),   -- Kelas, Sekolah, Kecamatan, Kota, Provinsi, Nasional, Internasional
    rank        VARCHAR(20),   -- Juara 1, 2, 3, Harapan
    organizer   VARCHAR(200),
    certificate_url VARCHAR(500),
    description TEXT,
    points      INTEGER DEFAULT 0,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_achievements_student ON student_achievements(student_id);
CREATE INDEX idx_achievements_date ON student_achievements(achievement_date);

-- =============================================================
-- SECTION 9: MODUL AKADEMIK
-- =============================================================

CREATE TABLE schedules (
    id          SERIAL PRIMARY KEY,
    class_id    INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    subject_id  INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
    teacher_id  UUID REFERENCES teachers(id) ON DELETE SET NULL,
    academic_year_id INTEGER REFERENCES academic_years(id),
    semester_id INTEGER REFERENCES semesters(id),
    day_of_week INTEGER CHECK (day_of_week BETWEEN 1 AND 6),  -- 1=Senin, 6=Sabtu
    start_time  TIME NOT NULL,
    end_time    TIME NOT NULL,
    room        VARCHAR(20),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_schedules_class ON schedules(class_id);
CREATE INDEX idx_schedules_teacher ON schedules(teacher_id);
CREATE INDEX idx_schedules_day ON schedules(day_of_week);

CREATE TABLE attendance (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id  UUID REFERENCES students(id) ON DELETE CASCADE,
    class_id    INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    subject_id  INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
    teacher_id  UUID REFERENCES teachers(id) ON DELETE SET NULL,
    journal_id  UUID REFERENCES teaching_journals(id) ON DELETE SET NULL,
    attendance_date DATE NOT NULL,
    status      VARCHAR(20) DEFAULT 'Hadir' CHECK (status IN ('Hadir', 'Sakit', 'Izin', 'Alpa')),
    notes       TEXT,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, journal_id)
);

CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_date ON attendance(attendance_date);
CREATE INDEX idx_attendance_class ON attendance(class_id);

CREATE TABLE grades (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id  UUID REFERENCES students(id) ON DELETE CASCADE,
    subject_id  INTEGER REFERENCES subjects(id) ON DELETE CASCADE,
    class_id    INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    teacher_id  UUID REFERENCES teachers(id) ON DELETE SET NULL,
    academic_year_id INTEGER REFERENCES academic_years(id),
    semester_id INTEGER REFERENCES semesters(id),
    exam_type   VARCHAR(30) CHECK (exam_type IN ('Harian', 'UTS', 'UAS', 'Praktik', 'Tugas', 'Proyek')),
    exam_date   DATE,
    score       NUMERIC(5,2) CHECK (score BETWEEN 0 AND 100),
    max_score   NUMERIC(5,2) DEFAULT 100,
    weight      NUMERIC(3,2) DEFAULT 1.0,
    notes       TEXT,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_grades_student ON grades(student_id);
CREATE INDEX idx_grades_subject ON grades(subject_id);
CREATE INDEX idx_grades_class ON grades(class_id);
CREATE INDEX idx_grades_academic_year ON grades(academic_year_id);
CREATE INDEX idx_grades_semester ON grades(semester_id);

-- =============================================================
-- SECTION 10: AUDIT LOG & ACTIVITY TRACKING
-- =============================================================

CREATE TABLE activity_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,       -- CREATE, READ, UPDATE, DELETE, LOGIN, LOGOUT
    module      VARCHAR(50) NOT NULL,        -- users, students, journals, bk, academic
    entity_id   VARCHAR(100),               -- ID of affected record
    entity_type VARCHAR(50),
    old_values  JSONB,
    new_values  JSONB,
    ip_address  INET,
    user_agent  TEXT,
    status      VARCHAR(20) DEFAULT 'Success' CHECK (status IN ('Success', 'Failed', 'Warning')),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_action ON activity_logs(action);
CREATE INDEX idx_activity_logs_module ON activity_logs(module);
CREATE INDEX idx_activity_logs_created ON activity_logs(created_at DESC);

-- =============================================================
-- TRIGGERS: Auto-update updated_at
-- =============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON teachers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_journals_updated_at BEFORE UPDATE ON teaching_journals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_bk_cases_updated_at BEFORE UPDATE ON bk_cases FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_counseling_notes_updated_at BEFORE UPDATE ON bk_counseling_notes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_violations_updated_at BEFORE UPDATE ON student_violations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_achievements_updated_at BEFORE UPDATE ON student_achievements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_schedules_updated_at BEFORE UPDATE ON schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON grades FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================
-- VIEWS: Useful database views
-- =============================================================

-- Active students with class info
CREATE VIEW v_students_with_class AS
SELECT
    s.id, s.nis, s.nisn, s.full_name, s.gender, s.status,
    s.birth_date, s.phone, s.email, s.photo_url,
    c.class_name, c.grade_level, c.major,
    ay.year_name AS academic_year,
    t.full_name AS homeroom_teacher,
    sc.enrolled_at
FROM students s
LEFT JOIN student_classes sc ON sc.student_id = s.id AND sc.is_active = TRUE
LEFT JOIN classes c ON c.id = sc.class_id
LEFT JOIN academic_years ay ON ay.id = sc.academic_year_id
LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id;

-- Journal summary per teacher
CREATE VIEW v_journal_summary AS
SELECT
    t.id AS teacher_id, t.full_name AS teacher_name,
    t.nip,
    c.class_name,
    sub.name AS subject_name,
    ay.year_name AS academic_year,
    sem.semester_number,
    COUNT(j.id) AS total_meetings,
    COUNT(CASE WHEN j.status = 'Verified' THEN 1 END) AS verified_count,
    MIN(j.journal_date) AS first_meeting,
    MAX(j.journal_date) AS last_meeting
FROM teaching_journals j
JOIN teachers t ON t.id = j.teacher_id
JOIN classes c ON c.id = j.class_id
JOIN subjects sub ON sub.id = j.subject_id
JOIN academic_years ay ON ay.id = j.academic_year_id
JOIN semesters sem ON sem.id = j.semester_id
GROUP BY t.id, t.full_name, t.nip, c.class_name, sub.name, ay.year_name, sem.semester_number;

-- BK summary per student
CREATE VIEW v_bk_student_summary AS
SELECT
    s.id AS student_id, s.nis, s.full_name,
    COUNT(bc.id) AS total_cases,
    COUNT(CASE WHEN bc.case_type = 'Pelanggaran' THEN 1 END) AS violation_count,
    COUNT(CASE WHEN bc.case_type = 'Prestasi' THEN 1 END) AS achievement_count,
    COUNT(CASE WHEN bc.case_type = 'Konseling' THEN 1 END) AS counseling_count,
    COALESCE(SUM(bc.point_deduction), 0) AS total_point_deduction,
    COALESCE(SUM(bc.point_addition), 0) AS total_point_addition
FROM students s
LEFT JOIN bk_cases bc ON bc.student_id = s.id
GROUP BY s.id, s.nis, s.full_name;

COMMENT ON DATABASE websekolah IS 'Web Sekolah Terintegrasi - Scalable System Design';
