/**
 * Policy Simulator View
 * Agent Zeta-33 Integration Layer
 * 
 * Interactive policy impact modeling.
 * Based on Epsilon-30 Policy Simulator.
 */

import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, ComposedChart, Line } from 'recharts';
import { Sliders, TrendingDown, TrendingUp, DollarSign, Users, Info } from 'lucide-react';
import { cn, formatCurrency, formatPopulation } from '../utils';

// ============================================================================
// POLICY SCENARIOS
// ============================================================================

interface Policy {
  id: string;
  name: string;
  description: string;
  min: number;
  max: number;
  step: number;
  default: number;
  unit: string;
  impact: number; // Impact multiplier on COL
}

const POLICIES: Policy[] = [
  {
    id: 'rent_control',
    name: 'Rent Control',
    description: 'Housing cost reduction through rent control policies',
    min: -30,
    max: 0,
    step: 1,
    default: -15,
    unit: '%',
    impact: 0.35,
  },
  {
    id: 'min_wage',
    name: 'Minimum Wage Increase',
    description: 'Increase minimum wage to boost purchasing power',
    min: 0,
    max: 5,
    step: 0.5,
    default: 2,
    unit: '$/hr',
    impact: -0.15,
  },
  {
    id: 'income_tax',
    name: 'Income Tax Cut',
    description: 'Reduce state income tax rate',
    min: 0,
    max: 50,
    step: 5,
    default: 0,
    unit: '%',
    impact: -0.08,
  },
  {
    id: 'healthcare',
    name: 'Healthcare Subsidies',
    description: 'Reduce healthcare costs through subsidies',
    min: -30,
    max: 0,
    step: 1,
    default: -10,
    unit: '%',
    impact: 0.12,
  },
  {
    id: 'gas_tax',
    name: 'Gas Price Adjustment',
    description: 'Adjust gas taxes affecting transportation costs',
    min: -25,
    max: 25,
    step: 1,
    default: 0,
    unit: '%',
    impact: 0.05,
  },
];

// Mock state data
const STATE_DATA = [
  { id: 'CA', name: 'California', colIndex: 142.2, population: 39.2 },
  { id: 'TX', name: 'Texas', colIndex: 92.7, population: 29.5 },
  { id: 'NY', name: 'New York', colIndex: 148.5, population: 19.5 },
  { id: 'FL', name: 'Florida', colIndex: 100.3, population: 22.2 },
  { id: 'WA', name: 'Washington', colIndex: 118.7, population: 7.7 },
];

const PolicySimulatorView: React.FC = () => {
  const [policies, setPolicies] = useState<Record<string, number>>(() =>
    POLICIES.reduce((acc, p) => ({ ...acc, [p.id]: p.default }), {})
  );
  const [activePolicies, setActivePolicies] = useState<Record<string, boolean>>(() =>
    POLICIES.reduce((acc, p) => ({ ...acc, [p.id]: false }), {})
  );

  const handlePolicyChange = (id: string, value: number) => {
    setPolicies(prev => ({ ...prev, [id]: value }));
  };

  const handleTogglePolicy = (id: string) => {
    setActivePolicies(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Calculate impacts
  const impacts = useMemo(() => {
    return STATE_DATA.map(state => {
      let colMultiplier = 1;
      
      Object.entries(policies).forEach(([id, value]) => {
        if (activePolicies[id]) {
          const policy = POLICIES.find(p => p.id === id);
          if (policy) {
            colMultiplier += (value / 100) * policy.impact;
          }
        }
      });

      const newColIndex = Math.max(50, state.colIndex * colMultiplier);
      return {
        ...state,
        originalCol: state.colIndex,
        newCol: newColIndex,
        change: newColIndex - state.colIndex,
        changePct: ((newColIndex - state.colIndex) / state.colIndex) * 100,
      };
    }).sort((a, b) => a.newCol - b.newCol);
  }, [policies, activePolicies]);

  const summary = useMemo(() => {
    const totalPopulation = impacts.reduce((sum, s) => sum + s.population, 0);
    const avgChange = impacts.reduce((sum, s) => sum + s.changePct, 0) / impacts.length;
    const improved = impacts.filter(s => s.change < 0).length;
    const worsened = impacts.filter(s => s.change > 0).length;
    
    return { totalPopulation, avgChange, improved, worsened };
  }, [impacts]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Policy Impact Simulator</h1>
        <p className="text-gray-600">Model the effects of policy changes on cost of living</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Policy Controls */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Sliders className="w-5 h-5" />
              Policy Scenarios
            </h2>
            
            {POLICIES.map((policy) => (
              <div
                key={policy.id}
                className={cn(
                  "p-4 rounded-lg border-2 mb-3 transition-all",
                  activePolicies[policy.id]
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 bg-gray-50"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-medium text-gray-900">{policy.name}</h3>
                    <p className="text-xs text-gray-500">{policy.description}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activePolicies[policy.id]}
                      onChange={() => handleTogglePolicy(policy.id)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                
                {activePolicies[policy.id] && (
                  <div className="mt-3">
                    <input
                      type="range"
                      min={policy.min}
                      max={policy.max}
                      step={policy.step}
                      value={policies[policy.id]}
                      onChange={(e) => handlePolicyChange(policy.id, parseFloat(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between mt-1">
                      <span className="text-xs text-gray-500">{policy.min}{policy.unit}</span>
                      <span className="text-sm font-semibold text-blue-600">
                        {policies[policy.id] > 0 ? '+' : ''}{policies[policy.id]}{policy.unit}
                      </span>
                      <span className="text-xs text-gray-500">{policy.max}{policy.unit}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <div className="flex items-center gap-2 text-green-700 mb-1">
                <TrendingDown className="w-4 h-4" />
                <span className="text-sm font-medium">Improved</span>
              </div>
              <p className="text-2xl font-bold text-green-800">{summary.improved}</p>
              <p className="text-xs text-green-600">states</p>
            </div>
            
            <div className="bg-red-50 rounded-xl p-4 border border-red-200">
              <div className="flex items-center gap-2 text-red-700 mb-1">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">Worsened</span>
              </div>
              <p className="text-2xl font-bold text-red-800">{summary.worsened}</p>
              <p className="text-xs text-red-600">states</p>
            </div>
            
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-center gap-2 text-blue-700 mb-1">
                <DollarSign className="w-4 h-4" />
                <span className="text-sm font-medium">Avg Change</span>
              </div>
              <p className={cn(
                "text-2xl font-bold",
                summary.avgChange < 0 ? 'text-green-800' : 'text-red-800'
              )}>
                {summary.avgChange > 0 ? '+' : ''}{summary.avgChange.toFixed(1)}%
              </p>
              <p className="text-xs text-blue-600">COL index</p>
            </div>
            
            <div className="bg-purple-50 rounded-xl p-4 border border-purple-200">
              <div className="flex items-center gap-2 text-purple-700 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-sm font-medium">Population</span>
              </div>
              <p className="text-2xl font-bold text-purple-800">
                {formatPopulation(summary.totalPopulation * 1000000)}
              </p>
              <p className="text-xs text-purple-600">affected</p>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Projected Cost Index Changes</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={impacts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="id" />
                  <YAxis label={{ value: 'COL Index', angle: -90, position: 'insideLeft' }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#fff', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <ReferenceLine y={100} stroke="#9ca3af" strokeDasharray="5 5" label="National Avg" />
                  <Bar
                    dataKey="originalCol"
                    name="Current COL"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="newCol"
                    name="Projected COL"
                    fill={(entry: any) => entry.change < 0 ? '#22c55e' : '#ef4444'}
                    radius={[4, 4, 0, 0]}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Impact Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">State</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">Current</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">Projected</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {impacts.map((state) => (
                  <tr key={state.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{state.name}</td>
                    <td className="px-4 py-3 text-right">{state.originalCol.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{state.newCol.toFixed(1)}</td>
                    <td className={cn(
                      "px-4 py-3 text-right font-medium",
                      state.change < 0 ? 'text-green-600' : state.change > 0 ? 'text-red-600' : 'text-gray-500'
                    )}>
                      {state.change > 0 ? '+' : ''}{state.change.toFixed(1)}
                      <span className="text-xs ml-1">
                        ({state.changePct > 0 ? '+' : ''}{state.changePct.toFixed(1)}%)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-3 text-sm text-gray-500 bg-gray-50 p-4 rounded-xl">
        <Info className="w-5 h-5 flex-shrink-0" />
        <p>
          This simulator provides estimates based on simplified economic models. 
          Actual policy impacts may vary due to complex market dynamics, behavioral responses, 
          and implementation details. Use as a directional guide only.
        </p>
      </div>
    </div>
  );
};

export default PolicySimulatorView;
