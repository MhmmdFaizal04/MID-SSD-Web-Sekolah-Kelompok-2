import { useQuery } from '@tanstack/react-query'
import api from '../../api/axios'
import { Heart, AlertTriangle, Star, MessageCircle, TrendingUp, BarChart3 } from 'lucide-react'

const SEVERITY_BADGE = {
  'Rendah':  'badge-gray',
  'Sedang':  'badge-yellow',
  'Tinggi':  'bg-orange-100 text-orange-700 text-xs font-medium px-2 py-0.5 rounded-full',
  'Kritis':  'bg-red-100 text-red-700 text-xs font-medium px-2 py-0.5 rounded-full',
}

export default function BKRekap() {
  const { data, isLoading } = useQuery({
    queryKey: ['bk-summary'],
    queryFn: () => api.get('/bk/cases/summary').then(r => r.data.data),
  })

  const s = data?.summary || {}
  const byClass = data?.byClass || []

  const statCards = [
    { label: 'Total Kasus',      value: +(s.total_cases     || 0), icon: Heart,          color: 'bg-blue-100 text-blue-600' },
    { label: 'Pelanggaran',      value: +(s.pelanggaran     || 0), icon: AlertTriangle,  color: 'bg-red-100 text-red-600' },
    { label: 'Konseling',        value: +(s.konseling       || 0), icon: MessageCircle,  color: 'bg-purple-100 text-purple-600' },
    { label: 'Prestasi',         value: +(s.prestasi        || 0), icon: Star,           color: 'bg-yellow-100 text-yellow-600' },
    { label: 'Masalah Akademik', value: +(s.masalah_akademik|| 0), icon: TrendingUp,     color: 'bg-orange-100 text-orange-600' },
    { label: 'Kasus Serius',     value: +(s.kasus_serius    || 0), icon: AlertTriangle,  color: 'bg-rose-100 text-rose-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Rekap Kasus BK</h1>
          <p className="page-subtitle">Rekapitulasi bimbingan konseling per siswa dan per kelas</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><div className="spinner w-10 h-10" /></div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {statCards.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="card p-4 flex flex-col items-center text-center gap-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon size={18} />
                </div>
                <div className="text-2xl font-bold text-slate-800">{value}</div>
                <div className="text-xs text-slate-500 leading-tight">{label}</div>
              </div>
            ))}
          </div>

          {/* Status summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                <BarChart3 size={16} /> Status Kasus
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Terbuka',      value: +(s.terbuka      || 0), color: 'bg-yellow-500' },
                  { label: 'Dalam Proses', value: +(s.dalam_proses || 0), color: 'bg-blue-500'   },
                  { label: 'Selesai',      value: +(s.selesai      || 0), color: 'bg-green-500'  },
                  { label: 'Ditutup',      value: +(s.ditutup      || 0), color: 'bg-slate-400'  },
                ].map(item => {
                  const total = +(s.total_cases || 0)
                  const pct = total > 0 ? Math.round((item.value / total) * 100) : 0
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-600">{item.label}</span>
                        <span className="font-medium text-slate-800">{item.value} <span className="text-slate-400 font-normal">({pct}%)</span></span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* By class */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                <Heart size={16} /> Kasus per Kelas
              </h3>
              {byClass.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-4">Tidak ada data</p>
              ) : (
                <div className="space-y-2">
                  {byClass.map((row, i) => {
                    const maxVal = byClass[0]?.total_cases || 1
                    const pct = Math.round((row.total_cases / maxVal) * 100)
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-sm text-slate-600 w-20 flex-shrink-0">{row.class_name || 'N/A'}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                          <div className="h-2 rounded-full bg-rose-400" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-sm font-medium text-slate-700 w-6 text-right">{row.total_cases}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
