import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import DataTable from '../../components/DataTable'
import { Heart, Plus, AlertTriangle, CheckCircle, Clock } from 'lucide-react'
import StatCard from '../../components/StatCard'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'

const CASE_TYPE_BADGE = {
  Pelanggaran: 'badge-red', Konseling: 'badge-blue', Prestasi: 'badge-green',
  'Masalah Akademik': 'badge-yellow', 'Masalah Keluarga': 'badge-purple', Lainnya: 'badge-gray'
}
const SEVERITY_BADGE = { Rendah: 'badge-green', Sedang: 'badge-yellow', Tinggi: 'badge-red', Kritis: 'badge-red' }
const STATUS_BADGE   = { Terbuka: 'badge-yellow', 'Dalam Proses': 'badge-blue', Selesai: 'badge-green', Ditutup: 'badge-gray' }

export default function BKCaseList() {
  const { isRole } = useAuth()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [caseTypeFilter, setCaseTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const canManage = isRole('guru_bk', 'admin')

  const { data, isLoading } = useQuery({
    queryKey: ['bk-cases', page, search, caseTypeFilter, statusFilter],
    queryFn: () => api.get('/bk/cases', {
      params: { page, limit: 15, case_type: caseTypeFilter || undefined, status: statusFilter || undefined }
    }).then(r => r.data),
    keepPreviousData: true,
  })

  const { data: summary } = useQuery({
    queryKey: ['bk-summary'],
    queryFn: () => api.get('/bk/cases/summary').then(r => r.data),
    enabled: isRole('guru_bk', 'kepala_sekolah', 'admin', 'wakil_kurikulum'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/bk/cases/${id}`),
    onSuccess: () => { toast.success('Kasus dihapus.'); qc.invalidateQueries(['bk-cases']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  const columns = [
    { key: 'case_date',    label: 'Tanggal', width: 110, render: v => <span className="font-mono text-xs">{v?.slice(0,10)}</span> },
    { key: 'student_name', label: 'Siswa',
      render: (v, row) => <div><div className="font-medium">{v}</div><div className="text-xs text-slate-400">{row.nis} • {row.class_name}</div></div> },
    { key: 'case_type',  label: 'Jenis',   width: 130, render: v => <span className={CASE_TYPE_BADGE[v] || 'badge-gray'}>{v}</span> },
    { key: 'title',      label: 'Judul',   render: (v, row) => (
      <div>
        <Link to={`/bk/kasus/${row.id}`} className="font-medium text-navy-600 hover:underline">{v}</Link>
        <div className="text-xs text-slate-400">{row.counselor_name}</div>
      </div>
    )},
    { key: 'severity',   label: 'Tingkat', width: 90, render: v => <span className={SEVERITY_BADGE[v] || 'badge-gray'}>{v}</span> },
    { key: 'status',     label: 'Status',  width: 110, render: v => <span className={STATUS_BADGE[v] || 'badge-gray'}>{v}</span> },
    { key: 'actions',    label: '', width: 80,
      render: (_, row) => canManage ? (
        <div className="flex gap-1">
          <Link to={`/bk/kasus/${row.id}/edit`} className="btn-ghost btn-sm btn-icon text-blue-500" title="Edit">
            <span className="text-xs">Edit</span>
          </Link>
        </div>
      ) : null
    },
  ]

  const s = summary?.data?.summary || {}

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kasus BK</h1>
          <p className="page-subtitle">Data bimbingan konseling, pelanggaran, dan prestasi siswa</p>
        </div>
        {canManage && (
          <Link to="/bk/kasus/tambah" className="btn-primary">
            <Plus size={16} /> Tambah Kasus
          </Link>
        )}
      </div>

      {/* Stats */}
      {s.total !== undefined && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Kasus"  value={s.total}        icon={Heart}          color="navy" />
          <StatCard label="Terbuka"      value={s.terbuka}      icon={AlertTriangle}  color="amber" />
          <StatCard label="Pelanggaran"  value={s.pelanggaran}  icon={AlertTriangle}  color="red" />
          <StatCard label="Prestasi"     value={s.prestasi}     icon={CheckCircle}    color="green" />
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <Heart size={18} /> Daftar Kasus
          </h3>
          <div className="flex gap-2">
            <select className="form-select w-36 py-1.5 text-xs" value={caseTypeFilter}
              onChange={e => { setCaseTypeFilter(e.target.value); setPage(1) }}>
              <option value="">Semua Jenis</option>
              {['Pelanggaran','Konseling','Prestasi','Masalah Akademik','Masalah Keluarga'].map(t =>
                <option key={t}>{t}</option>)}
            </select>
            <select className="form-select w-36 py-1.5 text-xs" value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Semua Status</option>
              {['Terbuka','Dalam Proses','Selesai','Ditutup'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="card-body pt-0">
          <DataTable
            columns={columns}
            data={data?.data || []}
            loading={isLoading}
            pagination={data?.meta}
            onPageChange={setPage}
            searchPlaceholder="Cari siswa, kasus..."
          />
        </div>
      </div>
    </div>
  )
}
