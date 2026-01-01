import { useMemo, useState } from 'react';
import { useData } from '../data/DataContext';
import { calculateWeeklyTrends, formatCurrency, formatPercent } from '../utils/analytics';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, TrendingUp, TrendingDown, Search, CheckCircle } from 'lucide-react';

interface Anomaly {
  id: string;
  date: string;
  metric: string;
  severity: 'high' | 'medium' | 'low';
  direction: 'up' | 'down';
  value: number;
  expected: number;
  deviation: number;
  description: string;
  possibleCauses: string[];
}

export default function Anomalies() {
  const { challenges, payouts, marketingSpend } = useData();
  const [selectedAnomaly, setSelectedAnomaly] = useState<Anomaly | null>(null);
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const weeklyTrends = useMemo(() => 
    calculateWeeklyTrends(challenges, payouts, marketingSpend),
    [challenges, payouts, marketingSpend]
  );

  // Detect anomalies
  const anomalies = useMemo(() => {
    const detected: Anomaly[] = [];
    
    if (weeklyTrends.length < 3) return detected;

    // Analyze weekly trends for anomalies
    for (let i = 2; i < weeklyTrends.length; i++) {
      const current = weeklyTrends[i];
      const prev1 = weeklyTrends[i - 1];
      const prev2 = weeklyTrends[i - 2];
      
      const avgRevenue = (prev1.revenue + prev2.revenue) / 2;
      const avgSpend = (prev1.spend + prev2.spend) / 2;
      const avgRoas = (prev1.roas + prev2.roas) / 2;

      // Check revenue anomaly
      if (avgRevenue > 0) {
        const revenueDeviation = (current.revenue - avgRevenue) / avgRevenue;
        if (Math.abs(revenueDeviation) > 0.25) {
          detected.push({
            id: `rev-${current.week}`,
            date: current.week,
            metric: 'Revenue',
            severity: Math.abs(revenueDeviation) > 0.4 ? 'high' : 'medium',
            direction: revenueDeviation > 0 ? 'up' : 'down',
            value: current.revenue,
            expected: avgRevenue,
            deviation: revenueDeviation,
            description: `Revenue ${revenueDeviation > 0 ? 'increased' : 'decreased'} by ${formatPercent(Math.abs(revenueDeviation))} compared to 2-week average`,
            possibleCauses: revenueDeviation > 0 
              ? ['Successful campaign launch', 'Seasonal demand increase', 'Pricing promotion effect']
              : ['Campaign performance drop', 'Market competition', 'Tracking issues'],
          });
        }
      }

      // Check spend anomaly
      if (avgSpend > 0) {
        const spendDeviation = (current.spend - avgSpend) / avgSpend;
        if (Math.abs(spendDeviation) > 0.3) {
          detected.push({
            id: `spend-${current.week}`,
            date: current.week,
            metric: 'Ad Spend',
            severity: Math.abs(spendDeviation) > 0.5 ? 'high' : 'medium',
            direction: spendDeviation > 0 ? 'up' : 'down',
            value: current.spend,
            expected: avgSpend,
            deviation: spendDeviation,
            description: `Ad spend ${spendDeviation > 0 ? 'increased' : 'decreased'} by ${formatPercent(Math.abs(spendDeviation))}`,
            possibleCauses: spendDeviation > 0
              ? ['Budget increase', 'CPM inflation', 'New campaign launch', 'Competitive bidding']
              : ['Budget cut', 'Campaign paused', 'Delivery issues'],
          });
        }
      }

      // Check ROAS anomaly
      if (avgRoas > 0) {
        const roasDeviation = (current.roas - avgRoas) / avgRoas;
        if (Math.abs(roasDeviation) > 0.35) {
          detected.push({
            id: `roas-${current.week}`,
            date: current.week,
            metric: 'ROAS',
            severity: Math.abs(roasDeviation) > 0.5 ? 'high' : roasDeviation < 0 ? 'high' : 'medium',
            direction: roasDeviation > 0 ? 'up' : 'down',
            value: current.roas,
            expected: avgRoas,
            deviation: roasDeviation,
            description: `Return on ad spend ${roasDeviation > 0 ? 'improved' : 'declined'} by ${formatPercent(Math.abs(roasDeviation))}`,
            possibleCauses: roasDeviation > 0
              ? ['Improved targeting', 'Better creative performance', 'Higher quality traffic']
              : ['Audience fatigue', 'Tracking degradation', 'Competitive pressure', 'Seasonality'],
          });
        }
      }
    }

    // Add pass rate anomaly check
    const monthlyPassRates = [
      { month: '2024-10', challenges: 0, passed: 0 },
      { month: '2024-11', challenges: 0, passed: 0 },
      { month: '2024-12', challenges: 0, passed: 0 },
    ];

    challenges.forEach(c => {
      const month = c.purchased_at.slice(0, 7);
      const monthData = monthlyPassRates.find(m => m.month === month);
      if (monthData) {
        monthData.challenges++;
        if (c.status === 'passed') monthData.passed++;
      }
    });

    const passRates = monthlyPassRates.map(m => ({
      month: m.month,
      rate: m.challenges > 0 ? m.passed / m.challenges : 0,
    }));

    if (passRates.length >= 2) {
      const latestRate = passRates[passRates.length - 1].rate;
      const prevRate = passRates[passRates.length - 2].rate;
      const deviation = prevRate > 0 ? (latestRate - prevRate) / prevRate : 0;

      if (Math.abs(deviation) > 0.15) {
        detected.push({
          id: 'pass-rate-monthly',
          date: passRates[passRates.length - 1].month,
          metric: 'Challenge Pass Rate',
          severity: deviation < -0.2 ? 'high' : 'medium',
          direction: deviation > 0 ? 'up' : 'down',
          value: latestRate,
          expected: prevRate,
          deviation: deviation,
          description: `Pass rate ${deviation > 0 ? 'increased' : 'decreased'} by ${formatPercent(Math.abs(deviation))} month-over-month`,
          possibleCauses: deviation > 0
            ? ['Higher quality leads', 'Improved onboarding', 'Better challenge design']
            : ['Traffic quality issues', 'Challenge difficulty', 'User experience problems'],
        });
      }
    }

    return detected.sort((a, b) => {
      const severityOrder = { high: 0, medium: 1, low: 2 };
      return severityOrder[a.severity] - severityOrder[b.severity];
    });
  }, [weeklyTrends, challenges]);

  const filteredAnomalies = filter === 'all' 
    ? anomalies 
    : anomalies.filter(a => a.severity === filter);

  // Chart data with anomaly markers
  const chartData = useMemo(() => {
    return weeklyTrends.map(w => ({
      ...w,
      hasAnomaly: anomalies.some(a => a.date === w.week),
    }));
  }, [weeklyTrends, anomalies]);

  const severityColors = {
    high: 'text-accent-red bg-accent-red/10 border-accent-red/20',
    medium: 'text-accent-orange bg-accent-orange/10 border-accent-orange/20',
    low: 'text-accent-cyan bg-accent-cyan/10 border-accent-cyan/20',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Anomaly Detection</h1>
          <p className="text-zinc-400 mt-1">Proactively identify unusual patterns and investigate root causes</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-400">Filter:</span>
          <div className="flex bg-surface-700 rounded-lg p-1">
            {['all', 'high', 'medium', 'low'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as typeof filter)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                  filter === f 
                    ? 'bg-brand-500 text-white' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface-800 rounded-xl p-4 border border-surface-600">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Total Anomalies</span>
            <AlertTriangle className="w-4 h-4 text-accent-orange" />
          </div>
          <p className="text-2xl font-semibold text-white mt-2">{anomalies.length}</p>
        </div>
        <div className="bg-surface-800 rounded-xl p-4 border border-accent-red/20">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">High Severity</span>
            <div className="w-2 h-2 rounded-full bg-accent-red" />
          </div>
          <p className="text-2xl font-semibold text-accent-red mt-2">
            {anomalies.filter(a => a.severity === 'high').length}
          </p>
        </div>
        <div className="bg-surface-800 rounded-xl p-4 border border-accent-orange/20">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Medium Severity</span>
            <div className="w-2 h-2 rounded-full bg-accent-orange" />
          </div>
          <p className="text-2xl font-semibold text-accent-orange mt-2">
            {anomalies.filter(a => a.severity === 'medium').length}
          </p>
        </div>
        <div className="bg-surface-800 rounded-xl p-4 border border-brand-500/20">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Resolved</span>
            <CheckCircle className="w-4 h-4 text-brand-400" />
          </div>
          <p className="text-2xl font-semibold text-brand-400 mt-2">0</p>
        </div>
      </div>

      {/* Chart with anomaly markers */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">Revenue Trend with Anomaly Markers</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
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
              <Line 
                type="monotone" 
                dataKey="revenue" 
                stroke="#22c55e" 
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload.hasAnomaly) {
                    return (
                      <circle 
                        cx={cx} 
                        cy={cy} 
                        r={6} 
                        fill="#f87171" 
                        stroke="#fff" 
                        strokeWidth={2}
                      />
                    );
                  }
                  return <circle cx={cx} cy={cy} r={3} fill="#22c55e" />;
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-surface-700">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-brand-500" />
            <span className="text-sm text-zinc-400">Normal</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-accent-red" />
            <span className="text-sm text-zinc-400">Anomaly detected</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Anomaly list */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">Detected Anomalies</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredAnomalies.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-brand-400 mx-auto mb-3" />
                <p className="text-zinc-400">No anomalies detected with current filter</p>
              </div>
            ) : (
              filteredAnomalies.map((anomaly) => (
                <button
                  key={anomaly.id}
                  onClick={() => setSelectedAnomaly(anomaly)}
                  className={`w-full text-left p-4 rounded-lg border transition-all ${
                    selectedAnomaly?.id === anomaly.id
                      ? 'bg-surface-600 border-brand-500'
                      : 'bg-surface-700 border-surface-600 hover:border-surface-500'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {anomaly.direction === 'up' ? (
                        <TrendingUp className={`w-4 h-4 ${anomaly.severity === 'high' ? 'text-accent-red' : 'text-accent-orange'}`} />
                      ) : (
                        <TrendingDown className={`w-4 h-4 ${anomaly.severity === 'high' ? 'text-accent-red' : 'text-accent-orange'}`} />
                      )}
                      <span className="font-medium text-white">{anomaly.metric}</span>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full border ${severityColors[anomaly.severity]}`}>
                      {anomaly.severity}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-400 mt-2">{anomaly.description}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    {new Date(anomaly.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Investigation panel */}
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
            <Search className="w-5 h-5 text-accent-cyan" />
            Investigation
          </h3>
          
          {selectedAnomaly ? (
            <div className="space-y-4">
              <div className="p-4 bg-surface-700 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-lg font-medium text-white">{selectedAnomaly.metric}</span>
                  <span className={`text-xs px-2 py-1 rounded-full border ${severityColors[selectedAnomaly.severity]}`}>
                    {selectedAnomaly.severity}
                  </span>
                </div>
                <p className="text-sm text-zinc-400">{selectedAnomaly.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-surface-700 rounded-lg">
                  <p className="text-xs text-zinc-500 mb-1">Actual Value</p>
                  <p className="text-lg font-semibold text-white">
                    {selectedAnomaly.metric === 'ROAS' 
                      ? `${selectedAnomaly.value.toFixed(2)}x`
                      : selectedAnomaly.metric === 'Challenge Pass Rate'
                        ? formatPercent(selectedAnomaly.value)
                        : formatCurrency(selectedAnomaly.value)
                    }
                  </p>
                </div>
                <div className="p-3 bg-surface-700 rounded-lg">
                  <p className="text-xs text-zinc-500 mb-1">Expected Value</p>
                  <p className="text-lg font-semibold text-zinc-400">
                    {selectedAnomaly.metric === 'ROAS' 
                      ? `${selectedAnomaly.expected.toFixed(2)}x`
                      : selectedAnomaly.metric === 'Challenge Pass Rate'
                        ? formatPercent(selectedAnomaly.expected)
                        : formatCurrency(selectedAnomaly.expected)
                    }
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-zinc-400 mb-2">Possible Causes</h4>
                <div className="space-y-2">
                  {selectedAnomaly.possibleCauses.map((cause, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 bg-surface-700 rounded">
                      <div className="w-1.5 h-1.5 rounded-full bg-accent-cyan" />
                      <span className="text-sm text-zinc-300">{cause}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-surface-700">
                <h4 className="text-sm font-medium text-zinc-400 mb-2">Recommended Actions</h4>
                <ul className="space-y-2 text-sm text-zinc-300">
                  <li className="flex items-start gap-2">
                    <span className="text-brand-400">1.</span>
                    Review channel-level data for the affected period
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-brand-400">2.</span>
                    Check for campaign changes or pauses
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-brand-400">3.</span>
                    Verify tracking implementation is working correctly
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-brand-400">4.</span>
                    Compare against industry benchmarks
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Search className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <p className="text-zinc-400">Select an anomaly to investigate</p>
              <p className="text-sm text-zinc-500 mt-1">Click on any anomaly from the list to see details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
