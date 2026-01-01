import { useMemo, useState } from 'react';
import { useData } from '../data/DataContext';
import { calculateChannelMetrics, formatCurrency, formatNumber, formatPercent } from '../utils/analytics';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { Info } from 'lucide-react';

const COLORS = {
  google_paid: '#22c55e',
  meta: '#3b82f6',
  youtube: '#ef4444',
  twitter: '#22d3ee',
  organic: '#a78bfa',
  affiliate: '#fb923c',
};

type AttributionModel = 'first_touch' | 'last_touch' | 'outcome_weighted';

export default function Attribution() {
  const { users, challenges, fundedAccounts, payouts, marketingSpend, touchpoints } = useData();
  const [model, setModel] = useState<AttributionModel>('outcome_weighted');

  const channelMetrics = useMemo(() => 
    calculateChannelMetrics(users, challenges, fundedAccounts, payouts, marketingSpend),
    [users, challenges, fundedAccounts, payouts, marketingSpend]
  );

  // Calculate attribution based on selected model
  const attributionData = useMemo(() => {
    const userChannel = new Map<string, string>();
    const userLastChannel = new Map<string, string>();
    
    // First touch from users
    users.forEach(u => userChannel.set(u.user_id, u.first_touch_channel));
    
    // Last touch from touchpoints
    touchpoints
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
      .forEach(t => userLastChannel.set(t.user_id, t.channel));

    const attribution: { [channel: string]: { revenue: number; fundedValue: number; challenges: number } } = {};
    
    ['google_paid', 'meta', 'youtube', 'twitter', 'organic', 'affiliate'].forEach(ch => {
      attribution[ch] = { revenue: 0, fundedValue: 0, challenges: 0 };
    });

    // Attribute challenges
    challenges.forEach(c => {
      const channel = model === 'last_touch' 
        ? (userLastChannel.get(c.user_id) || userChannel.get(c.user_id) || 'organic')
        : (userChannel.get(c.user_id) || 'organic');
      
      if (attribution[channel]) {
        attribution[channel].revenue += c.price;
        attribution[channel].challenges++;
      }
    });

    // Attribute funded trader value (outcome weighted)
    fundedAccounts.forEach(f => {
      const channel = model === 'last_touch'
        ? (userLastChannel.get(f.user_id) || userChannel.get(f.user_id) || 'organic')
        : (userChannel.get(f.user_id) || 'organic');
      
      if (attribution[channel]) {
        attribution[channel].fundedValue += f.total_payouts;
      }
    });

    return Object.entries(attribution).map(([channel, data]) => ({
      channel,
      ...data,
      // For outcome weighted, use funded value; otherwise use revenue
      attributedValue: model === 'outcome_weighted' ? data.fundedValue : data.revenue,
      color: COLORS[channel as keyof typeof COLORS],
    }));
  }, [users, challenges, fundedAccounts, touchpoints, model]);

  // Multi-touch journey visualization data
  const journeyData = useMemo(() => {
    const multiTouchUsers = new Set<string>();
    const journeys: { [key: string]: number } = {};

    // Find users with multiple touchpoints
    const userTouchpoints = new Map<string, string[]>();
    touchpoints.forEach(t => {
      const existing = userTouchpoints.get(t.user_id) || [];
      if (!existing.includes(t.channel)) {
        existing.push(t.channel);
        userTouchpoints.set(t.user_id, existing);
      }
    });

    // Count journey patterns
    userTouchpoints.forEach((channels, userId) => {
      if (channels.length > 1) {
        multiTouchUsers.add(userId);
        const journey = channels.slice(0, 3).join(' → ');
        journeys[journey] = (journeys[journey] || 0) + 1;
      }
    });

    return {
      multiTouchCount: multiTouchUsers.size,
      topJourneys: Object.entries(journeys)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([journey, count]) => ({ journey, count })),
    };
  }, [touchpoints]);

  // Channel comparison
  const comparisonData = useMemo(() => {
    return channelMetrics.map(cm => ({
      channel: cm.channel.replace('_', ' '),
      'First Touch': cm.challenges,
      'Outcome Weighted': cm.fundedTraders * (cm.ltv / 1000), // Scaled for visualization
      spend: cm.spend,
    }));
  }, [channelMetrics]);

  return (
    <div className="space-y-6">
      {/* Header with model selector */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Attribution Analysis</h1>
          <p className="text-zinc-400 mt-1">Understand which channels drive funded trader value</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-400">Model:</span>
          <div className="flex bg-surface-700 rounded-lg p-1">
            {[
              { id: 'first_touch', label: 'First Touch' },
              { id: 'last_touch', label: 'Last Touch' },
              { id: 'outcome_weighted', label: 'Outcome Weighted' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setModel(id as AttributionModel)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  model === id 
                    ? 'bg-brand-500 text-white' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Key insight callout */}
      {model === 'outcome_weighted' && (
        <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-brand-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-brand-400 font-medium">Outcome-Weighted Attribution Active</p>
            <p className="text-sm text-zinc-400 mt-1">
              This model attributes the <strong className="text-white">funded trader lifetime value</strong> back to acquisition channels, 
              not just the initial challenge purchase. This reveals true channel efficiency.
            </p>
          </div>
        </div>
      )}

      {/* Attribution chart */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">
          {model === 'outcome_weighted' ? 'Attributed Funded Trader Value by Channel' : 'Attributed Revenue by Channel'}
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={attributionData} layout="vertical">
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
                tickFormatter={(value) => value.replace('_', ' ')}
                width={100}
              />
              <Tooltip
                contentStyle={{ 
                  backgroundColor: '#18181b', 
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Bar 
                dataKey="attributedValue" 
                name={model === 'outcome_weighted' ? 'Funded Value' : 'Revenue'}
                radius={[0, 4, 4, 0]}
              >
                {attributionData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Model comparison */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">Model Comparison</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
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
                <Legend />
                <Bar dataKey="First Touch" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Outcome Weighted" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-zinc-500 mt-4">
            First Touch counts challenge purchases. Outcome Weighted scales by funded trader LTV.
          </p>
        </div>

        {/* Multi-touch journeys */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">Multi-Touch Journeys</h3>
          <div className="mb-4 p-4 bg-surface-700 rounded-lg">
            <p className="text-sm text-zinc-400">Users with multiple touchpoints</p>
            <p className="text-2xl font-semibold text-white">{formatNumber(journeyData.multiTouchCount)}</p>
            <p className="text-xs text-zinc-500 mt-1">
              {formatPercent(journeyData.multiTouchCount / users.length)} of all users
            </p>
          </div>
          
          <h4 className="text-sm font-medium text-zinc-400 mb-3">Top Journey Paths</h4>
          <div className="space-y-2">
            {journeyData.topJourneys.map((journey, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-surface-700 rounded-lg">
                <span className="text-sm text-white">{journey.journey.replace(/_/g, ' ')}</span>
                <span className="text-sm text-zinc-400">{formatNumber(journey.count)} users</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Attribution table */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">Channel Attribution Summary</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-600">
                <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Channel</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Spend</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Challenges</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Challenge Revenue</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Funded Value</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">True ROAS</th>
              </tr>
            </thead>
            <tbody>
              {channelMetrics
                .sort((a, b) => (b.ltv * b.fundedTraders) - (a.ltv * a.fundedTraders))
                .map((cm) => {
                  const fundedValue = cm.ltv * cm.fundedTraders;
                  const trueRoas = cm.spend > 0 ? fundedValue / cm.spend : 0;
                  return (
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
                      <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cm.challenges)}</td>
                      <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(cm.revenue)}</td>
                      <td className="py-4 px-4 text-right text-white font-medium">{formatCurrency(fundedValue)}</td>
                      <td className="py-4 px-4 text-right">
                        <span className={`font-medium ${trueRoas >= 3 ? 'text-brand-400' : trueRoas >= 1 ? 'text-accent-cyan' : 'text-accent-red'}`}>
                          {trueRoas.toFixed(2)}x
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}