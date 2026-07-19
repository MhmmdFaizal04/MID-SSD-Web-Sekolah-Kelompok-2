import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import api from '../api/axios'
import StatCard from '../components/StatCard'
import {
  GraduationCap, Users, BookOpen, Heart, School,
  CheckCircle, Clock, AlertTriangle, Trophy, BarChart3
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { format } from 'date-fns'
import { id } from 'date-fns/locale'

const STATUS_COLORS = { Aktif: '#10B981', Draft: '#94A3B8', Submitted: '#F59E0B', Verified: '#3B82F6' }
const BK_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6']

export default function Dashboard() {
  const { user } = useAuth()

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => api.get('/dashboard').then(r => r.data),
  })

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="spinner w-10 h-10" />
    </div>
  )

  const d = data?.data || {}
  const role = data?.role

  // ===================== ADMIN / KEPALA SEKOLAH =====================
  if (['admin', 'kepala_sekolah'].includes(role)) {
    const journalChartData = [
      { name: 'Draft',    value: parseInt(d.journalStats?.draft || 0),     fill: '#94A3B8' },
      { name: 'Diajukan', value: parseInt(d.journalStats?.submitted || 0), fill: '#F59E0B' },
      { name: 'Verified', value: parseInt(d.journalStats?.verified || 0),  fill: '#10B981' },
    ]
    const bkChartData = [
      { name: 'Pelanggaran', value: parseInt(d.bkStats?.pelanggaran || 0) },
      { name: 'Prestasi',    value: parseInt(d.bkStats?.prestasi || 0) },
      { name: 'Terbuka',     value: parseInt(d.bkStats?.terbuka || 0) },
    ]

    return (
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Ringkasan sistem — {format(new Date(), "EEEE, d MMMM yyyy", { locale: id })}
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Siswa"   value={d.stats?.students?.total}   icon={GraduationCap} color="navy" sub={`${d.stats?.students?.aktif} aktif`} />
          <StatCard label="Total Guru"    value={d.stats?.teachers?.total}   icon={Users}         color="blue" />
          <StatCard label="Kelas Aktif"   value={d.stats?.classes?.total}    icon={School}        color="purple" />
          <StatCard label="Pengguna"      value={d.stats?.users?.total}      icon={Users}         color="green" sub="Akun aktif" />
        </div>

        {/* Second row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Jurnal"  value={d.journalStats?.total}      icon={BookOpen}      color="amber" />
          <StatCard label="Jurnal Diverifikasi" value={d.journalStats?.verified} icon={CheckCircle} color="green" />
          <StatCard label="Kasus BK"      value={d.bkStats?.total}           icon={Heart}         color="red" sub={`${d.bkStats?.terbuka} terbuka`} />
          <StatCard label="Kasus Serius"  value={d.bkStats?.kasus_serius}    icon={AlertTriangle} color="red" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Students by class */}
          <div className="card lg:col-span-2">
            <div className="card-header">
              <h3 className="font-semibold text-slate-700">Jumlah Siswa per Kelas</h3>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={d.byClass} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="class_name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="jumlah_siswa" fill="#1E3A5F" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Journal status pie */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-slate-700">Status Jurnal</h3>
            </div>
            <div className="card-body flex items-center justify-center">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={journalChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value">
                    {journalChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" iconSize={8} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent journals */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-slate-700">Jurnal Terbaru</h3>
          </div>
          <div className="table-wrapper border-0">
            <table className="table">
              <thead><tr>
                <th>Tanggal</th><th>Guru</th><th>Kelas</th><th>Mata Pelajaran</th><th>Topik</th><th>Status</th>
              </tr></thead>
              <tbody>
                {d.recentJournals?.map((j, i) => (
                  <tr key={i}>
                    <td className="font-mono text-xs">{j.journal_date?.slice(0,10)}</td>
                    <td className="font-medium">{j.teacher_name}</td>
                    <td><span className="badge-navy">{j.class_name}</span></td>
                    <td>{j.subject_name}</td>
                    <td className="max-w-xs truncate text-slate-500">{j.topic}</td>
                    <td><JournalBadge status={j.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity log */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-slate-700">Aktivitas Terakhir</h3>
          </div>
          <div className="card-body space-y-2">
            {d.recentActivity?.map((a, i) => (
              <div key={i} className="flex items-center gap-3 py-1.5 border-b border-slate-50 last:border-0">
                <div className="w-2 h-2 rounded-full bg-navy-400 flex-shrink-0" />
                <span className="text-sm text-slate-700 flex-1">
                  <span className="font-medium">{a.full_name || a.username}</span>
                  {' '}<span className="text-slate-400">{a.action}</span>
                  {' '}<span className="text-slate-500">{a.module}</span>
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {a.created_at ? format(new Date(a.created_at), 'HH:mm') : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ===================== GURU / WALI KELAS =====================
  if (['guru', 'wali_kelas', 'wakil_kurikulum'].includes(role)) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Dashboard Guru</h1>
          <p className="page-subtitle">Selamat datang, {user?.full_name}.</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Jurnal"   value={d.journalStats?.total}    icon={BookOpen}    color="navy" />
          <StatCard label="Draft"          value={d.journalStats?.draft}    icon={Clock}       color="amber" />
          <StatCard label="Diajukan"       value={d.journalStats?.submitted} icon={AlertTriangle} color="blue" />
          <StatCard label="Diverifikasi"   value={d.journalStats?.verified} icon={CheckCircle} color="green" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <div className="card-header"><h3 className="font-semibold text-slate-700">Jurnal Terbaru</h3></div>
            <div className="table-wrapper border-0">
              <table className="table">
                <thead><tr><th>Tanggal</th><th>Kelas</th><th>Mapel</th><th>Status</th></tr></thead>
                <tbody>
                  {d.recentJournals?.map((j, i) => (
                    <tr key={i}>
                      <td className="font-mono text-xs">{j.journal_date?.slice(0,10)}</td>
                      <td><span className="badge-navy">{j.class_name}</span></td>
                      <td>{j.subject_name}</td>
                      <td><JournalBadge status={j.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3 className="font-semibold text-slate-700">Kelas yang Diajar</h3></div>
            <div className="card-body space-y-3">
              {d.myClasses?.map((c, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-10 h-10 rounded-lg bg-navy-500 text-white flex items-center justify-center font-bold text-sm">{c.grade_level}</div>
                  <div>
                    <div className="font-semibold text-slate-700">{c.class_name}</div>
                    <div className="text-xs text-slate-400">{c.student_count} siswa • {c.major}</div>
                  </div>
                </div>
              ))}
              {!d.myClasses?.length && <p className="text-slate-400 text-sm">Belum ada kelas terdaftar.</p>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ===================== GURU BK =====================
  if (role === 'guru_bk') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Dashboard BK</h1>
          <p className="page-subtitle">Selamat datang, {user?.full_name}.</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Kasus"   value={d.caseStats?.total}       icon={Heart}        color="navy" />
          <StatCard label="Terbuka"       value={d.caseStats?.terbuka}     icon={AlertTriangle} color="amber" />
          <StatCard label="Dalam Proses"  value={d.caseStats?.dalam_proses} icon={Clock}       color="blue" />
          <StatCard label="Selesai"       value={d.caseStats?.selesai}     icon={CheckCircle}  color="green" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Pelanggaran"  value={d.caseStats?.pelanggaran} icon={AlertTriangle} color="red" />
          <StatCard label="Prestasi"     value={d.caseStats?.prestasi}    icon={Trophy}        color="green" />
        </div>

        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Kasus Terbaru</h3></div>
          <div className="table-wrapper border-0">
            <table className="table">
              <thead><tr><th>Tanggal</th><th>Siswa</th><th>Jenis</th><th>Judul</th><th>Status</th></tr></thead>
              <tbody>
                {d.recentCases?.map((c, i) => (
                  <tr key={i}>
                    <td className="font-mono text-xs">{c.case_date?.slice(0,10)}</td>
                    <td className="font-medium">{c.student_name} <span className="text-slate-400 text-xs">({c.nis})</span></td>
                    <td><BkTypeBadge type={c.case_type} /></td>
                    <td className="max-w-xs truncate">{c.title}</td>
                    <td><BkStatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  // ===================== SISWA =====================
  if (role === 'siswa') {
    const dayNames = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
    return (
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Dashboard Siswa</h1>
          <p className="page-subtitle">Selamat datang, {user?.full_name}.</p>
        </div>
        {d.student && (
          <div className="card p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-navy-500 text-white flex items-center justify-center text-2xl font-bold">
                {d.student.full_name?.[0]}
              </div>
              <div>
                <div className="font-bold text-xl text-slate-800">{d.student.full_name}</div>
                <div className="text-slate-500 text-sm">NIS: {d.student.nis} | Kelas: {d.student.class_name || '—'}</div>
                <div className="text-slate-400 text-xs mt-1">{d.student.academic_year}</div>
              </div>
            </div>
          </div>
        )}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Jadwal Pelajaran</h3></div>
          <div className="table-wrapper border-0">
            <table className="table">
              <thead><tr><th>Hari</th><th>Waktu</th><th>Mata Pelajaran</th><th>Guru</th><th>Ruang</th></tr></thead>
              <tbody>
                {d.schedule?.map((s, i) => (
                  <tr key={i}>
                    <td className="font-medium">{dayNames[s.day_of_week]}</td>
                    <td className="font-mono text-xs">{s.start_time?.slice(0,5)} – {s.end_time?.slice(0,5)}</td>
                    <td>{s.subject_name}</td>
                    <td className="text-slate-500">{s.teacher_name}</td>
                    <td><span className="badge-gray">{s.room || '—'}</span></td>
                  </tr>
                ))}
                {!d.schedule?.length && <tr><td colSpan={5} className="text-center py-8 text-slate-400">Jadwal belum tersedia.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="text-center py-20 text-slate-400">
      <p>Selamat datang di WebSekolah.</p>
    </div>
  )
}

function JournalBadge({ status }) {
  const map = { Draft: 'badge-gray', Submitted: 'badge-yellow', Verified: 'badge-green' }
  return <span className={map[status] || 'badge-gray'}>{status}</span>
}
function BkTypeBadge({ type }) {
  const map = { Pelanggaran: 'badge-red', Konseling: 'badge-blue', Prestasi: 'badge-green', 'Masalah Akademik': 'badge-yellow', 'Masalah Keluarga': 'badge-purple' }
  return <span className={map[type] || 'badge-gray'}>{type}</span>
}
function BkStatusBadge({ status }) {
  const map = { Terbuka: 'badge-yellow', 'Dalam Proses': 'badge-blue', Selesai: 'badge-green', Ditutup: 'badge-gray' }
  return <span className={map[status] || 'badge-gray'}>{status}</span>
}
