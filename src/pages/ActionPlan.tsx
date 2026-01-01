import { useMemo, useState } from 'react';
import { useData } from '../data/DataContext';
import { calculateChannelMetrics, formatCurrency, formatNumber, formatPercent } from '../utils/analytics';
import { 
  Sparkles, 
  TrendingUp, 
  DollarSign, 
  Target, 
  Zap,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Rocket
} from 'lucide-react';

const COLORS = {
  google_paid: '#22c55e',
  meta: '#3b82f6',
  youtube: '#ef4444',
  twitter: '#22d3ee',
  organic: '#a78bfa',
  affiliate: '#fb923c',
};

interface ActionCardProps {
  rank: number;
  title: string;
  description: string;
  category: string;
  impact: {
    value: number;
    type: 'savings' | 'revenue' | 'efficiency';
    timeframe: string;
  };
  effort: 'low' | 'medium' | 'high';
  metrics: { label: string; value: string; change?: number }[];
  steps: string[];
}

function ActionCard({ rank, title, description, category, impact, effort, metrics, steps }: ActionCardProps) {
  const [isExpanded, setIsExpanded] = useState(rank === 1);

  const effortConfig = {
    low: { label: '1-2 weeks', color: 'text-brand-400', bg: 'bg-brand-500/10' },
    medium: { label: '2-4 weeks', color: 'text-accent-cyan', bg: 'bg-accent-cyan/10' },
    high: { label: '1-2 months', color: 'text-accent-orange', bg: 'bg-accent-orange/10' },
  };

  const impactIcon = {
    savings: <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />,
    revenue: <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />,
    efficiency: <Zap className="w-4 h-4 sm:w-5 sm:h-5" />,
  };

  return (
    <div className={`bg-surface-800 rounded-xl border transition-all duration-300 ${
      rank === 1 ? 'border-brand-500/40 ring-1 ring-brand-500/20' : 'border-surface-600 hover:border-surface-500'
    }`}>
      {/* Header */}
      <div 
        className="p-4 sm:p-5 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* Mobile: Stack vertically, Desktop: Horizontal */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
          {/* Top row on mobile: Rank + Category + Impact */}
          <div className="flex items-center justify-between sm:hidden">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                rank === 1 ? 'bg-brand-500 text-white' : 
                rank === 2 ? 'bg-accent-cyan/20 text-accent-cyan' : 
                'bg-surface-600 text-zinc-400'
              }`}>
                {rank}
              </div>
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{category}</span>
              {rank === 1 && (
                <span className="flex items-center gap-1 text-xs font-medium text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3" />
                  Top
                </span>
              )}
            </div>
            <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg ${
              impact.type === 'savings' ? 'bg-brand-500/10 text-brand-400' :
              impact.type === 'revenue' ? 'bg-accent-purple/10 text-accent-purple' :
              'bg-accent-cyan/10 text-accent-cyan'
            }`}>
              {impactIcon[impact.type]}
              <span className="text-sm font-bold">{formatCurrency(impact.value, true)}</span>
            </div>
          </div>

          {/* Desktop: Rank badge */}
          <div className={`hidden sm:flex w-10 h-10 rounded-xl items-center justify-center font-bold text-lg flex-shrink-0 ${
            rank === 1 ? 'bg-brand-500 text-white' : 
            rank === 2 ? 'bg-accent-cyan/20 text-accent-cyan' : 
            'bg-surface-600 text-zinc-400'
          }`}>
            {rank}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Desktop category row */}
            <div className="hidden sm:flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{category}</span>
              {rank === 1 && (
                <span className="flex items-center gap-1 text-xs font-medium text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3" />
                  Top Priority
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-white mb-1">{title}</h3>
            <p className="text-sm text-zinc-400 line-clamp-2">{description}</p>
          </div>

          {/* Desktop: Impact value */}
          <div className="hidden sm:block text-right flex-shrink-0">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
              impact.type === 'savings' ? 'bg-brand-500/10 text-brand-400' :
              impact.type === 'revenue' ? 'bg-accent-purple/10 text-accent-purple' :
              'bg-accent-cyan/10 text-accent-cyan'
            }`}>
              {impactIcon[impact.type]}
              <span className="text-lg font-bold">{formatCurrency(impact.value, true)}</span>
            </div>
            <p className="text-xs text-zinc-500 mt-1">{impact.timeframe}</p>
          </div>
        </div>

        {/* Metrics - 2x2 grid on mobile, row on desktop */}
        <div className="mt-4 pt-4 border-t border-surface-700">
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-3 sm:gap-6">
            {metrics.slice(0, 3).map((metric, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 whitespace-nowrap">{metric.label}:</span>
                <span className="text-sm font-medium text-white whitespace-nowrap">{metric.value}</span>
                {metric.change !== undefined && (
                  <span className={`text-xs flex items-center ${metric.change >= 0 ? 'text-brand-400' : 'text-accent-red'}`}>
                    {metric.change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {Math.abs(metric.change)}%
                  </span>
                )}
              </div>
            ))}
            <div className="flex items-center gap-2 sm:ml-auto">
              <Clock className="w-4 h-4 text-zinc-500" />
              <span className={`text-sm font-medium whitespace-nowrap ${effortConfig[effort].color}`}>
                {effortConfig[effort].label}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="px-5 pb-5 border-t border-surface-700">
          <div className="pt-4">
            <h4 className="text-sm font-medium text-zinc-400 mb-3 flex items-center gap-2">
              <Rocket className="w-4 h-4" />
              Implementation Steps
            </h4>
            <div className="space-y-2">
              {steps.map((step, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-surface-700/50 rounded-lg">
                  <div className="w-6 h-6 rounded-full bg-surface-600 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-medium text-zinc-400">{i + 1}</span>
                  </div>
                  <p className="text-sm text-zinc-300">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ActionPlan() {
  const { users, challenges, fundedAccounts, payouts, marketingSpend } = useData();

  const channelMetrics = useMemo(() => 
    calculateChannelMetrics(users, challenges, fundedAccounts, payouts, marketingSpend),
    [users, challenges, fundedAccounts, payouts, marketingSpend]
  );

  // Generate intelligent action items based on data
  const actionItems = useMemo(() => {
    const totalSpend = marketingSpend.reduce((sum, s) => sum + s.spend, 0);
    const totalLtv = fundedAccounts.reduce((sum, f) => sum + f.total_payouts, 0);
    const totalFunded = fundedAccounts.length;

    // Find best and worst channels
    const bestChannel = channelMetrics.reduce((best, c) => 
      c.ltvCacRatio > best.ltvCacRatio && c.fundedTraders > 0 ? c : best
    );
    const worstPaidChannel = channelMetrics
      .filter(c => c.spend > 0 && c.fundedTraders > 0)
      .reduce((worst, c) => c.ltvCacRatio < worst.ltvCacRatio ? c : worst);

    const organic = channelMetrics.find(c => c.channel === 'organic');
    const youtube = channelMetrics.find(c => c.channel === 'youtube');

    const actions: ActionCardProps[] = [];

    // Action 1: Scale best performing channel
    if (bestChannel.ltvCacRatio > 2) {
      const increaseAmount = bestChannel.spend * 0.25;
      const projectedFunded = Math.round(increaseAmount / bestChannel.cac);
      const projectedLtv = projectedFunded * bestChannel.ltv;

      actions.push({
        rank: 1,
        title: `Scale ${bestChannel.channel.replace('_', ' ')} budget by 25%`,
        description: `${bestChannel.channel.replace('_', ' ')} is your highest-performing channel with ${bestChannel.ltvCacRatio.toFixed(1)}x LTV:CAC. Each additional dollar spent generates ${bestChannel.ltvCacRatio.toFixed(1)}x in funded trader value. This is a proven, low-risk growth lever.`,
        category: 'Budget Scaling',
        impact: {
          value: projectedLtv,
          type: 'revenue',
          timeframe: 'per quarter',
        },
        effort: 'low',
        metrics: [
          { label: 'Current LTV:CAC', value: `${bestChannel.ltvCacRatio.toFixed(1)}x` },
          { label: 'Add\'l Spend', value: formatCurrency(increaseAmount, true) },
          { label: 'Projected Traders', value: `+${projectedFunded}` },
        ],
        steps: [
          `Increase ${bestChannel.channel.replace('_', ' ')} daily budget by 25% ($${Math.round(increaseAmount / 90)}/day)`,
          'Monitor CPA for first 2 weeks - expect slight increase during learning phase',
          'Identify top 3 performing campaigns and allocate 60% of new budget there',
          'Set up automated rules to pause underperforming ad sets (CPA > $${Math.round(bestChannel.cac * 1.3)})',
        ],
      });
    }

    // Action 2: Reduce/optimize worst channel
    if (worstPaidChannel.ltvCacRatio < 2 && worstPaidChannel.spend > totalSpend * 0.1) {
      const savingsAmount = worstPaidChannel.spend * 0.3;
      const reallocationValue = savingsAmount * (bestChannel.ltvCacRatio / worstPaidChannel.ltvCacRatio);

      actions.push({
        rank: 2,
        title: `Reduce ${worstPaidChannel.channel.replace('_', ' ')} spend by 30%`,
        description: `${worstPaidChannel.channel.replace('_', ' ')} has a ${worstPaidChannel.ltvCacRatio.toFixed(1)}x LTV:CAC ratio - below the 2x sustainability threshold. Reallocating this budget to ${bestChannel.channel.replace('_', ' ')} would generate ${(bestChannel.ltvCacRatio / worstPaidChannel.ltvCacRatio).toFixed(1)}x more value.`,
        category: 'Cost Optimization',
        impact: {
          value: savingsAmount + (reallocationValue - savingsAmount) * 0.5,
          type: 'savings',
          timeframe: 'per quarter',
        },
        effort: 'low',
        metrics: [
          { label: 'Current LTV:CAC', value: `${worstPaidChannel.ltvCacRatio.toFixed(1)}x`, change: -15 },
          { label: 'Monthly Savings', value: formatCurrency(savingsAmount / 3, true) },
          { label: 'Pass Rate', value: formatPercent(worstPaidChannel.passRate) },
        ],
        steps: [
          `Pause bottom 30% of campaigns by ROAS in ${worstPaidChannel.channel.replace('_', ' ')}`,
          'Analyze audience overlap with better-performing channels',
          `Reallocate ${formatCurrency(savingsAmount * 0.7, true)} to ${bestChannel.channel.replace('_', ' ')}`,
          'Test remaining budget with new creative and messaging angles',
        ],
      });
    }

    // Action 3: YouTube influencer expansion (if performing well)
    if (youtube && youtube.passRate > 0.38) {
      const expansionBudget = youtube.spend * 0.5;
      const projectedTraders = Math.round(expansionBudget / youtube.cac * 0.8);

      actions.push({
        rank: 3,
        title: 'Expand YouTube influencer partnerships',
        description: `YouTube-sourced traders have a ${(youtube.passRate * 100).toFixed(0)}% pass rate - the highest in your channel mix. These users are better educated and more committed. Double down on influencer content that attracts serious traders.`,
        category: 'Channel Expansion',
        impact: {
          value: projectedTraders * youtube.ltv,
          type: 'revenue',
          timeframe: 'per quarter',
        },
        effort: 'medium',
        metrics: [
          { label: 'Pass Rate', value: formatPercent(youtube.passRate), change: 12 },
          { label: 'Avg LTV', value: formatCurrency(youtube.ltv, true) },
          { label: 'Current Traders', value: formatNumber(youtube.fundedTraders) },
        ],
        steps: [
          'Identify 5-10 trading/finance YouTubers in the 50K-500K subscriber range',
          'Negotiate performance-based deals (CPA + rev share on funded traders)',
          'Create custom landing pages with influencer branding for better conversion',
          'Implement unique tracking codes to measure true influencer attribution',
        ],
      });
    }

    // Action 4: Organic/SEO investment
    if (organic && organic.ltvCacRatio > 3) {
      const seoInvestment = 15000; // Quarterly SEO budget
      const projectedTrafficIncrease = 0.3;
      const projectedValue = organic.fundedTraders * organic.ltv * projectedTrafficIncrease;

      actions.push({
        rank: 4,
        title: 'Invest in SEO and content marketing',
        description: `Organic traffic converts at ${formatPercent(organic.challenges / users.filter(u => u.first_touch_channel === 'organic').length)} with near-zero CAC. A structured content strategy targeting "prop firm" keywords can compound your organic acquisition over time, reducing blended CAC.`,
        category: 'Organic Growth',
        impact: {
          value: projectedValue - seoInvestment,
          type: 'efficiency',
          timeframe: 'over 6 months',
        },
        effort: 'high',
        metrics: [
          { label: 'Organic LTV:CAC', value: `${organic.ltvCacRatio.toFixed(0)}x+` },
          { label: 'Current Share', value: formatPercent(organic.fundedTraders / totalFunded) },
          { label: 'Investment', value: formatCurrency(seoInvestment, true) },
        ],
        steps: [
          'Audit current organic rankings for "prop trading", "funded trader" keywords',
          'Create 10-15 high-quality comparison and educational articles',
          'Build backlinks through guest posts on trading forums and finance sites',
          'Implement technical SEO fixes (Core Web Vitals, schema markup)',
        ],
      });
    }

    // Action 5: Conversion rate optimization
    const avgPassRate = challenges.filter(c => c.status === 'passed').length / challenges.length;
    if (avgPassRate < 0.38) {
      const passRateImprovement = 0.05;
      const additionalFunded = Math.round(challenges.length * passRateImprovement);
      const avgLtv = totalLtv / totalFunded;

      actions.push({
        rank: 5,
        title: 'Improve challenge pass rate by 5%',
        description: `Current pass rate is ${(avgPassRate * 100).toFixed(0)}%. A 5 percentage point improvement would create ${additionalFunded} additional funded traders per quarter. Focus on trader education and challenge design optimization.`,
        category: 'Conversion Optimization',
        impact: {
          value: additionalFunded * avgLtv,
          type: 'revenue',
          timeframe: 'per quarter',
        },
        effort: 'medium',
        metrics: [
          { label: 'Current Pass Rate', value: formatPercent(avgPassRate) },
          { label: 'Target Pass Rate', value: formatPercent(avgPassRate + 0.05) },
          { label: 'Add\'l Traders', value: `+${additionalFunded}` },
        ],
        steps: [
          'Analyze where traders fail most (daily loss, max drawdown, profit target)',
          'Create educational content addressing top 3 failure reasons',
          'Consider challenge parameter adjustments for edge cases',
          'Implement progress notifications to keep traders engaged',
        ],
      });
    }

    return actions.sort((a, b) => a.rank - b.rank);
  }, [channelMetrics, marketingSpend, fundedAccounts, challenges, users]);

  // Budget reallocation summary
  const budgetReallocation = useMemo(() => {
    const totalSpend = channelMetrics.reduce((sum, c) => sum + c.spend, 0);
    
    return channelMetrics
      .filter(c => c.spend > 0 && c.fundedTraders > 0)
      .map(c => {
        const currentShare = c.spend / totalSpend;
        let recommendedShare = currentShare;
        
        if (c.ltvCacRatio >= 3) {
          recommendedShare = Math.min(currentShare * 1.25, 0.45);
        } else if (c.ltvCacRatio >= 2) {
          recommendedShare = currentShare;
        } else if (c.ltvCacRatio >= 1.5) {
          recommendedShare = currentShare * 0.85;
        } else {
          recommendedShare = currentShare * 0.7;
        }
        
        return {
          channel: c.channel.replace('_', ' '),
          currentSpend: c.spend,
          currentShare,
          recommendedShare,
          change: recommendedShare - currentShare,
          ltvCac: c.ltvCacRatio,
          color: COLORS[c.channel as keyof typeof COLORS],
        };
      })
      .sort((a, b) => b.ltvCac - a.ltvCac);
  }, [channelMetrics]);

  // Total potential impact
  const totalImpact = useMemo(() => {
    return actionItems.reduce((sum, action) => sum + action.impact.value, 0);
  }, [actionItems]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white flex items-center gap-3">
            Marketing Intelligence
            <span className="flex items-center gap-1.5 text-sm font-medium text-brand-400 bg-brand-500/10 px-3 py-1 rounded-full">
              <Sparkles className="w-4 h-4" />
              AI-Powered
            </span>
          </h1>
          <p className="text-zinc-400 mt-1">Data-driven recommendations to optimize your marketing ROI</p>
        </div>
      </div>

      {/* Impact Summary */}
      <div className="bg-gradient-to-br from-brand-500/10 via-surface-800 to-accent-cyan/10 rounded-2xl p-4 sm:p-6 border border-brand-500/20">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center flex-shrink-0">
              <Target className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div>
              <p className="text-xs sm:text-sm text-zinc-400">Total Projected Impact</p>
              <p className="text-2xl sm:text-4xl font-bold text-white">{formatCurrency(totalImpact, true)}</p>
            </div>
          </div>
          <div className="sm:ml-auto sm:text-right">
            <p className="text-xs sm:text-sm text-zinc-400">Across {actionItems.length} recommendations</p>
            <p className="text-base sm:text-lg text-brand-400 font-medium">Next 90 days</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-surface-800/60 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-1 sm:mb-2">
              <DollarSign className="w-4 h-4 text-brand-400" />
              <span className="text-xs sm:text-sm text-zinc-400">Cost Savings</span>
            </div>
            <p className="text-lg sm:text-xl font-semibold text-white">
              {formatCurrency(actionItems.filter(a => a.impact.type === 'savings').reduce((s, a) => s + a.impact.value, 0), true)}
            </p>
          </div>
          <div className="bg-surface-800/60 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-1 sm:mb-2">
              <TrendingUp className="w-4 h-4 text-accent-purple" />
              <span className="text-xs sm:text-sm text-zinc-400">Revenue Growth</span>
            </div>
            <p className="text-lg sm:text-xl font-semibold text-white">
              {formatCurrency(actionItems.filter(a => a.impact.type === 'revenue').reduce((s, a) => s + a.impact.value, 0), true)}
            </p>
          </div>
          <div className="bg-surface-800/60 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-1 sm:mb-2">
              <Zap className="w-4 h-4 text-accent-cyan" />
              <span className="text-xs sm:text-sm text-zinc-400">Efficiency Gains</span>
            </div>
            <p className="text-lg sm:text-xl font-semibold text-white">
              {formatCurrency(actionItems.filter(a => a.impact.type === 'efficiency').reduce((s, a) => s + a.impact.value, 0), true)}
            </p>
          </div>
        </div>
      </div>

      {/* Recommended Actions */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <h2 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
            <Rocket className="w-5 h-5 text-accent-orange" />
            Recommended Actions
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">Ranked by impact and feasibility</p>
        </div>
        <div className="space-y-4">
          {actionItems.map((action) => (
            <ActionCard key={action.rank} {...action} />
          ))}
        </div>
      </div>

      {/* Budget Reallocation Table */}
      <div className="bg-surface-800 rounded-xl p-4 sm:p-6 border border-surface-600">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-zinc-400" />
          <h3 className="text-base sm:text-lg font-medium text-white">Budget Reallocation Summary</h3>
        </div>
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-surface-600">
                <th className="text-left py-3 px-4 text-sm font-medium text-zinc-400">Channel</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Current Spend</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Current %</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">LTV:CAC</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Recommended %</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-zinc-400">Change</th>
              </tr>
            </thead>
            <tbody>
              {budgetReallocation.map((row) => (
                <tr key={row.channel} className="border-b border-surface-700 hover:bg-surface-700/50">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: row.color }} />
                      <span className="text-white font-medium capitalize">{row.channel}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatCurrency(row.currentSpend)}</td>
                  <td className="py-4 px-4 text-right text-zinc-300">{formatPercent(row.currentShare)}</td>
                  <td className="py-4 px-4 text-right">
                    <span className={`font-medium ${row.ltvCac >= 3 ? 'text-brand-400' : row.ltvCac >= 2 ? 'text-accent-cyan' : 'text-accent-orange'}`}>
                      {row.ltvCac.toFixed(1)}x
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right text-white font-medium">{formatPercent(row.recommendedShare)}</td>
                  <td className="py-4 px-4 text-right">
                    <span className={`flex items-center justify-end gap-1 font-medium ${
                      row.change > 0 ? 'text-brand-400' : row.change < 0 ? 'text-accent-red' : 'text-zinc-400'
                    }`}>
                      {row.change > 0 ? <ArrowUpRight className="w-4 h-4" /> : row.change < 0 ? <ArrowDownRight className="w-4 h-4" /> : null}
                      {row.change > 0 ? '+' : ''}{(row.change * 100).toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}