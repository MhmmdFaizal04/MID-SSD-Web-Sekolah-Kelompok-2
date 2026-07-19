import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { ChevronLeft, Save } from 'lucide-react'
import toast from 'react-hot-toast'

const TEACHER_ROLES = ['guru', 'wali_kelas', 'guru_bk']
const STUDENT_ROLE  = 'siswa'
const PARENT_ROLE   = 'orang_tua'

const roleOptions = [
  { name: 'admin',           display: 'Administrator' },
  { name: 'kepala_sekolah',  display: 'Kepala Sekolah' },
  { name: 'wakil_kurikulum', display: 'Wakil Kurikulum' },
  { name: 'guru',            display: 'Guru' },
  { name: 'guru_bk',         display: 'Guru BK' },
  { name: 'wali_kelas',      display: 'Wali Kelas' },
  { name: 'siswa',           display: 'Siswa' },
  { name: 'orang_tua',       display: 'Orang Tua' },
]

export default function UserForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = Boolean(id)

  const [form, setForm] = useState({
    username: '', email: '', full_name: '', role_name: '', password: isEdit ? '' : 'Password123!',
    phone: '', address: '',
    // Teacher-specific fields
    nip: '', gender: '', major: '',
    // Siswa-specific
    nis: '',
    // Orang tua-specific
    student_nis: '',
  })

  const isTeacherRole  = TEACHER_ROLES.includes(form.role_name)
  const isSiswaRole    = form.role_name === STUDENT_ROLE
  const isOrangTuaRole = form.role_name === PARENT_ROLE

  const { data: existingUser } = useQuery({
    queryKey: ['user-detail', id],
    queryFn: () => api.get(`/users/${id}`).then(r => r.data.data),
    enabled: isEdit,
  })

  useEffect(() => {
    if (existingUser) {
      setForm(prev => ({
        ...prev,
        username: existingUser.username || '',
        email: existingUser.email || '',
        full_name: existingUser.full_name || '',
        role_name: existingUser.role_name || '',
        phone: existingUser.phone || '',
        address: existingUser.address || '',
      }))
    }
  }, [existingUser])

  const mutation = useMutation({
    mutationFn: (data) => isEdit ? api.put(`/users/${id}`, data) : api.post('/users', data),
    onSuccess: () => {
      toast.success(isEdit ? 'Pengguna diperbarui.' : 'Pengguna berhasil ditambahkan.')
      qc.invalidateQueries(['users'])
      navigate('/manajemen/pengguna')
    },
    onError: (err) => toast.error(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Gagal menyimpan.'),
  })

  function handleChange(e) {
    const { name, value } = e.target
    setForm(p => {
      const updated = { ...p, [name]: value }
      if (name === 'role_name') {
        if (!TEACHER_ROLES.includes(value)) { updated.nip = ''; updated.gender = ''; updated.major = '' }
        if (value !== STUDENT_ROLE)   updated.nis = ''
        if (value !== PARENT_ROLE)    updated.student_nis = ''
      }
      return updated
    })
  }

  function handleSubmit(e) {
    e.preventDefault()
    const payload = { ...form }
    if (!payload.password && !isEdit) { toast.error('Password wajib diisi.'); return }
    if (!payload.password) delete payload.password
    if (!isTeacherRole)  { delete payload.nip; delete payload.gender; delete payload.major }
    if (!isSiswaRole)    delete payload.nis
    if (!isOrangTuaRole) delete payload.student_nis
    mutation.mutate(payload)
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-sm btn-icon" aria-label="Kembali"><ChevronLeft size={16} /></button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Pengguna' : 'Tambah Pengguna'}</h1>
          <p className="page-subtitle">Kelola akun dan hak akses pengguna</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Informasi Akun</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="u-username" className="form-label">Username <span className="text-red-500">*</span></label>
              <input id="u-username" name="username" className="form-input font-mono" value={form.username}
                onChange={handleChange} required placeholder="contoh: guru_andi" disabled={isEdit}
                autoComplete="username" spellCheck={false} />
            </div>
            <div>
              <label htmlFor="u-email" className="form-label">Email</label>
              <input id="u-email" name="email" type="email" className="form-input" value={form.email}
                onChange={handleChange} placeholder="email@sekolah.id" autoComplete="email" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="u-fullname" className="form-label">Nama Lengkap <span className="text-red-500">*</span></label>
              <input id="u-fullname" name="full_name" className="form-input" value={form.full_name}
                onChange={handleChange} required placeholder="Nama lengkap sesuai data resmi" />
            </div>
            <div>
              <label htmlFor="u-role" className="form-label">Role <span className="text-red-500">*</span></label>
              <select id="u-role" name="role_name" className="form-select" value={form.role_name} onChange={handleChange} required>
                <option value="">— Pilih Role —</option>
                {roleOptions.map(r => <option key={r.name} value={r.name}>{r.display}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="u-password" className="form-label">
                {isEdit ? 'Password Baru' : 'Password'} {!isEdit && <span className="text-red-500">*</span>}
              </label>
              <input id="u-password" name="password" type="text" className="form-input font-mono" value={form.password}
                onChange={handleChange} autoComplete="off"
                placeholder={isEdit ? 'Kosongkan jika tidak diubah' : 'Password123!'} />
            </div>
          </div>
        </div>

        {/* Siswa-specific fields */}
        {isSiswaRole && (
          <div className="card border-2 border-blue-100">
            <div className="card-header bg-blue-50/50">
              <h3 className="font-semibold text-slate-700">Data Siswa
                <span className="text-xs font-normal text-blue-600 ml-2">— opsional, untuk link akun ke data siswa</span>
              </h3>
            </div>
            <div className="card-body">
              <label htmlFor="u-nis" className="form-label">NIS (Nomor Induk Siswa)</label>
              <input id="u-nis" name="nis" className="form-input font-mono" value={form.nis}
                onChange={handleChange} placeholder="2024001" spellCheck={false} />
              <p className="text-xs text-slate-400 mt-1">Isi NIS jika siswa sudah terdaftar di Data Siswa. Akun akan otomatis terhubung.</p>
            </div>
          </div>
        )}

        {/* Orang tua-specific fields */}
        {isOrangTuaRole && (
          <div className="card border-2 border-purple-100">
            <div className="card-header bg-purple-50/50">
              <h3 className="font-semibold text-slate-700">Data Orang Tua
                <span className="text-xs font-normal text-purple-600 ml-2">— link ke anak</span>
              </h3>
            </div>
            <div className="card-body">
              <label htmlFor="u-student-nis" className="form-label">NIS Anak</label>
              <input id="u-student-nis" name="student_nis" className="form-input font-mono" value={form.student_nis}
                onChange={handleChange} placeholder="NIS siswa yang menjadi anak" spellCheck={false} />
              <p className="text-xs text-slate-400 mt-1">Isi NIS anak yang sudah terdaftar. Orang tua akan bisa melihat perkembangan anak ini.</p>
            </div>
          </div>
        )}

        {/* Teacher-specific fields */}
        {isTeacherRole && (
          <div className="card border-2 border-emerald-100">
            <div className="card-header bg-emerald-50/50">
              <h3 className="font-semibold text-slate-700">
                Data Guru
                <span className="text-xs font-normal text-emerald-600 ml-2">— wajib diisi untuk role {roleOptions.find(r=>r.name===form.role_name)?.display}</span>
              </h3>
            </div>
            <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="u-nip" className="form-label">NIP <span className="text-red-500">*</span></label>
                <input id="u-nip" name="nip" className="form-input font-mono" value={form.nip}
                  onChange={handleChange} required={isTeacherRole} placeholder="198501012010011001" spellCheck={false} />
              </div>
              <div>
                <label htmlFor="u-gender" className="form-label">Jenis Kelamin</label>
                <select id="u-gender" name="gender" className="form-select" value={form.gender} onChange={handleChange}>
                  <option value="">— Pilih —</option>
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label htmlFor="u-major" className="form-label">Bidang Studi / Spesialisasi</label>
                <input id="u-major" name="major" className="form-input" value={form.major}
                  onChange={handleChange} placeholder="Contoh: Matematika, Bahasa Indonesia" />
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-header"><h3 className="font-semibold text-slate-700">Informasi Tambahan</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="u-phone" className="form-label">No. Telepon</label>
              <input id="u-phone" name="phone" className="form-input" value={form.phone || ''}
                onChange={handleChange} placeholder="081234567890" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="u-address" className="form-label">Alamat</label>
              <textarea id="u-address" name="address" className="form-textarea" rows={2}
                value={form.address || ''} onChange={handleChange} placeholder="Alamat lengkap" />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Batal</button>
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? <span className="spinner w-4 h-4" /> : <><Save size={16} /> Simpan</>}
          </button>
        </div>
      </form>
    </div>
  )
}
