import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { Calendar, Plus, Trash2, X, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'

const DAYS = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const DAY_COLORS = ['', 'bg-blue-50 border-blue-100', 'bg-emerald-50 border-emerald-100', 'bg-amber-50 border-amber-100', 'bg-purple-50 border-purple-100', 'bg-red-50 border-red-100', 'bg-sky-50 border-sky-100']

const EMPTY_FORM = { class_id: '', subject_id: '', teacher_id: '', day_of_week: '1', start_time: '07:00', end_time: '08:30', room: '', academic_year_id: '', semester_id: '' }

function ScheduleModal({ classes, subjects, teachers, academicYears, onClose, onSave, saving }) {
  const [form, setForm] = useState(EMPTY_FORM)

  const semesters = form.academic_year_id
    ? (academicYears?.semesters || []).filter(s => s.academic_year_id === parseInt(form.academic_year_id))
    : []

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.class_id || !form.subject_id || !form.academic_year_id || !form.semester_id) {
      toast.error('Kelas, Mata Pelajaran, Tahun Ajaran, dan Semester wajib diisi.')
      return
    }
    await onSave(form)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg z-10 modal-scroll">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-800">Tambah Jadwal</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors" aria-label="Tutup"><X size={16} aria-hidden="true" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Kelas <span className="text-red-500">*</span></label>
              <select className="form-select" value={form.class_id} onChange={e => set('class_id', e.target.value)} required>
                <option value="">Pilih kelas</option>
                {classes?.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Mata Pelajaran <span className="text-red-500">*</span></label>
              <select className="form-select" value={form.subject_id} onChange={e => set('subject_id', e.target.value)} required>
                <option value="">Pilih mapel</option>
                {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">Guru Pengampu</label>
            <select className="form-select" value={form.teacher_id} onChange={e => set('teacher_id', e.target.value)}>
              <option value="">— Pilih Guru (opsional) —</option>
              {teachers?.map(t => <option key={t.id} value={t.id}>{t.full_name} {t.nip ? `(${t.nip})` : ''}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Tahun Ajaran <span className="text-red-500">*</span></label>
              <select className="form-select" value={form.academic_year_id} onChange={e => { set('academic_year_id', e.target.value); set('semester_id', '') }} required>
                <option value="">Pilih tahun</option>
                {academicYears?.data?.map(ay => <option key={ay.id} value={ay.id}>{ay.year_name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Semester <span className="text-red-500">*</span></label>
              <select className="form-select" value={form.semester_id} onChange={e => set('semester_id', e.target.value)} required disabled={!form.academic_year_id}>
                <option value="">Pilih semester</option>
                {semesters.map(s => <option key={s.id} value={s.id}>Semester {s.semester_number}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="form-label">Hari</label>
              <select className="form-select" value={form.day_of_week} onChange={e => set('day_of_week', e.target.value)}>
                {DAYS.slice(1).map((d, i) => <option key={i+1} value={i+1}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Mulai</label>
              <input type="time" className="form-input" value={form.start_time} onChange={e => set('start_time', e.target.value)} />
            </div>
            <div>
              <label className="form-label">Selesai</label>
              <input type="time" className="form-input" value={form.end_time} onChange={e => set('end_time', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="form-label">Ruangan</label>
            <input type="text" className="form-input" placeholder="Cth: R.101" value={form.room} onChange={e => set('room', e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <span className="spinner w-4 h-4" /> : 'Simpan Jadwal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DeleteConfirmModal({ schedule, dayName, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm z-10 p-6 modal-scroll">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={20} className="text-red-600" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Hapus Jadwal</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {schedule.subject_name} — {dayName}
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Jadwal ini akan dihapus permanen dan tidak dapat dikembalikan.
        </p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="btn-secondary" disabled={loading}>Batal</button>
          <button
            onClick={onConfirm}
            className="btn-danger"
            disabled={loading}
            autoFocus
          >
            {loading ? <span className="spinner w-4 h-4" /> : 'Hapus'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Schedule() {
  const { isRole } = useAuth()
  const canManage = isRole('admin', 'wakil_kurikulum')
  const [classFilter, setClassFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const qc = useQueryClient()

  const { data: classes } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
  })
  const { data: subjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/academic/subjects').then(r => r.data.data),
  })
  const { data: teachers } = useQuery({
    queryKey: ['teachers'],
    queryFn: () => api.get('/teachers').then(r => r.data.data),
  })
  const { data: academicYears } = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => api.get('/academic/academic-years').then(r => r.data),
  })
  const { data: schedules, isLoading } = useQuery({
    queryKey: ['schedules', classFilter],
    queryFn: () => api.get('/academic/schedules', {
      params: { class_id: classFilter || undefined }
    }).then(r => r.data.data),
  })

  const createMutation = useMutation({
    mutationFn: form => api.post('/academic/schedules', form),
    onSuccess: () => {
      toast.success('Jadwal berhasil ditambahkan.')
      qc.invalidateQueries({ queryKey: ['schedules'] })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan jadwal.'),
  })
  const deleteMutation = useMutation({
    mutationFn: id => api.delete(`/academic/schedules/${id}`),
    onSuccess: () => {
      toast.success('Jadwal dihapus.')
      qc.invalidateQueries({ queryKey: ['schedules'] })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menghapus jadwal.'),
  })

  const byDay = DAYS.slice(1).map((day, i) => ({
    day,
    dayNum: i + 1,
    items: (schedules || []).filter(s => s.day_of_week === i + 1)
  }))

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Jadwal Pelajaran</h1>
          <p className="page-subtitle">Jadwal kegiatan belajar mengajar</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="form-select w-40" value={classFilter} onChange={e => setClassFilter(e.target.value)}>
            <option value="">Semua Kelas</option>
            {classes?.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
          </select>
          {canManage && (
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus size={16} /> Tambah Jadwal
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><div className="spinner w-10 h-10" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {byDay.map(({ day, dayNum, items }) => (
            <div key={day} className="card overflow-hidden">
              <div className={`px-4 py-3 border-b ${DAY_COLORS[dayNum]}`}>
                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                  <Calendar size={16} />
                  {day}
                  <span className="ml-auto text-xs font-normal text-slate-400">{items.length} sesi</span>
                </h3>
              </div>
              <div className="divide-y divide-slate-50">
                {items.length === 0 ? (
                  <p className="text-sm text-slate-300 px-4 py-6 text-center">Tidak ada jadwal</p>
                ) : (
                  items.map(s => (
                    <div key={s.id} className="px-4 py-3 hover:bg-slate-50 transition-colors group">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium text-sm text-slate-800">{s.subject_name}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{s.teacher_name || 'Belum ditentukan'}</div>
                        </div>
                        <div className="flex items-start gap-1 flex-shrink-0">
                          <div className="text-right">
                            <div className="font-mono text-xs text-slate-600">{s.start_time?.slice(0,5)}–{s.end_time?.slice(0,5)}</div>
                            {s.room && <span className="badge-gray text-xs mt-1 block text-right">{s.room}</span>}
                          </div>
                          {canManage && (
                            <button
                              onClick={() => setDeleteTarget({ ...s, dayName: day })}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50 transition-all ml-1"
                              title="Hapus jadwal"
                              aria-label={`Hapus jadwal ${s.subject_name}`}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      {!classFilter && s.class_name && (
                        <span className="badge-navy text-xs mt-1 inline-block">{s.class_name}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <ScheduleModal
          classes={classes}
          subjects={subjects}
          teachers={teachers}
          academicYears={academicYears}
          saving={createMutation.isPending}
          onClose={() => setShowModal(false)}
          onSave={form => createMutation.mutateAsync(form)}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          schedule={deleteTarget}
          dayName={deleteTarget.dayName}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id, { onSettled: () => setDeleteTarget(null) })}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}
