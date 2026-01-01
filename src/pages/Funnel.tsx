import { useMemo } from 'react';
import { useData } from '../data/DataContext';
import { formatNumber, formatPercent } from '../utils/analytics';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ArrowDown, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

const STAGE_COLORS = ['#22c55e', '#22d3ee', '#a78bfa', '#fb923c', '#f87171', '#ec4899'];

export default function Funnel() {
  const { users, challenges, fundedAccounts } = useData();

  // Build a more realistic marketing funnel
  const funnelData = useMemo(() => {
    // For a prop firm, the funnel should be:
    // Visitors (from ads) → Signups/Leads → Challenge Purchases → Passed → Funded → Active
    
    const visitors = users.length;
    const purchasers = new Set(challenges.map(c => c.user_id)).size;
    const totalChallenges = challenges.length;
    const passed = challenges.filter(c => c.status === 'passed').length;
    const funded = fundedAccounts.length;
    const active = fundedAccounts.filter(f => f.status === 'active').length;

    // Calculate stage-to-stage conversion rates
    const stages = [
      { 
        stage: 'Acquired Users', 
        count: visitors, 
        description: 'Users acquired via marketing channels',
        benchmark: null,
      },
      { 
        stage: 'Challenge Buyers', 
        count: purchasers, 
        description: 'Users who purchased at least one challenge',
        benchmark: '3-5%',
      },
      { 
        stage: 'Challenge Attempts', 
        count: totalChallenges, 
        description: 'Total challenges started (inc. retries)',
        benchmark: null,
      },
      { 
        stage: 'Passed Challenges', 
        count: passed, 
        description: 'Challenges successfully completed',
        benchmark: '30-40%',
      },
      { 
        stage: 'Funded Traders', 
        count: funded, 
        description: 'Traders with live funded accounts',
        benchmark: '85-95%',
      },
      { 
        stage: 'Active Traders', 
        count: active, 
        description: 'Currently trading funded accounts',
        benchmark: '60-70%',
      },
    ];

    return stages.map((s, i) => {
      const prevCount = i === 0 ? s.count : stages[i - 1].count;
      const convFromPrev = i === 0 ? 1 : s.count / prevCount;
      
      return {
        ...s,
        rate: s.count / visitors,
        convFromPrev,
        dropoff: i === 0 ? 0 : 1 - convFromPrev,
        color: STAGE_COLORS[i],
        isHealthy: convFromPrev > 0.3 || i === 0 || i === 1, // First two stages expected to have lower conversion
      };
    });
  }, [users, challenges, fundedAccounts]);

  // Key conversion metrics
  const keyMetrics = useMemo(() => {
    const purchasers = new Set(challenges.map(c => c.user_id)).size;
    const passed = challenges.filter(c => c.status === 'passed').length;
    const funded = fundedAccounts.length;
    const active = fundedAccounts.filter(f => f.status === 'active').length;

    return [
      {
        label: 'Visitor → Buyer',
        value: purchasers / users.length,
        benchmark: 0.04,
        status: purchasers / users.length >= 0.035 ? 'good' : purchasers / users.length >= 0.02 ? 'ok' : 'poor',
      },
      {
        label: 'Challenge Pass Rate',
        value: passed / challenges.length,
        benchmark: 0.35,
        status: passed / challenges.length >= 0.35 ? 'good' : passed / challenges.length >= 0.25 ? 'ok' : 'poor',
      },
      {
        label: 'Pass → Funded',
        value: funded / passed,
        benchmark: 0.90,
        status: funded / passed >= 0.85 ? 'good' : funded / passed >= 0.70 ? 'ok' : 'poor',
      },
      {
        label: 'Funded → Active',
        value: active / funded,
        benchmark: 0.65,
        status: active / funded >= 0.60 ? 'good' : active / funded >= 0.45 ? 'ok' : 'poor',
      },
    ];
  }, [users, challenges, fundedAccounts]);

  // Channel funnel comparison
  const channelFunnels = useMemo(() => {
    const channels = ['google_paid', 'meta', 'youtube', 'twitter', 'organic', 'affiliate'];
    
    return channels.map(channel => {
      const channelUsers = users.filter(u => u.first_touch_channel === channel);
      const userIds = new Set(channelUsers.map(u => u.user_id));
      const channelChallenges = challenges.filter(c => userIds.has(c.user_id));
      const channelFunded = fundedAccounts.filter(f => userIds.has(f.user_id));

      const visitors = channelUsers.length;
      const purchasers = new Set(channelChallenges.map(c => c.user_id)).size;
      const passed = channelChallenges.filter(c => c.status === 'passed').length;
      const funded = channelFunded.length;

      return {
        channel: channel.replace('_', ' '),
        visitors,
        purchaseRate: visitors > 0 ? purchasers / visitors : 0,
        passRate: channelChallenges.length > 0 ? passed / channelChallenges.length : 0,
        fundingRate: visitors > 0 ? funded / visitors : 0,
        quality: passed > 0 && visitors > 0 ? (funded / visitors) * 1000 : 0, // Funded per 1000 visitors
      };
    }).sort((a, b) => b.quality - a.quality);
  }, [users, challenges, fundedAccounts]);

  // Opportunities (where to focus)
  const opportunities = useMemo(() => {
    const items = [];
    
    const purchaseRate = funnelData[1].convFromPrev;
    if (purchaseRate < 0.04) {
      items.push({
        stage: 'Visitor → Buyer',
        current: purchaseRate,
        target: 0.05,
        impact: `+${Math.round(users.length * 0.01)} buyers/quarter`,
        priority: 'high',
      });
    }

    const passRate = funnelData[3].count / funnelData[2].count;
    if (passRate < 0.35) {
      items.push({
        stage: 'Challenge Pass Rate',
        current: passRate,
        target: 0.40,
        impact: `+${Math.round(funnelData[2].count * 0.05)} funded traders`,
        priority: 'medium',
      });
    }

    const activeRate = funnelData[5].count / funnelData[4].count;
    if (activeRate < 0.65) {
      items.push({
        stage: 'Trader Retention',
        current: activeRate,
        target: 0.70,
        impact: `+${Math.round(funnelData[4].count * 0.05 * 2500)} LTV`,
        priority: 'medium',
      });
    }

    return items;
  }, [funnelData, users.length]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-brand-400';
      case 'ok': return 'text-accent-orange';
      case 'poor': return 'text-accent-red';
      default: return 'text-zinc-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good': return <CheckCircle className="w-4 h-4 text-brand-400" />;
      case 'ok': return <AlertTriangle className="w-4 h-4 text-accent-orange" />;
      case 'poor': return <AlertTriangle className="w-4 h-4 text-accent-red" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Funnel Analysis</h1>
        <p className="text-zinc-400 mt-1">Track conversion through the customer journey</p>
      </div>

      {/* Key Conversion Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {keyMetrics.map((metric) => (
          <div key={metric.label} className="bg-surface-800 rounded-xl p-5 border border-surface-600">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-zinc-400">{metric.label}</span>
              {getStatusIcon(metric.status)}
            </div>
            <p className={`text-2xl font-semibold ${getStatusColor(metric.status)}`}>
              {formatPercent(metric.value)}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Benchmark: {formatPercent(metric.benchmark)}
            </p>
          </div>
        ))}
      </div>

      {/* Visual funnel */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-6">Conversion Funnel</h3>
        <div className="flex flex-col items-center space-y-3">
          {funnelData.map((stage, i) => {
            // Calculate width based on stage index - creates a nice funnel shape
            // First stage is 100%, then decreases
            const widthPercent = Math.max(30, 100 - (i * 12));
            
            return (
            <div key={stage.stage} className="w-full max-w-2xl">
              <div 
                className="relative mx-auto transition-all duration-500"
                style={{ 
                  width: `${widthPercent}%`,
                  minWidth: '220px',
                }}
              >
                <div 
                  className="py-4 px-6 rounded-lg"
                  style={{ backgroundColor: `${stage.color}15`, borderColor: stage.color, borderWidth: '1px' }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-medium">{stage.stage}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">{stage.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-white">{formatNumber(stage.count)}</p>
                      {i > 0 && (
                        <p className="text-xs text-zinc-400">{formatPercent(stage.rate)} of total</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              {i < funnelData.length - 1 && (
                <div className="flex items-center justify-center py-2">
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${
                    funnelData[i + 1].convFromPrev >= 0.3 || i === 0 
                      ? 'bg-surface-700' 
                      : 'bg-accent-orange/10'
                  }`}>
                    <ArrowDown className="w-4 h-4 text-zinc-400" />
                    <span className={`text-sm font-medium ${
                      funnelData[i + 1].convFromPrev >= 0.3 || i === 0
                        ? 'text-zinc-300'
                        : 'text-accent-orange'
                    }`}>
                      {formatPercent(funnelData[i + 1].convFromPrev)} conversion
                    </span>
                    {funnelData[i + 1].benchmark && (
                      <span className="text-xs text-zinc-500">
                        (benchmark: {funnelData[i + 1].benchmark})
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Opportunities */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-brand-400" />
            <h3 className="text-lg font-medium text-white">Optimization Opportunities</h3>
          </div>
          {opportunities.length > 0 ? (
            <div className="space-y-4">
              {opportunities.map((opp, i) => (
                <div key={i} className="p-4 bg-surface-700 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-white font-medium">{opp.stage}</p>
                      <p className="text-sm text-zinc-400 mt-1">
                        Current: <span className="text-accent-orange">{formatPercent(opp.current)}</span>
                        {' → '}
                        Target: <span className="text-brand-400">{formatPercent(opp.target)}</span>
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      opp.priority === 'high' ? 'bg-accent-red/20 text-accent-red' : 'bg-accent-orange/20 text-accent-orange'
                    }`}>
                      {opp.priority}
                    </span>
                  </div>
                  <p className="text-sm text-brand-400">Potential impact: {opp.impact}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 bg-brand-500/10 rounded-lg text-center">
              <CheckCircle className="w-8 h-8 text-brand-400 mx-auto mb-2" />
              <p className="text-brand-400 font-medium">All stages performing well</p>
              <p className="text-sm text-zinc-400 mt-1">Funnel metrics are at or above benchmarks</p>
            </div>
          )}
        </div>

        {/* Stage conversion chart */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">Stage-to-Stage Conversion</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData.slice(1)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis 
                  dataKey="stage" 
                  stroke="#71717a" 
                  tick={{ fill: '#a1a1aa', fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={60}
                />
                <YAxis 
                  stroke="#71717a" 
                  tick={{ fill: '#a1a1aa', fontSize: 12 }} 
                  tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                  domain={[0, 1]}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                  formatter={(value: number) => formatPercent(value)}
                />
                <Bar dataKey="convFromPrev" name="Conversion Rate" radius={[4, 4, 0, 0]}>
                  {funnelData.slice(1).map((entry, index) => (
                    <Cell 
                      key={index} 
                      fill={entry.convFromPrev >= 0.3 ? '#22c55e' : entry.convFromPrev >= 0.1 ? '#fb923c' : '#f87171'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Channel comparison */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">Funnel Performance by Channel</h3>
        <p className="text-sm text-zinc-400 mb-4">Sorted by quality score (funded traders per 1,000 visitors)</p>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-600">
                <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Channel</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Visitors</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Purchase Rate</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Pass Rate</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Funding Rate</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Quality Score</th>
              </tr>
            </thead>
            <tbody>
              {channelFunnels.map((cf, i) => (
                <tr key={cf.channel} className="border-b border-surface-700 hover:bg-surface-700/50">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        i === 0 ? 'bg-brand-500/20 text-brand-400' : 'bg-surface-600 text-zinc-400'
                      }`}>
                        {i + 1}
                      </span>
                      <span className="text-white font-medium capitalize">{cf.channel}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cf.visitors)}</td>
                  <td className="py-4 px-4 text-right">
                    <span className={cf.purchaseRate >= 0.04 ? 'text-brand-400' : 'text-zinc-300'}>
                      {formatPercent(cf.purchaseRate)}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span className={cf.passRate >= 0.4 ? 'text-brand-400' : 'text-zinc-300'}>
                      {formatPercent(cf.passRate)}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span className={cf.fundingRate >= 0.012 ? 'text-brand-400' : 'text-zinc-300'}>
                      {formatPercent(cf.fundingRate)}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span className={`font-medium ${i === 0 ? 'text-brand-400' : 'text-white'}`}>
                      {cf.quality.toFixed(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-zinc-500 mt-4">
          Quality Score = Funded traders per 1,000 visitors. Higher is better.
        </p>
      </div>
    </div>
  );
}