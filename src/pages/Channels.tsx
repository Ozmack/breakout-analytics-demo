import { useMemo, useState } from 'react';
import { useData } from '../data/DataContext';
import { calculateChannelMetrics, formatCurrency, formatNumber, formatPercent } from '../utils/analytics';
import { 
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from 'recharts';

const COLORS = {
  google_paid: '#22c55e',
  meta: '#3b82f6',
  youtube: '#ef4444',
  twitter: '#22d3ee',
  organic: '#a78bfa',
  affiliate: '#fb923c',
};

type MetricView = 'efficiency' | 'volume' | 'trends';

export default function Channels() {
  const { users, challenges, fundedAccounts, payouts, marketingSpend } = useData();
  const [view, setView] = useState<MetricView>('efficiency');

  const channelMetrics = useMemo(() => 
    calculateChannelMetrics(users, challenges, fundedAccounts, payouts, marketingSpend),
    [users, challenges, fundedAccounts, payouts, marketingSpend]
  );

  // Weekly data by channel
  const weeklyByChannel = useMemo(() => {
    const weekMap = new Map<string, { [channel: string]: { spend: number; revenue: number } }>();
    
    marketingSpend.forEach(s => {
      const date = new Date(s.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!weekMap.has(weekKey)) {
        weekMap.set(weekKey, {});
      }
      const week = weekMap.get(weekKey)!;
      if (!week[s.channel]) {
        week[s.channel] = { spend: 0, revenue: 0 };
      }
      week[s.channel].spend += s.spend;
    });

    // Add revenue from challenges
    challenges.forEach(c => {
      const user = users.find(u => u.user_id === c.user_id);
      if (!user) return;
      
      const date = new Date(c.purchased_at);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      const week = weekMap.get(weekKey);
      if (week && week[user.first_touch_channel]) {
        week[user.first_touch_channel].revenue += c.price;
      }
    });

    return Array.from(weekMap.entries())
      .map(([week, channels]) => ({
        week,
        ...Object.fromEntries(
          Object.entries(channels).map(([ch, data]) => [ch, data.spend])
        ),
      }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }, [marketingSpend, challenges, users]);

  // Efficiency metrics for bar chart
  const efficiencyData = useMemo(() => {
    return channelMetrics
      .filter(c => c.fundedTraders > 0)
      .map(c => ({
        channel: c.channel.replace('_', ' '),
        roas: c.revenue / Math.max(c.spend, 1),
        ltvCac: c.ltvCacRatio,
        ctr: (c.clicks / Math.max(c.impressions, 1)) * 100,
        convRate: (c.fundedTraders / Math.max(c.clicks, 1)) * 100,
        color: COLORS[c.channel as keyof typeof COLORS],
      }))
      .sort((a, b) => b.ltvCac - a.ltvCac);
  }, [channelMetrics]);

  // Volume metrics
  const volumeData = useMemo(() => {
    return channelMetrics.map(c => ({
      channel: c.channel.replace('_', ' '),
      spend: c.spend,
      revenue: c.revenue,
      clicks: c.clicks,
      challenges: c.challenges,
      funded: c.fundedTraders,
      color: COLORS[c.channel as keyof typeof COLORS],
    }));
  }, [channelMetrics]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Channel Performance</h1>
          <p className="text-zinc-400 mt-1">Detailed breakdown of marketing channel efficiency</p>
        </div>
        <div className="flex bg-surface-700 rounded-lg p-1">
          {[
            { id: 'efficiency', label: 'Efficiency' },
            { id: 'volume', label: 'Volume' },
            { id: 'trends', label: 'Trends' },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setView(id as MetricView)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                view === id 
                  ? 'bg-brand-500 text-white' 
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === 'efficiency' && (
        <>
          {/* Efficiency metrics grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
              <h3 className="text-lg font-medium text-white mb-4">LTV:CAC Ratio by Channel</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={efficiencyData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis 
                      type="number" 
                      stroke="#71717a"
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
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
                      formatter={(value: number) => `${value.toFixed(2)}x`}
                    />
                    <Bar dataKey="ltvCac" name="LTV:CAC" radius={[0, 4, 4, 0]}>
                      {efficiencyData.map((entry, index) => (
                        <Cell 
                          key={index} 
                          fill={entry.ltvCac >= 3 ? '#22c55e' : entry.ltvCac >= 2 ? '#22d3ee' : '#fb923c'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
              <h3 className="text-lg font-medium text-white mb-4">Conversion Rate to Funded (%)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={efficiencyData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis 
                      type="number" 
                      stroke="#71717a"
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      tickFormatter={(v) => `${v.toFixed(2)}%`}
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
                      formatter={(value: number) => `${value.toFixed(3)}%`}
                    />
                    <Bar dataKey="convRate" name="Conv. Rate" radius={[0, 4, 4, 0]}>
                      {efficiencyData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Efficiency table */}
          <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
            <h3 className="text-lg font-medium text-white mb-4">Channel Efficiency Metrics</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-surface-600">
                    <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Channel</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">CTR</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">CPC</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Cost/Challenge</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Cost/Funded</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Pass Rate</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">ROAS</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">LTV:CAC</th>
                  </tr>
                </thead>
                <tbody>
                  {channelMetrics.map((cm) => (
                    <tr key={cm.channel} className="border-b border-surface-700 hover:bg-surface-700/50">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: COLORS[cm.channel as keyof typeof COLORS] }}
                          />
                          <span className="text-white font-medium capitalize">{cm.channel.replace('_', ' ')}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right text-zinc-300">
                        {cm.impressions > 0 ? formatPercent(cm.clicks / cm.impressions) : '-'}
                      </td>
                      <td className="py-4 px-4 text-right text-zinc-300">
                        {cm.clicks > 0 ? formatCurrency(cm.spend / cm.clicks) : '-'}
                      </td>
                      <td className="py-4 px-4 text-right text-zinc-300">
                        {cm.challenges > 0 ? formatCurrency(cm.spend / cm.challenges) : '-'}
                      </td>
                      <td className="py-4 px-4 text-right text-zinc-300">
                        {cm.fundedTraders > 0 ? formatCurrency(cm.cac) : '-'}
                      </td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatPercent(cm.passRate)}</td>
                      <td className="py-4 px-4 text-right text-zinc-300">
                        {cm.spend > 0 ? `${(cm.revenue / cm.spend).toFixed(2)}x` : '-'}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className={`font-medium ${cm.ltvCacRatio >= 3 ? 'text-brand-400' : cm.ltvCacRatio >= 2 ? 'text-accent-cyan' : 'text-accent-orange'}`}>
                          {cm.ltvCacRatio.toFixed(2)}x
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {view === 'volume' && (
        <>
          {/* Volume charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
              <h3 className="text-lg font-medium text-white mb-4">Spend by Channel</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis 
                      dataKey="channel" 
                      stroke="#71717a"
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    />
                    <YAxis 
                      stroke="#71717a"
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                      tickFormatter={(v) => formatCurrency(v, true)}
                    />
                    <Tooltip
                      contentStyle={{ 
                        backgroundColor: '#18181b', 
                        border: '1px solid #27272a',
                        borderRadius: '8px',
                      }}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Bar dataKey="spend" name="Spend" radius={[4, 4, 0, 0]}>
                      {volumeData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
              <h3 className="text-lg font-medium text-white mb-4">Funded Traders by Channel</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis 
                      dataKey="channel" 
                      stroke="#71717a"
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    />
                    <YAxis 
                      stroke="#71717a"
                      tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{ 
                        backgroundColor: '#18181b', 
                        border: '1px solid #27272a',
                        borderRadius: '8px',
                      }}
                    />
                    <Bar dataKey="funded" name="Funded Traders" radius={[4, 4, 0, 0]}>
                      {volumeData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Volume table */}
          <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
            <h3 className="text-lg font-medium text-white mb-4">Channel Volume Metrics</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-surface-600">
                    <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Channel</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Spend</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Impressions</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Clicks</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Challenges</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Revenue</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Funded</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Total LTV</th>
                  </tr>
                </thead>
                <tbody>
                  {channelMetrics.map((cm) => (
                    <tr key={cm.channel} className="border-b border-surface-700 hover:bg-surface-700/50">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: COLORS[cm.channel as keyof typeof COLORS] }}
                          />
                          <span className="text-white font-medium capitalize">{cm.channel.replace('_', ' ')}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(cm.spend)}</td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cm.impressions)}</td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cm.clicks)}</td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cm.challenges)}</td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(cm.revenue)}</td>
                      <td className="py-4 px-4 text-right text-white font-medium">{formatNumber(cm.fundedTraders)}</td>
                      <td className="py-4 px-4 text-right text-brand-400 font-medium">{formatCurrency(cm.ltv * cm.fundedTraders)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {view === 'trends' && (
        <>
          {/* Trend charts */}
          <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
            <h3 className="text-lg font-medium text-white mb-4">Weekly Spend by Channel</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyByChannel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis 
                    dataKey="week" 
                    stroke="#71717a"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    tickFormatter={(v) => {
                      const date = new Date(v);
                      return `${date.getMonth() + 1}/${date.getDate()}`;
                    }}
                  />
                  <YAxis 
                    stroke="#71717a"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    tickFormatter={(v) => formatCurrency(v, true)}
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
                  {Object.keys(COLORS).filter(ch => ch !== 'organic' && ch !== 'affiliate').map((channel) => (
                    <Area
                      key={channel}
                      type="monotone"
                      dataKey={channel}
                      stackId="1"
                      stroke={COLORS[channel as keyof typeof COLORS]}
                      fill={COLORS[channel as keyof typeof COLORS]}
                      fillOpacity={0.6}
                      name={channel.replace('_', ' ')}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
            <h3 className="text-lg font-medium text-white mb-4">Spend Share Over Time</h3>
            <p className="text-sm text-zinc-400 mb-4">Channel mix evolution (% of total spend)</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyByChannel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis 
                    dataKey="week" 
                    stroke="#71717a"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    tickFormatter={(v) => {
                      const date = new Date(v);
                      return `${date.getMonth() + 1}/${date.getDate()}`;
                    }}
                  />
                  <YAxis 
                    stroke="#71717a"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    contentStyle={{ 
                      backgroundColor: '#18181b', 
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  {Object.keys(COLORS).filter(ch => ch !== 'organic' && ch !== 'affiliate').map((channel) => (
                    <Area
                      key={channel}
                      type="monotone"
                      dataKey={channel}
                      stackId="1"
                      stroke={COLORS[channel as keyof typeof COLORS]}
                      fill={COLORS[channel as keyof typeof COLORS]}
                      fillOpacity={0.8}
                      name={channel.replace('_', ' ')}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
