import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { ChevronLeft, Save, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'

const METHODS = ['Ceramah', 'Diskusi', 'Demonstrasi', 'Praktikum', 'Tanya Jawab', 'Cooperative Learning', 'Project Based Learning', 'Problem Based Learning', 'Discovery Learning']
const MEDIA   = ['Papan Tulis', 'PPT/Slide', 'Video', 'Buku Teks', 'Modul', 'Internet', 'Alat Peraga', 'LMS']

export default function JurnalForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = Boolean(id)
  const { isRole } = useAuth()
  const isGuru = isRole('guru', 'wali_kelas')

  const [form, setForm] = useState({
    class_id: '', subject_id: '', journal_date: new Date().toISOString().slice(0,10),
    meeting_number: '', start_time: '07:30', end_time: '09:30',
    topic: '', learning_objectives: '', teaching_method: '', media_used: '',
    activities: '', student_count: '', notes: '', status: 'Draft'
  })

  // Fetch existing journal if editing
  const { data: journal } = useQuery({
    queryKey: ['journal', id],
    queryFn: () => api.get(`/journals/${id}`).then(r => r.data.data),
    enabled: isEdit,
  })

  // For guru: fetch MY schedule (distinct classes & subjects I teach)
  const { data: myTeacher } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: () => api.get('/teachers/me').then(r => r.data.data),
    enabled: isGuru,
  })

  // For admin/wakurkulum: fetch all classes and subjects
  const { data: allClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
    enabled: !isGuru,
  })
  const { data: allSubjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
    enabled: !isGuru,
  })

  // Derive classes & subjects from teacher's schedule
  const schedules = myTeacher?.schedules || []
  const myClasses = isGuru
    ? [...new Map(schedules.map(s => [s.class_id, { id: s.class_id, class_name: s.class_name }])).values()]
    : allClasses || []

  const mySubjects = isGuru
    ? [...new Map(
        schedules
          .filter(s => !form.class_id || String(s.class_id) === String(form.class_id))
          .map(s => [s.subject_id, { id: s.subject_id, name: s.subject_name }])
      ).values()]
    : allSubjects?.filter(s => {
        if (!form.class_id) return true
        const cls = allClasses?.find(c => String(c.id) === String(form.class_id))
        return !cls || s.grade_level === cls.grade_level
      }) || []

  useEffect(() => {
    if (journal) setForm(prev => ({ ...prev, ...journal }))
  }, [journal])

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/journals/${id}`, data) : api.post('/journals', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Jurnal diperbarui.' : 'Jurnal berhasil disimpan.')
      qc.invalidateQueries(['journals'])
      navigate('/jurnal')
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan jurnal.'),
  })

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => {
      const updated = { ...prev, [name]: value }
      if (name === 'class_id') updated.subject_id = ''
      return updated
    })
  }

  function handleSubmit(e, submitStatus = 'Draft') {
    e.preventDefault()
    if (!form.class_id || !form.subject_id || !form.journal_date || !form.topic) {
      toast.error('Kelas, mata pelajaran, tanggal, dan topik wajib diisi.')
      return
    }
    mutation.mutate({ ...form, status: submitStatus })
  }

  // Pre-fill time from schedule when class+subject selected
  useEffect(() => {
    if (!isGuru || !form.class_id || !form.subject_id) return
    const match = schedules.find(
      s => String(s.class_id) === String(form.class_id) && String(s.subject_id) === String(form.subject_id)
    )
    if (match && !isEdit) {
      setForm(prev => ({
        ...prev,
        start_time: match.start_time?.slice(0,5) || prev.start_time,
        end_time:   match.end_time?.slice(0,5)   || prev.end_time,
      }))
    }
  }, [form.class_id, form.subject_id])

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-sm btn-icon" aria-label="Kembali">
          <ChevronLeft size={16} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Jurnal Mengajar' : 'Tambah Jurnal Mengajar'}</h1>
          <p className="page-subtitle">
            {isGuru && myTeacher ? `${myTeacher.full_name} — ${myTeacher.nip}` : 'Catat aktivitas pembelajaran'}
          </p>
        </div>
      </div>

      {isGuru && schedules.length === 0 && myTeacher && (
        <div className="card p-4 mb-4 bg-amber-50 border border-amber-200">
          <p className="text-sm text-amber-700">
            Anda belum memiliki jadwal mengajar yang ditugaskan. Hubungi admin untuk menambahkan jadwal.
          </p>
        </div>
      )}

      <form className="space-y-6">
        {/* Identitas Pembelajaran */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Identitas Pembelajaran</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="j-class" className="form-label">Kelas <span className="text-red-500">*</span></label>
              <select id="j-class" name="class_id" className="form-select" value={form.class_id} onChange={handleChange} required>
                <option value="">— Pilih Kelas —</option>
                {myClasses.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
              </select>
              {isGuru && myClasses.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">Belum ada kelas terjadwal untuk Anda</p>
              )}
            </div>
            <div>
              <label htmlFor="j-subject" className="form-label">Mata Pelajaran <span className="text-red-500">*</span></label>
              <select id="j-subject" name="subject_id" className="form-select" value={form.subject_id} onChange={handleChange}
                required disabled={isGuru && !form.class_id}>
                <option value="">— Pilih Mata Pelajaran —</option>
                {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}{s.grade_level ? ` (Kelas ${s.grade_level})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="j-date" className="form-label">Tanggal Mengajar <span className="text-red-500">*</span></label>
              <input id="j-date" name="journal_date" type="date" className="form-input"
                value={form.journal_date} onChange={handleChange} required />
            </div>
            <div>
              <label htmlFor="j-meeting" className="form-label">Pertemuan Ke-</label>
              <input id="j-meeting" name="meeting_number" type="number" className="form-input"
                value={form.meeting_number} onChange={handleChange} placeholder="1" min="1" />
            </div>
            <div>
              <label htmlFor="j-start" className="form-label">Jam Mulai</label>
              <input id="j-start" name="start_time" type="time" className="form-input"
                value={form.start_time} onChange={handleChange} />
            </div>
            <div>
              <label htmlFor="j-end" className="form-label">Jam Selesai</label>
              <input id="j-end" name="end_time" type="time" className="form-input"
                value={form.end_time} onChange={handleChange} />
            </div>
            <div>
              <label htmlFor="j-count" className="form-label">Jumlah Siswa Hadir</label>
              <input id="j-count" name="student_count" type="number" className="form-input"
                value={form.student_count} onChange={handleChange} placeholder="35" min="0" />
            </div>
          </div>
        </div>

        {/* Materi & Kegiatan */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Materi & Kegiatan</h3></div>
          <div className="card-body space-y-4">
            <div>
              <label htmlFor="j-topic" className="form-label">Topik / Materi Pembelajaran <span className="text-red-500">*</span></label>
              <input id="j-topic" name="topic" className="form-input" value={form.topic}
                onChange={handleChange} required placeholder="Judul topik yang diajarkan" />
            </div>
            <div>
              <label htmlFor="j-objectives" className="form-label">Tujuan Pembelajaran</label>
              <textarea id="j-objectives" name="learning_objectives" className="form-textarea" rows={2}
                value={form.learning_objectives || ''} onChange={handleChange}
                placeholder="Peserta didik dapat..." />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="j-method" className="form-label">Metode Pembelajaran</label>
                <select id="j-method" name="teaching_method" className="form-select"
                  value={form.teaching_method || ''} onChange={handleChange}>
                  <option value="">— Pilih Metode —</option>
                  {METHODS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="j-media" className="form-label">Media Pembelajaran</label>
                <select id="j-media" name="media_used" className="form-select"
                  value={form.media_used || ''} onChange={handleChange}>
                  <option value="">— Pilih Media —</option>
                  {MEDIA.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="j-activities" className="form-label">Uraian Kegiatan Pembelajaran</label>
              <textarea id="j-activities" name="activities" className="form-textarea" rows={4}
                value={form.activities || ''} onChange={handleChange}
                placeholder="Pendahuluan: ...&#10;Inti: ...&#10;Penutup: ..." />
            </div>
            <div>
              <label htmlFor="j-notes" className="form-label">Catatan</label>
              <textarea id="j-notes" name="notes" className="form-textarea" rows={2}
                value={form.notes || ''} onChange={handleChange} placeholder="Catatan tambahan (opsional)" />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 justify-end">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Batal</button>
          <button type="button" onClick={e => handleSubmit(e, 'Draft')}
            className="btn-secondary" disabled={mutation.isPending}>
            <Save size={16} /> Simpan Draft
          </button>
          <button type="button" onClick={e => handleSubmit(e, 'Submitted')}
            className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? <span className="spinner w-4 h-4" /> : <><Send size={16} /> Ajukan Jurnal</>}
          </button>
        </div>
      </form>
    </div>
  )
}
