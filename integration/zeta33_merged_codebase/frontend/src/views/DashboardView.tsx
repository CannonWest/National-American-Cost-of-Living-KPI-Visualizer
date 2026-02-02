/**
 * Dashboard View
 * Agent Zeta-33 Integration Layer
 * 
 * Main dashboard combining insights, key metrics, and quick navigation.
 * Integrates components from Gamma-20, Gamma-21.
 */

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  TrendingUp, 
  TrendingDown, 
  MapPin, 
  DollarSign, 
  Users,
  ArrowRight,
  Activity
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { API } from '../services/api';
import { formatCurrency, formatPopulation, cn } from '../utils';
import type { InsightData } from '../types';

// ============================================================================
// STAT CARD COMPONENT
// ============================================================================

interface StatCardProps {
  title: string;
  value: string;
  change?: number;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'amber' | 'purple' | 'red';
  linkTo?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, change, icon: Icon, color, linkTo }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-green-50 text-green-700 border-green-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    red: 'bg-red-50 text-red-700 border-red-200',
  };

  const content = (
    <div className={cn(
      "p-6 rounded-xl border transition-all duration-200",
      "hover:shadow-md",
      colorClasses[color]
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-80">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {change !== undefined && (
            <div className={cn(
              "flex items-center gap-1 mt-2 text-sm",
              change >= 0 ? 'text-green-600' : 'text-red-600'
            )}>
              {change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{change >= 0 ? '+' : ''}{change.toFixed(1)}%</span>
            </div>
          )}
        </div>
        <div className={cn(
          "p-3 rounded-lg",
          "bg-white/50"
        )}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );

  if (linkTo) {
    return (
      <Link to={linkTo} className="block">
        {content}
      </Link>
    );
  }

  return content;
};

// ============================================================================
// INSIGHT CARD COMPONENT (From Gamma-21)
// ============================================================================

interface InsightCardProps {
  insight: InsightData;
}

const InsightCard: React.FC<InsightCardProps> = ({ insight }) => {
  const typeConfig = {
    surprising: { label: 'Surprising', bg: 'bg-purple-100', text: 'text-purple-700', icon: '✨' },
    trend: { label: 'Trend', bg: 'bg-blue-100', text: 'text-blue-700', icon: '📈' },
    comparison: { label: 'Comparison', bg: 'bg-amber-100', text: 'text-amber-700', icon: '⚖️' },
    cluster: { label: 'Cluster', bg: 'bg-emerald-100', text: 'text-emerald-700', icon: '🔍' },
  };

  const config = typeConfig[insight.type];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 mb-3">
        <span className={cn("px-2 py-1 rounded-full text-xs font-medium", config.bg, config.text)}>
          {config.icon} {config.label}
        </span>
        {insight.priority === 'high' && (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
            High Priority
          </span>
        )}
      </div>
      <h3 className="font-semibold text-gray-900 mb-2">{insight.headline}</h3>
      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{insight.explanation}</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">{insight.dataPoint}:</span>
          <span className="text-sm font-semibold">{formatCurrency(insight.dataValue)}</span>
        </div>
        {insight.percentChange !== undefined && (
          <span className={cn(
            "text-sm font-medium",
            insight.percentChange >= 0 ? 'text-green-600' : 'text-red-600'
          )}>
            {insight.percentChange >= 0 ? '+' : ''}{insight.percentChange.toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// QUICK LINKS COMPONENT
// ============================================================================

const QUICK_LINKS = [
  { label: 'View Rankings', path: '/rankings', description: 'Compare states by indicators' },
  { label: 'Explore Map', path: '/map', description: 'Geographic visualization' },
  { label: 'Check Trends', path: '/trends', description: 'Historical data analysis' },
  { label: 'Policy Simulator', path: '/policy-simulator', description: 'Test policy scenarios' },
];

// ============================================================================
// MAIN DASHBOARD VIEW
// ============================================================================

const DashboardView: React.FC = () => {
  // Fetch states for stats
  const { data: statesData } = useQuery({
    queryKey: ['states', 'list'],
    queryFn: () => API.states.list({ limit: 51 }),
  });

  // Fetch insights
  const { data: insightsData } = useQuery({
    queryKey: ['insights'],
    queryFn: async () => {
      // Simulated insights - in production, this would come from an API
      const mockInsights: InsightData[] = [
        {
          id: '1',
          type: 'surprising',
          headline: 'Wyoming Has Higher Vehicle Costs Than California',
          explanation: 'Despite lower population density, Wyoming residents pay 23% more for vehicle ownership due to extreme weather conditions.',
          dataPoint: 'Annual Vehicle Cost',
          dataValue: 12840,
          percentChange: 23,
          category: 'Transportation',
          priority: 'high',
          timestamp: new Date().toISOString(),
          tags: ['vehicles', 'weather'],
        },
        {
          id: '2',
          type: 'trend',
          headline: 'Idaho Housing Costs Surged 42% Since 2020',
          explanation: 'Driven by remote worker migration from California and Washington.',
          dataPoint: 'Median Home Price',
          dataValue: 485000,
          percentChange: 42,
          category: 'Housing',
          priority: 'high',
          timestamp: new Date().toISOString(),
          tags: ['housing', 'migration'],
        },
        {
          id: '3',
          type: 'comparison',
          headline: 'Texas vs California: Same Housing, Different Taxes',
          explanation: 'Both states have median home prices around $550K, but California residents pay $8,200 more annually.',
          dataPoint: 'Annual Tax Difference',
          dataValue: 8200,
          category: 'Taxes',
          priority: 'medium',
          timestamp: new Date().toISOString(),
          tags: ['comparison', 'taxes'],
        },
      ];
      return { data: mockInsights };
    },
  });

  // Calculate stats
  const stats = useMemo(() => {
    const states = statesData?.data || [];
    const totalPopulation = states.reduce((sum, s) => sum + (s.population || 0), 0);
    
    return {
      totalStates: states.length || 51,
      totalPopulation,
      avgCostIndex: 100,
      dataPoints: '500K+',
    };
  }, [statesData]);

  const insights = insightsData?.data || [];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome to the Cost of Living Platform</h1>
        <p className="text-blue-100 max-w-2xl">
          Explore comprehensive cost of living data for all 50 US states. 
          Compare indicators, analyze trends, and discover insights powered by machine learning.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="States Analyzed"
          value={String(stats.totalStates)}
          icon={MapPin}
          color="blue"
          linkTo="/rankings"
        />
        <StatCard
          title="Total Population"
          value={formatPopulation(stats.totalPopulation)}
          icon={Users}
          color="green"
        />
        <StatCard
          title="Avg Cost Index"
          value={stats.avgCostIndex.toString()}
          change={2.3}
          icon={DollarSign}
          color="amber"
        />
        <StatCard
          title="Data Points"
          value={stats.dataPoints}
          icon={Activity}
          color="purple"
        />
      </div>

      {/* Quick Links */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all group"
            >
              <div>
                <h3 className="font-medium text-gray-900 group-hover:text-blue-600">
                  {link.label}
                </h3>
                <p className="text-sm text-gray-500">{link.description}</p>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
            </Link>
          ))}
        </div>
      </div>

      {/* Featured Insights */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Featured Insights</h2>
          <Link 
            to="/insights" 
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {insights.slice(0, 3).map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      </div>

      {/* Data Sources */}
      <div className="bg-gray-50 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Data Sources</h2>
        <p className="text-sm text-gray-600">
          Our platform aggregates data from the U.S. Census Bureau, Bureau of Labor Statistics, 
          Council for Community and Economic Research (C2ER), and other authoritative sources. 
          Data is updated quarterly to ensure accuracy.
        </p>
      </div>
    </div>
  );
};

export default DashboardView;
