import type { User, Challenge, FundedAccount, Payout, MarketingSpend, ChannelMetrics, CohortData, FunnelStage, ActionItem } from '../types';

// Calculate channel-level metrics
export function calculateChannelMetrics(
  users: User[],
  challenges: Challenge[],
  fundedAccounts: FundedAccount[],
  _payouts: Payout[],
  marketingSpend: MarketingSpend[]
): ChannelMetrics[] {
  const channels = ['google_paid', 'meta', 'youtube', 'twitter', 'organic', 'affiliate'];
  
  // Create lookup maps
  const userChannel = new Map<string, string>();
  users.forEach(u => userChannel.set(u.user_id, u.first_touch_channel));

  const userFunded = new Map<string, FundedAccount>();
  fundedAccounts.forEach(f => userFunded.set(f.user_id, f));

  return channels.map(channel => {
    // Spend metrics
    const channelSpend = marketingSpend.filter(s => s.channel === channel);
    const spend = channelSpend.reduce((sum, s) => sum + s.spend, 0);
    const clicks = channelSpend.reduce((sum, s) => sum + s.clicks, 0);
    const impressions = channelSpend.reduce((sum, s) => sum + s.impressions, 0);

    // User journey metrics
    const channelChallenges = challenges.filter(c => userChannel.get(c.user_id) === channel);
    const passedChallenges = channelChallenges.filter(c => c.status === 'passed');
    const channelFunded = fundedAccounts.filter(f => userChannel.get(f.user_id) === channel);
    
    // Revenue and LTV
    const revenue = channelChallenges.reduce((sum, c) => sum + c.price, 0);
    const ltv = channelFunded.length > 0 
      ? channelFunded.reduce((sum, f) => sum + f.total_payouts, 0) / channelFunded.length
      : 0;

    // Calculate true CAC (cost per funded trader)
    const cac = channelFunded.length > 0 ? spend / channelFunded.length : 0;
    const ltvCacRatio = cac > 0 ? ltv / cac : 0;
    
    // Pass rate
    const passRate = channelChallenges.length > 0 
      ? passedChallenges.length / channelChallenges.length 
      : 0;

    return {
      channel,
      spend,
      clicks,
      impressions,
      challenges: channelChallenges.length,
      revenue,
      fundedTraders: channelFunded.length,
      ltv,
      cac,
      ltvCacRatio,
      passRate,
    };
  });
}

// Calculate monthly cohort data
export function calculateCohortData(
  users: User[],
  challenges: Challenge[],
  fundedAccounts: FundedAccount[],
  _payouts: Payout[]
): CohortData[] {
  const cohorts = ['2025-10', '2025-11', '2025-12'];
  
  // Create lookup maps
  const userChallenges = new Map<string, Challenge[]>();
  challenges.forEach(c => {
    const existing = userChallenges.get(c.user_id) || [];
    userChallenges.set(c.user_id, [...existing, c]);
  });

  const userFunded = new Map<string, FundedAccount>();
  fundedAccounts.forEach(f => userFunded.set(f.user_id, f));

  return cohorts.map(cohort => {
    const cohortUsers = users.filter(u => u.created_at.startsWith(cohort));
    
    let totalChallenges = 0;
    let totalFunded = 0;
    let totalRevenue = 0;
    let totalLtv = 0;

    cohortUsers.forEach(user => {
      const userChallengeList = userChallenges.get(user.user_id) || [];
      totalChallenges += userChallengeList.length;
      totalRevenue += userChallengeList.reduce((sum, c) => sum + c.price, 0);

      const funded = userFunded.get(user.user_id);
      if (funded) {
        totalFunded++;
        totalLtv += funded.total_payouts;
      }
    });

    return {
      cohort,
      users: cohortUsers.length,
      challenges: totalChallenges,
      funded: totalFunded,
      revenue: totalRevenue,
      conversionRate: cohortUsers.length > 0 ? totalFunded / cohortUsers.length : 0,
      avgLtv: totalFunded > 0 ? totalLtv / totalFunded : 0,
    };
  });
}

// Calculate funnel stages
export function calculateFunnelData(
  users: User[],
  challenges: Challenge[],
  fundedAccounts: FundedAccount[]
): FunnelStage[] {
  const visitors = users.length;
  const purchasers = new Set(challenges.map(c => c.user_id)).size;
  const attempts = challenges.length;
  const passed = challenges.filter(c => c.status === 'passed').length;
  const funded = fundedAccounts.length;
  const active = fundedAccounts.filter(f => f.status === 'active').length;

  const stages = [
    { stage: 'Visitors', count: visitors },
    { stage: 'Purchasers', count: purchasers },
    { stage: 'Challenge Attempts', count: attempts },
    { stage: 'Passed', count: passed },
    { stage: 'Funded', count: funded },
    { stage: 'Active Traders', count: active },
  ];

  return stages.map((s, i) => ({
    ...s,
    rate: i === 0 ? 1 : stages[i].count / stages[0].count,
    dropoff: i === 0 ? 0 : 1 - (stages[i].count / stages[i - 1].count),
  }));
}

// Calculate daily trends
export function calculateDailyTrends(
  challenges: Challenge[],
  payouts: Payout[],
  marketingSpend: MarketingSpend[]
): { date: string; revenue: number; spend: number; payouts: number }[] {
  const dateMap = new Map<string, { revenue: number; spend: number; payouts: number }>();

  // Initialize all dates
  const allDates = new Set<string>();
  challenges.forEach(c => allDates.add(c.purchased_at.split('T')[0]));
  payouts.forEach(p => allDates.add(p.payout_date));
  marketingSpend.forEach(s => allDates.add(s.date));

  allDates.forEach(date => {
    dateMap.set(date, { revenue: 0, spend: 0, payouts: 0 });
  });

  // Aggregate data
  challenges.forEach(c => {
    const date = c.purchased_at.split('T')[0];
    const existing = dateMap.get(date)!;
    existing.revenue += c.price;
  });

  payouts.forEach(p => {
    const existing = dateMap.get(p.payout_date);
    if (existing) existing.payouts += p.amount;
  });

  marketingSpend.forEach(s => {
    const existing = dateMap.get(s.date);
    if (existing) existing.spend += s.spend;
  });

  return Array.from(dateMap.entries())
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Calculate weekly aggregated data for charts
export function calculateWeeklyTrends(
  challenges: Challenge[],
  payouts: Payout[],
  marketingSpend: MarketingSpend[]
): { week: string; revenue: number; spend: number; payouts: number; roas: number }[] {
  const daily = calculateDailyTrends(challenges, payouts, marketingSpend);
  
  const weekMap = new Map<string, { revenue: number; spend: number; payouts: number }>();
  
  daily.forEach(d => {
    const date = new Date(d.date);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];
    
    const existing = weekMap.get(weekKey) || { revenue: 0, spend: 0, payouts: 0 };
    existing.revenue += d.revenue;
    existing.spend += d.spend;
    existing.payouts += d.payouts;
    weekMap.set(weekKey, existing);
  });

  return Array.from(weekMap.entries())
    .map(([week, data]) => ({
      week,
      ...data,
      roas: data.spend > 0 ? data.revenue / data.spend : 0,
    }))
    .sort((a, b) => a.week.localeCompare(b.week));
}

// Generate action items based on data analysis
export function generateActionItems(channelMetrics: ChannelMetrics[]): ActionItem[] {
  const actions: ActionItem[] = [];

  // Find best performing channel
  const bestLtvCac = channelMetrics.reduce((best, c) => 
    c.ltvCacRatio > best.ltvCacRatio ? c : best
  );

  // Find worst performing channel with spend
  const worstLtvCac = channelMetrics
    .filter(c => c.spend > 0)
    .reduce((worst, c) => c.ltvCacRatio < worst.ltvCacRatio ? c : worst);

  // Find channel with best pass rate
  const bestPassRate = channelMetrics.reduce((best, c) =>
    c.passRate > best.passRate ? c : best
  );

  actions.push({
    id: '1',
    priority: 'high',
    category: 'Budget Reallocation',
    title: `Increase ${bestLtvCac.channel} budget by 25%`,
    description: `${bestLtvCac.channel} has the highest LTV:CAC ratio at ${bestLtvCac.ltvCacRatio.toFixed(1)}x. Each dollar spent here generates ${bestLtvCac.ltvCacRatio.toFixed(1)}x return in funded trader value.`,
    impact: `+$${Math.round(bestLtvCac.spend * 0.25 * bestLtvCac.ltvCacRatio).toLocaleString()} projected LTV`,
    effort: 'Low',
  });

  if (worstLtvCac.ltvCacRatio < 2) {
    actions.push({
      id: '2',
      priority: 'high',
      category: 'Budget Optimization',
      title: `Audit ${worstLtvCac.channel} campaign targeting`,
      description: `${worstLtvCac.channel} LTV:CAC of ${worstLtvCac.ltvCacRatio.toFixed(1)}x is below sustainable threshold. Consider pausing low-performing campaigns and redirecting to ${bestLtvCac.channel}.`,
      impact: `Save $${Math.round(worstLtvCac.spend * 0.3).toLocaleString()}/month in inefficient spend`,
      effort: 'Medium',
    });
  }

  actions.push({
    id: '3',
    priority: 'medium',
    category: 'Content Strategy',
    title: `Study ${bestPassRate.channel} user quality signals`,
    description: `${bestPassRate.channel} traders have ${(bestPassRate.passRate * 100).toFixed(0)}% pass rate - significantly higher than average. Identify what makes these users more successful and replicate across channels.`,
    impact: `Improve overall pass rate by 5-10%`,
    effort: 'Medium',
  });

  // Check for organic performance
  const organic = channelMetrics.find(c => c.channel === 'organic');
  if (organic && organic.ltvCacRatio > 3) {
    actions.push({
      id: '4',
      priority: 'medium',
      category: 'SEO Investment',
      title: 'Invest in SEO and content marketing',
      description: `Organic has ${organic.ltvCacRatio.toFixed(1)}x LTV:CAC with near-zero acquisition cost. Investing in content can compound returns over time.`,
      impact: `Reduce blended CAC by 15-20%`,
      effort: 'High',
    });
  }

  // YouTube influencer opportunity
  const youtube = channelMetrics.find(c => c.channel === 'youtube');
  if (youtube && youtube.passRate > 0.4) {
    actions.push({
      id: '5',
      priority: 'medium',
      category: 'Influencer Strategy',
      title: 'Expand YouTube influencer partnerships',
      description: `YouTube users show ${(youtube.passRate * 100).toFixed(0)}% pass rate - the audience quality is exceptional. Consider doubling influencer budget.`,
      impact: `+${Math.round(youtube.fundedTraders * 0.5)} funded traders/quarter`,
      effort: 'Medium',
    });
  }

  actions.push({
    id: '6',
    priority: 'low',
    category: 'Attribution',
    title: 'Implement server-side conversion tracking',
    description: 'Current client-side tracking may undercount conversions by 15-25%. Server-side events ensure accurate attribution for funded trader value.',
    impact: 'More accurate ROAS measurement',
    effort: 'High',
  });

  return actions;
}

// Detect anomalies in the data
export function detectAnomalies(
  weeklyTrends: { week: string; revenue: number; spend: number; roas: number }[]
): { week: string; metric: string; value: number; expected: number; deviation: number; severity: 'high' | 'medium' | 'low' }[] {
  const anomalies: { week: string; metric: string; value: number; expected: number; deviation: number; severity: 'high' | 'medium' | 'low' }[] = [];

  if (weeklyTrends.length < 3) return anomalies;

  // Calculate rolling averages
  for (let i = 2; i < weeklyTrends.length; i++) {
    const current = weeklyTrends[i];
    const prevAvg = {
      revenue: (weeklyTrends[i-1].revenue + weeklyTrends[i-2].revenue) / 2,
      spend: (weeklyTrends[i-1].spend + weeklyTrends[i-2].spend) / 2,
      roas: (weeklyTrends[i-1].roas + weeklyTrends[i-2].roas) / 2,
    };

    // Check for significant deviations (>30%)
    const metrics: ('revenue' | 'spend' | 'roas')[] = ['revenue', 'spend', 'roas'];
    metrics.forEach(metric => {
      const deviation = prevAvg[metric] > 0 
        ? (current[metric] - prevAvg[metric]) / prevAvg[metric]
        : 0;

      if (Math.abs(deviation) > 0.3) {
        anomalies.push({
          week: current.week,
          metric,
          value: current[metric],
          expected: prevAvg[metric],
          deviation,
          severity: Math.abs(deviation) > 0.5 ? 'high' : 'medium',
        });
      }
    });
  }

  return anomalies;
}

// Format currency
export function formatCurrency(value: number, compact = false): string {
  if (compact && value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (compact && value >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

// Format percentage
export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

// Format number with commas
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}