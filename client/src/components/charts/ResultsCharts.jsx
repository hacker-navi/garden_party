import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const GOLD_PALETTE = [
  '#d4af37',
  '#f0cf65',
  '#b28b22',
  '#e6be53',
  '#947119',
  '#f7e5a8',
  '#c89b3c',
  '#7c5d12',
];

function DarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-gold-500/30 bg-obsidian-950/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur">
      {label && <p className="mb-1 font-semibold text-gold-200">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="text-slate-200">
          <span className="text-slate-400">{entry.name}: </span>
          <span className="font-bold text-gold-300">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export function CategoryVotesBarChart({ categoryResults = [] }) {
  const data = categoryResults.map((cat) => ({
    name: cat.title.length > 18 ? `${cat.title.slice(0, 16)}…` : cat.title,
    fullTitle: cat.title,
    votes: cat.totalVotes,
  }));

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        No category voting data yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#283044' }}
            tickLine={false}
            angle={-15}
            textAnchor="end"
            height={50}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<DarkTooltip />} cursor={{ fill: 'rgba(212, 175, 55, 0.08)' }} />
          <Bar dataKey="votes" name="Votes" radius={[8, 8, 0, 0]} maxBarSize={48}>
            {data.map((_, idx) => (
              <Cell key={idx} fill={GOLD_PALETTE[idx % GOLD_PALETTE.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function VotingActivityAreaChart({ votingActivity = [] }) {
  if (votingActivity.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-slate-500">
        Voting timeline will appear as ballots are cast.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={votingActivity} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
          <defs>
            <linearGradient id="goldAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#d4af37" stopOpacity={0.55} />
              <stop offset="95%" stopColor="#d4af37" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#283044' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<DarkTooltip />} />
          <Area
            type="monotone"
            dataKey="votes"
            name="Votes"
            stroke="#e2b94c"
            strokeWidth={2.5}
            fill="url(#goldAreaGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SingleCategoryPieChart({ nominees = [] }) {
  const nonZero = nominees.filter((n) => n.votes > 0);
  if (nonZero.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-500">
        No votes cast in this category yet.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={nonZero}
            dataKey="votes"
            nameKey="fullName"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {nonZero.map((_, idx) => (
              <Cell key={idx} fill={GOLD_PALETTE[idx % GOLD_PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip content={<DarkTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
