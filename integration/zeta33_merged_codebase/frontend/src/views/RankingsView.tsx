/**
 * Rankings View
 * Agent Zeta-33 Integration Layer
 * 
 * State rankings by indicator with sorting and filtering.
 * Based on Gamma-16 RankedView component.
 */

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, ArrowUp, ArrowDown, Filter, Download } from 'lucide-react';
import { API } from '../services/api';
import { cn, formatCurrency, formatNumber } from '../utils';
import type { IndicatorType, SortDirection } from '../types';

// ============================================================================
// INDICATOR OPTIONS
// ============================================================================

const INDICATOR_OPTIONS: { value: IndicatorType; label: string; unit: string }[] = [
  { value: 'cost_index', label: 'Cost of Living Index', unit: '' },
  { value: 'median_income', label: 'Median Household Income', unit: '$' },
  { value: 'unemployment_rate', label: 'Unemployment Rate', unit: '%' },
  { value: 'housing_affordability', label: 'Housing Affordability', unit: '' },
  { value: 'quality_of_life', label: 'Quality of Life', unit: '' },
  { value: 'education_index', label: 'Education Index', unit: '' },
  { value: 'healthcare_index', label: 'Healthcare Index', unit: '' },
  { value: 'tax_burden', label: 'Tax Burden', unit: '%' },
];

// ============================================================================
// RANKING ROW COMPONENT
// ============================================================================

interface RankingRowProps {
  rank: number;
  stateId: string;
  stateName: string;
  value: number;
  percentile: number;
  change1yr?: number;
  indicatorUnit: string;
}

const RankingRow: React.FC<RankingRowProps> = ({
  rank,
  stateId,
  stateName,
  value,
  percentile,
  change1yr,
  indicatorUnit,
}) => {
  const getRankBadge = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return rank;
  };

  const formatValue = (val: number, unit: string) => {
    if (unit === '$') return formatCurrency(val);
    if (unit === '%') return `${val.toFixed(1)}%`;
    return val.toFixed(1);
  };

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-4 py-3 whitespace-nowrap">
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 font-semibold text-gray-700">
          {getRankBadge(rank)}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-6 rounded bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
            {stateId}
          </div>
          <span className="font-medium text-gray-900">{stateName}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        <span className="font-semibold text-gray-900">
          {formatValue(value, indicatorUnit)}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end gap-2">
          <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 rounded-full"
              style={{ width: `${percentile}%` }}
            />
          </div>
          <span className="text-sm text-gray-500 w-12">{percentile}%</span>
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        {change1yr !== undefined && (
          <span className={cn(
            "text-sm font-medium",
            change1yr > 0 ? 'text-green-600' : change1yr < 0 ? 'text-red-600' : 'text-gray-500'
          )}>
            {change1yr > 0 ? '+' : ''}{change1yr.toFixed(1)}%
          </span>
        )}
      </td>
    </tr>
  );
};

// ============================================================================
// MAIN RANKINGS VIEW
// ============================================================================

const RankingsView: React.FC = () => {
  const [selectedIndicator, setSelectedIndicator] = useState<IndicatorType>('cost_index');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [limit, setLimit] = useState<number>(10);

  const { data, isLoading, error } = useQuery({
    queryKey: ['rankings', selectedIndicator, sortOrder, limit],
    queryFn: () => API.indicators.getRank(selectedIndicator, {
      limit,
      order: sortOrder,
      includePercentile: true,
    }),
  });

  const indicator = INDICATOR_OPTIONS.find(i => i.value === selectedIndicator);
  const rankings = data?.data.rankings || [];

  const handleSortToggle = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-700">Failed to load rankings. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">State Rankings</h1>
        <p className="text-gray-600">Compare states across different economic indicators</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Indicator:</span>
        </div>
        
        <select
          value={selectedIndicator}
          onChange={(e) => setSelectedIndicator(e.target.value as IndicatorType)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {INDICATOR_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          onClick={handleSortToggle}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors",
            "hover:bg-gray-50",
            sortOrder === 'desc' ? 'border-blue-300 bg-blue-50' : 'border-gray-300'
          )}
        >
          {sortOrder === 'desc' ? <ArrowDown className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />}
          <span>{sortOrder === 'desc' ? 'Highest First' : 'Lowest First'}</span>
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-gray-500">Show:</span>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          >
            <option value={10}>Top 10</option>
            <option value={25}>Top 25</option>
            <option value={50}>All 50</option>
          </select>
        </div>

        <button
          className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
          onClick={() => alert('Export functionality coming soon!')}
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      {/* Rankings Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h2 className="font-semibold text-gray-900">
            {indicator?.label} Rankings
          </h2>
          <p className="text-sm text-gray-500">
            {rankings.length} states ranked by {indicator?.label.toLowerCase()}
          </p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-left text-sm font-medium text-gray-700">
                <th className="px-4 py-3 w-16 text-center">Rank</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3 text-right">
                  <button 
                    onClick={handleSortToggle}
                    className="flex items-center gap-1 ml-auto hover:text-blue-600"
                  >
                    Value
                    <ArrowUpDown className="w-4 h-4" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Percentile</th>
                <th className="px-4 py-3 text-right">1Y Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rankings.map((ranking, index) => (
                <RankingRow
                  key={ranking.stateId}
                  rank={index + 1}
                  stateId={ranking.stateId}
                  stateName={ranking.stateName}
                  value={ranking.value}
                  percentile={ranking.percentile}
                  change1yr={ranking.change1yr}
                  indicatorUnit={indicator?.unit || ''}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-blue-50 rounded-xl p-4 text-sm">
        <h3 className="font-medium text-blue-900 mb-2">About this indicator</h3>
        <p className="text-blue-700">
          The {indicator?.label} provides a standardized measure for comparing states. 
          Percentile rankings show where each state stands relative to the national distribution.
        </p>
      </div>
    </div>
  );
};

export default RankingsView;
