import { Menu, Bell, LogOut, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import toast from 'react-hot-toast'

const PAGE_TITLES = {
  '/dashboard':                'Dashboard',
  '/kesiswaan/siswa':          'Data Siswa',
  '/kesiswaan/kelas':          'Data Kelas',
  '/jurnal':                   'Jurnal Mengajar',
  '/jurnal/rekap':             'Rekap Jurnal',
  '/bk/kasus':                 'Kasus BK',
  '/bk/rekap':                 'Rekap BK',
  '/akademik/nilai':           'Nilai Siswa',
  '/akademik/jadwal':          'Jadwal Pelajaran',
  '/manajemen/pengguna':       'Manajemen Pengguna',
  '/manajemen/log':            'Audit Log',
  '/orang-tua':                'Portal Orang Tua',
}

export default function Navbar({ onMenuClick, sidebarOpen }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dropOpen, setDropOpen] = useState(false)

  const pageTitle = Object.entries(PAGE_TITLES).find(([path]) =>
    location.pathname === path || location.pathname.startsWith(path + '/')
  )?.[1] || 'WebSekolah'

  async function handleLogout() {
    await logout()
    toast.success('Berhasil logout')
    navigate('/login')
  }

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4 gap-3 z-10 shadow-sm flex-shrink-0">
      {/* Hamburger / sidebar toggle */}
      <button
        onClick={onMenuClick}
        className="p-2 rounded-lg text-slate-500 hover:text-navy-600 hover:bg-navy-50 transition-colors"
        aria-label={sidebarOpen ? 'Sembunyikan sidebar' : 'Tampilkan sidebar'}
        title={sidebarOpen ? 'Sembunyikan sidebar' : 'Tampilkan sidebar'}
      >
        {sidebarOpen
          ? <PanelLeftClose size={20} />
          : <PanelLeftOpen  size={20} />}
      </button>

      {/* Page title */}
      <div className="hidden sm:flex items-center gap-2">
        <div className="w-px h-5 bg-slate-200" />
        <span className="text-sm font-semibold text-slate-700">{pageTitle}</span>
      </div>

      <div className="flex-1" />

      {/* Notification bell */}
      <button className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors relative" aria-label="Notifikasi">
        <Bell size={18} aria-hidden="true" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
      </button>

      {/* User dropdown */}
      <div className="relative">
        <button
          onClick={() => setDropOpen(!dropOpen)}
          className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-navy-400 to-navy-600 flex items-center justify-center ring-2 ring-navy-100">
            <span className="text-white font-bold text-sm">
              {user?.full_name?.[0]?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-semibold text-slate-800 leading-tight">{user?.full_name}</div>
            <div className="text-xs text-slate-500">{user?.role_display}</div>
          </div>
          <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${dropOpen ? 'rotate-180' : ''}`} />
        </button>

        {dropOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setDropOpen(false)} />
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 z-20 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                <div className="font-semibold text-sm text-slate-800">{user?.full_name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{user?.email}</div>
                <div className="text-xs text-navy-600 font-medium mt-1 bg-navy-50 inline-block px-2 py-0.5 rounded-full">{user?.role_display}</div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut size={15} />
                Keluar dari Sistem
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  )
}
