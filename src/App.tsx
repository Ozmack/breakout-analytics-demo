import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { DataProvider, useData } from './data/DataContext';
import { 
  LayoutDashboard, 
  GitBranch, 
  Users, 
  TrendingUp, 
  BarChart3, 
  Filter,
  AlertTriangle,
  Lightbulb,
  Zap,
  Menu,
  X,
  Calendar
} from 'lucide-react';

// Pages
import Dashboard from './pages/Dashboard';
import Attribution from './pages/Attribution';
import Cohorts from './pages/Cohorts';
import CLTV from './pages/CLTV';
import Channels from './pages/Channels';
import Funnel from './pages/Funnel';
import Anomalies from './pages/Anomalies';
import ActionPlan from './pages/ActionPlan';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/attribution', icon: GitBranch, label: 'Attribution' },
  { path: '/cohorts', icon: Users, label: 'Cohorts' },
  { path: '/cltv', icon: TrendingUp, label: 'CLTV' },
  { path: '/channels', icon: BarChart3, label: 'Channels' },
  { path: '/funnel', icon: Filter, label: 'Funnel' },
  { path: '/anomalies', icon: AlertTriangle, label: 'Anomalies' },
  { path: '/actions', icon: Lightbulb, label: 'Action Plan' },
];

function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`
        fixed left-0 top-0 h-screen w-64 bg-surface-800 border-r border-surface-600 flex flex-col z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-surface-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/logo.jpg" alt="Breakout" className="w-10 h-10 rounded-xl object-cover" />
              <div>
                <h1 className="text-lg font-semibold text-white">Breakout</h1>
                <p className="text-xs text-zinc-400">Marketing Analytics</p>
              </div>
            </div>
            {/* Close button - mobile only */}
            <button 
              onClick={onClose}
              className="lg:hidden p-2 rounded-lg hover:bg-surface-700 text-zinc-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(({ path, icon: Icon, label }) => {
            const isActive = location.pathname === path;
            return (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                  isActive
                    ? 'bg-brand-500/10 text-brand-400'
                    : 'text-zinc-400 hover:bg-surface-700 hover:text-white'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-brand-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                <span className="font-medium">{label}</span>
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-400 live-indicator" />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-surface-600">
          <div className="px-4 py-3 rounded-lg bg-surface-700/50">
            <p className="text-xs text-zinc-500">Demo Data</p>
            <p className="text-sm text-zinc-300">Sep 30 - Dec 31, 2025</p>
          </div>
        </div>
      </aside>
    </>
  );
}

function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { dateRange, setDateRange } = useData();
  const [showDatePicker, setShowDatePicker] = useState(false);

  return (
    <header className="sticky top-0 h-14 sm:h-16 border-b border-surface-600 bg-surface-800/95 backdrop-blur-sm flex items-center justify-between px-4 sm:px-6 z-30">
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Hamburger menu - mobile only */}
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-surface-700 text-zinc-400"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <h2 className="text-base sm:text-lg font-medium text-white hidden sm:block">Marketing Intelligence</h2>
        <div className="flex items-center gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20">
          <div className="w-2 h-2 rounded-full bg-brand-400 live-indicator" />
          <span className="text-xs font-medium text-brand-400">Live Demo</span>
        </div>
      </div>

      {/* Date picker - desktop */}
      <div className="hidden md:flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          <label className="text-zinc-400">From:</label>
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="bg-surface-700 border border-surface-500 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-brand-500"
          />
          <label className="text-zinc-400">To:</label>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="bg-surface-700 border border-surface-500 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Date picker toggle - mobile */}
      <div className="md:hidden">
        <button 
          onClick={() => setShowDatePicker(!showDatePicker)}
          className="p-2 rounded-lg hover:bg-surface-700 text-zinc-400"
        >
          <Calendar className="w-5 h-5" />
        </button>
        
        {showDatePicker && (
          <div className="fixed inset-0 z-[100]" onClick={() => setShowDatePicker(false)}>
            <div className="absolute inset-0 bg-black/40" />
            <div 
              className="absolute right-4 top-16 p-4 bg-surface-800 border border-surface-600 rounded-xl shadow-2xl min-w-[280px]"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-sm text-zinc-400 mb-3">Date Range</p>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-zinc-500 block mb-1">From</label>
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                    className="w-full bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-500 block mb-1">To</label>
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                    className="w-full bg-surface-700 border border-surface-500 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <button 
                onClick={() => setShowDatePicker(false)}
                className="w-full mt-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-medium"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-surface-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-cyan flex items-center justify-center mx-auto mb-4 animate-pulse">
          <Zap className="w-8 h-8 text-white" />
        </div>
        <p className="text-zinc-400">Loading analytics...</p>
      </div>
    </div>
  );
}

function Layout() {
  const { isLoading } = useData();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-surface-900">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:ml-64">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="p-4 sm:p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/attribution" element={<Attribution />} />
            <Route path="/cohorts" element={<Cohorts />} />
            <Route path="/cltv" element={<CLTV />} />
            <Route path="/channels" element={<Channels />} />
            <Route path="/funnel" element={<Funnel />} />
            <Route path="/anomalies" element={<Anomalies />} />
            <Route path="/actions" element={<ActionPlan />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <Layout />
      </DataProvider>
    </BrowserRouter>
  );
}