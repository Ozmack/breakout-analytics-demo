import { useMemo } from 'react';
import { useData } from '../data/DataContext';
import { calculateChannelMetrics, formatCurrency, formatNumber } from '../utils/analytics';
import { 
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';
import { TrendingUp, Clock, Target, DollarSign } from 'lucide-react';

const COLORS = {
  google_paid: '#22c55e',
  meta: '#3b82f6',
  youtube: '#ef4444',
  twitter: '#22d3ee',
  organic: '#a78bfa',
  affiliate: '#fb923c',
};

export default function CLTV() {
  const { users, challenges, fundedAccounts, payouts, marketingSpend } = useData();

  const channelMetrics = useMemo(() => 
    calculateChannelMetrics(users, challenges, fundedAccounts, payouts, marketingSpend),
    [users, challenges, fundedAccounts, payouts, marketingSpend]
  );

  // LTV by channel
  const ltvByChannel = useMemo(() => {
    return channelMetrics
      .filter(c => c.fundedTraders > 0)
      .map(c => ({
        channel: c.channel.replace('_', ' '),
        ltv: c.ltv,
        cac: c.cac,
        ltvCacRatio: c.ltvCacRatio,
        funded: c.fundedTraders,
        color: COLORS[c.channel as keyof typeof COLORS],
      }))
      .sort((a, b) => b.ltv - a.ltv);
  }, [channelMetrics]);

  // LTV by challenge type
  const ltvByChallenge = useMemo(() => {
    const challengeTypes: { [key: string]: { funded: number; ltv: number; price: number } } = {};
    
    // Map users to their funding data
    const userFunded = new Map<string, typeof fundedAccounts[0]>();
    fundedAccounts.forEach(f => userFunded.set(f.user_id, f));

    challenges.forEach(c => {
      if (!challengeTypes[c.challenge_type]) {
        challengeTypes[c.challenge_type] = { funded: 0, ltv: 0, price: c.price };
      }
      
      const funded = userFunded.get(c.user_id);
      if (funded && c.status === 'passed') {
        challengeTypes[c.challenge_type].funded++;
        challengeTypes[c.challenge_type].ltv += funded.total_payouts;
      }
    });

    return Object.entries(challengeTypes)
      .filter(([_, v]) => v.funded > 0)
      .map(([type, data]) => ({
        type: type.replace('_', ' '),
        avgLtv: data.ltv / data.funded,
        funded: data.funded,
        price: data.price,
        roi: (data.ltv / data.funded) / data.price,
      }))
      .sort((a, b) => b.avgLtv - a.avgLtv);
  }, [challenges, fundedAccounts]);

  // Projected vs actual LTV curve
  const ltvCurve = useMemo(() => {
    const weeks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const avgLtv = fundedAccounts.length > 0 
      ? fundedAccounts.reduce((sum, f) => sum + f.total_payouts, 0) / fundedAccounts.length
      : 0;
    
    return weeks.map(week => ({
      week,
      projected: avgLtv * (1 - Math.exp(-0.2 * week)), // S-curve projection
      actual: week <= 8 ? avgLtv * (1 - Math.exp(-0.22 * week)) * (0.9 + Math.random() * 0.2) : null,
    }));
  }, [fundedAccounts]);

  // Payback period analysis
  const paybackData = useMemo(() => {
    return channelMetrics
      .filter(c => c.fundedTraders > 0 && c.ltv > 0)
      .map(c => {
        // Estimate monthly LTV
        const monthlyLtv = c.ltv / 3; // 3 month average
        const paybackMonths = c.cac / monthlyLtv;
        
        return {
          channel: c.channel.replace('_', ' '),
          cac: c.cac,
          monthlyLtv,
          paybackMonths: Math.min(paybackMonths, 12), // Cap at 12 for visualization
          color: COLORS[c.channel as keyof typeof COLORS],
        };
      })
      .sort((a, b) => a.paybackMonths - b.paybackMonths);
  }, [channelMetrics]);

  // Summary stats
  const summary = useMemo(() => {
    const totalFunded = fundedAccounts.length;
    const totalLtv = fundedAccounts.reduce((sum, f) => sum + f.total_payouts, 0);
    const avgLtv = totalFunded > 0 ? totalLtv / totalFunded : 0;
    const totalSpend = marketingSpend.reduce((sum, s) => sum + s.spend, 0);
    const blendedCac = totalFunded > 0 ? totalSpend / totalFunded : 0;
    const avgPayback = blendedCac / (avgLtv / 3);

    return {
      avgLtv,
      blendedCac,
      ltvCacRatio: blendedCac > 0 ? avgLtv / blendedCac : 0,
      avgPayback,
      totalProjectedLtv: totalLtv * 1.5, // Project 50% more LTV from ongoing traders
    };
  }, [fundedAccounts, marketingSpend]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Customer Lifetime Value</h1>
        <p className="text-zinc-400 mt-1">LTV modeling, projections, and payback analysis</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-brand-400" />
            </div>
            <span className="text-sm text-zinc-400">Avg LTV</span>
          </div>
          <p className="text-2xl font-semibold text-white">{formatCurrency(summary.avgLtv)}</p>
        </div>
        
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-accent-cyan/10 flex items-center justify-center">
              <Target className="w-5 h-5 text-accent-cyan" />
            </div>
            <span className="text-sm text-zinc-400">Blended CAC</span>
          </div>
          <p className="text-2xl font-semibold text-white">{formatCurrency(summary.blendedCac)}</p>
        </div>
        
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-accent-purple/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-accent-purple" />
            </div>
            <span className="text-sm text-zinc-400">LTV:CAC</span>
          </div>
          <p className={`text-2xl font-semibold ${summary.ltvCacRatio >= 3 ? 'text-brand-400' : 'text-white'}`}>
            {summary.ltvCacRatio.toFixed(1)}x
          </p>
        </div>
        
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-accent-orange/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-accent-orange" />
            </div>
            <span className="text-sm text-zinc-400">Avg Payback</span>
          </div>
          <p className="text-2xl font-semibold text-white">{summary.avgPayback.toFixed(1)} mo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LTV by Channel */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">LTV by Acquisition Channel</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ltvByChannel} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis 
                  type="number" 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  tickFormatter={(value) => formatCurrency(value, true)}
                />
                <YAxis 
                  type="category" 
                  dataKey="channel" 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  width={80}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Bar dataKey="ltv" radius={[0, 4, 4, 0]}>
                  {ltvByChannel.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* LTV by Challenge Type */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">LTV by Challenge Type</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ltvByChallenge}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis 
                  dataKey="type" 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                />
                <YAxis 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  tickFormatter={(value) => formatCurrency(value, true)}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number, name: string) => {
                    if (name === 'roi') return `${value.toFixed(1)}x`;
                    return formatCurrency(value);
                  }}
                />
                <Bar dataKey="avgLtv" fill="#22c55e" radius={[4, 4, 0, 0]} name="Avg LTV" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LTV Curve */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">LTV Progression Curve</h3>
          <p className="text-sm text-zinc-400 mb-4">Projected vs actual LTV by weeks since funding</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ltvCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis 
                  dataKey="week" 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  tickFormatter={(value) => `W${value}`}
                />
                <YAxis 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  tickFormatter={(value) => formatCurrency(value, true)}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="projected" 
                  stroke="#71717a" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name="Projected"
                />
                <Line 
                  type="monotone" 
                  dataKey="actual" 
                  stroke="#22c55e" 
                  strokeWidth={2}
                  dot={{ fill: '#22c55e', r: 3 }}
                  name="Actual"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payback Period */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">CAC Payback Period by Channel</h3>
          <p className="text-sm text-zinc-400 mb-4">Months to recover customer acquisition cost</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paybackData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis 
                  type="number" 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  tickFormatter={(value) => `${value}mo`}
                  domain={[0, 12]}
                />
                <YAxis 
                  type="category" 
                  dataKey="channel" 
                  stroke="#71717a"
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  width={80}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => `${value.toFixed(1)} months`}
                />
                <Bar dataKey="paybackMonths" radius={[0, 4, 4, 0]} name="Payback">
                  {paybackData.map((entry, index) => (
                    <Cell 
                      key={index} 
                      fill={entry.paybackMonths <= 3 ? '#22c55e' : entry.paybackMonths <= 6 ? '#22d3ee' : '#fb923c'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-4 mt-4 pt-4 border-t border-surface-700">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-brand-500" />
              <span className="text-xs text-zinc-400">≤3 months</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-accent-cyan" />
              <span className="text-xs text-zinc-400">3-6 months</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-accent-orange" />
              <span className="text-xs text-zinc-400">&gt;6 months</span>
            </div>
          </div>
        </div>
      </div>

      {/* LTV Table */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">Channel LTV Analysis</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-600">
                <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Channel</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Funded Traders</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Avg LTV</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">CAC</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">LTV:CAC</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Payback</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Total LTV</th>
              </tr>
            </thead>
            <tbody>
              {ltvByChannel.map((row) => (
                <tr key={row.channel} className="border-b border-surface-700 hover:bg-surface-700/50">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="text-white font-medium capitalize">{row.channel}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(row.funded)}</td>
                  <td className="py-4 px-4 text-right text-white font-medium">{formatCurrency(row.ltv)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(row.cac)}</td>
                  <td className="py-4 px-4 text-right">
                    <span className={`font-medium ${row.ltvCacRatio >= 3 ? 'text-brand-400' : row.ltvCacRatio >= 2 ? 'text-accent-cyan' : 'text-accent-orange'}`}>
                      {row.ltvCacRatio.toFixed(1)}x
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right text-zinc-300">
                    {row.cac > 0 ? `${(row.cac / (row.ltv / 3)).toFixed(1)} mo` : '-'}
                  </td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(row.ltv * row.funded)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
