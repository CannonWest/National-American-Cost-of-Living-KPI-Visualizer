/**
 * Gamma-16: Interactive Ranked View Table Component
 * 
 * Features:
 * - Sortable columns (all 6 indicators + composite)
 * - Searchable/filterable rows by state name
 * - Pagination (10/25/50 rows per page)
 * - Export to CSV functionality
 * - League Table view with 1-50 rankings
 * - Sparklines showing 5-year trajectories (2020-2025)
 * - Rank change indicators (up/down arrows)
 * - Color-coded tiers (top 10=green, middle 30=yellow, bottom 10=red)
 * - Drill-down modal with detailed view
 * - Historical trend charts
 * - Comparison with national average
 * 
 * Tech Stack: React 18, TypeScript, TanStack Table, Recharts, Tailwind CSS
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type SortingState,
  type ColumnDef,
  type FilterFn,
} from '@tanstack/react-table';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  AreaChart,
  Area,
} from 'recharts';
import { 
  ArrowUp, 
  ArrowDown, 
  Minus, 
  Search, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  TrendingUp,
  TrendingDown,
  X,
  BarChart3,
  MapPin,
  DollarSign,
  Home,
  Utensils,
  Zap,
  Stethoscope,
  GraduationCap
} from 'lucide-react';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface HistoricalData {
  year: number;
  overallIndex: number;
  housing: number;
  groceries: number;
  utilities: number;
  healthcare: number;
  transportation: number;
}

interface StateData {
  id: string;
  rank: number;
  previousRank: number;
  name: string;
  abbreviation: string;
  region: string;
  overallIndex: number;
  housing: number;
  groceries: number;
  utilities: number;
  healthcare: number;
  transportation: number;
  historicalData: HistoricalData[];
}

interface NationalAverage {
  overallIndex: number;
  housing: number;
  groceries: number;
  utilities: number;
  healthcare: number;
  transportation: number;
  historicalData: HistoricalData[];
}

// ============================================================================
// MOCK DATA
// ============================================================================

const nationalAverage: NationalAverage = {
  overallIndex: 100,
  housing: 100,
  groceries: 100,
  utilities: 100,
  healthcare: 100,
  transportation: 100,
  historicalData: [
    { year: 2020, overallIndex: 95.2, housing: 94.8, groceries: 96.1, utilities: 93.5, healthcare: 97.2, transportation: 94.9 },
    { year: 2021, overallIndex: 97.8, housing: 97.5, groceries: 98.3, utilities: 96.2, healthcare: 98.5, transportation: 97.1 },
    { year: 2022, overallIndex: 100.0, housing: 100.0, groceries: 100.0, utilities: 100.0, healthcare: 100.0, transportation: 100.0 },
    { year: 2023, overallIndex: 103.5, housing: 104.2, groceries: 102.8, utilities: 105.1, healthcare: 101.9, transportation: 103.7 },
    { year: 2024, overallIndex: 106.2, housing: 107.8, groceries: 105.4, utilities: 108.3, healthcare: 103.6, transportation: 106.1 },
    { year: 2025, overallIndex: 108.9, housing: 111.5, groceries: 108.2, utilities: 111.7, healthcare: 105.8, transportation: 108.4 },
  ],
};

const mockStatesData: StateData[] = [
  {
    id: 'CA',
    rank: 3,
    previousRank: 4,
    name: 'California',
    abbreviation: 'CA',
    region: 'West',
    overallIndex: 142.5,
    housing: 185.3,
    groceries: 118.7,
    utilities: 132.4,
    healthcare: 115.2,
    transportation: 128.9,
    historicalData: [
      { year: 2020, overallIndex: 128.5, housing: 165.2, groceries: 108.3, utilities: 118.9, healthcare: 105.4, transportation: 115.7 },
      { year: 2021, overallIndex: 134.2, housing: 172.8, groceries: 112.5, utilities: 124.1, healthcare: 108.9, transportation: 120.3 },
      { year: 2022, overallIndex: 138.7, housing: 179.4, groceries: 115.8, utilities: 128.3, healthcare: 112.1, transportation: 124.8 },
      { year: 2023, overallIndex: 140.3, housing: 182.1, groceries: 117.2, utilities: 130.5, healthcare: 113.8, transportation: 126.9 },
      { year: 2024, overallIndex: 141.8, housing: 184.2, groceries: 118.1, utilities: 131.8, healthcare: 114.7, transportation: 128.2 },
      { year: 2025, overallIndex: 142.5, housing: 185.3, groceries: 118.7, utilities: 132.4, healthcare: 115.2, transportation: 128.9 },
    ],
  },
  {
    id: 'NY',
    rank: 4,
    previousRank: 3,
    name: 'New York',
    abbreviation: 'NY',
    region: 'Northeast',
    overallIndex: 138.9,
    housing: 178.5,
    groceries: 115.2,
    utilities: 125.8,
    healthcare: 118.7,
    transportation: 132.4,
    historicalData: [
      { year: 2020, overallIndex: 125.3, housing: 158.9, groceries: 105.7, utilities: 112.4, healthcare: 108.5, transportation: 118.9 },
      { year: 2021, overallIndex: 130.8, housing: 165.2, groceries: 109.3, utilities: 117.8, healthcare: 112.4, transportation: 123.5 },
      { year: 2022, overallIndex: 135.2, housing: 172.1, groceries: 112.8, utilities: 122.1, healthcare: 115.9, transportation: 127.8 },
      { year: 2023, overallIndex: 137.1, housing: 175.3, groceries: 114.1, utilities: 124.2, healthcare: 117.3, transportation: 130.2 },
      { year: 2024, overallIndex: 138.5, housing: 177.4, groceries: 114.9, utilities: 125.3, healthcare: 118.2, transportation: 131.5 },
      { year: 2025, overallIndex: 138.9, housing: 178.5, groceries: 115.2, utilities: 125.8, healthcare: 118.7, transportation: 132.4 },
    ],
  },
  {
    id: 'HI',
    rank: 1,
    previousRank: 1,
    name: 'Hawaii',
    abbreviation: 'HI',
    region: 'West',
    overallIndex: 158.2,
    housing: 201.4,
    groceries: 145.8,
    utilities: 168.9,
    healthcare: 122.5,
    transportation: 135.7,
    historicalData: [
      { year: 2020, overallIndex: 142.5, housing: 178.9, groceries: 132.4, utilities: 148.5, healthcare: 112.8, transportation: 122.4 },
      { year: 2021, overallIndex: 148.9, housing: 186.2, groceries: 137.8, utilities: 155.2, healthcare: 116.5, transportation: 126.8 },
      { year: 2022, overallIndex: 153.4, housing: 194.1, groceries: 141.5, utilities: 162.3, healthcare: 119.8, transportation: 130.5 },
      { year: 2023, overallIndex: 155.8, housing: 197.8, groceries: 143.9, utilities: 165.7, healthcare: 121.2, transportation: 133.1 },
      { year: 2024, overallIndex: 157.3, housing: 199.5, groceries: 144.9, utilities: 167.4, healthcare: 122.1, transportation: 134.5 },
      { year: 2025, overallIndex: 158.2, housing: 201.4, groceries: 145.8, utilities: 168.9, healthcare: 122.5, transportation: 135.7 },
    ],
  },
  {
    id: 'MA',
    rank: 2,
    previousRank: 2,
    name: 'Massachusetts',
    abbreviation: 'MA',
    region: 'Northeast',
    overallIndex: 145.8,
    housing: 188.9,
    groceries: 118.5,
    utilities: 138.2,
    healthcare: 125.4,
    transportation: 129.8,
    historicalData: [
      { year: 2020, overallIndex: 132.1, housing: 168.5, groceries: 108.9, utilities: 124.1, healthcare: 115.2, transportation: 118.7 },
      { year: 2021, overallIndex: 137.5, housing: 175.8, groceries: 112.4, utilities: 129.5, healthcare: 119.1, transportation: 122.9 },
      { year: 2022, overallIndex: 142.1, housing: 182.3, groceries: 115.7, utilities: 134.2, healthcare: 122.8, transportation: 126.5 },
      { year: 2023, overallIndex: 144.2, housing: 185.4, groceries: 117.2, utilities: 136.5, healthcare: 124.3, transportation: 128.2 },
      { year: 2024, overallIndex: 145.1, housing: 187.2, groceries: 118.1, utilities: 137.4, healthcare: 125.1, transportation: 129.1 },
      { year: 2025, overallIndex: 145.8, housing: 188.9, groceries: 118.5, utilities: 138.2, healthcare: 125.4, transportation: 129.8 },
    ],
  },
  {
    id: 'TX',
    rank: 25,
    previousRank: 27,
    name: 'Texas',
    abbreviation: 'TX',
    region: 'South',
    overallIndex: 92.5,
    housing: 85.3,
    groceries: 94.8,
    utilities: 98.7,
    healthcare: 89.2,
    transportation: 95.4,
    historicalData: [
      { year: 2020, overallIndex: 88.2, housing: 79.5, groceries: 91.2, utilities: 94.8, healthcare: 85.1, transportation: 91.8 },
      { year: 2021, overallIndex: 89.8, housing: 81.2, groceries: 92.5, utilities: 96.1, healthcare: 86.8, transportation: 93.2 },
      { year: 2022, overallIndex: 91.2, housing: 83.1, groceries: 93.4, utilities: 97.5, healthcare: 88.1, transportation: 94.5 },
      { year: 2023, overallIndex: 91.8, housing: 84.2, groceries: 94.1, utilities: 98.1, healthcare: 88.7, transportation: 95.1 },
      { year: 2024, overallIndex: 92.2, housing: 84.8, groceries: 94.5, utilities: 98.4, healthcare: 89.0, transportation: 95.3 },
      { year: 2025, overallIndex: 92.5, housing: 85.3, groceries: 94.8, utilities: 98.7, healthcare: 89.2, transportation: 95.4 },
    ],
  },
  {
    id: 'FL',
    rank: 28,
    previousRank: 26,
    name: 'Florida',
    abbreviation: 'FL',
    region: 'South',
    overallIndex: 98.7,
    housing: 105.2,
    groceries: 96.8,
    utilities: 102.4,
    healthcare: 94.5,
    transportation: 97.8,
    historicalData: [
      { year: 2020, overallIndex: 92.5, housing: 95.8, groceries: 91.4, utilities: 96.2, healthcare: 89.5, transportation: 92.4 },
      { year: 2021, overallIndex: 94.8, housing: 98.9, groceries: 93.1, utilities: 98.5, healthcare: 91.2, transportation: 94.1 },
      { year: 2022, overallIndex: 96.9, housing: 102.1, groceries: 95.2, utilities: 100.8, healthcare: 93.1, transportation: 96.2 },
      { year: 2023, overallIndex: 97.8, housing: 103.8, groceries: 96.1, utilities: 101.5, healthcare: 93.9, transportation: 97.1 },
      { year: 2024, overallIndex: 98.4, housing: 104.5, groceries: 96.5, utilities: 102.1, healthcare: 94.3, transportation: 97.5 },
      { year: 2025, overallIndex: 98.7, housing: 105.2, groceries: 96.8, utilities: 102.4, healthcare: 94.5, transportation: 97.8 },
    ],
  },
  {
    id: 'MS',
    rank: 48,
    previousRank: 49,
    name: 'Mississippi',
    abbreviation: 'MS',
    region: 'South',
    overallIndex: 84.5,
    housing: 72.8,
    groceries: 88.9,
    utilities: 92.4,
    healthcare: 85.7,
    transportation: 89.2,
    historicalData: [
      { year: 2020, overallIndex: 81.2, housing: 68.5, groceries: 86.1, utilities: 89.2, healthcare: 82.4, transportation: 86.1 },
      { year: 2021, overallIndex: 82.1, housing: 69.8, groceries: 87.2, utilities: 90.1, healthcare: 83.5, transportation: 87.2 },
      { year: 2022, overallIndex: 83.2, housing: 71.2, groceries: 88.1, utilities: 91.2, healthcare: 84.8, transportation: 88.4 },
      { year: 2023, overallIndex: 83.8, housing: 72.1, groceries: 88.5, utilities: 91.8, healthcare: 85.2, transportation: 88.9 },
      { year: 2024, overallIndex: 84.2, housing: 72.5, groceries: 88.7, utilities: 92.1, healthcare: 85.5, transportation: 89.1 },
      { year: 2025, overallIndex: 84.5, housing: 72.8, groceries: 88.9, utilities: 92.4, healthcare: 85.7, transportation: 89.2 },
    ],
  },
  {
    id: 'OK',
    rank: 49,
    previousRank: 48,
    name: 'Oklahoma',
    abbreviation: 'OK',
    region: 'South',
    overallIndex: 85.2,
    housing: 74.5,
    groceries: 89.5,
    utilities: 88.9,
    healthcare: 87.4,
    transportation: 91.8,
    historicalData: [
      { year: 2020, overallIndex: 82.1, housing: 70.2, groceries: 86.8, utilities: 85.4, healthcare: 84.1, transportation: 88.5 },
      { year: 2021, overallIndex: 83.1, housing: 71.8, groceries: 87.8, utilities: 86.8, healthcare: 85.2, transportation: 89.8 },
      { year: 2022, overallIndex: 84.1, housing: 73.2, groceries: 88.8, utilities: 87.9, healthcare: 86.5, transportation: 90.9 },
      { year: 2023, overallIndex: 84.8, housing: 73.9, groceries: 89.2, utilities: 88.4, healthcare: 87.1, transportation: 91.4 },
      { year: 2024, overallIndex: 85.1, housing: 74.2, groceries: 89.4, utilities: 88.7, healthcare: 87.3, transportation: 91.6 },
      { year: 2025, overallIndex: 85.2, housing: 74.5, groceries: 89.5, utilities: 88.9, healthcare: 87.4, transportation: 91.8 },
    ],
  },
  {
    id: 'KS',
    rank: 47,
    previousRank: 47,
    name: 'Kansas',
    abbreviation: 'KS',
    region: 'Midwest',
    overallIndex: 86.8,
    housing: 76.2,
    groceries: 91.2,
    utilities: 94.5,
    healthcare: 88.9,
    transportation: 90.5,
    historicalData: [
      { year: 2020, overallIndex: 83.5, housing: 72.1, groceries: 88.4, utilities: 91.2, healthcare: 85.4, transportation: 87.2 },
      { year: 2021, overallIndex: 84.5, housing: 73.5, groceries: 89.5, utilities: 92.5, healthcare: 86.8, transportation: 88.4 },
      { year: 2022, overallIndex: 85.8, housing: 75.1, groceries: 90.5, utilities: 93.8, healthcare: 88.1, transportation: 89.5 },
      { year: 2023, overallIndex: 86.4, housing: 75.8, groceries: 90.9, utilities: 94.2, healthcare: 88.5, transportation: 90.1 },
      { year: 2024, overallIndex: 86.6, housing: 76.0, groceries: 91.1, utilities: 94.4, healthcare: 88.7, transportation: 90.3 },
      { year: 2025, overallIndex: 86.8, housing: 76.2, groceries: 91.2, utilities: 94.5, healthcare: 88.9, transportation: 90.5 },
    ],
  },
  {
    id: 'WA',
    rank: 8,
    previousRank: 9,
    name: 'Washington',
    abbreviation: 'WA',
    region: 'West',
    overallIndex: 118.5,
    housing: 145.8,
    groceries: 108.9,
    utilities: 95.4,
    healthcare: 118.7,
    transportation: 112.4,
    historicalData: [
      { year: 2020, overallIndex: 108.2, housing: 128.5, groceries: 101.2, utilities: 89.5, healthcare: 108.4, transportation: 104.2 },
      { year: 2021, overallIndex: 111.5, housing: 134.2, groceries: 104.1, utilities: 91.8, healthcare: 111.8, transportation: 107.1 },
      { year: 2022, overallIndex: 115.2, housing: 140.8, groceries: 106.9, utilities: 93.5, healthcare: 115.4, transportation: 109.8 },
      { year: 2023, overallIndex: 117.1, housing: 143.5, groceries: 108.1, utilities: 94.5, healthcare: 117.5, transportation: 111.2 },
      { year: 2024, overallIndex: 118.1, housing: 144.8, groceries: 108.5, utilities: 95.1, healthcare: 118.2, transportation: 111.9 },
      { year: 2025, overallIndex: 118.5, housing: 145.8, groceries: 108.9, utilities: 95.4, healthcare: 118.7, transportation: 112.4 },
    ],
  },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const getTierColor = (rank: number): string => {
  if (rank <= 10) return 'bg-emerald-50 border-emerald-200 text-emerald-800';
  if (rank <= 40) return 'bg-amber-50 border-amber-200 text-amber-800';
  return 'bg-rose-50 border-rose-200 text-rose-800';
};

const getTierBadgeColor = (rank: number): string => {
  if (rank <= 10) return 'bg-emerald-100 text-emerald-700';
  if (rank <= 40) return 'bg-amber-100 text-amber-700';
  return 'bg-rose-100 text-rose-700';
};

const getRankChange = (currentRank: number, previousRank: number): { change: number; icon: React.ReactNode; color: string } => {
  const diff = previousRank - currentRank;
  if (diff > 0) {
    return { change: diff, icon: <ArrowUp className="w-3 h-3" />, color: 'text-emerald-600' };
  }
  if (diff < 0) {
    return { change: Math.abs(diff), icon: <ArrowDown className="w-3 h-3" />, color: 'text-rose-600' };
  }
  return { change: 0, icon: <Minus className="w-3 h-3" />, color: 'text-gray-400' };
};

const formatIndex = (value: number): string => {
  return value.toFixed(1);
};

const exportToCSV = (data: StateData[], filename: string = 'cost_of_living_rankings.csv') => {
  const headers = [
    'Rank',
    'Previous Rank',
    'State',
    'Region',
    'Overall Index',
    'Housing',
    'Groceries',
    'Utilities',
    'Healthcare',
    'Transportation',
  ];

  const rows = data.map(state => [
    state.rank,
    state.previousRank,
    state.name,
    state.region,
    state.overallIndex,
    state.housing,
    state.groceries,
    state.utilities,
    state.healthcare,
    state.transportation,
  ]);

  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
};

// ============================================================================
// SPARKLINE COMPONENT
// ============================================================================

interface SparklineProps {
  data: HistoricalData[];
  dataKey: keyof HistoricalData;
  color?: string;
  height?: number;
}

const Sparkline: React.FC<SparklineProps> = ({ 
  data, 
  dataKey, 
  color = '#3b82f6',
  height = 30 
}) => {
  const values = data.map(d => d[dataKey] as number);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const trend = values[values.length - 1] - values[0];
  const trendColor = trend >= 0 ? '#ef4444' : '#10b981';

  return (
    <div className="flex items-center gap-2">
      <ResponsiveContainer width={80} height={height}>
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={trend >= 0 ? '#ef4444' : '#10b981'}
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
      <span className={`text-xs font-medium ${trend >= 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
        {trend >= 0 ? '+' : ''}{trend.toFixed(1)}
      </span>
    </div>
  );
};

// ============================================================================
// DRILL-DOWN MODAL COMPONENT
// ============================================================================

interface DrillDownModalProps {
  state: StateData | null;
  isOpen: boolean;
  onClose: () => void;
}

const DrillDownModal: React.FC<DrillDownModalProps> = ({ state, isOpen, onClose }) => {
  if (!isOpen || !state) return null;

  const combinedData = state.historicalData.map(d => ({
    ...d,
    nationalOverall: nationalAverage.historicalData.find(n => n.year === d.year)?.overallIndex,
    nationalHousing: nationalAverage.historicalData.find(n => n.year === d.year)?.housing,
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold ${getTierBadgeColor(state.rank)}`}>
              #{state.rank}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{state.name}</h2>
              <div className="flex items-center gap-2 text-gray-500">
                <MapPin className="w-4 h-4" />
                <span>{state.region} Region</span>
                <span className="text-gray-300">|</span>
                <span className="font-mono">{state.abbreviation}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <MetricCard
              icon={<BarChart3 className="w-5 h-5" />}
              label="Overall Index"
              value={state.overallIndex}
              nationalAvg={nationalAverage.overallIndex}
              color="blue"
            />
            <MetricCard
              icon={<Home className="w-5 h-5" />}
              label="Housing"
              value={state.housing}
              nationalAvg={nationalAverage.housing}
              color="indigo"
            />
            <MetricCard
              icon={<Utensils className="w-5 h-5" />}
              label="Groceries"
              value={state.groceries}
              nationalAvg={nationalAverage.groceries}
              color="orange"
            />
            <MetricCard
              icon={<Zap className="w-5 h-5" />}
              label="Utilities"
              value={state.utilities}
              nationalAvg={nationalAverage.utilities}
              color="yellow"
            />
            <MetricCard
              icon={<Stethoscope className="w-5 h-5" />}
              label="Healthcare"
              value={state.healthcare}
              nationalAvg={nationalAverage.healthcare}
              color="rose"
            />
            <MetricCard
              icon={<GraduationCap className="w-5 h-5" />}
              label="Transportation"
              value={state.transportation}
              nationalAvg={nationalAverage.transportation}
              color="green"
            />
          </div>

          {/* Overall Trend Chart */}
          <div className="bg-gray-50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              5-Year Cost of Living Trend vs National Average
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={combinedData}>
                  <defs>
                    <linearGradient id="stateGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="nationalGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9ca3af" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#9ca3af" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="year" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="overallIndex"
                    stroke="#3b82f6"
                    fillOpacity={1}
                    fill="url(#stateGradient)"
                    strokeWidth={2}
                    name={`${state.name}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="nationalOverall"
                    stroke="#9ca3af"
                    fillOpacity={1}
                    fill="url(#nationalGradient)"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="National Average"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown Chart */}
          <div className="bg-gray-50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-500" />
              Category Comparison (2025)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={[
                    { category: 'Housing', state: state.housing, national: nationalAverage.housing },
                    { category: 'Groceries', state: state.groceries, national: nationalAverage.groceries },
                    { category: 'Utilities', state: state.utilities, national: nationalAverage.utilities },
                    { category: 'Healthcare', state: state.healthcare, national: nationalAverage.healthcare },
                    { category: 'Transport', state: state.transportation, national: nationalAverage.transportation },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="category" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <ReferenceLine y={100} stroke="#9ca3af" strokeDasharray="3 3" label="National Baseline" />
                  <Line
                    type="monotone"
                    dataKey="state"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', r: 5 }}
                    name={state.name}
                  />
                  <Line
                    type="monotone"
                    dataKey="national"
                    stroke="#9ca3af"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ fill: '#9ca3af', r: 4 }}
                    name="National Avg"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Regional Context */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Regional Context</h3>
            <p className="text-gray-600">
              {state.name} ranks <span className="font-bold text-blue-600">#{state.rank}</span> nationally 
              with a cost of living index of <span className="font-bold">{state.overallIndex}</span>, 
              which is <span className={state.overallIndex > 100 ? 'text-rose-600' : 'text-emerald-600'}>
                {((state.overallIndex - 100)).toFixed(1)}% {state.overallIndex > 100 ? 'above' : 'below'}
              </span> the national average.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm text-gray-500">Rank change from last year:</span>
              <RankChangeBadge currentRank={state.rank} previousRank={state.previousRank} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  nationalAvg: number;
  color: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ icon, label, value, nationalAvg, color }) => {
  const diff = value - nationalAvg;
  const diffPercent = ((diff / nationalAvg) * 100).toFixed(1);
  const isHigher = diff > 0;

  const colorClasses: Record<string, { bg: string; text: string; border: string }> = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
    indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', border: 'border-indigo-200' },
    orange: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
    yellow: { bg: 'bg-yellow-50', text: 'text-yellow-600', border: 'border-yellow-200' },
    rose: { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-200' },
    green: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200' },
  };

  const colors = colorClasses[color];

  return (
    <div className={`${colors.bg} border ${colors.border} rounded-xl p-4`}>
      <div className={`${colors.text} mb-2`}>{icon}</div>
      <div className="text-2xl font-bold text-gray-900">{formatIndex(value)}</div>
      <div className="text-xs text-gray-500 mb-1">{label}</div>
      <div className={`text-xs font-medium ${isHigher ? 'text-rose-600' : 'text-emerald-600'}`}>
        {isHigher ? '+' : ''}{diffPercent}% vs national
      </div>
    </div>
  );
};

const RankChangeBadge: React.FC<{ currentRank: number; previousRank: number }> = ({
  currentRank,
  previousRank,
}) => {
  const { change, icon, color } = getRankChange(currentRank, previousRank);

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium ${color}`}>
      {icon}
      {change > 0 ? `+${change}` : change === 0 ? 'No change' : `-${change}`}
    </span>
  );
};

// ============================================================================
// MAIN RANKED VIEW TABLE COMPONENT
// ============================================================================

const RankedViewTable: React.FC = () => {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'rank', desc: false }]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [selectedState, setSelectedState] = useState<StateData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const data = useMemo(() => mockStatesData, []);

  const columns = useMemo<ColumnDef<StateData>[]>(
    () => [
      {
        accessorKey: 'rank',
        header: 'Rank',
        cell: ({ row }) => {
          const rank = row.original.rank;
          const { change, icon, color } = getRankChange(rank, row.original.previousRank);
          return (
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-sm ${getTierBadgeColor(rank)}`}>
                {rank}
              </span>
              <span className={`flex items-center gap-0.5 text-xs ${color}`}>
                {icon}
                {change > 0 && `+${change}`}
                {change < 0 && change}
              </span>
            </div>
          );
        },
        size: 100,
      },
      {
        accessorKey: 'name',
        header: 'State',
        cell: ({ row }) => (
          <button
            onClick={() => {
              setSelectedState(row.original);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 text-left hover:text-blue-600 transition-colors group"
          >
            <span className="font-semibold text-gray-900 group-hover:text-blue-600">
              {row.original.name}
            </span>
            <span className="text-xs text-gray-400 font-mono">({row.original.abbreviation})</span>
          </button>
        ),
        size: 180,
      },
      {
        accessorKey: 'region',
        header: 'Region',
        cell: ({ row }) => (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            {row.original.region}
          </span>
        ),
        size: 100,
      },
      {
        accessorKey: 'overallIndex',
        header: 'Overall Index',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className={`font-bold ${row.original.overallIndex > 100 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {formatIndex(row.original.overallIndex)}
            </span>
            <Sparkline data={row.original.historicalData} dataKey="overallIndex" />
          </div>
        ),
        size: 150,
      },
      {
        accessorKey: 'housing',
        header: 'Housing',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700">{formatIndex(row.original.housing)}</span>
            <Sparkline data={row.original.historicalData} dataKey="housing" />
          </div>
        ),
        size: 130,
      },
      {
        accessorKey: 'groceries',
        header: 'Groceries',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700">{formatIndex(row.original.groceries)}</span>
            <Sparkline data={row.original.historicalData} dataKey="groceries" />
          </div>
        ),
        size: 130,
      },
      {
        accessorKey: 'utilities',
        header: 'Utilities',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700">{formatIndex(row.original.utilities)}</span>
            <Sparkline data={row.original.historicalData} dataKey="utilities" />
          </div>
        ),
        size: 130,
      },
      {
        accessorKey: 'healthcare',
        header: 'Healthcare',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700">{formatIndex(row.original.healthcare)}</span>
            <Sparkline data={row.original.historicalData} dataKey="healthcare" />
          </div>
        ),
        size: 130,
      },
      {
        accessorKey: 'transportation',
        header: 'Transportation',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700">{formatIndex(row.original.transportation)}</span>
            <Sparkline data={row.original.historicalData} dataKey="transportation" />
          </div>
        ),
        size: 140,
      },
    ],
    []
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: 'includesString' as FilterFn<StateData>,
  });

  return (
    <div className="w-full bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-6 h-6" />
              Cost of Living Rankings
            </h1>
            <p className="text-blue-100 text-sm mt-1">
              2025 State-by-State Cost of Living Index Comparison
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => exportToCSV(data)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search states..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm w-full sm:w-64"
          />
        </div>
        <div className="flex items-center gap-4">
          {/* Tier Legend */}
          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
              Top 10
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-amber-400"></span>
              Middle 30
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-rose-400"></span>
              Bottom 10
            </span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{ width: header.getSize() }}
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() && (
                        <span className="text-blue-500">
                          {header.column.getIsSorted() === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-200">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`hover:bg-gray-50 transition-colors ${getTierColor(row.original.rank)}`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            Showing{' '}
            <span className="font-medium">{table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}</span>{' '}
            to{' '}
            <span className="font-medium">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length
              )}
            </span>{' '}
            of{' '}
            <span className="font-medium">{table.getFilteredRowModel().rows.length}</span> states
          </span>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value={10}>10 per page</option>
            <option value={25}>25 per page</option>
            <option value={50}>50 per page</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-gray-600 px-2">
            Page <span className="font-medium">{table.getState().pagination.pageIndex + 1}</span> of{' '}
            <span className="font-medium">{table.getPageCount()}</span>
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
            className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Drill-down Modal */}
      <DrillDownModal
        state={selectedState}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default RankedViewTable;
