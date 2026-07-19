import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { BarChart3, Plus, Trash2 } from 'lucide-react'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'

export default function Grades() {
  const { isRole } = useAuth()
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [classFilter, setClassFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [examTypeFilter, setExamTypeFilter] = useState('')
  const [form, setForm] = useState({
    student_id: '', subject_id: '', class_id: '', exam_type: 'Harian',
    exam_date: new Date().toISOString().slice(0,10), score: '', notes: ''
  })
  const [studentSearch, setStudentSearch] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(null)

  const isGuru = isRole('guru')
  const isWaliKelas = isRole('wali_kelas')

  // For guru: fetch their schedule to limit classes/subjects shown
  const { data: myTeacher } = useQuery({
    queryKey: ['teacher-me'],
    queryFn: () => api.get('/teachers/me').then(r => r.data.data),
    enabled: isGuru || isWaliKelas,
  })

  const schedules = myTeacher?.schedules || []

  const { data: grades, isLoading } = useQuery({
    queryKey: ['grades', classFilter, subjectFilter, examTypeFilter],
    queryFn: () => api.get('/academic/grades', {
      params: { class_id: classFilter || undefined, subject_id: subjectFilter || undefined, exam_type: examTypeFilter || undefined }
    }).then(r => r.data.data),
  })

  const { data: allClasses } = useQuery({ queryKey: ['classes'],  queryFn: () => api.get('/classes').then(r => r.data.data) })
  const { data: allSubjects } = useQuery({ queryKey: ['subjects'], queryFn: () => api.get('/subjects').then(r => r.data.data) })

  // Guru: restrict class/subject dropdowns to what they teach
  const filterClasses = isGuru
    ? [...new Map(schedules.map(s => [s.class_id, { id: s.class_id, class_name: s.class_name }])).values()]
    : allClasses || []

  const filterSubjects = isGuru
    ? [...new Map(schedules.map(s => [s.subject_id, { id: s.subject_id, name: s.subject_name }])).values()]
    : allSubjects || []

  // For input form: subjects filtered by class
  const formSubjects = isGuru
    ? schedules
        .filter(s => !form.class_id || String(s.class_id) === String(form.class_id))
        .map(s => ({ id: s.subject_id, name: s.subject_name }))
        .filter((v, i, a) => a.findIndex(x => x.id === v.id) === i)
    : allSubjects?.filter(s => {
        const cls = allClasses?.find(c => String(c.id) === String(form.class_id))
        return !cls || s.grade_level === cls.grade_level
      }) || []

  const { data: studentResults } = useQuery({
    queryKey: ['students-search-grade', studentSearch],
    queryFn: () => api.get('/students', { params: { search: studentSearch, limit: 8 } }).then(r => r.data.data),
    enabled: studentSearch.length >= 2,
  })

  const addMutation = useMutation({
    mutationFn: (data) => api.post('/academic/grades', data),
    onSuccess: () => { toast.success('Nilai disimpan.'); qc.invalidateQueries(['grades']); setModal(false); resetForm() },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/academic/grades/${id}`),
    onSuccess: () => { toast.success('Nilai dihapus.'); qc.invalidateQueries(['grades']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  function resetForm() {
    setForm({ student_id: '', subject_id: '', class_id: '', exam_type: 'Harian', exam_date: new Date().toISOString().slice(0,10), score: '', notes: '' })
    setSelectedStudent(null)
    setStudentSearch('')
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(p => {
      const updated = { ...p, [name]: value }
      if (name === 'class_id') updated.subject_id = ''
      return updated
    })
  }

  function handleAdd(e) {
    e.preventDefault()
    if (!selectedStudent) { toast.error('Pilih siswa.'); return }
    addMutation.mutate({ ...form, student_id: selectedStudent.id, class_id: form.class_id || selectedStudent.class_id })
  }

  const canAdd = isRole('guru', 'wali_kelas', 'admin')
  const canDelete = isRole('guru', 'admin')

  const chartData = (grades || []).reduce((acc, g) => {
    const existing = acc.find(a => a.name === g.student_name?.split(' ')[0])
    if (existing) {
      existing.total += parseFloat(g.score); existing.count++
      existing.avg = Math.round(existing.total / existing.count * 10) / 10
    } else {
      acc.push({ name: g.student_name?.split(' ')[0] || '?', total: parseFloat(g.score), count: 1, avg: parseFloat(g.score) })
    }
    return acc
  }, []).slice(0, 15)

  const columns = [
    { key: 'student_name', label: 'Siswa',
      render: (v, row) => <div><div className="font-medium">{v}</div><div className="text-xs text-slate-400">{row.nis}</div></div> },
    { key: 'subject_name', label: 'Mata Pelajaran' },
    { key: 'class_name',   label: 'Kelas', width: 80, render: v => <span className="badge-navy">{v}</span> },
    { key: 'exam_type',    label: 'Jenis', width: 90, render: v => <span className="badge-blue">{v}</span> },
    { key: 'exam_date',    label: 'Tanggal', width: 110, render: v => <span className="font-mono text-xs">{v?.slice(0,10)}</span> },
    { key: 'score',        label: 'Nilai', width: 80, render: v => (
      <span className={`font-bold font-mono text-sm ${parseFloat(v) >= 75 ? 'text-emerald-600' : 'text-red-500'}`}>{v}</span>
    )},
    { key: 'teacher_name', label: 'Guru', render: v => <span className="text-xs text-slate-400">{v || '—'}</span> },
    { key: 'actions', label: '', width: 60, render: (_, row) => canDelete ? (
      <button onClick={() => confirm('Hapus nilai ini?') && deleteMutation.mutate(row.id)}
        className="btn-ghost btn-sm btn-icon text-red-400"><Trash2 size={13} /></button>
    ) : null },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Nilai Siswa</h1>
          <p className="page-subtitle">Rekap nilai dan laporan akademik</p>
        </div>
        {canAdd && <button onClick={() => setModal(true)} className="btn-primary"><Plus size={16} /> Input Nilai</button>}
      </div>

      {chartData.length > 0 && (
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Rata-rata Nilai per Siswa</h3></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [v, 'Rata-rata']} />
                <Bar dataKey="avg" fill="#1E3A5F" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2"><BarChart3 size={18} /> Daftar Nilai</h3>
          <div className="flex gap-2">
            <select className="form-select w-32 py-1.5 text-xs" value={classFilter} onChange={e => setClassFilter(e.target.value)}>
              <option value="">Semua Kelas</option>
              {filterClasses.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
            </select>
            <select className="form-select w-36 py-1.5 text-xs" value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
              <option value="">Semua Mapel</option>
              {filterSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className="form-select w-32 py-1.5 text-xs" value={examTypeFilter} onChange={e => setExamTypeFilter(e.target.value)}>
              <option value="">Semua Jenis</option>
              {['Harian','UTS','UAS','Praktik','Tugas','Proyek'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="card-body pt-0">
          <DataTable columns={columns} data={grades || []} loading={isLoading} />
        </div>
      </div>

      {/* Add grade modal */}
      <Modal open={modal} onClose={() => { setModal(false); resetForm() }} title="Input Nilai">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="form-label">Siswa <span className="text-red-500">*</span></label>
            {selectedStudent ? (
              <div className="flex items-center gap-2 p-2 bg-navy-50 rounded-lg border border-navy-200">
                <span className="font-medium text-sm flex-1">{selectedStudent.full_name}</span>
                <button type="button" onClick={() => setSelectedStudent(null)} className="text-xs text-slate-400">Ganti</button>
              </div>
            ) : (
              <div className="relative">
                <input className="form-input" placeholder="Cari nama/NIS siswa..." value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)} />
                {studentResults?.length > 0 && studentSearch && (
                  <div className="absolute top-full mt-1 w-full bg-white rounded-xl shadow-lg border border-slate-200 z-10">
                    {studentResults.map(s => (
                      <button key={s.id} type="button" onClick={() => { setSelectedStudent(s); setStudentSearch('') }}
                        className="w-full text-left px-4 py-2 hover:bg-navy-50 text-sm">
                        {s.full_name} <span className="text-slate-400">({s.nis})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Kelas</label>
              <select name="class_id" className="form-select" value={form.class_id} onChange={handleChange}>
                <option value="">— Pilih —</option>
                {filterClasses.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Mata Pelajaran <span className="text-red-500">*</span></label>
              <select name="subject_id" className="form-select" value={form.subject_id} onChange={handleChange} required>
                <option value="">— Pilih —</option>
                {formSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Jenis Ujian</label>
              <select name="exam_type" className="form-select" value={form.exam_type} onChange={handleChange}>
                {['Harian','UTS','UAS','Praktik','Tugas','Proyek'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Tanggal</label>
              <input name="exam_date" type="date" className="form-input" value={form.exam_date} onChange={handleChange} />
            </div>
            <div>
              <label className="form-label">Nilai (0-100) <span className="text-red-500">*</span></label>
              <input name="score" type="number" min="0" max="100" step="0.5" className="form-input" value={form.score} onChange={handleChange} required placeholder="85" />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => { setModal(false); resetForm() }} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary" disabled={addMutation.isPending}>
              {addMutation.isPending ? <span className="spinner w-4 h-4" /> : 'Simpan Nilai'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
