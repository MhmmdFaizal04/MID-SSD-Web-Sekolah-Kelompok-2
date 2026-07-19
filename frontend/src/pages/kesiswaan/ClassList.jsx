import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import { School, Users, X, GraduationCap, Plus, Pencil, Trash2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import Modal from '../../components/Modal'
import toast from 'react-hot-toast'

function ClassStudentsModal({ classId, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['class-students', classId],
    queryFn: () => api.get(`/academic/classes/${classId}/students`).then(r => r.data),
    enabled: !!classId,
  })

  const cls = data?.class
  const students = data?.data || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col z-10 modal-scroll">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-navy-500 text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
            {cls?.grade_level}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-slate-800 text-lg leading-tight">{cls?.class_name || '...'}</h2>
            <p className="text-sm text-slate-400">{cls?.homeroom_teacher_name ? `Wali kelas: ${cls.homeroom_teacher_name}` : ''} · {cls?.room || ''}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors" aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="flex items-center justify-center h-40"><div className="spinner w-8 h-8" /></div>
          ) : students.length === 0 ? (
            <div className="empty-state py-16 text-slate-400">
              <GraduationCap size={40} className="mb-3 opacity-30" />
              <p className="text-sm">Belum ada siswa terdaftar di kelas ini</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase text-xs tracking-wide">
                  <th className="px-4 py-3 font-semibold text-left w-8">#</th>
                  <th className="px-4 py-3 font-semibold text-left">NIS</th>
                  <th className="px-4 py-3 font-semibold text-left">Nama Siswa</th>
                  <th className="px-4 py-3 font-semibold text-center w-12">L/P</th>
                  <th className="px-4 py-3 font-semibold text-left">Telepon</th>
                  <th className="px-4 py-3 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.nis}</td>
                    <td className="px-4 py-3">
                      <Link to={`/kesiswaan/siswa/${s.id}`} className="font-medium text-navy-600 hover:underline" onClick={onClose}>
                        {s.full_name}
                      </Link>
                      <div className="text-xs text-slate-400">{s.nisn}</div>
                    </td>
                    <td className="px-4 py-3 text-center">{s.gender === 'L' ? '♂' : '♀'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{s.phone || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={s.status === 'Aktif' ? 'badge-green' : 'badge-gray'}>{s.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50 rounded-b-2xl">
          <span className="text-xs text-slate-500">{students.length} siswa terdaftar</span>
          <button onClick={onClose} className="btn-secondary btn-sm">Tutup</button>
        </div>
      </div>
    </div>
  )
}

export default function ClassList() {
  const { isRole } = useAuth()
  const qc = useQueryClient()
  const [selectedClassId, setSelectedClassId] = useState(null)
  const [classModal, setClassModal] = useState(false)
  const [editClass, setEditClass] = useState(null)
  const [classForm, setClassForm] = useState({ class_name:'', grade_level:'10', major:'', academic_year_id:'', homeroom_teacher_id:'', capacity:'36', room:'' })
  const canManage = isRole('admin', 'wakil_kurikulum')

  const { data, isLoading } = useQuery({
    queryKey: ['classes-list'],
    queryFn: () => api.get('/classes').then(r => r.data),
  })
  const { data: ayData } = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => api.get('/academic/academic-years').then(r => r.data),
  })
  const { data: teachersData } = useQuery({
    queryKey: ['teachers'],
    queryFn: () => api.get('/teachers').then(r => r.data.data),
    enabled: canManage,
  })

  const saveMutation = useMutation({
    mutationFn: (d) => editClass ? api.put(`/classes/${editClass.id}`, d) : api.post('/classes', d),
    onSuccess: () => {
      toast.success(editClass ? 'Kelas diperbarui.' : 'Kelas ditambahkan.')
      qc.invalidateQueries(['classes-list'])
      qc.invalidateQueries(['classes'])
      setClassModal(false); setEditClass(null)
      setClassForm({ class_name:'', grade_level:'10', major:'', academic_year_id:'', homeroom_teacher_id:'', capacity:'36', room:'' })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan.'),
  })
  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/classes/${id}`),
    onSuccess: () => { toast.success('Kelas dinonaktifkan.'); qc.invalidateQueries(['classes-list']); qc.invalidateQueries(['classes']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  function openAdd() {
    setEditClass(null)
    const activeAy = ayData?.data?.find(a => a.is_active)
    setClassForm({ class_name:'', grade_level:'10', major:'', academic_year_id: activeAy?.id || '', homeroom_teacher_id:'', capacity:'36', room:'' })
    setClassModal(true)
  }
  function openEdit(c, e) {
    e.stopPropagation()
    setEditClass(c)
    setClassForm({ class_name: c.class_name, grade_level: String(c.grade_level), major: c.major||'', academic_year_id: c.academic_year_id||'', homeroom_teacher_id: c.homeroom_teacher_id||'', capacity: String(c.capacity||36), room: c.room||'' })
    setClassModal(true)
  }

  const classes = data?.data || []
  const byGrade = [10, 11, 12].map(g => ({
    grade: g,
    classes: classes.filter(c => c.grade_level === g)
  }))

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Data Kelas</h1>
          <p className="page-subtitle">Klik kartu kelas untuk melihat daftar siswa</p>
        </div>
        {canManage && (
          <button onClick={openAdd} className="btn-primary"><Plus size={16} /> Tambah Kelas</button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32"><div className="spinner w-8 h-8" /></div>
      ) : (
        byGrade.map(({ grade, classes: gradeClasses }) => gradeClasses.length > 0 && (
          <div key={grade} className="space-y-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Kelas {grade}</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {gradeClasses.map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedClassId(c.id)}
                  className="card p-5 hover:shadow-card-hover transition-all text-left group cursor-pointer hover:border-navy-200 border border-transparent"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-navy-500 group-hover:bg-navy-600 transition-colors text-white flex items-center justify-center font-bold">
                      {c.grade_level}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-800 group-hover:text-navy-700 transition-colors">{c.class_name}</div>
                      <div className="text-xs text-slate-400">{c.major || 'Umum'}</div>
                    </div>
                    {canManage && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                        <button onClick={(e) => openEdit(c, e)} className="p-1 rounded hover:bg-white/80 text-slate-400 hover:text-navy-600"><Pencil size={13} /></button>
                        <button onClick={(e) => { e.stopPropagation(); confirm(`Nonaktifkan kelas ${c.class_name}?`) && deleteMutation.mutate(c.id) }} className="p-1 rounded hover:bg-white/80 text-slate-400 hover:text-red-500"><Trash2 size={13} /></button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1 text-slate-600">
                      <Users size={14} />
                      <span className="font-semibold">{c.student_count}</span>
                      <span className="text-slate-400">siswa</span>
                    </div>
                    {c.room && <span className="badge-gray text-xs">{c.room}</span>}
                  </div>
                  {c.homeroom_teacher_name && (
                    <div className="mt-2 text-xs text-slate-400 truncate">
                      Wali: {c.homeroom_teacher_name}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))
      )}

      {selectedClassId && (
        <ClassStudentsModal classId={selectedClassId} onClose={() => setSelectedClassId(null)} />
      )}

      {/* Add/Edit Class Modal */}
      <Modal open={classModal} onClose={() => { setClassModal(false); setEditClass(null) }}
        title={editClass ? `Edit Kelas ${editClass.class_name}` : 'Tambah Kelas Baru'}>
        <form onSubmit={e => { e.preventDefault(); saveMutation.mutate({ ...classForm, grade_level: parseInt(classForm.grade_level), capacity: parseInt(classForm.capacity), academic_year_id: classForm.academic_year_id || null, homeroom_teacher_id: classForm.homeroom_teacher_id || null }) }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Nama Kelas <span className="text-red-500">*</span></label>
              <input className="form-input" value={classForm.class_name} required
                onChange={e => setClassForm(p => ({ ...p, class_name: e.target.value }))}
                placeholder="X-A" />
            </div>
            <div>
              <label className="form-label">Tingkat <span className="text-red-500">*</span></label>
              <select className="form-select" value={classForm.grade_level}
                onChange={e => setClassForm(p => ({ ...p, grade_level: e.target.value }))}>
                <option value="10">Kelas 10</option>
                <option value="11">Kelas 11</option>
                <option value="12">Kelas 12</option>
              </select>
            </div>
            <div>
              <label className="form-label">Jurusan/Program</label>
              <input className="form-input" value={classForm.major}
                onChange={e => setClassForm(p => ({ ...p, major: e.target.value }))}
                placeholder="IPA, IPS, atau kosongkan" />
            </div>
            <div>
              <label className="form-label">Ruangan</label>
              <input className="form-input" value={classForm.room}
                onChange={e => setClassForm(p => ({ ...p, room: e.target.value }))}
                placeholder="R101" />
            </div>
            <div>
              <label className="form-label">Tahun Ajaran</label>
              <select className="form-select" value={classForm.academic_year_id}
                onChange={e => setClassForm(p => ({ ...p, academic_year_id: e.target.value }))}>
                <option value="">— Pilih —</option>
                {ayData?.data?.map(ay => <option key={ay.id} value={ay.id}>{ay.year_name}{ay.is_active ? ' (Aktif)' : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Wali Kelas</label>
              <select className="form-select" value={classForm.homeroom_teacher_id}
                onChange={e => setClassForm(p => ({ ...p, homeroom_teacher_id: e.target.value }))}>
                <option value="">— Pilih Guru —</option>
                {teachersData?.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Kapasitas</label>
              <input type="number" className="form-input" value={classForm.capacity} min="1" max="50"
                onChange={e => setClassForm(p => ({ ...p, capacity: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => { setClassModal(false); setEditClass(null) }} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <span className="spinner w-4 h-4" /> : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
