import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { ChevronLeft, Plus, Edit, MessageSquare, Flag } from 'lucide-react'
import Modal from '../../components/Modal'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'

const CASE_TYPE_BADGE = {
  Pelanggaran: 'badge-red', Konseling: 'badge-blue', Prestasi: 'badge-green',
  'Masalah Akademik': 'badge-yellow', 'Masalah Keluarga': 'badge-purple', Lainnya: 'badge-gray'
}
const STATUS_BADGE = { Terbuka: 'badge-yellow', 'Dalam Proses': 'badge-blue', Selesai: 'badge-green', Ditutup: 'badge-gray' }

export default function BKCaseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isRole } = useAuth()
  const qc = useQueryClient()
  const [noteModal, setNoteModal] = useState(false)
  const [noteForm, setNoteForm] = useState({
    session_date: new Date().toISOString().slice(0,10),
    session_number: '',  complaints: '',
    analysis: '', action_taken: '', result: '', next_session_plan: ''
  })

  const { data: caseData, isLoading } = useQuery({
    queryKey: ['bk-case-detail', id],
    queryFn: () => api.get(`/bk/cases/${id}`).then(r => r.data.data),
  })

  const { data: notes } = useQuery({
    queryKey: ['bk-notes', id],
    queryFn: () => api.get(`/bk/cases/${id}/notes`).then(r => r.data.data),
  })

  const addNoteMutation = useMutation({
    mutationFn: (data) => api.post(`/bk/cases/${id}/notes`, data),
    onSuccess: () => {
      toast.success('Catatan konseling ditambahkan.')
      qc.invalidateQueries(['bk-notes', id])
      qc.invalidateQueries(['bk-case-detail', id])
      setNoteModal(false)
      setNoteForm({ session_date: new Date().toISOString().slice(0,10), session_number: '', complaints: '', analysis: '', action_taken: '', result: '', next_session_plan: '' })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  const updateStatusMutation = useMutation({
    mutationFn: (status) => api.patch(`/bk/cases/${id}/status`, { status }),
    onSuccess: () => { toast.success('Status diperbarui.'); qc.invalidateQueries(['bk-case-detail', id]) },
  })

  if (isLoading) return <div className="flex justify-center py-20"><div className="spinner w-10 h-10" /></div>
  if (!caseData) return <div className="text-center py-20 text-slate-400">Kasus tidak ditemukan.</div>

  const c = caseData
  const canManage = isRole('guru_bk', 'admin')

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-sm btn-icon"><ChevronLeft size={16} /></button>
        <div className="flex-1">
          <h1 className="page-title">{c.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className={CASE_TYPE_BADGE[c.case_type] || 'badge-gray'}>{c.case_type}</span>
            <span className={STATUS_BADGE[c.status] || 'badge-gray'}>{c.status}</span>
            <span className="text-xs text-slate-400">• {c.case_date?.slice(0,10)}</span>
          </div>
        </div>
        {canManage && (
          <Link to={`/bk/kasus/${id}/edit`} className="btn-secondary btn-sm"><Edit size={14} /> Edit</Link>
        )}
      </div>

      {/* Student info */}
      <div className="card p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-navy-500 text-white flex items-center justify-center text-xl font-bold">
            {c.student_name?.[0]}
          </div>
          <div>
            <div className="font-bold text-lg text-slate-800">{c.student_name}</div>
            <div className="text-sm text-slate-500">NIS: {c.nis} • Kelas: {c.class_name || '—'}</div>
            {c.counselor_name && <div className="text-xs text-slate-400 mt-1">Konselor: {c.counselor_name}</div>}
          </div>
          <div className="ml-auto text-right">
            {c.point_deduction > 0 && <div className="text-red-600 font-bold text-lg">-{c.point_deduction} poin</div>}
            {c.point_addition > 0 && <div className="text-emerald-600 font-bold text-lg">+{c.point_addition} poin</div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Case details */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Detail Kasus</h3></div>
          <div className="card-body space-y-3 text-sm">
            <div><span className="font-medium text-slate-500">Deskripsi:</span>
              <p className="mt-1 text-slate-700">{c.description}</p></div>
            {c.follow_up_action && <div><span className="font-medium text-slate-500">Tindak Lanjut:</span>
              <p className="mt-1 text-slate-700">{c.follow_up_action}</p></div>}
            {c.follow_up_date && <div><span className="font-medium text-slate-500">Tanggal Tindak Lanjut:</span>
              <span className="ml-2">{c.follow_up_date?.slice(0,10)}</span></div>}
            {c.notes && <div><span className="font-medium text-slate-500">Catatan:</span>
              <p className="mt-1 text-slate-400 italic">{c.notes}</p></div>}
          </div>
        </div>

        {/* Status update */}
        {canManage && (
          <div className="card">
            <div className="card-header"><h3 className="font-semibold text-slate-700">Ubah Status</h3></div>
            <div className="card-body space-y-2">
              {['Terbuka','Dalam Proses','Selesai','Ditutup'].map(s => (
                <button key={s} onClick={() => updateStatusMutation.mutate(s)}
                  className={`w-full btn justify-center ${c.status === s ? 'btn-primary' : 'btn-secondary'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Counseling notes */}
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <MessageSquare size={18} /> Catatan Konseling ({notes?.length || 0})
          </h3>
          {canManage && (
            <button onClick={() => setNoteModal(true)} className="btn-primary btn-sm">
              <Plus size={14} /> Tambah Catatan
            </button>
          )}
        </div>
        <div className="card-body space-y-4">
          {notes?.length === 0 && <p className="text-slate-400 text-sm text-center py-6">Belum ada catatan konseling.</p>}
          {notes?.map((n, i) => (
            <div key={n.id} className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-700">Sesi #{n.session_number || i+1} — {n.session_date?.slice(0,10)}</span>
                <span className="text-xs text-slate-400">{n.counselor_name}</span>
              </div>
              {n.complaints     && <div><span className="text-xs font-medium text-slate-500">Keluhan:</span> <span className="text-sm">{n.complaints}</span></div>}
              {n.analysis       && <div><span className="text-xs font-medium text-slate-500">Analisis:</span> <span className="text-sm">{n.analysis}</span></div>}
              {n.action_taken   && <div><span className="text-xs font-medium text-slate-500">Tindakan:</span> <span className="text-sm">{n.action_taken}</span></div>}
              {n.result         && <div><span className="text-xs font-medium text-slate-500">Hasil:</span> <span className="text-sm">{n.result}</span></div>}
              {n.next_session_plan && <div><span className="text-xs font-medium text-slate-500">Rencana Sesi Selanjutnya:</span> <span className="text-sm text-slate-500">{n.next_session_plan}</span></div>}
            </div>
          ))}
        </div>
      </div>

      {/* Add note modal */}
      <Modal open={noteModal} onClose={() => setNoteModal(false)} title="Tambah Catatan Konseling" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Tanggal Sesi</label>
              <input type="date" className="form-input" value={noteForm.session_date}
                onChange={e => setNoteForm(p => ({ ...p, session_date: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Sesi Ke-</label>
              <input type="number" className="form-input" value={noteForm.session_number}
                onChange={e => setNoteForm(p => ({ ...p, session_number: e.target.value }))} placeholder="1" />
            </div>
          </div>
          {[
            { key: 'complaints',       label: 'Keluhan / Masalah yang Disampaikan' },
            { key: 'analysis',         label: 'Analisis / Penilaian' },
            { key: 'action_taken',     label: 'Tindakan yang Diambil' },
            { key: 'result',           label: 'Hasil / Perkembangan' },
            { key: 'next_session_plan',label: 'Rencana Sesi Selanjutnya' },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="form-label">{label}</label>
              <textarea className="form-textarea" rows={2} value={noteForm[key]}
                onChange={e => setNoteForm(p => ({ ...p, [key]: e.target.value }))} />
            </div>
          ))}
          <div className="flex gap-3 justify-end pt-2">
            <button onClick={() => setNoteModal(false)} className="btn-secondary">Batal</button>
            <button onClick={() => addNoteMutation.mutate(noteForm)} className="btn-primary" disabled={addNoteMutation.isPending}>
              {addNoteMutation.isPending ? <span className="spinner w-4 h-4" /> : 'Simpan Catatan'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
