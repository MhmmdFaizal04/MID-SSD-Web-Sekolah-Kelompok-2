import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/axios'
import DataTable from '../../components/DataTable'
import { Activity, Filter } from 'lucide-react'

const MODULE_BADGE = {
  AUTH: 'badge-blue', USERS: 'badge-purple', STUDENTS: 'badge-green',
  JOURNALS: 'badge-yellow', BK: 'badge-red', GRADES: 'badge-navy',
  ATTENDANCE: 'badge-gray', SCHEDULES: 'badge-gray',
}

export default function ActivityLog() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['activity-logs', page, search, moduleFilter, dateFrom, dateTo],
    queryFn: () => api.get('/users/logs', {
      params: { page, limit: 20, search, module: moduleFilter || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined }
    }).then(r => r.data),
    keepPreviousData: true,
  })

  const columns = [
    { key: 'username', label: 'Pengguna', width: 160,
      render: (v, row) => (
        <div>
          <div className="font-medium text-slate-800">{row.full_name}</div>
          <div className="text-xs text-slate-400 font-mono">@{v}</div>
        </div>
      )
    },
    { key: 'module', label: 'Modul', width: 110,
      render: v => <span className={MODULE_BADGE[v] || 'badge-gray'}>{v}</span>
    },
    { key: 'action', label: 'Aksi', width: 120,
      render: v => <span className="font-mono text-xs text-slate-600">{v}</span>
    },
    { key: 'description', label: 'Deskripsi',
      render: v => <span className="text-sm text-slate-600">{v}</span>
    },
    { key: 'ip_address', label: 'IP', width: 130,
      render: v => <span className="font-mono text-xs text-slate-400">{v}</span>
    },
    { key: 'created_at', label: 'Waktu', width: 155,
      render: v => v ? <span className="font-mono text-xs text-slate-500">{v.slice(0,19).replace('T',' ')}</span> : '—'
    },
  ]

  const modules = ['AUTH','USERS','STUDENTS','JOURNALS','BK','GRADES','ATTENDANCE','SCHEDULES']

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Log Aktivitas</h1>
          <p className="page-subtitle">Riwayat aktivitas dan audit trail seluruh pengguna</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <Activity size={18} /> Audit Log
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <select className="form-select w-36 py-1.5 text-xs" value={moduleFilter} onChange={e => { setModuleFilter(e.target.value); setPage(1) }}>
              <option value="">Semua Modul</option>
              {modules.map(m => <option key={m}>{m}</option>)}
            </select>
            <input type="date" className="form-input w-36 py-1.5 text-xs" value={dateFrom}
              onChange={e => { setDateFrom(e.target.value); setPage(1) }} placeholder="Dari tanggal" />
            <input type="date" className="form-input w-36 py-1.5 text-xs" value={dateTo}
              onChange={e => { setDateTo(e.target.value); setPage(1) }} placeholder="Sampai tanggal" />
          </div>
        </div>
        <div className="card-body pt-0">
          <DataTable
            columns={columns}
            data={data?.data || []}
            loading={isLoading}
            pagination={data?.meta}
            onPageChange={setPage}
            onSearch={v => { setSearch(v); setPage(1) }}
            searchPlaceholder="Cari pengguna, aksi, deskripsi..."
          />
        </div>
      </div>
    </div>
  )
}
