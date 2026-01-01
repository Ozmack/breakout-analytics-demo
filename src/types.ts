// Data types for Breakout Analytics

export interface User {
  user_id: string;
  created_at: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  first_touch_channel: string;
  country: string;
}

export interface Challenge {
  challenge_id: string;
  user_id: string;
  purchased_at: string;
  challenge_type: string;
  price: number;
  status: 'passed' | 'failed' | 'active' | 'expired';
  passed_at: string | null;
  days_to_pass: number | null;
}

export interface FundedAccount {
  funded_id: string;
  user_id: string;
  challenge_id: string;
  funded_at: string;
  account_size: number;
  status: 'active' | 'inactive' | 'breached';
  total_payouts: number;
  profit_split_pct: number;
}

export interface Payout {
  payout_id: string;
  funded_id: string;
  user_id: string;
  payout_date: string;
  amount: number;
  trading_profit: number;
}

export interface MarketingSpend {
  date: string;
  channel: string;
  campaign: string;
  spend: number;
  impressions: number;
  clicks: number;
}

export interface Touchpoint {
  touchpoint_id: string;
  user_id: string;
  timestamp: string;
  channel: string;
  campaign: string;
  event_type: 'first_touch' | 'return_visit';
}

// Computed metrics
export interface ChannelMetrics {
  channel: string;
  spend: number;
  clicks: number;
  impressions: number;
  challenges: number;
  revenue: number;
  fundedTraders: number;
  ltv: number;
  cac: number;
  ltvCacRatio: number;
  passRate: number;
}

export interface CohortData {
  cohort: string;
  users: number;
  challenges: number;
  funded: number;
  revenue: number;
  conversionRate: number;
  avgLtv: number;
}

export interface FunnelStage {
  stage: string;
  count: number;
  rate: number;
  dropoff: number;
}

export interface ActionItem {
  id: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
  title: string;
  description: string;
  impact: string;
  effort: string;
}
