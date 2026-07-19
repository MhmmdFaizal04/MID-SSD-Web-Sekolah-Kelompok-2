import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/axios'
import { BarChart3, BookOpen, CheckCircle, Clock, FileText, Users } from 'lucide-react'

export default function JurnalRekap() {
  const [filterTeacher, setFilterTeacher] = useState('')

  const { data: summary, isLoading } = useQuery({
    queryKey: ['journals-summary'],
    queryFn: () => api.get('/journals/summary').then(r => r.data.data),
  })

  const filtered = (summary || []).filter(row =>
    !filterTeacher || row.teacher_name?.toLowerCase().includes(filterTeacher.toLowerCase())
  )

  const totals = (summary || []).reduce((acc, r) => ({
    total: acc.total + (+r.total_journals || 0),
    verified: acc.verified + (+r.verified || 0),
    submitted: acc.submitted + (+r.submitted || 0),
    draft: acc.draft + (+r.draft || 0),
  }), { total: 0, verified: 0, submitted: 0, draft: 0 })

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Rekap Jurnal Mengajar</h1>
          <p className="page-subtitle">Rekapitulasi jurnal per guru dan per kelas</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <FileText size={18} className="text-blue-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800">{totals.total}</div>
            <div className="text-xs text-slate-500">Total Jurnal</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
            <CheckCircle size={18} className="text-green-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800">{totals.verified}</div>
            <div className="text-xs text-slate-500">Terverifikasi</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
            <Clock size={18} className="text-yellow-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800">{totals.submitted}</div>
            <div className="text-xs text-slate-500">Menunggu Verifikasi</div>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <BookOpen size={18} className="text-slate-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800">{totals.draft}</div>
            <div className="text-xs text-slate-500">Draft</div>
          </div>
        </div>
      </div>

      {/* Tabel rekap */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <BarChart3 size={18} /> Rekap Per Guru
          </h3>
          <input
            type="text"
            className="form-input w-48 py-1.5 text-sm"
            placeholder="Cari nama guru…"
            aria-label="Cari nama guru"
            value={filterTeacher}
            onChange={e => setFilterTeacher(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12"><div className="spinner w-8 h-8" /></div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-slate-400 py-12">Tidak ada data</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Guru</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">NIP</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Total</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Verified</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Submitted</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Draft</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">% Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((row, i) => {
                  const pct = row.total_journals > 0
                    ? Math.round((row.verified / row.total_journals) * 100)
                    : 0
                  return (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-800">{row.teacher_name}</td>
                      <td className="px-4 py-3 text-slate-500 font-mono text-xs">{row.nip || '—'}</td>
                      <td className="px-4 py-3 text-center font-bold text-slate-700">{row.total_journals}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="badge-green">{row.verified}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="badge-yellow">{row.submitted}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="badge-gray">{row.draft}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-16 bg-slate-200 rounded-full h-1.5">
                            <div
                              className="h-1.5 rounded-full bg-green-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-600 w-8">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
