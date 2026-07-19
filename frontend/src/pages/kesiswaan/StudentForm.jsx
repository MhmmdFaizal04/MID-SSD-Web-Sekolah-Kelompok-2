import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { ChevronLeft, Save } from 'lucide-react'
import toast from 'react-hot-toast'

export default function StudentForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = Boolean(id)

  const [form, setForm] = useState({
    nis: '', nisn: '', full_name: '', gender: 'L', birth_place: '', birth_date: '',
    religion: 'Islam', address: '', phone: '', email: '',
    father_name: '', father_phone: '', mother_name: '', mother_phone: '',
    status: 'Aktif', entry_year: new Date().getFullYear(),
    class_id: '', academic_year_id: ''
  })

  const { data: student } = useQuery({
    queryKey: ['student', id],
    queryFn: () => api.get(`/students/${id}`).then(r => r.data.data),
    enabled: isEdit,
  })

  const { data: classes } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
  })

  const { data: ayData } = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => api.get('/academic/academic-years').then(r => r.data),
  })

  useEffect(() => {
    if (student) setForm(prev => ({ ...prev, ...student }))
  }, [student])

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/students/${id}`, data) : api.post('/students', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Data siswa diperbarui.' : 'Siswa berhasil ditambahkan.')
      qc.invalidateQueries(['students'])
      navigate('/kesiswaan/siswa')
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal menyimpan data.'),
  })

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    mutation.mutate(form)
  }

  const activeAY = ayData?.data?.find(ay => ay.is_active)

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-sm btn-icon">
          <ChevronLeft size={16} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}</h1>
          <p className="page-subtitle">{isEdit ? `Mengubah data: ${student?.full_name}` : 'Isi formulir pendaftaran siswa'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Data Utama */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Data Identitas</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">NIS <span className="text-red-500">*</span></label>
              <input name="nis" className="form-input" value={form.nis} onChange={handleChange} required placeholder="Nomor Induk Siswa" />
            </div>
            <div>
              <label className="form-label">NISN</label>
              <input name="nisn" className="form-input" value={form.nisn || ''} onChange={handleChange} placeholder="Nomor Induk Siswa Nasional" />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Nama Lengkap <span className="text-red-500">*</span></label>
              <input name="full_name" className="form-input" value={form.full_name} onChange={handleChange} required placeholder="Nama lengkap siswa" />
            </div>
            <div>
              <label className="form-label">Jenis Kelamin</label>
              <select name="gender" className="form-select" value={form.gender} onChange={handleChange}>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="form-label">Agama</label>
              <select name="religion" className="form-select" value={form.religion || ''} onChange={handleChange}>
                {['Islam','Kristen','Katolik','Hindu','Buddha','Konghucu'].map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Tempat Lahir</label>
              <input name="birth_place" className="form-input" value={form.birth_place || ''} onChange={handleChange} placeholder="Kota kelahiran" />
            </div>
            <div>
              <label className="form-label">Tanggal Lahir</label>
              <input name="birth_date" type="date" className="form-input" value={form.birth_date?.slice(0,10) || ''} onChange={handleChange} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Alamat</label>
              <textarea name="address" className="form-textarea" rows={2} value={form.address || ''} onChange={handleChange} placeholder="Alamat lengkap" />
            </div>
            <div>
              <label className="form-label">No. Telepon</label>
              <input name="phone" className="form-input" value={form.phone || ''} onChange={handleChange} placeholder="08xx-xxxx-xxxx" />
            </div>
            <div>
              <label className="form-label">Email</label>
              <input name="email" type="email" className="form-input" value={form.email || ''} onChange={handleChange} placeholder="email@siswa.id" />
            </div>
          </div>
        </div>

        {/* Data Orang Tua */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Data Orang Tua / Wali</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Nama Ayah</label>
              <input name="father_name" className="form-input" value={form.father_name || ''} onChange={handleChange} placeholder="Nama lengkap ayah" />
            </div>
            <div>
              <label className="form-label">No. HP Ayah</label>
              <input name="father_phone" className="form-input" value={form.father_phone || ''} onChange={handleChange} placeholder="08xx-xxxx" />
            </div>
            <div>
              <label className="form-label">Nama Ibu</label>
              <input name="mother_name" className="form-input" value={form.mother_name || ''} onChange={handleChange} placeholder="Nama lengkap ibu" />
            </div>
            <div>
              <label className="form-label">No. HP Ibu</label>
              <input name="mother_phone" className="form-input" value={form.mother_phone || ''} onChange={handleChange} placeholder="08xx-xxxx" />
            </div>
          </div>
        </div>

        {/* Enrollment */}
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Data Akademik</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="form-label">Status Siswa</label>
              <select name="status" className="form-select" value={form.status} onChange={handleChange}>
                {['Aktif','Pindah','Lulus','Keluar'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Tahun Masuk</label>
              <input name="entry_year" type="number" className="form-input" value={form.entry_year || ''} onChange={handleChange} placeholder="2024" />
            </div>
            {!isEdit && (
              <div>
                <label className="form-label">Kelas</label>
                <select name="class_id" className="form-select" value={form.class_id} onChange={handleChange}>
                  <option value="">— Pilih Kelas —</option>
                  {classes?.map(c => <option key={c.id} value={c.id}>{c.class_name} ({c.year_name})</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 justify-end">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Batal</button>
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? <span className="spinner w-4 h-4" /> : <><Save size={16} /> {isEdit ? 'Simpan Perubahan' : 'Tambah Siswa'}</>}
          </button>
        </div>
      </form>
    </div>
  )
}
