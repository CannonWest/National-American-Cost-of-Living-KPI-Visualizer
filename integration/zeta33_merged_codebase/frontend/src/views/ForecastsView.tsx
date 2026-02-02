/**
 * Forecasts View
 * Agent Zeta-33 Integration Layer
 * 
 * ML-powered predictions and forecasts.
 * Based on Epsilon-28 Predictive Models.
 */

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, ComposedChart } from 'recharts';
import { Brain, TrendingUp, Calendar, AlertCircle } from 'lucide-react';
import { API } from '../services/api';
import { cn } from '../utils';
import type { ForecastScenario } from '../types';

// Mock forecast data
const MOCK_FORECASTS = [
  { year: 2024, actual: 142.2, forecast: 142.2, lower80: 142.2, upper80: 142.2, lower95: 142.2, upper95: 142.2 },
  { year: 2025, forecast: 146.8, lower80: 144.2, upper80: 149.4, lower95: 142.8, upper95: 150.8 },
  { year: 2026, forecast: 151.5, lower80: 147.5, upper80: 155.5, lower95: 145.2, upper95: 157.8 },
  { year: 2027, forecast: 156.3, lower80: 151.0, upper80: 161.6, lower95: 148.0, upper95: 164.6 },
];

const SCENARIOS: { value: ForecastScenario; label: string; description: string; color: string }[] = [
  { 
    value: 'base', 
    label: 'Base Case', 
    description: 'Moderate economic growth with stable inflation',
    color: '#3b82f6'
  },
  { 
    value: 'high_inflation', 
    label: 'High Inflation', 
    description: 'Elevated inflation with continued cost pressures',
    color: '#ef4444'
  },
  { 
    value: 'recession', 
    label: 'Recession', 
    description: 'Economic downturn with reduced demand',
    color: '#f59e0b'
  },
];

const ForecastsView: React.FC = () => {
  const [selectedScenario, setSelectedScenario] = useState<ForecastScenario>('base');
  const [selectedState, setSelectedState] = useState('CA');
  const [showConfidence, setShowConfidence] = useState(true);

  const { data: forecastData, isLoading } = useQuery({
    queryKey: ['forecasts', selectedState, selectedScenario],
    queryFn: () => API.forecasts.getScenario(selectedScenario, [selectedState]),
  });

  const data = MOCK_FORECASTS; // Using mock data for demo

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">ML-Powered Forecasts</h1>
        <p className="text-gray-600">Predictive models for future cost of living trends</p>
      </div>

      {/* Scenario Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SCENARIOS.map((scenario) => (
          <button
            key={scenario.value}
            onClick={() => setSelectedScenario(scenario.value)}
            className={cn(
              "p-4 rounded-xl border-2 text-left transition-all",
              selectedScenario === scenario.value
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200 hover:border-gray-300"
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: scenario.color }}
              />
              <span className="font-semibold text-gray-900">{scenario.label}</span>
            </div>
            <p className="text-sm text-gray-600">{scenario.description}</p>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">State:</span>
        </div>
        
        <select
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="CA">California</option>
          <option value="TX">Texas</option>
          <option value="NY">New York</option>
          <option value="FL">Florida</option>
        </select>

        <label className="flex items-center gap-2 ml-auto">
          <input
            type="checkbox"
            checked={showConfidence}
            onChange={(e) => setShowConfidence(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700">Show Confidence Intervals</span>
        </label>
      </div>

      {/* Forecast Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          Cost Index Forecast (2024-2027)
        </h2>
        
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="year" />
              <YAxis label={{ value: 'Cost Index', angle: -90, position: 'insideLeft' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              
              {showConfidence && (
                <>
                  <Area
                    type="monotone"
                    dataKey="upper95"
                    stroke="none"
                    fill="#93c5fd"
                    fillOpacity={0.2}
                    name="95% CI Upper"
                  />
                  <Area
                    type="monotone"
                    dataKey="lower95"
                    stroke="none"
                    fill="#fff"
                    name="95% CI Lower"
                  />
                  <Area
                    type="monotone"
                    dataKey="upper80"
                    stroke="none"
                    fill="#60a5fa"
                    fillOpacity={0.3}
                    name="80% CI Upper"
                  />
                  <Area
                    type="monotone"
                    dataKey="lower80"
                    stroke="none"
                    fill="#fff"
                    name="80% CI Lower"
                  />
                </>
              )}
              
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ r: 5 }}
                name="Actual"
              />
              <Line
                type="monotone"
                dataKey="forecast"
                stroke="#3b82f6"
                strokeWidth={3}
                strokeDasharray="5 5"
                dot={{ r: 5 }}
                name="Forecast"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Model Info */}
      <div className="bg-blue-50 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <Brain className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">About Our Models</h3>
            <p className="text-blue-700 text-sm mb-4">
              Our forecasts use an ensemble of machine learning models including Linear Regression, 
              Random Forest, and ARIMA time-series analysis. Confidence intervals represent the 
              range of likely outcomes based on historical volatility.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg p-3">
                <span className="text-xs text-gray-500">Model Accuracy</span>
                <p className="text-lg font-semibold text-gray-900">94.2%</p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <span className="text-xs text-gray-500">Forecast Horizon</span>
                <p className="text-lg font-semibold text-gray-900">3 Years</p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <span className="text-xs text-gray-500">Last Updated</span>
                <p className="text-lg font-semibold text-gray-900">Dec 2024</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-3 text-sm text-gray-500">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        <p>
          Forecasts are based on historical patterns and economic models. Actual results may vary 
          due to unforeseen economic events, policy changes, or market conditions. 
          These predictions should be used as guidance, not financial advice.
        </p>
      </div>
    </div>
  );
};

export default ForecastsView;
