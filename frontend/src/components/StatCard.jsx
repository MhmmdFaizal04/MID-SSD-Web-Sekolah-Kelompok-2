export default function StatCard({ label, value, icon: Icon, color = 'navy', trend, sub }) {
  const colors = {
    navy:    { bg: 'bg-navy-50',    icon: 'bg-navy-500 text-white',   value: 'text-navy-700' },
    green:   { bg: 'bg-emerald-50', icon: 'bg-emerald-500 text-white', value: 'text-emerald-700' },
    amber:   { bg: 'bg-amber-50',   icon: 'bg-amber-500 text-white',  value: 'text-amber-700' },
    red:     { bg: 'bg-red-50',     icon: 'bg-red-500 text-white',    value: 'text-red-700' },
    blue:    { bg: 'bg-blue-50',    icon: 'bg-blue-500 text-white',   value: 'text-blue-700' },
    purple:  { bg: 'bg-purple-50',  icon: 'bg-purple-500 text-white', value: 'text-purple-700' },
  }
  const c = colors[color] || colors.navy

  return (
    <div className={`card p-5 flex items-start gap-4 ${c.bg} border-0`}>
      {Icon && (
        <div className={`p-3 rounded-xl flex-shrink-0 ${c.icon}`}>
          <Icon size={20} />
        </div>
      )}
      <div>
        <div className={`text-2xl font-bold font-mono ${c.value}`}>{value ?? '—'}</div>
        <div className="text-sm font-medium text-slate-600 mt-0.5">{label}</div>
        {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
      </div>
    </div>
  )
}
