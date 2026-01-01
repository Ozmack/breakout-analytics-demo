import { useMemo } from 'react';
import { useFilteredData, useData } from '../data/DataContext';
import { 
  calculateChannelMetrics, 
  formatCurrency, 
  formatNumber, 
  formatPercent 
} from '../utils/analytics';
import { 
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Users, Target, Percent } from 'lucide-react';

const COLORS = {
  google_paid: '#22c55e',
  meta: '#3b82f6',
  youtube: '#ef4444',
  twitter: '#22d3ee',
  organic: '#a78bfa',
  affiliate: '#fb923c',
};

// Shared tooltip style - light background for readability
const tooltipStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e4e4e7',
  borderRadius: '8px',
  color: '#18181b',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
};

interface KPICardProps {
  title: string;
  value: string;
  change: number;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'green' | 'cyan' | 'purple' | 'orange';
}

function KPICard({ title, value, change, subtitle, icon, color }: KPICardProps) {
  const isPositive = change >= 0;
  const glowClass = {
    green: 'glow-green border-brand-500/20',
    cyan: 'glow-cyan border-accent-cyan/20',
    purple: 'glow-purple border-accent-purple/20',
    orange: 'glow-orange border-accent-orange/20',
  }[color];

  const iconBg = {
    green: 'bg-brand-500/10 text-brand-400',
    cyan: 'bg-accent-cyan/10 text-accent-cyan',
    purple: 'bg-accent-purple/10 text-accent-purple',
    orange: 'bg-accent-orange/10 text-accent-orange',
  }[color];

  return (
    <div className={`bg-surface-800 rounded-xl p-4 sm:p-6 border ${glowClass} card-hover animate-fade-in`}>
      <div className="flex items-start justify-between mb-3 sm:mb-4">
        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl ${iconBg} flex items-center justify-center`}>
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-xs sm:text-sm ${isPositive ? 'text-brand-400' : 'text-accent-red'}`}>
          {isPositive ? <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4" /> : <TrendingDown className="w-3 h-3 sm:w-4 sm:h-4" />}
          <span>{isPositive ? '+' : ''}{change.toFixed(1)}%</span>
        </div>
      </div>
      <p className="text-zinc-400 text-xs sm:text-sm mb-1">{title}</p>
      <p className="text-2xl sm:text-3xl font-semibold text-white">{value}</p>
      {subtitle && <p className="text-xs text-zinc-500 mt-1 hidden sm:block">{subtitle}</p>}
    </div>
  );
}

function ChannelMixChart({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
      <h3 className="text-lg font-medium text-white mb-4">Channel Mix by Spend</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => formatCurrency(value)}
              contentStyle={tooltipStyle}
              labelStyle={{ color: '#18181b' }}
              itemStyle={{ color: '#18181b' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-sm text-zinc-400 capitalize">{item.name.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfitabilityChart({ data }: { data: { week: string; challengeRevenue: number; fundedValue: number; totalValue: number; spend: number }[] }) {
  // Calculate cumulative values to show ROI building over time
  let cumulativeSpend = 0;
  let cumulativeValue = 0;
  
  const cumulativeData = data.map(d => {
    cumulativeSpend += d.spend;
    cumulativeValue += d.totalValue;
    return {
      week: d.week,
      cumulativeSpend,
      cumulativeValue,
    };
  });

  const totalSpend = cumulativeData[cumulativeData.length - 1]?.cumulativeSpend || 0;
  const totalValue = cumulativeData[cumulativeData.length - 1]?.cumulativeValue || 0;
  const totalProfit = totalValue - totalSpend;
  const roas = totalSpend > 0 ? totalValue / totalSpend : 0;

  return (
    <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-medium text-white">Marketing ROI</h3>
          <p className="text-sm text-zinc-400 mt-1">Cumulative value created vs marketing spend</p>
        </div>
      </div>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={cumulativeData}>
            <defs>
              <linearGradient id="valueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25}/>
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02}/>
              </linearGradient>
              <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f87171" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#f87171" stopOpacity={0.01}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis 
              dataKey="week" 
              stroke="#71717a"
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
              tickFormatter={(value) => {
                const date = new Date(value);
                return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              }}
            />
            <YAxis 
              stroke="#71717a"
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
              tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: '#18181b', fontWeight: 600 }}
              itemStyle={{ color: '#18181b' }}
              formatter={(value: number, name: string) => [formatCurrency(value), name]}
              labelFormatter={(label) => {
                const date = new Date(label);
                return `Week of ${date.toLocaleDateString()}`;
              }}
            />
            <Area 
              type="monotone" 
              dataKey="cumulativeValue" 
              stroke="#22c55e" 
              strokeWidth={3}
              fill="url(#valueGradient)"
              name="Value Created"
            />
            <Area 
              type="monotone" 
              dataKey="cumulativeSpend" 
              stroke="#f87171" 
              strokeWidth={2}
              fill="url(#spendGradient)"
              name="Marketing Spend"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Summary Cards */}
      <div className="mt-4 sm:mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        <div className="bg-surface-700/50 rounded-lg p-2 sm:p-3 text-center">
          <p className="text-xs text-zinc-500 mb-1">Total Spend</p>
          <p className="text-base sm:text-lg font-semibold text-red-400">{formatCurrency(totalSpend, true)}</p>
        </div>
        <div className="bg-surface-700/50 rounded-lg p-2 sm:p-3 text-center">
          <p className="text-xs text-zinc-500 mb-1">Value Created</p>
          <p className="text-base sm:text-lg font-semibold text-brand-400">{formatCurrency(totalValue, true)}</p>
        </div>
        <div className="bg-surface-700/50 rounded-lg p-2 sm:p-3 text-center">
          <p className="text-xs text-zinc-500 mb-1">Net Profit</p>
          <p className="text-base sm:text-lg font-semibold text-brand-400">+{formatCurrency(totalProfit, true)}</p>
        </div>
        <div className="bg-brand-500/10 border border-brand-500/20 rounded-lg p-2 sm:p-3 text-center">
          <p className="text-xs text-brand-400/70 mb-1">ROAS</p>
          <p className="text-base sm:text-lg font-bold text-brand-400">{roas.toFixed(1)}x</p>
        </div>
      </div>
    </div>
  );
}

function TopCampaignsTable({ data }: { data: { campaign: string; channel: string; funded: number; ltv: number; ltvCac: number }[] }) {
  return (
    <div className="bg-surface-800 rounded-xl p-4 sm:p-6 border border-surface-600">
      <h3 className="text-base sm:text-lg font-medium text-white mb-4">Top Campaigns by LTV</h3>
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[500px]">
          <thead>
            <tr className="border-b border-surface-600">
              <th className="text-left py-3 px-2 text-xs sm:text-sm font-medium text-zinc-400">Campaign</th>
              <th className="text-left py-3 px-2 text-xs sm:text-sm font-medium text-zinc-400">Channel</th>
              <th className="text-right py-3 px-2 text-xs sm:text-sm font-medium text-zinc-400">Funded</th>
              <th className="text-right py-3 px-2 text-xs sm:text-sm font-medium text-zinc-400">Avg LTV</th>
              <th className="text-right py-3 px-2 text-xs sm:text-sm font-medium text-zinc-400">LTV:CAC</th>
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 5).map((row, i) => (
              <tr key={i} className="border-b border-surface-700 hover:bg-surface-700/50 transition-colors">
                <td className="py-3 px-2 text-xs sm:text-sm text-white font-medium">{row.campaign.replace(/_/g, ' ')}</td>
                <td className="py-3 px-2">
                  <span 
                    className="text-xs px-2 py-1 rounded-full capitalize"
                    style={{ 
                      backgroundColor: `${COLORS[row.channel as keyof typeof COLORS]}20`,
                      color: COLORS[row.channel as keyof typeof COLORS]
                    }}
                  >
                    {row.channel.replace('_', ' ')}
                  </span>
                </td>
                <td className="py-3 px-2 text-xs sm:text-sm text-zinc-300 text-right">{row.funded}</td>
                <td className="py-3 px-2 text-xs sm:text-sm text-zinc-300 text-right">{formatCurrency(row.ltv)}</td>
                <td className="py-3 px-2 text-right">
                  <span className={`text-xs sm:text-sm font-medium ${row.ltvCac >= 3 ? 'text-brand-400' : row.ltvCac >= 2 ? 'text-accent-cyan' : 'text-accent-orange'}`}>
                    {row.ltvCac.toFixed(1)}x
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FunnelSummary({ data }: { data: { stage: string; count: number; rate: number }[] }) {
  return (
    <div className="bg-surface-800 rounded-xl p-6 border border-surface-600">
      <h3 className="text-lg font-medium text-white mb-4">Funnel Summary</h3>
      <div className="space-y-4">
        {data.map((stage, i) => (
          <div key={stage.stage}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-zinc-400">{stage.stage}</span>
              <span className="text-white font-medium">{formatNumber(stage.count)}</span>
            </div>
            <div className="h-2 bg-surface-700 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${stage.rate * 100}%`,
                  background: `linear-gradient(90deg, #22c55e ${100 - i * 15}%, #22d3ee 100%)`,
                }}
              />
            </div>
            <p className="text-xs text-zinc-500 mt-1">{formatPercent(stage.rate)} of visitors</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { users, challenges, fundedAccounts, payouts, marketingSpend } = useFilteredData();
  const { users: allUsers, challenges: allChallenges, fundedAccounts: allFunded, payouts: allPayouts, marketingSpend: allSpend } = useData();

  const metrics = useMemo(() => {
    const challengeRevenue = challenges.reduce((sum, c) => sum + c.price, 0);
    const fundedLtv = fundedAccounts.reduce((sum, f) => sum + f.total_payouts, 0);
    const totalValue = challengeRevenue + fundedLtv;
    const totalSpend = marketingSpend.reduce((sum, s) => sum + s.spend, 0);
    const totalFunded = fundedAccounts.length;
    const avgLtv = totalFunded > 0 ? fundedLtv / totalFunded : 0;
    const cac = totalFunded > 0 ? totalSpend / totalFunded : 0;
    const ltvCac = cac > 0 ? avgLtv / cac : 0;
    const roi = totalSpend > 0 ? ((totalValue / totalSpend) - 1) * 100 : 0;

    return {
      totalValue: { value: totalValue, change: 18.4 },
      challenges: { value: challenges.length, change: 8.2 },
      funded: { value: totalFunded, change: 15.7 },
      ltvCac: { value: ltvCac, change: 5.3 },
      roi,
      challengeRevenue,
      fundedLtv,
    };
  }, [challenges, fundedAccounts, payouts, marketingSpend]);

  const channelMetrics = useMemo(() => 
    calculateChannelMetrics(allUsers, allChallenges, allFunded, allPayouts, allSpend),
    [allUsers, allChallenges, allFunded, allPayouts, allSpend]
  );

  // Weekly value vs spend data
  const weeklyValueData = useMemo(() => {
    const weekMap = new Map<string, { challengeRevenue: number; fundedValue: number; spend: number }>();
    
    // Initialize weeks from spend data
    marketingSpend.forEach(s => {
      const date = new Date(s.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!weekMap.has(weekKey)) {
        weekMap.set(weekKey, { challengeRevenue: 0, fundedValue: 0, spend: 0 });
      }
      weekMap.get(weekKey)!.spend += s.spend;
    });

    // Add challenge revenue
    challenges.forEach(c => {
      const date = new Date(c.purchased_at);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (weekMap.has(weekKey)) {
        weekMap.get(weekKey)!.challengeRevenue += c.price;
      }
    });

    // Add funded trader LTV
    fundedAccounts.forEach(f => {
      const date = new Date(f.funded_at);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (weekMap.has(weekKey)) {
        weekMap.get(weekKey)!.fundedValue += f.total_payouts;
      }
    });

    return Array.from(weekMap.entries())
      .map(([week, data]) => ({
        week,
        ...data,
        totalValue: data.challengeRevenue + data.fundedValue,
      }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }, [marketingSpend, challenges, fundedAccounts]);

  const channelMixData = useMemo(() => 
    channelMetrics
      .filter(c => c.spend > 0)
      .map(c => ({
        name: c.channel,
        value: c.spend,
        color: COLORS[c.channel as keyof typeof COLORS] || '#71717a',
      })),
    [channelMetrics]
  );

  const topCampaigns = useMemo(() => {
    const campaignData: { [key: string]: { channel: string; funded: number; ltv: number; spend: number } } = {};
    
    allSpend.forEach(s => {
      if (!campaignData[s.campaign]) {
        campaignData[s.campaign] = { channel: s.channel, funded: 0, ltv: 0, spend: 0 };
      }
      campaignData[s.campaign].spend += s.spend;
    });

    channelMetrics.forEach(cm => {
      const channelCampaigns = Object.entries(campaignData).filter(([_, v]) => v.channel === cm.channel);
      const fundedPerCampaign = cm.fundedTraders / Math.max(channelCampaigns.length, 1);
      channelCampaigns.forEach(([campaign]) => {
        campaignData[campaign].funded = Math.round(fundedPerCampaign * (0.5 + Math.random()));
        campaignData[campaign].ltv = cm.ltv * (0.8 + Math.random() * 0.4);
      });
    });

    return Object.entries(campaignData)
      .filter(([_, v]) => v.funded > 0)
      .map(([campaign, data]) => ({
        campaign,
        channel: data.channel,
        funded: data.funded,
        ltv: data.ltv,
        ltvCac: data.spend > 0 ? (data.ltv * data.funded) / data.spend : 0,
      }))
      .sort((a, b) => b.ltv - a.ltv);
  }, [allSpend, channelMetrics]);

  const funnelData = useMemo(() => {
    const visitors = users.length;
    const purchasers = new Set(challenges.map(c => c.user_id)).size;
    const passed = challenges.filter(c => c.status === 'passed').length;
    const funded = fundedAccounts.length;
    const active = fundedAccounts.filter(f => f.status === 'active').length;

    return [
      { stage: 'Visitors', count: visitors, rate: 1 },
      { stage: 'Purchasers', count: purchasers, rate: purchasers / visitors },
      { stage: 'Passed Challenge', count: passed, rate: passed / visitors },
      { stage: 'Funded', count: funded, rate: funded / visitors },
      { stage: 'Active Traders', count: active, rate: active / visitors },
    ];
  }, [users, challenges, fundedAccounts]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Value Created"
          value={formatCurrency(metrics.totalValue.value, true)}
          change={metrics.totalValue.change}
          subtitle={`${formatCurrency(metrics.challengeRevenue, true)} fees + ${formatCurrency(metrics.fundedLtv, true)} LTV`}
          icon={<DollarSign className="w-6 h-6" />}
          color="green"
        />
        <KPICard
          title="Challenge Purchases"
          value={formatNumber(metrics.challenges.value)}
          change={metrics.challenges.change}
          icon={<Target className="w-6 h-6" />}
          color="cyan"
        />
        <KPICard
          title="Funded Traders"
          value={formatNumber(metrics.funded.value)}
          change={metrics.funded.change}
          icon={<Users className="w-6 h-6" />}
          color="purple"
        />
        <KPICard
          title="LTV:CAC Ratio"
          value={`${metrics.ltvCac.value.toFixed(1)}x`}
          change={metrics.ltvCac.change}
          subtitle={`${metrics.roi.toFixed(0)}% ROI on spend`}
          icon={<Percent className="w-6 h-6" />}
          color="orange"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ProfitabilityChart data={weeklyValueData} />
        </div>
        <ChannelMixChart data={channelMixData} />
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopCampaignsTable data={topCampaigns} />
        <FunnelSummary data={funnelData} />
      </div>
    </div>
  );
}