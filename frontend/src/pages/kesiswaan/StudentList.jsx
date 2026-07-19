import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import DataTable from '../../components/DataTable'
import StatCard from '../../components/StatCard'
import { GraduationCap, Plus, Edit, Trash2, Download, Upload, X, AlertTriangle, UserCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'

const STATUS_BADGE = {
  Aktif:   'badge-green',
  Pindah:  'badge-yellow',
  Lulus:   'badge-blue',
  Keluar:  'badge-red',
  Meninggal: 'badge-gray',
}

function ImportModal({ onClose }) {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const fileRef = useRef()
  const qc = useQueryClient()

  async function handleImport() {
    if (!file) return toast.error('Pilih file CSV terlebih dahulu.')
    setLoading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await api.post('/students/import', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      setResult(res.data)
      qc.invalidateQueries(['students'])
      toast.success(res.data.message)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal import.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md z-10 modal-scroll">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-800">Import Data Siswa</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors" aria-label="Tutup"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700 space-y-1">
            <p className="font-medium">Format CSV yang diterima:</p>
            <p>Kolom wajib: <code>nis</code>, <code>nama_lengkap</code>, <code>lp</code> (L/P)</p>
            <p>Kolom opsional: <code>status</code> (default: Aktif)</p>
            <p>Baris pertama harus berisi nama kolom (header).</p>
          </div>

          <div>
            <label htmlFor="import-file" className="form-label">File CSV</label>
            <button
              type="button"
              className="w-full border-2 border-dashed border-slate-200 rounded-xl p-6 text-center cursor-pointer hover:border-navy-400 transition-colors focus-visible:ring-2 focus-visible:ring-navy-400 focus-visible:outline-none"
              onClick={() => fileRef.current?.click()}
              aria-label={file ? `File terpilih: ${file.name}. Klik untuk ganti` : 'Pilih file CSV'}
            >
              <Upload size={24} className="text-slate-300 mx-auto mb-2" aria-hidden="true" />
              {file ? (
                <p className="text-sm font-medium text-navy-600">{file.name}</p>
              ) : (
                <p className="text-sm text-slate-400">Klik untuk pilih file CSV</p>
              )}
            </button>
            <input
              id="import-file"
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={e => { setFile(e.target.files[0]); setResult(null) }}
            />
          </div>

          {result && (
            <div className={`rounded-xl p-3 text-sm ${result.success ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
              <p className="font-medium">{result.message}</p>
              {result.data?.errors?.length > 0 && (
                <ul className="mt-2 text-xs space-y-0.5 list-disc list-inside">
                  {result.data.errors.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button onClick={onClose} className="btn-secondary">Tutup</button>
            <button onClick={handleImport} className="btn-primary" disabled={loading || !file}>
              {loading ? <span className="spinner w-4 h-4" /> : <><Upload size={14} /> Import</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function StudentList() {
  const { isRole } = useAuth()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [showImport, setShowImport] = useState(false)
  const canExport = isRole('admin', 'kepala_sekolah', 'wakil_kurikulum')
  const [exporting, setExporting] = useState(false)

  async function handleExport() {
    setExporting(true)
    try {
      const res = await api.get('/students/export', {
        params: { status: statusFilter || undefined, search: search || undefined },
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `data-siswa-${new Date().toISOString().slice(0,10)}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success('Data siswa berhasil diexport.')
    } catch {
      toast.error('Gagal mengexport data.')
    } finally {
      setExporting(false)
    }
  }

  const canEdit = isRole('admin', 'wakil_kurikulum')

  const { data, isLoading } = useQuery({
    queryKey: ['students', page, search, statusFilter],
    queryFn: () => api.get('/students', { params: { page, limit: 15, search, status: statusFilter || undefined } }).then(r => r.data),
    keepPreviousData: true,
  })

  const { data: stats } = useQuery({
    queryKey: ['students-stats'],
    queryFn: () => api.get('/students/stats').then(r => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/students/${id}`),
    onSuccess: () => { toast.success('Siswa dihapus.'); qc.invalidateQueries(['students']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menghapus siswa.'),
  })

  function handleDelete(student) {
    if (confirm(`Hapus siswa "${student.full_name}"? Tindakan ini tidak bisa dibatalkan.`)) {
      deleteMutation.mutate(student.id)
    }
  }

  const columns = [
    { key: 'nis',       label: 'NIS',        width: 90,  render: v => <span className="font-mono text-xs">{v}</span> },
    { key: 'full_name', label: 'Nama Lengkap', render: (v, row) => (
      <div>
        <div className="font-semibold text-slate-800">{v}</div>
        <div className="text-xs text-slate-400">{row.nisn}</div>
      </div>
    )},
    { key: 'gender',    label: 'L/P',        width: 50,  render: v => v === 'L' ? '♂' : '♀' },
    { key: 'class_name',label: 'Kelas',       width: 90,  render: v => v ? <span className="badge-navy">{v}</span> : <span className="text-slate-300">—</span> },
    { key: 'academic_year', label: 'T. Ajaran', width: 110, render: v => <span className="text-xs text-slate-500">{v || '—'}</span> },
    { key: 'status',    label: 'Status',      width: 90,  render: v => <span className={STATUS_BADGE[v] || 'badge-gray'}>{v}</span> },
    { key: 'phone',     label: 'Telepon',     render: v => <span className="text-xs text-slate-500">{v || '—'}</span> },
    { key: 'actions',   label: '',            width: 100, render: (_, row) => (
      <div className="flex gap-1">
        {canEdit && (
          <Link to={`/kesiswaan/siswa/${row.id}/edit`} className="btn-ghost btn-sm btn-icon text-blue-500" title="Edit">
            <Edit size={14} />
          </Link>
        )}
        {isRole('admin') && (
          <button onClick={() => handleDelete(row)} className="btn-ghost btn-sm btn-icon text-red-500" title="Hapus">
            <Trash2 size={14} />
          </button>
        )}
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Data Siswa</h1>
          <p className="page-subtitle">Kelola data siswa seluruh angkatan</p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <button onClick={() => setShowImport(true)} className="btn-secondary">
              <Upload size={16} /> Import CSV
            </button>
          )}
          {canExport && (
            <button onClick={handleExport} disabled={exporting} className="btn-secondary">
              {exporting ? <span className="spinner w-4 h-4" /> : <><Download size={16} /> Export CSV</>}
            </button>
          )}
          {canEdit && (
            <Link to="/kesiswaan/siswa/tambah" className="btn-primary">
              <Plus size={16} /> Tambah Siswa
            </Link>
          )}
        </div>
      </div>

      {/* Stats */}
      {stats?.data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Siswa"   value={stats.data.summary?.total}     icon={GraduationCap} color="navy" />
          <StatCard label="Siswa Aktif"   value={stats.data.summary?.aktif}     icon={UserCheck}     color="green" />
          <StatCard label="Laki-laki"     value={stats.data.summary?.laki_laki} icon={GraduationCap} color="blue" />
          <StatCard label="Perempuan"     value={stats.data.summary?.perempuan} icon={GraduationCap} color="purple" />
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <GraduationCap size={18} />
            Daftar Siswa
          </h3>
          <div className="flex items-center gap-2">
            <select
              className="form-select w-36 py-1.5 text-xs"
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            >
              <option value="">Semua Status</option>
              {['Aktif','Pindah','Lulus','Keluar'].map(s => <option key={s}>{s}</option>)}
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
            onSearch={v => { setSearch(v); setPage(1) }}
            searchPlaceholder="Cari nama, NIS, NISN..."
          />
        </div>
      </div>

      {showImport && <ImportModal onClose={() => setShowImport(false)} />}
    </div>
  )
}
