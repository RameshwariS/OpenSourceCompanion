import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { STATUSES } from '../constants/contribution';

const tick = { fill: 'var(--color-ink-muted)' };
const tooltip = { background: 'var(--color-surface)', borderColor: 'var(--color-line)', borderRadius: 8 };

export default function StatusChart({ byStatus }) {
  const data = STATUSES.map((s) => ({ name: s.label, count: byStatus[s.value] ?? 0 }));

  return (
    <div className="h-60 w-full" role="img" aria-label={data.map((d) => `${d.name}: ${d.count}`).join(', ')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
          <XAxis dataKey="name" tick={{ ...tick, fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
          <YAxis allowDecimals={false} tick={{ ...tick, fontSize: 11 }} />
          <Tooltip cursor={{ fillOpacity: 0.1 }} contentStyle={tooltip} itemStyle={{ color: 'var(--color-ink)' }} />
          <Bar dataKey="count" name="Issues" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}