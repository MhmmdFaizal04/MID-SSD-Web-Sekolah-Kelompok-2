import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { ChevronLeft, Save } from 'lucide-react'
import toast from 'react-hot-toast'

export default function BKCaseForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = Boolean(id)

  const [search, setSearch] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [form, setForm] = useState({
    student_id: '', case_type: 'Konseling', case_date: new Date().toISOString().slice(0,10),
    title: '', description: '', point_deduction: 0, point_addition: 0,
    severity: 'Rendah', follow_up_action: '', follow_up_date: '', notes: ''
  })

  const { data: caseData } = useQuery({
    queryKey: ['bk-case', id],
    queryFn: () => api.get(`/bk/cases/${id}`).then(r => r.data.data),
    enabled: isEdit,
  })

  const { data: students } = useQuery({
    queryKey: ['students-search', search],
    queryFn: () => api.get('/students', { params: { search, limit: 10 } }).then(r => r.data.data),
    enabled: search.length >= 2,
  })

  useEffect(() => {
    if (caseData) {
      setForm(prev => ({ ...prev, ...caseData, student_id: caseData.student_id }))
      setSelectedStudent({ full_name: caseData.student_name, nis: caseData.nis })
    }
  }, [caseData])

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/bk/cases/${id}`, data) : api.post('/bk/cases', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Kasus diperbarui.' : 'Kasus berhasil dicatat.')
      qc.invalidateQueries(['bk-cases'])
      navigate('/bk/kasus')
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan.'),
  })

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  function selectStudent(s) {
    setSelectedStudent(s)
    setForm(prev => ({ ...prev, student_id: s.id }))
    setSearch('')
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.student_id) { toast.error('Pilih siswa terlebih dahulu.'); return }
    mutation.mutate(form)
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-sm btn-icon">
          <ChevronLeft size={16} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Kasus BK' : 'Tambah Kasus BK'}</h1>
          <p className="page-subtitle">Catat kasus bimbingan, pelanggaran, atau prestasi</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Student search */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Siswa</h3></div>
          <div className="card-body">
            {selectedStudent ? (
              <div className="flex items-center gap-3 p-3 bg-navy-50 rounded-lg border border-navy-200">
                <div className="w-10 h-10 rounded-full bg-navy-500 text-white flex items-center justify-center font-bold">
                  {selectedStudent.full_name?.[0]}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-navy-800">{selectedStudent.full_name}</div>
                  <div className="text-xs text-navy-500">NIS: {selectedStudent.nis}</div>
                </div>
                {!isEdit && (
                  <button type="button" onClick={() => { setSelectedStudent(null); setForm(p => ({ ...p, student_id: '' })) }}
                    className="text-xs text-navy-400 hover:text-red-500">Ganti</button>
                )}
              </div>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Ketik nama atau NIS siswa..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {students?.length > 0 && search && (
                  <div className="absolute top-full mt-1 w-full bg-white rounded-xl shadow-lg border border-slate-200 z-10 overflow-hidden">
                    {students.map(s => (
                      <button key={s.id} type="button" onClick={() => selectStudent(s)}
                        className="w-full text-left px-4 py-2.5 hover:bg-navy-50 text-sm">
                        <span className="font-medium">{s.full_name}</span>
                        <span className="text-slate-400 ml-2">({s.nis})</span>
                        {s.class_name && <span className="text-xs text-slate-400 ml-1">• {s.class_name}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Case details */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Detail Kasus</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Jenis Kasus <span className="text-red-500">*</span></label>
              <select name="case_type" className="form-select" value={form.case_type} onChange={handleChange} required>
                {['Pelanggaran','Konseling','Prestasi','Masalah Akademik','Masalah Keluarga','Lainnya'].map(t =>
                  <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Tanggal Kasus <span className="text-red-500">*</span></label>
              <input name="case_date" type="date" className="form-input" value={form.case_date} onChange={handleChange} required />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Judul Kasus <span className="text-red-500">*</span></label>
              <input name="title" className="form-input" value={form.title} onChange={handleChange} required placeholder="Ringkasan singkat kasus" />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Deskripsi Kasus <span className="text-red-500">*</span></label>
              <textarea name="description" className="form-textarea" rows={3} value={form.description} onChange={handleChange} required placeholder="Uraian lengkap kasus..." />
            </div>
            <div>
              <label className="form-label">Tingkat Keparahan</label>
              <select name="severity" className="form-select" value={form.severity} onChange={handleChange}>
                {['Rendah','Sedang','Tinggi','Kritis'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Poin Pengurangan</label>
              <input name="point_deduction" type="number" min="0" className="form-input" value={form.point_deduction} onChange={handleChange} />
            </div>
            <div>
              <label className="form-label">Poin Penambahan (Prestasi)</label>
              <input name="point_addition" type="number" min="0" className="form-input" value={form.point_addition} onChange={handleChange} />
            </div>
            <div>
              <label className="form-label">Tanggal Tindak Lanjut</label>
              <input name="follow_up_date" type="date" className="form-input" value={form.follow_up_date || ''} onChange={handleChange} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Rencana Tindak Lanjut</label>
              <textarea name="follow_up_action" className="form-textarea" rows={2} value={form.follow_up_action || ''} onChange={handleChange} placeholder="Langkah yang akan diambil..." />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Catatan</label>
              <textarea name="notes" className="form-textarea" rows={2} value={form.notes || ''} onChange={handleChange} placeholder="Catatan tambahan..." />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Batal</button>
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? <span className="spinner w-4 h-4" /> : <><Save size={16} /> Simpan Kasus</>}
          </button>
        </div>
      </form>
    </div>
  )
}
