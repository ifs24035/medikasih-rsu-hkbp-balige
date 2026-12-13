import PropTypes from 'prop-types';

// Kumpulan komponen tampilan kecil yang dipakai berulang di panel admin

export function AdminPageHeader({ title, description, children }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-slate-500">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  );
}
AdminPageHeader.propTypes = { title: PropTypes.string.isRequired, description: PropTypes.string, children: PropTypes.node };

const TONES = {
  brand: 'bg-brand-50 text-brand-600',
  green: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-accent-50 text-accent-500',
  violet: 'bg-violet-50 text-violet-600',
  slate: 'bg-slate-100 text-slate-600',
};

export function StatCard({ icon: Icon, label, value, hint, tone = 'brand' }) {
  return (
    <div className="card flex flex-col items-start gap-3 p-4 sm:flex-row sm:gap-3.5 sm:p-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${TONES[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
        {hint && <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}
StatCard.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  hint: PropTypes.string,
  tone: PropTypes.oneOf(Object.keys(TONES)),
};

// Grafik batang vertikal sederhana (tanpa library) — responsif
export function ColumnChart({ data, height = 180, highlightKey }) {
  const max = Math.max(1, ...data.map((d) => d.value + (d.extra || 0)));
  return (
    <div>
      <div className="flex items-end gap-1.5 sm:gap-2.5" style={{ height }}>
        {data.map((d) => {
          const total = d.value + (d.extra || 0);
          return (
            <div key={d.key} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-bold text-slate-600 sm:text-xs">{total}</span>
              <div
                className={`flex w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-lg transition ${d.key === highlightKey ? 'ring-2 ring-accent-200' : ''}`}
                style={{ height: `${Math.max(3, (total / max) * 100)}%` }}
                title={`${d.label}: ${total}`}
              >
                {d.extra > 0 && <div className="w-full bg-accent-400" style={{ height: `${(d.extra / total) * 100}%` }} />}
                <div className={`w-full flex-1 ${d.key === highlightKey ? 'bg-brand-600' : 'bg-brand-400 group-hover:bg-brand-500'}`} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2.5">
        {data.map((d) => (
          <span key={d.key} className={`min-w-0 flex-1 truncate text-center text-[10px] sm:text-[11px] ${d.key === highlightKey ? 'font-bold text-slate-900' : 'text-slate-400'}`}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
ColumnChart.propTypes = {
  data: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: PropTypes.string, value: PropTypes.number, extra: PropTypes.number })).isRequired,
  height: PropTypes.number,
  highlightKey: PropTypes.string,
};

// Batang horizontal (untuk peringkat poli, metode bayar, dll.)
export function BarList({ items, unit = '' }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="truncate font-semibold text-slate-700">{item.label}</span>
            <span className="shrink-0 font-bold text-slate-900">
              {item.value}
              {unit}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${item.color || 'bg-brand-500'}`} style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
BarList.propTypes = {
  items: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.number, color: PropTypes.string })).isRequired,
  unit: PropTypes.string,
};

export function QuotaBar({ filled, quota }) {
  const pct = Math.min(100, Math.round((filled / Math.max(1, quota)) * 100));
  const color = pct >= 100 ? 'bg-accent-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="shrink-0 text-[11px] font-semibold text-slate-500">
        {filled}/{quota}
      </span>
    </div>
  );
}
QuotaBar.propTypes = { filled: PropTypes.number.isRequired, quota: PropTypes.number.isRequired };

export function SimBadge() {
  return (
    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500" title="Data simulasi pendaftar dari loket/perangkat lain">
      simulasi
    </span>
  );
}
