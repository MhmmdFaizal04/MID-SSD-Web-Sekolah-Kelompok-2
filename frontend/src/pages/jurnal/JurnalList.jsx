import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import DataTable from '../../components/DataTable'
import { BookOpen, Plus, Edit, Trash2, CheckCircle, AlertTriangle, X, Eye, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'

const STATUS_BADGE = { Draft: 'badge-gray', Submitted: 'badge-yellow', Verified: 'badge-green' }

function DetailModal({ journal, canVerify, onVerify, verifying, onClose }) {
  const j = journal
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl z-10 modal-scroll max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-bold text-slate-800">Detail Jurnal Mengajar</h2>
            <p className="text-xs text-slate-400 mt-0.5">{j.teacher_name} — {j.class_name} — {j.subject_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={STATUS_BADGE[j.status] || 'badge-gray'}>{j.status}</span>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400" aria-label="Tutup"><X size={16} /></button>
          </div>
        </div>
        <div className="p-6 space-y-4 text-sm">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div><p className="text-xs text-slate-400">Tanggal</p><p className="font-medium">{j.journal_date?.slice(0,10)}</p></div>
            <div><p className="text-xs text-slate-400">Pertemuan</p><p className="font-medium">#{j.meeting_number || '—'}</p></div>
            <div><p className="text-xs text-slate-400">Jam</p><p className="font-mono font-medium">{j.start_time?.slice(0,5)} – {j.end_time?.slice(0,5)}</p></div>
            <div><p className="text-xs text-slate-400">Kelas</p><p className="font-medium">{j.class_name}</p></div>
            <div><p className="text-xs text-slate-400">Mata Pelajaran</p><p className="font-medium">{j.subject_name}</p></div>
            <div><p className="text-xs text-slate-400">Jumlah Siswa Hadir</p><p className="font-medium">{j.student_count || '—'}</p></div>
          </div>
          <hr className="border-slate-100" />
          <div><p className="text-xs text-slate-400 mb-1">Topik / Materi</p><p className="font-medium">{j.topic}</p></div>
          {j.learning_objectives && <div><p className="text-xs text-slate-400 mb-1">Tujuan Pembelajaran</p><p className="text-slate-700 whitespace-pre-wrap">{j.learning_objectives}</p></div>}
          <div className="grid grid-cols-2 gap-3">
            {j.teaching_method && <div><p className="text-xs text-slate-400 mb-1">Metode</p><p>{j.teaching_method}</p></div>}
            {j.media_used && <div><p className="text-xs text-slate-400 mb-1">Media</p><p>{j.media_used}</p></div>}
          </div>
          {j.activities && <div><p className="text-xs text-slate-400 mb-1">Uraian Kegiatan</p><p className="text-slate-700 whitespace-pre-wrap bg-slate-50 rounded-lg p-3">{j.activities}</p></div>}
          {j.notes && <div><p className="text-xs text-slate-400 mb-1">Catatan</p><p className="text-slate-600 italic">{j.notes}</p></div>}
          {j.verified_by_name && (
            <div className="bg-green-50 rounded-lg p-3 text-xs text-green-700">
              Diverifikasi oleh <strong>{j.verified_by_name}</strong>
            </div>
          )}
        </div>
        {canVerify && j.status === 'Submitted' && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end">
            <button onClick={onVerify} className="btn-success" disabled={verifying}>
              {verifying ? <span className="spinner w-4 h-4" /> : <><CheckCircle size={15} /> Verifikasi Jurnal</>}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function DeleteConfirmModal({ journal, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm z-10 p-6 modal-scroll">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-red-600" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Hapus Jurnal</h2>
            <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">{journal.topic}</p>
          </div>
        </div>
        <p className="text-sm text-slate-600 mb-6">Jurnal ini akan dihapus permanen dan tidak dapat dikembalikan.</p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="btn-secondary" disabled={loading}>Batal</button>
          <button onClick={onConfirm} className="btn-danger" disabled={loading} autoFocus>
            {loading ? <span className="spinner w-4 h-4" /> : 'Hapus'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function JurnalList() {
  const { isRole, user } = useAuth()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [detailId, setDetailId] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['journals', page, search, statusFilter],
    queryFn: () => api.get('/journals', { params: { page, limit: 15, search, status: statusFilter || undefined } }).then(r => r.data),
    keepPreviousData: true,
  })

  const { data: detailData } = useQuery({
    queryKey: ['journal-detail', detailId],
    queryFn: () => api.get(`/journals/${detailId}`).then(r => r.data.data),
    enabled: !!detailId,
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/journals/${id}`),
    onSuccess: () => { toast.success('Jurnal dihapus.'); qc.invalidateQueries(['journals']); setDeleteTarget(null) },
    onError: (err) => { toast.error(err.response?.data?.message || 'Gagal menghapus.'); setDeleteTarget(null) },
  })

  const verifyMutation = useMutation({
    mutationFn: (id) => api.patch(`/journals/${id}/verify`),
    onSuccess: () => {
      toast.success('Jurnal diverifikasi.')
      qc.invalidateQueries(['journals'])
      qc.invalidateQueries(['journal-detail', detailId])
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal memverifikasi.'),
  })

  const submitMutation = useMutation({
    mutationFn: (id) => api.put(`/journals/${id}`, { status: 'Submitted' }),
    onSuccess: () => { toast.success('Jurnal berhasil diajukan.'); qc.invalidateQueries(['journals']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal mengajukan jurnal.'),
  })

  const canAdd     = isRole('guru', 'wali_kelas', 'wakil_kurikulum', 'admin')
  const canVerify  = isRole('wakil_kurikulum', 'kepala_sekolah', 'admin')
  const isGuruRole = isRole('guru', 'wali_kelas')

  const canEditRow   = (row) => row.status !== 'Verified' && (isRole('admin', 'wakil_kurikulum') || (isGuruRole && row.teacher_user_id === user?.id))
  const canDeleteRow = (row) => row.status !== 'Verified' && (isRole('admin') || (isRole('guru') && row.teacher_user_id === user?.id))
  const canSubmitRow = (row) => row.status === 'Draft' && (isGuruRole && row.teacher_user_id === user?.id)

  const columns = [
    { key: 'journal_date', label: 'Tanggal', width: 100,
      render: v => <span className="font-mono text-xs">{v?.slice(0,10)}</span> },
    { key: 'teacher_name', label: 'Guru',
      render: (v, row) => <div><div className="font-medium text-sm">{v}</div><div className="text-xs text-slate-400">{row.nip}</div></div> },
    { key: 'class_name',   label: 'Kelas',   width: 75,
      render: v => <span className="badge-navy">{v}</span> },
    { key: 'subject_name', label: 'Mata Pelajaran', render: v => <span className="text-sm">{v}</span> },
    { key: 'topic', label: 'Topik',
      render: v => <span className="text-slate-600 text-xs line-clamp-2 max-w-xs">{v}</span> },
    { key: 'status', label: 'Status', width: 90,
      render: v => <span className={STATUS_BADGE[v] || 'badge-gray'}>{v}</span> },
    { key: 'actions', label: '', width: 130,
      render: (_, row) => (
        <div className="flex gap-1">
          {/* View detail */}
          <button onClick={() => setDetailId(row.id)}
            className="btn-ghost btn-sm btn-icon text-slate-500" title="Lihat Detail">
            <Eye size={13} />
          </button>
          {/* Verify (from list, for Submitted) */}
          {canVerify && row.status === 'Submitted' && (
            <button onClick={() => verifyMutation.mutate(row.id)}
              className="btn-success btn-sm btn-icon" title="Verifikasi"
              disabled={verifyMutation.isPending}>
              <CheckCircle size={13} />
            </button>
          )}
          {/* Submit (guru own Draft) */}
          {canSubmitRow(row) && (
            <button onClick={() => submitMutation.mutate(row.id)}
              className="btn-ghost btn-sm btn-icon text-amber-500" title="Ajukan Jurnal"
              disabled={submitMutation.isPending}>
              <Send size={13} />
            </button>
          )}
          {canEditRow(row) && (
            <Link to={`/jurnal/${row.id}/edit`} className="btn-ghost btn-sm btn-icon text-blue-500" title="Edit">
              <Edit size={13} />
            </Link>
          )}
          {canDeleteRow(row) && (
            <button onClick={() => setDeleteTarget(row)}
              className="btn-ghost btn-sm btn-icon text-red-500" title="Hapus">
              <Trash2 size={13} />
            </button>
          )}
        </div>
      )
    },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Jurnal Mengajar</h1>
          <p className="page-subtitle">Catatan aktivitas pembelajaran guru</p>
        </div>
        {canAdd && (
          <Link to="/jurnal/tambah" className="btn-primary">
            <Plus size={16} /> Tambah Jurnal
          </Link>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <BookOpen size={18} /> Daftar Jurnal
          </h3>
          <select
            className="form-select w-36 py-1.5 text-xs"
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          >
            <option value="">Semua Status</option>
            {['Draft','Submitted','Verified'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="card-body pt-0">
          <DataTable
            columns={columns}
            data={data?.data || []}
            loading={isLoading}
            pagination={data?.meta}
            onPageChange={setPage}
            onSearch={v => { setSearch(v); setPage(1) }}
            searchPlaceholder="Cari topik, guru, kelas..."
          />
        </div>
      </div>

      {deleteTarget && (
        <DeleteConfirmModal
          journal={deleteTarget}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {detailId && detailData && (
        <DetailModal
          journal={detailData}
          canVerify={canVerify}
          onVerify={() => verifyMutation.mutate(detailId)}
          verifying={verifyMutation.isPending}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  )
}
