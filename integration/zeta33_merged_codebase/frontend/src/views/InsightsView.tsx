/**
 * Insights View
 * Agent Zeta-33 Integration Layer
 * 
 * AI-generated insights and data-driven stories.
 * Based on Gamma-21 InsightCards component.
 */

import React, { useState } from 'react';
import { Sparkles, TrendingUp, Scale, Search, Filter } from 'lucide-react';
import { cn } from '../utils';
import type { InsightData, InsightType } from '../types';

// Mock insights data
const MOCK_INSIGHTS: InsightData[] = [
  {
    id: '1',
    type: 'surprising',
    headline: 'Wyoming Has Higher Vehicle Costs Than California',
    explanation: 'Despite lower population density, Wyoming residents pay 23% more for vehicle ownership due to extreme weather conditions, longer average commute distances, and higher maintenance requirements.',
    dataPoint: 'Annual Vehicle Cost',
    dataValue: 12840,
    percentChange: 23,
    trendDirection: 'up',
    category: 'Transportation',
    priority: 'high',
    timestamp: new Date().toISOString(),
    tags: ['vehicles', 'weather', 'transportation', 'surprising'],
    relatedStates: ['Wyoming', 'California'],
  },
  {
    id: '2',
    type: 'trend',
    headline: 'Idaho Housing Costs Surged 42% Since 2020',
    explanation: 'Driven by remote worker migration from California and Washington, Idaho has experienced the fastest housing cost increase in the nation over the past 4 years.',
    dataPoint: 'Median Home Price',
    dataValue: 485000,
    percentChange: 42,
    trendDirection: 'up',
    category: 'Housing',
    priority: 'high',
    timestamp: new Date().toISOString(),
    tags: ['housing', 'migration', 'trend', 'growth'],
    relatedStates: ['Idaho', 'California', 'Washington'],
  },
  {
    id: '3',
    type: 'comparison',
    headline: 'Texas vs California: Same Housing, Different Taxes',
    explanation: 'Both states have median home prices around $550K, but California residents pay $8,200 more annually in state income taxes, while Texas has no state income tax.',
    dataPoint: 'Annual Tax Difference',
    dataValue: 8200,
    category: 'Taxes',
    priority: 'high',
    timestamp: new Date().toISOString(),
    tags: ['comparison', 'taxes', 'housing', 'california', 'texas'],
    relatedStates: ['Texas', 'California'],
  },
  {
    id: '4',
    type: 'cluster',
    headline: 'Mountain States Show Healthcare Cost Convergence',
    explanation: 'Colorado, Utah, Idaho, and Montana have seen their healthcare costs converge within 8% of each other, down from 23% variation in 2015.',
    dataPoint: 'Cost Variance',
    dataValue: 8,
    percentChange: -65,
    trendDirection: 'down',
    category: 'Healthcare',
    priority: 'medium',
    timestamp: new Date().toISOString(),
    tags: ['cluster', 'healthcare', 'mountain states', 'convergence'],
    relatedStates: ['Colorado', 'Utah', 'Idaho', 'Montana'],
  },
  {
    id: '5',
    type: 'surprising',
    headline: 'Hawaii Healthcare Costs Are Lower Than Massachusetts',
    explanation: 'Hawaii\'s employer-mandated health insurance system results in per-capita healthcare spending 18% below the national average.',
    dataPoint: 'Per Capita Healthcare',
    dataValue: 7850,
    percentChange: -18,
    trendDirection: 'down',
    category: 'Healthcare',
    priority: 'high',
    timestamp: new Date().toISOString(),
    tags: ['healthcare', 'insurance', 'policy', 'surprising'],
    relatedStates: ['Hawaii', 'Massachusetts'],
  },
  {
    id: '6',
    type: 'trend',
    headline: 'Texas Energy Costs Dropped 15% in 2023',
    explanation: 'Increased renewable energy capacity and natural gas production have made Texas energy costs among the lowest in the nation.',
    dataPoint: 'Avg Monthly Electric',
    dataValue: 142,
    percentChange: -15,
    trendDirection: 'down',
    category: 'Energy',
    priority: 'high',
    timestamp: new Date().toISOString(),
    tags: ['energy', 'renewable', 'trend', 'savings'],
    relatedStates: ['Texas'],
  },
];

const TYPE_CONFIG: Record<InsightType, { label: string; icon: React.ElementType; colors: string }> = {
  surprising: { label: 'Surprising', icon: Sparkles, colors: 'bg-purple-100 text-purple-700 border-purple-200' },
  trend: { label: 'Trend', icon: TrendingUp, colors: 'bg-blue-100 text-blue-700 border-blue-200' },
  comparison: { label: 'Comparison', icon: Scale, colors: 'bg-amber-100 text-amber-700 border-amber-200' },
  cluster: { label: 'Cluster', icon: Search, colors: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
};

const InsightsView: React.FC = () => {
  const [filterType, setFilterType] = useState<InsightType | 'all'>('all');
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const filteredInsights = MOCK_INSIGHTS.filter(insight => {
    if (filterType !== 'all' && insight.type !== filterType) return false;
    if (filterPriority !== 'all' && insight.priority !== filterPriority) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI-Generated Insights</h1>
        <p className="text-gray-600">Discover surprising patterns and trends in the data</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filter by:</span>
        </div>
        
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as InsightType | 'all')}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">All Types</option>
          <option value="surprising">Surprising</option>
          <option value="trend">Trends</option>
          <option value="comparison">Comparisons</option>
          <option value="cluster">Clusters</option>
        </select>

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as typeof filterPriority)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
      </div>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredInsights.map((insight) => {
          const config = TYPE_CONFIG[insight.type];
          const Icon = config.icon;
          
          return (
            <div
              key={insight.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className={cn("px-4 py-2 border-b", config.colors)}>
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{config.label}</span>
                  {insight.priority === 'high' && (
                    <span className="ml-auto px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                      High Priority
                    </span>
                  )}
                </div>
              </div>
              
              <div className="p-5">
                <h3 className="font-semibold text-gray-900 mb-2">{insight.headline}</h3>
                <p className="text-sm text-gray-600 mb-4">{insight.explanation}</p>
                
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div>
                    <span className="text-xs text-gray-500">{insight.dataPoint}</span>
                    <p className="font-semibold text-gray-900">
                      ${insight.dataValue.toLocaleString()}
                    </p>
                  </div>
                  {insight.percentChange !== undefined && (
                    <div className="text-right">
                      <span className={cn(
                        "text-sm font-medium",
                        insight.percentChange >= 0 ? 'text-green-600' : 'text-red-600'
                      )}>
                        {insight.percentChange >= 0 ? '+' : ''}{insight.percentChange}%
                      </span>
                      <p className="text-xs text-gray-500">YoY Change</p>
                    </div>
                  )}
                </div>
                
                {insight.relatedStates && (
                  <div className="mt-4 flex flex-wrap gap-1">
                    {insight.relatedStates.map((state) => (
                      <span
                        key={state}
                        className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
                      >
                        {state}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredInsights.length === 0 && (
        <div className="bg-gray-50 rounded-xl p-12 text-center">
          <Sparkles className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No insights match your filters</p>
        </div>
      )}
    </div>
  );
};

export default InsightsView;
