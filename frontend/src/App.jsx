import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import StudentList from './pages/kesiswaan/StudentList'
import StudentForm from './pages/kesiswaan/StudentForm'
import ClassList from './pages/kesiswaan/ClassList'
import JurnalList from './pages/jurnal/JurnalList'
import JurnalForm from './pages/jurnal/JurnalForm'
import JurnalRekap from './pages/jurnal/JurnalRekap'
import BKCaseList from './pages/bk/BKCaseList'
import BKCaseForm from './pages/bk/BKCaseForm'
import BKCaseDetail from './pages/bk/BKCaseDetail'
import BKRekap from './pages/bk/BKRekap'
import Grades from './pages/akademik/Grades'
import Schedule from './pages/akademik/Schedule'
import Subjects from './pages/akademik/Subjects'
import UserList from './pages/manajemen/UserList'
import UserForm from './pages/manajemen/UserForm'
import ActivityLog from './pages/manajemen/ActivityLog'
import ParentPortal from './pages/orang_tua/ParentPortal'

function RoleRedirect() {
  const { user } = useAuth()
  if (user?.role_name === 'orang_tua') return <Navigate to="/orang-tua" replace />
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<RoleRedirect />} />
          <Route path="dashboard" element={<Dashboard />} />

          {/* Kesiswaan */}
          <Route path="kesiswaan/siswa"         element={<StudentList />} />
          <Route path="kesiswaan/siswa/tambah"  element={<StudentForm />} />
          <Route path="kesiswaan/siswa/:id/edit" element={<StudentForm />} />
          <Route path="kesiswaan/kelas"         element={<ClassList />} />

          {/* Jurnal Mengajar */}
          <Route path="jurnal"                  element={<JurnalList />} />
          <Route path="jurnal/tambah"           element={<JurnalForm />} />
          <Route path="jurnal/:id/edit"         element={<JurnalForm />} />
          <Route path="jurnal/rekap"            element={<JurnalRekap />} />

          {/* BK */}
          <Route path="bk/kasus"                element={<BKCaseList />} />
          <Route path="bk/kasus/tambah"         element={<BKCaseForm />} />
          <Route path="bk/kasus/:id"            element={<BKCaseDetail />} />
          <Route path="bk/kasus/:id/edit"       element={<BKCaseForm />} />
          <Route path="bk/rekap"                element={<BKRekap />} />

          {/* Akademik */}
          <Route path="akademik/nilai"          element={<Grades />} />
          <Route path="akademik/jadwal"         element={<Schedule />} />
          <Route path="akademik/mapel"          element={<Subjects />} />

          {/* Manajemen */}
          <Route path="manajemen/pengguna"       element={<UserList />} />
          <Route path="manajemen/pengguna/tambah" element={<UserForm />} />
          <Route path="manajemen/pengguna/:id/edit" element={<UserForm />} />
          <Route path="manajemen/log"           element={<ActivityLog />} />

          {/* Portal Orang Tua */}
          <Route path="orang-tua"               element={<ParentPortal />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
