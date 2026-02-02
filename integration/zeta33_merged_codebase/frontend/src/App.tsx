/**
 * Main Application Component
 * Agent Zeta-33 Integration Layer
 * 
 * This is the unified entry point for the Cost of Living Platform.
 * Integrates all components from Gamma teams 16-22 and connects to
 * backend APIs from Beta team 13.
 */

import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { 
  LayoutDashboard, 
  Map, 
  BarChart3, 
  TrendingUp, 
  GitCompare, 
  Lightbulb,
  Settings,
  Activity,
  BrainCircuit,
  Menu,
  X
} from 'lucide-react';
import { cn } from './utils';

// Lazy load views for code splitting
const DashboardView = lazy(() => import('./views/DashboardView'));
const MapView = lazy(() => import('./views/MapView'));
const RankingsView = lazy(() => import('./views/RankingsView'));
const ComparisonView = lazy(() => import('./views/ComparisonView'));
const TrendsView = lazy(() => import('./views/TrendsView'));
const InsightsView = lazy(() => import('./views/InsightsView'));
const AnomaliesView = lazy(() => import('./views/AnomaliesView'));
const ForecastsView = lazy(() => import('./views/ForecastsView'));
const PolicySimulatorView = lazy(() => import('./views/PolicySimulatorView'));
const SettingsView = lazy(() => import('./views/SettingsView'));

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

// ============================================================================
// NAVIGATION CONFIGURATION
// ============================================================================

interface NavItem {
  path: string;
  label: string;
  icon: React.ElementType;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  { 
    path: '/', 
    label: 'Dashboard', 
    icon: LayoutDashboard,
    description: 'Overview and key metrics'
  },
  { 
    path: '/map', 
    label: 'Map View', 
    icon: Map,
    description: 'Geographic visualization'
  },
  { 
    path: '/rankings', 
    label: 'Rankings', 
    icon: BarChart3,
    description: 'State rankings by indicator'
  },
  { 
    path: '/comparison', 
    label: 'Compare', 
    icon: GitCompare,
    description: 'Side-by-side state comparison'
  },
  { 
    path: '/trends', 
    label: 'Trends', 
    icon: TrendingUp,
    description: 'Historical trend analysis'
  },
  { 
    path: '/insights', 
    label: 'Insights', 
    icon: Lightbulb,
    description: 'AI-generated insights'
  },
  { 
    path: '/anomalies', 
    label: 'Anomalies', 
    icon: Activity,
    description: 'Detected anomalies'
  },
  { 
    path: '/forecasts', 
    label: 'Forecasts', 
    icon: BrainCircuit,
    description: 'ML-powered predictions'
  },
  { 
    path: '/policy-simulator', 
    label: 'Policy Simulator', 
    icon: Settings,
    description: 'Policy impact modeling'
  },
];

// ============================================================================
// LOADING COMPONENT
// ============================================================================

const LoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center h-full min-h-[400px]">
    <div className="flex flex-col items-center gap-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      <p className="text-gray-500">Loading...</p>
    </div>
  </div>
);

// ============================================================================
// SIDEBAR COMPONENT
// ============================================================================

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-50",
          "w-64 bg-white border-r border-gray-200",
          "transform transition-transform duration-300 ease-in-out",
          "flex flex-col",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900 leading-tight">Cost of Living</h1>
              <p className="text-xs text-gray-500">Platform</p>
            </div>
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) => cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg",
                    "transition-colors duration-200",
                    "hover:bg-gray-100",
                    isActive 
                      ? "bg-blue-50 text-blue-700 font-medium" 
                      : "text-gray-700"
                  )}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="block">{item.label}</span>
                    <span className="block text-xs text-gray-500 truncate">
                      {item.description}
                    </span>
                  </div>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        
        {/* Footer */}
        <div className="p-4 border-t border-gray-200">
          <div className="text-xs text-gray-500 text-center">
            <p>Integrated by Agent Zeta-33</p>
            <p className="mt-1">v1.0.0</p>
          </div>
        </div>
      </aside>
    </>
  );
};

// ============================================================================
// HEADER COMPONENT
// ============================================================================

interface HeaderProps {
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3 lg:px-8 lg:py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
            aria-label="Toggle menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              US State Cost of Living Analysis
            </h2>
            <p className="text-sm text-gray-500 hidden sm:block">
              Comprehensive data and insights for all 50 states
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span>Live Data</span>
          </div>
        </div>
      </div>
    </header>
  );
};

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

const App: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen bg-gray-50 flex">
          {/* Sidebar */}
          <Sidebar 
            isOpen={sidebarOpen} 
            onClose={() => setSidebarOpen(false)} 
          />
          
          {/* Main content */}
          <div className="flex-1 flex flex-col min-w-0">
            <Header onMenuClick={() => setSidebarOpen(true)} />
            
            <main className="flex-1 p-4 lg:p-8 overflow-auto">
              <Suspense fallback={<LoadingFallback />}>
                <Routes>
                  <Route path="/" element={<DashboardView />} />
                  <Route path="/map" element={<MapView />} />
                  <Route path="/rankings" element={<RankingsView />} />
                  <Route path="/comparison" element={<ComparisonView />} />
                  <Route path="/trends" element={<TrendsView />} />
                  <Route path="/insights" element={<InsightsView />} />
                  <Route path="/anomalies" element={<AnomaliesView />} />
                  <Route path="/forecasts" element={<ForecastsView />} />
                  <Route path="/policy-simulator" element={<PolicySimulatorView />} />
                  <Route path="/settings" element={<SettingsView />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </div>
      </Router>
    </QueryClientProvider>
  );
};

export default App;
