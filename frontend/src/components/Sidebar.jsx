import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  LayoutDashboard, Users, GraduationCap, BookOpen,
  Heart, BarChart3, Calendar, Shield, Activity,
  ChevronDown, School, X, UserCog, ClipboardList, Home
} from 'lucide-react'
import { useState } from 'react'

const MENUS = [
  {
    group: 'Utama',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin','kepala_sekolah','wakil_kurikulum','guru','guru_bk','wali_kelas','siswa'] },
    ]
  },
  {
    group: 'Kesiswaan',
    items: [
      { to: '/kesiswaan/siswa',  label: 'Data Siswa',  icon: GraduationCap, roles: ['admin','kepala_sekolah','wakil_kurikulum','guru','guru_bk','wali_kelas'] },
      { to: '/kesiswaan/kelas',  label: 'Data Kelas',  icon: School,        roles: ['admin','kepala_sekolah','wakil_kurikulum','guru','guru_bk','wali_kelas'] },
    ]
  },
  {
    group: 'Jurnal Mengajar',
    items: [
      { to: '/jurnal',       label: 'Jurnal Mengajar', icon: BookOpen,      end: true, roles: ['admin','kepala_sekolah','wakil_kurikulum','guru','wali_kelas'] },
      { to: '/jurnal/rekap', label: 'Rekap Jurnal',    icon: ClipboardList, end: true, roles: ['admin','kepala_sekolah','wakil_kurikulum'] },
    ]
  },
  {
    group: 'Bimbingan Konseling',
    items: [
      { to: '/bk/kasus', label: 'Kasus BK',   icon: Heart,     end: true, roles: ['admin','kepala_sekolah','guru_bk','wali_kelas'] },
      { to: '/bk/rekap', label: 'Rekap BK',   icon: BarChart3, end: true, roles: ['admin','kepala_sekolah','wakil_kurikulum','guru_bk'] },
    ]
  },
  {
    group: 'Akademik',
    items: [
      { to: '/akademik/nilai',   label: 'Nilai Siswa',      icon: BarChart3, roles: ['admin','kepala_sekolah','wakil_kurikulum','guru','wali_kelas','siswa'] },
      { to: '/akademik/jadwal',  label: 'Jadwal',           icon: Calendar,  roles: [] }, // all roles
      { to: '/akademik/mapel',   label: 'Mata Pelajaran',   icon: BookOpen,  roles: ['admin','wakil_kurikulum'] },
    ]
  },
  {
    group: 'Manajemen',
    items: [
      { to: '/manajemen/pengguna', label: 'Pengguna',    icon: UserCog,  roles: ['admin'] },
      { to: '/manajemen/log',      label: 'Audit Log',   icon: Activity, roles: ['admin', 'kepala_sekolah'] },
    ]
  },
  {
    group: 'Portal Orang Tua',
    items: [
      { to: '/orang-tua', label: 'Perkembangan Anak', icon: Home, roles: ['orang_tua'] },
    ]
  },
]

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth()
  const location = useLocation()

  const roleColors = {
    admin: 'bg-red-500/20 text-red-200',
    kepala_sekolah: 'bg-purple-500/20 text-purple-200',
    wakil_kurikulum: 'bg-blue-500/20 text-blue-200',
    guru: 'bg-emerald-500/20 text-emerald-200',
    guru_bk: 'bg-amber-500/20 text-amber-200',
    wali_kelas: 'bg-teal-500/20 text-teal-200',
    siswa: 'bg-sky-500/20 text-sky-200',
    orang_tua: 'bg-pink-500/20 text-pink-200',
  }

  const visibleMenus = MENUS.map(group => ({
    ...group,
    items: group.items.filter(item =>
      item.roles.length === 0 || item.roles.includes(user?.role_name)
    )
  })).filter(g => g.items.length > 0)

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-30
        w-64 flex flex-col shadow-sidebar
        transform transition-transform duration-300 ease-in-out
        ${open ? 'translate-x-0' : '-translate-x-full'}
      `}
      style={{ background: 'linear-gradient(180deg, #162d47 0%, #0f1f33 100%)' }}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center flex-shrink-0 ring-1 ring-white/20">
            <School size={20} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white font-bold text-sm leading-tight tracking-wide">WebSekolah</div>
            <div className="text-blue-200/60 text-[11px] truncate">Sistem Informasi Sekolah</div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors" aria-label="Tutup sidebar">
            <X size={16} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin">
          {visibleMenus.map((group) => (
            <div key={group.group}>
              <div className="sidebar-group-title">{group.group}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end ?? true}
                  className={({ isActive }) =>
                    `sidebar-item ${isActive ? 'active' : ''}`
                  }
                  onClick={() => window.innerWidth < 1024 && onClose()}
                >
                  <item.icon size={17} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* User info */}
        <div className="border-t border-white/10 px-4 py-3 mx-0">
          <div className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center flex-shrink-0 ring-2 ring-white/20">
              <span className="text-white font-bold text-xs">
                {user?.full_name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-xs font-semibold truncate leading-tight">{user?.full_name}</div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium mt-0.5 inline-block ${roleColors[user?.role_name] || 'bg-white/10 text-white'}`}>
                {user?.role_display}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
