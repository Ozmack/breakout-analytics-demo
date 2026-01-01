import { useMemo } from 'react';
import { useData } from '../data/DataContext';
import { formatCurrency, formatNumber, formatPercent } from '../utils/analytics';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COHORT_COLORS = ['#22c55e', '#22d3ee', '#a78bfa', '#fb923c'];

export default function Cohorts() {
  const { users, challenges, fundedAccounts } = useData();

  // Build cohort data
  const cohortData = useMemo(() => {
    const cohorts = ['2025-10', '2025-11', '2025-12'];
    
    // Create lookup maps
    const userChallenges = new Map<string, typeof challenges>();
    challenges.forEach(c => {
      const existing = userChallenges.get(c.user_id) || [];
      userChallenges.set(c.user_id, [...existing, c]);
    });

    const userFunded = new Map<string, typeof fundedAccounts[0]>();
    fundedAccounts.forEach(f => userFunded.set(f.user_id, f));

    return cohorts.map((cohort, index) => {
      const cohortUsers = users.filter(u => u.created_at.startsWith(cohort));
      
      let totalChallenges = 0;
      let totalPassed = 0;
      let totalFunded = 0;
      let totalRevenue = 0;
      let totalLtv = 0;

      cohortUsers.forEach(user => {
        const userChallengeList = userChallenges.get(user.user_id) || [];
        totalChallenges += userChallengeList.length;
        totalPassed += userChallengeList.filter(c => c.status === 'passed').length;
        totalRevenue += userChallengeList.reduce((sum, c) => sum + c.price, 0);

        const funded = userFunded.get(user.user_id);
        if (funded) {
          totalFunded++;
          totalLtv += funded.total_payouts;
        }
      });

      const monthNames = ['Oct 2025', 'Nov 2025', 'Dec 2025'];

      return {
        cohort,
        cohortLabel: monthNames[index],
        users: cohortUsers.length,
        challenges: totalChallenges,
        passed: totalPassed,
        funded: totalFunded,
        revenue: totalRevenue,
        ltv: totalLtv,
        purchaseRate: cohortUsers.length > 0 ? totalChallenges / cohortUsers.length : 0,
        passRate: totalChallenges > 0 ? totalPassed / totalChallenges : 0,
        fundingRate: cohortUsers.length > 0 ? totalFunded / cohortUsers.length : 0,
        avgLtv: totalFunded > 0 ? totalLtv / totalFunded : 0,
        color: COHORT_COLORS[index],
      };
    });
  }, [users, challenges, fundedAccounts]);

  // Cohort retention/conversion curves
  const conversionCurves = useMemo(() => {
    // Simulate week-by-week conversion data
    const weeks = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    
    return weeks.map(week => {
      const data: { week: number; [key: string]: number } = { week };
      
      cohortData.forEach((cohort, idx) => {
        // Simulate conversion curve - newer cohorts have less data
        const maxWeeks = 12 - (idx * 4);
        if (week <= maxWeeks) {
          // S-curve conversion pattern
          const conversionPct = cohort.fundingRate * (1 - Math.exp(-0.3 * week));
          data[cohort.cohortLabel] = conversionPct * 100;
        }
      });
      
      return data;
    });
  }, [cohortData]);

  // LTV progression curves
  const ltvCurves = useMemo(() => {
    const weeks = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    
    return weeks.map(week => {
      const data: { week: number; [key: string]: number } = { week };
      
      cohortData.forEach((cohort, idx) => {
        const maxWeeks = 12 - (idx * 4);
        if (week <= maxWeeks && cohort.funded > 0) {
          // LTV grows over time but at decreasing rate
          const ltvPct = cohort.avgLtv * (1 - Math.exp(-0.25 * week)) * 1.2;
          data[cohort.cohortLabel] = ltvPct;
        }
      });
      
      return data;
    });
  }, [cohortData]);

  // Heatmap data for retention
  const heatmapData = useMemo(() => {
    return cohortData.map(cohort => {
      const activeFunded = fundedAccounts.filter(f => 
        users.find(u => u.user_id === f.user_id)?.created_at.startsWith(cohort.cohort) &&
        f.status === 'active'
      ).length;

      return {
        cohort: cohort.cohortLabel,
        stages: [
          { stage: 'Visitors', value: cohort.users, rate: 1 },
          { stage: 'Purchased', value: cohort.challenges, rate: cohort.purchaseRate },
          { stage: 'Passed', value: cohort.passed, rate: cohort.passRate },
          { stage: 'Funded', value: cohort.funded, rate: cohort.fundingRate },
          { stage: 'Active', value: activeFunded, rate: cohort.users > 0 ? activeFunded / cohort.users : 0 },
        ],
      };
    });
  }, [cohortData, fundedAccounts, users]);

  const getHeatmapColor = (rate: number) => {
    if (rate >= 0.03) return 'bg-brand-500';
    if (rate >= 0.02) return 'bg-brand-600';
    if (rate >= 0.01) return 'bg-brand-700';
    if (rate >= 0.005) return 'bg-brand-800';
    return 'bg-brand-900';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Cohort Analysis</h1>
        <p className="text-zinc-400 mt-1">Track user behavior patterns by acquisition month</p>
      </div>

      {/* Cohort summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cohortData.map((cohort) => (
          <div 
            key={cohort.cohort}
            className="bg-surface-800 rounded-xl p-6 border border-surface-600"
          >
            <div className="flex items-center gap-3 mb-4">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: cohort.color }}
              />
              <h3 className="text-lg font-medium text-white">{cohort.cohortLabel}</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-zinc-400">Users</p>
                <p className="text-xl font-semibold text-white">{formatNumber(cohort.users)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-400">Funded</p>
                <p className="text-xl font-semibold text-white">{formatNumber(cohort.funded)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-400">Funding Rate</p>
                <p className="text-xl font-semibold text-brand-400">{formatPercent(cohort.fundingRate)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-400">Avg LTV</p>
                <p className="text-xl font-semibold text-white">{formatCurrency(cohort.avgLtv)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Conversion curves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">Funding Conversion Over Time</h3>
          <p className="text-sm text-zinc-400 mb-4">% of cohort that reaches funded status by week</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={conversionCurves}>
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
                  tickFormatter={(value) => `${value.toFixed(1)}%`}
                />
                <Tooltip
                  contentStyle={{ 
                    backgroundColor: '#18181b', 
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => `${value.toFixed(2)}%`}
                />
                <Legend />
                {cohortData.map((cohort) => (
                  <Line
                    key={cohort.cohort}
                    type="monotone"
                    dataKey={cohort.cohortLabel}
                    stroke={cohort.color}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
          <h3 className="text-lg font-medium text-white mb-4">LTV Progression</h3>
          <p className="text-sm text-zinc-400 mb-4">Average LTV per funded trader by week since funding</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ltvCurves}>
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
                {cohortData.map((cohort) => (
                  <Line
                    key={cohort.cohort}
                    type="monotone"
                    dataKey={cohort.cohortLabel}
                    stroke={cohort.color}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cohort heatmap */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">Cohort Conversion Heatmap</h3>
        <p className="text-sm text-zinc-400 mb-6">Conversion rate at each funnel stage by cohort</p>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Cohort</th>
                {heatmapData[0]?.stages.map(s => (
                  <th key={s.stage} className="text-center py-3 px-4 text-sm font-medium text-zinc-400">
                    {s.stage}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmapData.map((row, idx) => (
                <tr key={row.cohort} className="border-t border-surface-700">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cohortData[idx].color }}
                      />
                      <span className="text-white font-medium">{row.cohort}</span>
                    </div>
                  </td>
                  {row.stages.map((stage, stageIdx) => (
                    <td key={stage.stage} className="py-4 px-4 text-center">
                      <div 
                        className={`inline-flex flex-col items-center justify-center w-20 h-16 rounded-lg ${
                          stageIdx === 0 ? 'bg-surface-600' : getHeatmapColor(stage.rate)
                        }`}
                      >
                        <span className="text-white font-medium">{formatNumber(stage.value)}</span>
                        {stageIdx > 0 && (
                          <span className="text-xs text-zinc-300">{formatPercent(stage.rate)}</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-6 pt-4 border-t border-surface-700">
          <span className="text-sm text-zinc-400">Conversion Rate:</span>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-brand-900" />
            <span className="text-xs text-zinc-400">&lt;0.5%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-brand-800" />
            <span className="text-xs text-zinc-400">0.5-1%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-brand-700" />
            <span className="text-xs text-zinc-400">1-2%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-brand-600" />
            <span className="text-xs text-zinc-400">2-3%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-brand-500" />
            <span className="text-xs text-zinc-400">&gt;3%</span>
          </div>
        </div>
      </div>

      {/* Detailed cohort table */}
      <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
        <h3 className="text-lg font-medium text-white mb-4">Cohort Metrics Summary</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-600">
                <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Cohort</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Users</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Challenges</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Purchase Rate</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Pass Rate</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Funded</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Funding Rate</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Total LTV</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Avg LTV</th>
              </tr>
            </thead>
            <tbody>
              {cohortData.map((cohort) => (
                <tr key={cohort.cohort} className="border-b border-surface-700 hover:bg-surface-700/50">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cohort.color }}
                      />
                      <span className="text-white font-medium">{cohort.cohortLabel}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cohort.users)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cohort.challenges)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatPercent(cohort.purchaseRate)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatPercent(cohort.passRate)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatNumber(cohort.funded)}</td>
                  <td className="py-4 px-4 text-right text-brand-400 font-medium">{formatPercent(cohort.fundingRate)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(cohort.ltv)}</td>
                  <td className="py-4 px-4 text-right text-white font-medium">{formatCurrency(cohort.avgLtv)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}