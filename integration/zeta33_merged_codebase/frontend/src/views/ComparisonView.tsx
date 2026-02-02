/**
 * Comparison View
 * Agent Zeta-33 Integration Layer
 * 
 * Side-by-side state comparison with detailed metrics.
 */

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, X, ArrowRightLeft } from 'lucide-react';
import { API } from '../services/api';
import { cn, formatCurrency, formatNumber } from '../utils';
import type { StateData } from '../types';

const METRICS = [
  { key: 'costIndex', label: 'Cost of Living Index', format: 'number' },
  { key: 'medianIncome', label: 'Median Income', format: 'currency' },
  { key: 'housingCost', label: 'Housing Cost', format: 'currency' },
  { key: 'taxRate', label: 'Tax Rate', format: 'percent' },
  { key: 'qualityOfLife', label: 'Quality of Life', format: 'number' },
];

const ComparisonView: React.FC = () => {
  const [selectedStates, setSelectedStates] = useState<string[]>(['CA', 'TX']);
  const [showSelector, setShowSelector] = useState(false);

  const { data: statesData } = useQuery({
    queryKey: ['states', 'list'],
    queryFn: () => API.states.list({ limit: 51 }),
  });

  const { data: comparisonData } = useQuery({
    queryKey: ['comparison', selectedStates],
    queryFn: () => API.states.compare(selectedStates),
    enabled: selectedStates.length >= 2,
  });

  const allStates = statesData?.data || [];
  const comparison = comparisonData?.data;

  const addState = (stateId: string) => {
    if (selectedStates.length < 5 && !selectedStates.includes(stateId)) {
      setSelectedStates([...selectedStates, stateId]);
    }
    setShowSelector(false);
  };

  const removeState = (stateId: string) => {
    if (selectedStates.length > 2) {
      setSelectedStates(selectedStates.filter(id => id !== stateId));
    }
  };

  const formatValue = (value: number, format: string) => {
    switch (format) {
      case 'currency': return formatCurrency(value);
      case 'percent': return `${value.toFixed(1)}%`;
      default: return value.toFixed(1);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">State Comparison</h1>
        <p className="text-gray-600">Compare up to 5 states side-by-side</p>
      </div>

      {/* State Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {selectedStates.map((stateId) => {
          const state = allStates.find(s => s.id === stateId);
          return (
            <div
              key={stateId}
              className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg"
            >
              <span className="font-medium">{state?.name || stateId}</span>
              {selectedStates.length > 2 && (
                <button
                  onClick={() => removeState(stateId)}
                  className="hover:text-blue-900"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
        
        {selectedStates.length < 5 && (
          <button
            onClick={() => setShowSelector(!showSelector)}
            className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-400 hover:text-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add State
          </button>
        )}
      </div>

      {/* State Selector Dropdown */}
      {showSelector && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-lg max-h-64 overflow-auto">
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {allStates
              .filter(s => !selectedStates.includes(s.id))
              .map((state) => (
                <button
                  key={state.id}
                  onClick={() => addState(state.id)}
                  className="px-3 py-2 text-left hover:bg-gray-100 rounded-lg text-sm"
                >
                  {state.name}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Comparison Table */}
      {comparison && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Metric</th>
                {selectedStates.map((stateId) => {
                  const state = allStates.find(s => s.id === stateId);
                  return (
                    <th key={stateId} className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                      {state?.name}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {METRICS.map((metric) => (
                <tr key={metric.key} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{metric.label}</td>
                  {selectedStates.map((stateId) => {
                    const stateComparison = comparison.states.find(s => s.stateId === stateId);
                    const score = stateComparison?.scores[metric.key];
                    return (
                      <td key={stateId} className="px-4 py-3 text-center">
                        {score ? (
                          <div>
                            <span className="font-semibold">
                              {formatValue(score.value, metric.format)}
                            </span>
                            <span className="text-xs text-gray-500 ml-2">
                              ({score.percentile}th %ile)
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!comparison && (
        <div className="bg-gray-50 rounded-xl p-12 text-center">
          <ArrowRightLeft className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Select at least 2 states to compare</p>
        </div>
      )}
    </div>
  );
};

export default ComparisonView;
