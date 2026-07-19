import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import DataTable from '../../components/DataTable'
import { UserCog, Plus, Edit, Trash2, Power, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'

const ROLE_BADGE = {
  admin: 'badge-red', kepala_sekolah: 'badge-purple', wakil_kurikulum: 'badge-blue',
  guru: 'badge-green', guru_bk: 'badge-yellow', wali_kelas: 'badge-navy',
  siswa: 'badge-gray', orang_tua: 'badge-gray'
}

export default function UserList() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search],
    queryFn: () => api.get('/users', { params: { page, limit: 15, search } }).then(r => r.data),
    keepPreviousData: true,
  })

  const toggleMutation = useMutation({
    mutationFn: (id) => api.patch(`/users/${id}/toggle-active`),
    onSuccess: (res) => { toast.success(res.data.message); qc.invalidateQueries(['users']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  const resetMutation = useMutation({
    mutationFn: (id) => api.post(`/users/${id}/reset-password`),
    onSuccess: () => toast.success('Password direset ke "Password123!"'),
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => { toast.success('Pengguna dihapus.'); qc.invalidateQueries(['users']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Gagal.'),
  })

  const columns = [
    { key: 'username', label: 'Username',
      render: (v, row) => (
        <div>
          <div className="font-semibold text-slate-800">{row.full_name}</div>
          <div className="text-xs text-slate-400 font-mono">@{v}</div>
        </div>
      )
    },
    { key: 'email',        label: 'Email',  render: v => <span className="text-xs text-slate-500">{v}</span> },
    { key: 'role_name',    label: 'Role',   width: 130, render: (v, row) => <span className={ROLE_BADGE[v] || 'badge-gray'}>{row.role_display}</span> },
    { key: 'is_active',    label: 'Status', width: 90,
      render: v => <span className={v ? 'badge-green' : 'badge-red'}>{v ? 'Aktif' : 'Nonaktif'}</span> },
    { key: 'last_login',   label: 'Login Terakhir', width: 140,
      render: v => v ? <span className="text-xs text-slate-400 font-mono">{v.slice(0,16).replace('T',' ')}</span> : <span className="text-slate-300">Belum pernah</span> },
    { key: 'actions', label: '', width: 120,
      render: (_, row) => (
        <div className="flex gap-1">
          <Link to={`/manajemen/pengguna/${row.id}/edit`} className="btn-ghost btn-sm btn-icon text-blue-500" title="Edit">
            <Edit size={13} />
          </Link>
          <button onClick={() => toggleMutation.mutate(row.id)} className="btn-ghost btn-sm btn-icon text-amber-500" title="Toggle Aktif">
            <Power size={13} />
          </button>
          <button onClick={() => { if(confirm('Reset password ke "Password123!"?')) resetMutation.mutate(row.id) }}
            className="btn-ghost btn-sm btn-icon text-slate-400" title="Reset Password">
            <RefreshCw size={13} />
          </button>
          <button onClick={() => { if(confirm('Hapus pengguna ini? Tindakan tidak dapat dibatalkan.')) deleteMutation.mutate(row.id) }}
            className="btn-ghost btn-sm btn-icon text-red-500" title="Hapus">
            <Trash2 size={13} />
          </button>
        </div>
      )
    },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Manajemen Pengguna</h1>
          <p className="page-subtitle">Kelola akun dan hak akses pengguna sistem</p>
        </div>
        <Link to="/manajemen/pengguna/tambah" className="btn-primary">
          <Plus size={16} /> Tambah Pengguna
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700 flex items-center gap-2">
            <UserCog size={18} /> Daftar Pengguna
          </h3>
        </div>
        <div className="card-body pt-0">
          <DataTable
            columns={columns}
            data={data?.data || []}
            loading={isLoading}
            pagination={data?.meta}
            onPageChange={setPage}
            onSearch={v => { setSearch(v); setPage(1) }}
            searchPlaceholder="Cari nama, username, email..."
          />
        </div>
      </div>
    </div>
  )
}
