import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { User, Challenge, FundedAccount, Payout, MarketingSpend, Touchpoint } from '../types';

// Import JSON data
import usersData from './users.json';
import challengesData from './challenges.json';
import fundedAccountsData from './funded_accounts.json';
import payoutsData from './payouts.json';
import marketingSpendData from './marketing_spend.json';
import touchpointsData from './touchpoints.json';

interface DataContextType {
  users: User[];
  challenges: Challenge[];
  fundedAccounts: FundedAccount[];
  payouts: Payout[];
  marketingSpend: MarketingSpend[];
  touchpoints: Touchpoint[];
  isLoading: boolean;
  dateRange: { start: string; end: string };
  setDateRange: (range: { start: string; end: string }) => void;
}

const DataContext = createContext<DataContextType | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '2025-09-30', end: '2025-12-31' });

  const [data] = useState({
    users: usersData as User[],
    challenges: challengesData as Challenge[],
    fundedAccounts: fundedAccountsData as FundedAccount[],
    payouts: payoutsData as Payout[],
    marketingSpend: marketingSpendData as MarketingSpend[],
    touchpoints: touchpointsData as Touchpoint[],
  });

  useEffect(() => {
    // Simulate loading for smooth UX
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <DataContext.Provider value={{ ...data, isLoading, dateRange, setDateRange }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}

// Utility hooks for computed metrics
export function useFilteredData() {
  const { users, challenges, fundedAccounts, payouts, marketingSpend, dateRange } = useData();

  const filteredUsers = users.filter(u => {
    const date = u.created_at.split('T')[0];
    return date >= dateRange.start && date <= dateRange.end;
  });

  const filteredChallenges = challenges.filter(c => {
    const date = c.purchased_at.split('T')[0];
    return date >= dateRange.start && date <= dateRange.end;
  });

  const filteredFunded = fundedAccounts.filter(f => {
    const date = f.funded_at.split('T')[0];
    return date >= dateRange.start && date <= dateRange.end;
  });

  const filteredPayouts = payouts.filter(p => {
    return p.payout_date >= dateRange.start && p.payout_date <= dateRange.end;
  });

  const filteredSpend = marketingSpend.filter(s => {
    return s.date >= dateRange.start && s.date <= dateRange.end;
  });

  return {
    users: filteredUsers,
    challenges: filteredChallenges,
    fundedAccounts: filteredFunded,
    payouts: filteredPayouts,
    marketingSpend: filteredSpend,
  };
}