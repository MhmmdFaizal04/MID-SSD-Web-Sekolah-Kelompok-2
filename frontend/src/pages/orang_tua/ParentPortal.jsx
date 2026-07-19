import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/axios'
import { User, BookOpen, Calendar, Heart, ChevronRight, AlertTriangle, Star, MessageCircle } from 'lucide-react'

const DAYS = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const EXAM_BADGE = { Harian: 'badge-gray', UTS: 'badge-yellow', UAS: 'badge-navy', Praktik: 'badge-green', Tugas: 'bg-purple-100 text-purple-700 text-xs font-medium px-2 py-0.5 rounded-full', Proyek: 'bg-teal-100 text-teal-700 text-xs font-medium px-2 py-0.5 rounded-full' }
const BK_TYPE_ICON = { Pelanggaran: AlertTriangle, Prestasi: Star, Konseling: MessageCircle, 'Masalah Akademik': BookOpen }
const BK_BADGE = { Pelanggaran: 'bg-red-100 text-red-700', Prestasi: 'bg-yellow-100 text-yellow-700', Konseling: 'bg-purple-100 text-purple-700', 'Masalah Akademik': 'bg-orange-100 text-orange-700' }

export default function ParentPortal() {
  const [activeChild, setActiveChild] = useState(null)
  const [tab, setTab] = useState('grades')

  const { data: children, isLoading: loadingChildren } = useQuery({
    queryKey: ['parent-children'],
    queryFn: () => api.get('/parent/children').then(r => r.data.data),
  })

  // Set first child as active once data loads (onSuccess removed in React Query v5)
  useEffect(() => {
    if (children?.length > 0 && !activeChild) {
      setActiveChild(children[0].id)
    }
  }, [children])

  const { data: grades, isLoading: loadingGrades } = useQuery({
    queryKey: ['parent-grades', activeChild],
    queryFn: () => api.get(`/parent/children/${activeChild}/grades`).then(r => r.data.data),
    enabled: !!activeChild && tab === 'grades',
  })

  const { data: schedule, isLoading: loadingSchedule } = useQuery({
    queryKey: ['parent-schedule', activeChild],
    queryFn: () => api.get(`/parent/children/${activeChild}/schedule`).then(r => r.data.data),
    enabled: !!activeChild && tab === 'schedule',
  })

  const { data: bkCases, isLoading: loadingBK } = useQuery({
    queryKey: ['parent-bk', activeChild],
    queryFn: () => api.get(`/parent/children/${activeChild}/bk`).then(r => r.data.data),
    enabled: !!activeChild && tab === 'bk',
  })

  const selectedChild = children?.find(c => c.id === activeChild)

  // Group grades by subject
  const gradesBySubject = (grades || []).reduce((acc, g) => {
    if (!acc[g.subject_name]) acc[g.subject_name] = []
    acc[g.subject_name].push(g)
    return acc
  }, {})

  const byDay = DAYS.slice(1).map((day, i) => ({
    day, dayNum: i + 1,
    items: (schedule || []).filter(s => s.day_of_week === i + 1)
  }))

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Portal Orang Tua</h1>
          <p className="page-subtitle">Pantau perkembangan akademik dan pembinaan anak Anda</p>
        </div>
      </div>

      {loadingChildren ? (
        <div className="flex justify-center py-20"><div className="spinner w-10 h-10" /></div>
      ) : !children?.length ? (
        <div className="card p-12 text-center">
          <User size={48} className="text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">Akun ini belum terhubung dengan data siswa.</p>
          <p className="text-slate-400 text-sm mt-1">Hubungi administrator untuk menghubungkan akun dengan data anak.</p>
        </div>
      ) : (
        <>
          {/* Child selector */}
          {children.length > 1 && (
            <div className="flex gap-3 flex-wrap">
              {children.map(child => (
                <button
                  key={child.id}
                  onClick={() => setActiveChild(child.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all text-sm font-medium ${
                    activeChild === child.id
                      ? 'border-navy-600 bg-navy-50 text-navy-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-navy-300'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-navy-400 to-navy-600 flex items-center justify-center text-white text-xs font-bold">
                    {child.full_name[0]}
                  </div>
                  {child.full_name}
                </button>
              ))}
            </div>
          )}

          {/* Child info card */}
          {selectedChild && (
            <div className="card p-5 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-400 to-navy-600 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                {selectedChild.full_name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-slate-800 text-lg">{selectedChild.full_name}</h2>
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className="badge-navy">{selectedChild.class_name || 'Belum ada kelas'}</span>
                  <span className="badge-gray">NIS: {selectedChild.nis}</span>
                  <span className={selectedChild.status === 'Aktif' ? 'badge-green' : 'badge-gray'}>{selectedChild.status}</span>
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 flex">
              {[
                { id: 'grades',   label: 'Nilai',    icon: BookOpen },
                { id: 'schedule', label: 'Jadwal',   icon: Calendar },
                { id: 'bk',       label: 'Catatan BK', icon: Heart },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors ${
                    tab === t.id
                      ? 'border-navy-600 text-navy-700 bg-navy-50/50'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <t.icon size={15} aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {/* NILAI */}
              {tab === 'grades' && (
                loadingGrades ? <div className="flex justify-center py-10"><div className="spinner w-8 h-8" /></div>
                : !grades?.length ? <p className="text-slate-400 text-center py-10">Belum ada data nilai</p>
                : (
                  <div className="space-y-4">
                    {Object.entries(gradesBySubject).map(([subject, items]) => {
                      const avg = Math.round(items.reduce((s, g) => s + +g.score, 0) / items.length)
                      return (
                        <div key={subject} className="border border-slate-100 rounded-xl overflow-hidden">
                          <div className="bg-slate-50 px-4 py-2.5 flex items-center justify-between">
                            <span className="font-semibold text-slate-700 text-sm">{subject}</span>
                            <span className={`font-bold text-sm ${avg >= 75 ? 'text-green-600' : 'text-red-500'}`}>Rata-rata: {avg}</span>
                          </div>
                          <div className="divide-y divide-slate-50">
                            {items.map(g => (
                              <div key={g.id} className="px-4 py-2.5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className={EXAM_BADGE[g.exam_type] || 'badge-gray'}>{g.exam_type}</span>
                                  <span className="text-xs text-slate-400">{g.exam_date ? new Date(g.exam_date).toLocaleDateString('id-ID') : ''}</span>
                                </div>
                                <span className={`font-bold text-sm ${+g.score >= 75 ? 'text-green-600' : 'text-red-500'}`}>{g.score}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              )}

              {/* JADWAL */}
              {tab === 'schedule' && (
                loadingSchedule ? <div className="flex justify-center py-10"><div className="spinner w-8 h-8" /></div>
                : !schedule?.length ? <p className="text-slate-400 text-center py-10">Belum ada jadwal</p>
                : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {byDay.filter(d => d.items.length > 0).map(({ day, items }) => (
                      <div key={day} className="border border-slate-100 rounded-xl overflow-hidden">
                        <div className="bg-navy-50 px-4 py-2.5">
                          <span className="font-semibold text-navy-700 text-sm">{day}</span>
                          <span className="text-xs text-navy-400 ml-2">{items.length} sesi</span>
                        </div>
                        <div className="divide-y divide-slate-50">
                          {items.map(s => (
                            <div key={s.id} className="px-4 py-2.5">
                              <div className="font-medium text-sm text-slate-800">{s.subject_name}</div>
                              <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className="font-mono">{s.start_time?.slice(0,5)}–{s.end_time?.slice(0,5)}</span>
                                {s.room && <span>• {s.room}</span>}
                              </div>
                              <div className="text-xs text-slate-400 mt-0.5">{s.teacher_name || 'Belum ditentukan'}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {/* BK */}
              {tab === 'bk' && (
                loadingBK ? <div className="flex justify-center py-10"><div className="spinner w-8 h-8" /></div>
                : !bkCases?.length ? (
                  <div className="text-center py-10">
                    <Heart size={40} className="text-slate-200 mx-auto mb-2" />
                    <p className="text-slate-400">Tidak ada catatan BK</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bkCases.map(c => {
                      const Icon = BK_TYPE_ICON[c.case_type] || Heart
                      return (
                        <div key={c.id} className="border border-slate-100 rounded-xl p-4">
                          <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${BK_BADGE[c.case_type] || 'bg-gray-100 text-gray-600'}`}>
                              <Icon size={14} aria-hidden="true" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${BK_BADGE[c.case_type] || 'badge-gray'}`}>{c.case_type}</span>
                                <span className={c.status === 'Selesai' ? 'badge-green' : c.status === 'Terbuka' ? 'badge-yellow' : 'badge-navy'}>{c.status}</span>
                              </div>
                              <div className="font-medium text-slate-800 mt-1 text-sm">{c.title}</div>
                              <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
                                <span>{new Date(c.case_date).toLocaleDateString('id-ID')}</span>
                                <span>Konselor: {c.counselor_name || '—'}</span>
                                {c.parent_notified && <span className="text-green-600">Orang tua diberitahu</span>}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
