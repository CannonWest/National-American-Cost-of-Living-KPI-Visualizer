/**
 * Trends View
 * Agent Zeta-33 Integration Layer
 * 
 * Historical trend analysis with time series charts.
 */

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Calendar } from 'lucide-react';
import { API } from '../services/api';
import { cn } from '../utils';

const MOCK_TREND_DATA = [
  { year: 2020, CA: 131.4, TX: 90.5, NY: 142.8, FL: 98.2 },
  { year: 2021, CA: 135.8, TX: 92.1, NY: 145.2, FL: 99.5 },
  { year: 2022, CA: 138.5, TX: 91.8, NY: 147.1, FL: 100.8 },
  { year: 2023, CA: 140.8, TX: 92.3, NY: 148.0, FL: 101.2 },
  { year: 2024, CA: 142.2, TX: 92.7, NY: 148.5, FL: 100.3 },
];

const STATE_COLORS = {
  CA: '#3b82f6',
  TX: '#ef4444',
  NY: '#10b981',
  FL: '#f59e0b',
};

const TrendsView: React.FC = () => {
  const [startYear, setStartYear] = useState(2020);
  const [endYear, setEndYear] = useState(2024);
  const [selectedStates, setSelectedStates] = useState(['CA', 'TX', 'NY', 'FL']);

  const { data: trendsData, isLoading } = useQuery({
    queryKey: ['trends', selectedStates, startYear, endYear],
    queryFn: () => API.timeline.getTrends({
      states: selectedStates,
      indicators: ['cost_index'],
      start: startYear,
      end: endYear,
      granularity: 'yearly',
    }),
  });

  const data = MOCK_TREND_DATA; // Using mock data for demo

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Trend Analysis</h1>
        <p className="text-gray-600">Explore historical trends across states and indicators</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Period:</span>
        </div>
        
        <select
          value={startYear}
          onChange={(e) => setStartYear(Number(e.target.value))}
          className="px-3 py-2 border border-gray-300 rounded-lg"
        >
          {[2020, 2021, 2022, 2023].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        
        <span className="text-gray-500">to</span>
        
        <select
          value={endYear}
          onChange={(e) => setEndYear(Number(e.target.value))}
          className="px-3 py-2 border border-gray-300 rounded-lg"
        >
          {[2021, 2022, 2023, 2024].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          Cost of Living Index Trends
        </h2>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="year" />
              <YAxis label={{ value: 'Cost Index', angle: -90, position: 'insideLeft' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Legend />
              {selectedStates.map((state) => (
                <Line
                  key={state}
                  type="monotone"
                  dataKey={state}
                  stroke={STATE_COLORS[state as keyof typeof STATE_COLORS]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {selectedStates.map((state) => {
          const startValue = data[0][state as keyof typeof data[0]] as number;
          const endValue = data[data.length - 1][state as keyof typeof data[0]] as number;
          const change = ((endValue - startValue) / startValue) * 100;
          
          return (
            <div key={state} className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="font-medium text-gray-900">{state}</h3>
              <div className="mt-2">
                <span className="text-2xl font-bold">{endValue.toFixed(1)}</span>
                <span className={cn(
                  "ml-2 text-sm",
                  change >= 0 ? 'text-green-600' : 'text-red-600'
                )}>
                  {change >= 0 ? '+' : ''}{change.toFixed(1)}%
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">Since {startYear}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TrendsView;
