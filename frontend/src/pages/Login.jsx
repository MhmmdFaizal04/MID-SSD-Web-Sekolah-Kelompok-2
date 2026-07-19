import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { School, Eye, EyeOff, LogIn } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await login(form.username, form.password)
      toast.success(data.message)
      if (data.user?.role_name === 'orang_tua') {
        navigate('/orang-tua')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login gagal. Periksa username dan password.')
    } finally {
      setLoading(false)
    }
  }

  const DEMO_ACCOUNTS = [
    { label: 'Admin',       username: 'admin',        role: 'Administrator' },
    { label: 'Guru',        username: 'guru_king',     role: 'Guru' },
    { label: 'Guru 2',      username: 'guru_faizal',   role: 'Guru' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-600 via-navy-500 to-teal-500 flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white/5"
            style={{
              width: `${120 + i * 80}px`, height: `${120 + i * 80}px`,
              top: `${10 + i * 12}%`, left: `${5 + i * 14}%`,
            }}
          />
        ))}
      </div>

      <div className="relative w-full max-w-4xl flex shadow-2xl rounded-2xl overflow-hidden">
        {/* Left panel */}
        <div className="hidden lg:flex flex-col justify-between w-5/12 bg-navy-700/80 backdrop-blur p-10 text-white">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center">
                <School size={26} className="text-white" />
              </div>
              <div>
                <div className="font-bold text-xl">WebSekolah</div>
                <div className="text-navy-200 text-sm">Sistem Informasi Sekolah</div>
              </div>
            </div>

            <h1 className="text-3xl font-bold leading-tight mb-3">
              Sistem Manajemen Sekolah Terintegrasi
            </h1>
            <p className="text-navy-200 text-sm leading-relaxed">
              Platform terpadu untuk mengelola data kesiswaan, jurnal mengajar, bimbingan konseling, akademik, dan seluruh kebutuhan administrasi sekolah modern.
            </p>
          </div>

          <div className="space-y-2">
            {['Jurnal Mengajar', 'Bimbingan Konseling (BK)', 'Data Kesiswaan', 'Nilai & Jadwal', 'Manajemen Pengguna', 'Monitoring & Logging'].map(m => (
              <div key={m} className="flex items-center gap-2 text-sm text-navy-200">
                <div className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                {m}
              </div>
            ))}
          </div>
        </div>

        {/* Right panel */}
        <div className="flex-1 bg-white p-8 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 bg-navy-500 rounded-xl flex items-center justify-center">
              <School size={20} className="text-white" />
            </div>
            <div className="font-bold text-navy-700 text-lg">WebSekolah</div>
          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-1">Selamat Datang</h2>
          <p className="text-slate-500 text-sm mb-7">Masuk ke akun Anda untuk melanjutkan.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="form-label">Username / Email</label>
              <input
                id="login-username"
                type="text"
                className="form-input"
                placeholder="Masukkan username atau email"
                value={form.username}
                onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
                required
                autoFocus
                autoComplete="username"
                spellCheck={false}
              />
            </div>
            <div>
              <label htmlFor="login-password" className="form-label">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  className="form-input pr-10"
                  placeholder="Masukkan password"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  onClick={() => setShowPass(!showPass)}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-2.5 mt-2"
            >
              {loading ? (
                <span className="spinner w-4 h-4" />
              ) : (
                <><LogIn size={16} /> Masuk</>
              )}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs text-slate-400 mb-3 text-center">Demo: password semua akun adalah <code className="bg-slate-100 px-1 rounded">Password123!</code></p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map(acc => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => setForm({ username: acc.username, password: 'Password123!' })}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-navy-300 hover:bg-navy-50 text-slate-600 hover:text-navy-700 transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
