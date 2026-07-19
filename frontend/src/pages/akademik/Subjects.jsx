import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { BookOpen, Plus, Pencil, Trash2 } from 'lucide-react'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'

const CATEGORIES = ['Wajib', 'Pilihan', 'Mulok']
const GRADES     = [10, 11, 12]

const EMPTY = { code: '', name: '', category: 'Wajib', grade_level: '10', hours_per_week: '2', description: '' }

export default function Subjects() {
  const { isRole } = useAuth()
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editId, setEditId] = useState(null)

  const canManage = isRole('admin', 'wakil_kurikulum')

  const { data: subjects, isLoading } = useQuery({
    queryKey: ['subjects-all'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data) => editId
      ? api.put(`/subjects/${editId}`, data)
      : api.post('/subjects', data),
    onSuccess: () => {
      toast.success(editId ? 'Mata pelajaran diperbarui.' : 'Mata pelajaran ditambahkan.')
      qc.invalidateQueries(['subjects-all'])
      qc.invalidateQueries(['subjects'])
      closeModal()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/subjects/${id}`),
    onSuccess: () => {
      toast.success('Mata pelajaran dinonaktifkan.')
      qc.invalidateQueries(['subjects-all'])
      qc.invalidateQueries(['subjects'])
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  function openAdd() {
    setEditId(null)
    setForm(EMPTY)
    setModal(true)
  }

  function openEdit(row) {
    setEditId(row.id)
    setForm({
      code: row.code || '',
      name: row.name || '',
      category: row.category || 'Wajib',
      grade_level: String(row.grade_level || 10),
      hours_per_week: String(row.hours_per_week || 2),
      description: row.description || '',
    })
    setModal(true)
  }

  function closeModal() {
    setModal(false)
    setEditId(null)
    setForm(EMPTY)
  }

  function handleSubmit(e) {
    e.preventDefault()
    saveMutation.mutate({
      ...form,
      grade_level: parseInt(form.grade_level),
      hours_per_week: parseInt(form.hours_per_week),
    })
  }

  // Group by grade for display
  const grouped = GRADES.map(g => ({
    grade: g,
    items: (subjects || []).filter(s => s.grade_level === g),
  }))

  const columns = [
    { key: 'code',       label: 'Kode',    width: 90,  render: v => <span className="font-mono text-xs badge-navy">{v}</span> },
    { key: 'name',       label: 'Nama Mata Pelajaran', render: v => <span className="font-medium">{v}</span> },
    { key: 'grade_level',label: 'Kelas',   width: 70,  render: v => <span className="badge-blue">Kelas {v}</span> },
    { key: 'category',   label: 'Kategori',width: 80,  render: v => <span className="text-xs text-slate-500">{v}</span> },
    { key: 'hours_per_week', label: 'JPL/minggu', width: 90, render: v => <span className="text-sm text-center">{v} jam</span> },
    { key: 'actions',    label: '', width: 80, render: (_, row) => canManage ? (
      <div className="flex gap-1">
        <button onClick={() => openEdit(row)} className="btn-ghost btn-sm btn-icon"><Pencil size={13} /></button>
        <button onClick={() => confirm(`Nonaktifkan "${row.name}"?`) && deleteMutation.mutate(row.id)}
          className="btn-ghost btn-sm btn-icon text-red-400"><Trash2 size={13} /></button>
      </div>
    ) : null },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mata Pelajaran</h1>
          <p className="page-subtitle">Kelola daftar mata pelajaran per tingkat kelas</p>
        </div>
        {canManage && (
          <button onClick={openAdd} className="btn-primary">
            <Plus size={16} /> Tambah Mapel
          </button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {grouped.map(g => (
          <div key={g.grade} className="card">
            <div className="card-body flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-navy-50 flex items-center justify-center">
                <BookOpen size={20} className="text-navy-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-navy-700">{g.items.length}</div>
                <div className="text-sm text-slate-500">Mapel Kelas {g.grade}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <BookOpen size={18} /> Daftar Mata Pelajaran
          </h3>
        </div>
        <div className="card-body pt-0">
          <DataTable columns={columns} data={subjects || []} loading={isLoading} />
        </div>
      </div>

      <Modal open={modal} onClose={closeModal} title={editId ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Kode <span className="text-red-500">*</span></label>
              <input name="code" className="form-input font-mono" value={form.code}
                onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
                required placeholder="MTK-X" spellCheck={false} />
            </div>
            <div>
              <label className="form-label">Tingkat Kelas <span className="text-red-500">*</span></label>
              <select name="grade_level" className="form-select" value={form.grade_level}
                onChange={e => setForm(p => ({ ...p, grade_level: e.target.value }))} required>
                {GRADES.map(g => <option key={g} value={g}>Kelas {g}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="form-label">Nama Mata Pelajaran <span className="text-red-500">*</span></label>
              <input name="name" className="form-input" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                required placeholder="Matematika" />
            </div>
            <div>
              <label className="form-label">Kategori</label>
              <select className="form-select" value={form.category}
                onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Jam/Minggu</label>
              <input type="number" min="1" max="8" className="form-input" value={form.hours_per_week}
                onChange={e => setForm(p => ({ ...p, hours_per_week: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="form-label">Deskripsi</label>
              <textarea className="form-textarea" rows={2} value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Deskripsi singkat (opsional)" />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <span className="spinner w-4 h-4" /> : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
