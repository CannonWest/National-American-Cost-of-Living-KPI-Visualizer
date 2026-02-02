/**
 * Epsilon-30: Policy Impact Simulator
 * Interactive cost of living policy scenario testing tool
 * 
 * Features:
 * - 5 policy scenario sliders with real-time adjustment
 * - Dynamic COL index recalculation
 * - Before/after state ranking comparison
 * - Population impact estimates
 * - Visual ranking charts with Recharts
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
  Cell,
  ReferenceLine,
  ComposedChart,
  Line
} from 'recharts';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface StateData {
  state: string;
  abbreviation: string;
  population: number; // in millions
  colIndex: number; // 100 = national average
  housingCost: number; // percentage of COL
  incomeTaxRate: number; // effective state income tax rate
  healthcareCost: number; // annual cost in thousands
  gasPrice: number; // dollars per gallon
  avgWage: number; // hourly wage
  region: string;
}

interface PolicyScenario {
  id: string;
  name: string;
  description: string;
  minValue: number;
  maxValue: number;
  step: number;
  defaultValue: number;
  unit: string;
  category: 'housing' | 'wage' | 'tax' | 'healthcare' | 'gas';
  affectsColBy: number; // weight in COL calculation
}

interface PolicyAdjustment {
  policyId: string;
  value: number;
  enabled: boolean;
}

interface StateImpact {
  state: string;
  abbreviation: string;
  originalRank: number;
  newRank: number;
  rankChange: number;
  originalColIndex: number;
  newColIndex: number;
  colChange: number;
  affectedPopulation: number;
  budgetImpact: number; // in billions
  region: string;
}

// ============================================================================
// SAMPLE DATA - US States Cost of Living (2024 estimates)
// ============================================================================

const STATE_DATA: StateData[] = [
  { state: 'Hawaii', abbreviation: 'HI', population: 1.4, colIndex: 193.3, housingCost: 42.6, incomeTaxRate: 8.25, healthcareCost: 8.5, gasPrice: 4.89, avgWage: 28.50, region: 'West' },
  { state: 'California', abbreviation: 'CA', population: 39.2, colIndex: 142.2, housingCost: 38.2, incomeTaxRate: 9.30, healthcareCost: 7.8, gasPrice: 4.85, avgWage: 32.40, region: 'West' },
  { state: 'New York', abbreviation: 'NY', population: 19.5, colIndex: 148.5, housingCost: 40.1, incomeTaxRate: 8.82, healthcareCost: 8.2, gasPrice: 3.72, avgWage: 31.20, region: 'Northeast' },
  { state: 'Massachusetts', abbreviation: 'MA', population: 7.0, colIndex: 135.0, housingCost: 36.5, incomeTaxRate: 5.00, healthcareCost: 8.8, gasPrice: 3.65, avgWage: 34.80, region: 'Northeast' },
  { state: 'Connecticut', abbreviation: 'CT', population: 3.6, colIndex: 121.6, housingCost: 32.8, incomeTaxRate: 6.99, healthcareCost: 7.5, gasPrice: 3.55, avgWage: 33.10, region: 'Northeast' },
  { state: 'New Jersey', abbreviation: 'NJ', population: 9.2, colIndex: 115.2, housingCost: 30.5, incomeTaxRate: 8.97, healthcareCost: 7.2, gasPrice: 3.45, avgWage: 31.50, region: 'Northeast' },
  { state: 'Washington', abbreviation: 'WA', population: 7.7, colIndex: 118.7, housingCost: 33.2, incomeTaxRate: 0.00, healthcareCost: 7.0, gasPrice: 4.35, avgWage: 35.20, region: 'West' },
  { state: 'Colorado', abbreviation: 'CO', population: 5.8, colIndex: 105.6, housingCost: 29.8, incomeTaxRate: 4.63, healthcareCost: 6.8, gasPrice: 3.85, avgWage: 30.10, region: 'West' },
  { state: 'Illinois', abbreviation: 'IL', population: 12.7, colIndex: 94.3, housingCost: 25.5, incomeTaxRate: 4.95, healthcareCost: 6.5, gasPrice: 3.95, avgWage: 28.90, region: 'Midwest' },
  { state: 'Texas', abbreviation: 'TX', population: 29.5, colIndex: 92.1, housingCost: 24.8, incomeTaxRate: 0.00, healthcareCost: 6.2, gasPrice: 3.15, avgWage: 26.80, region: 'South' },
  { state: 'Florida', abbreviation: 'FL', population: 22.2, colIndex: 100.3, housingCost: 28.5, incomeTaxRate: 0.00, healthcareCost: 6.8, gasPrice: 3.45, avgWage: 25.50, region: 'South' },
  { state: 'Arizona', abbreviation: 'AZ', population: 7.4, colIndex: 103.2, housingCost: 27.2, incomeTaxRate: 4.50, healthcareCost: 6.4, gasPrice: 3.75, avgWage: 26.20, region: 'West' },
  { state: 'Georgia', abbreviation: 'GA', population: 10.8, colIndex: 89.4, housingCost: 23.5, incomeTaxRate: 5.75, healthcareCost: 5.8, gasPrice: 3.25, avgWage: 25.80, region: 'South' },
  { state: 'North Carolina', abbreviation: 'NC', population: 10.6, colIndex: 91.0, housingCost: 24.2, incomeTaxRate: 5.25, healthcareCost: 6.0, gasPrice: 3.35, avgWage: 25.40, region: 'South' },
  { state: 'Michigan', abbreviation: 'MI', population: 10.0, colIndex: 88.2, housingCost: 22.8, incomeTaxRate: 4.25, healthcareCost: 6.2, gasPrice: 3.55, avgWage: 26.50, region: 'Midwest' },
  { state: 'Ohio', abbreviation: 'OH', population: 11.8, colIndex: 87.0, housingCost: 22.5, incomeTaxRate: 3.99, healthcareCost: 6.0, gasPrice: 3.45, avgWage: 25.90, region: 'Midwest' },
  { state: 'Pennsylvania', abbreviation: 'PA', population: 12.9, colIndex: 95.4, housingCost: 25.8, incomeTaxRate: 3.07, healthcareCost: 6.6, gasPrice: 3.65, avgWage: 27.10, region: 'Northeast' },
  { state: 'Virginia', abbreviation: 'VA', population: 8.6, colIndex: 101.5, housingCost: 28.0, incomeTaxRate: 5.75, healthcareCost: 6.4, gasPrice: 3.55, avgWage: 29.20, region: 'South' },
  { state: 'Tennessee', abbreviation: 'TN', population: 7.0, colIndex: 88.7, housingCost: 22.2, incomeTaxRate: 0.00, healthcareCost: 5.6, gasPrice: 3.15, avgWage: 24.50, region: 'South' },
  { state: 'Missouri', abbreviation: 'MO', population: 6.2, colIndex: 85.9, housingCost: 21.5, incomeTaxRate: 5.40, healthcareCost: 5.8, gasPrice: 3.25, avgWage: 24.80, region: 'Midwest' },
  { state: 'Indiana', abbreviation: 'IN', population: 6.8, colIndex: 86.5, housingCost: 21.8, incomeTaxRate: 3.23, healthcareCost: 5.9, gasPrice: 3.35, avgWage: 24.60, region: 'Midwest' },
  { state: 'Wisconsin', abbreviation: 'WI', population: 5.9, colIndex: 92.1, housingCost: 24.0, incomeTaxRate: 7.65, healthcareCost: 6.5, gasPrice: 3.45, avgWage: 26.30, region: 'Midwest' },
  { state: 'Minnesota', abbreviation: 'MN', population: 5.7, colIndex: 94.1, housingCost: 25.2, incomeTaxRate: 9.85, healthcareCost: 6.8, gasPrice: 3.55, avgWage: 29.50, region: 'Midwest' },
  { state: 'Iowa', abbreviation: 'IA', population: 3.2, colIndex: 83.7, housingCost: 20.5, incomeTaxRate: 8.53, healthcareCost: 5.6, gasPrice: 3.25, avgWage: 24.20, region: 'Midwest' },
  { state: 'Oklahoma', abbreviation: 'OK', population: 4.0, colIndex: 84.4, housingCost: 20.8, incomeTaxRate: 5.00, healthcareCost: 5.4, gasPrice: 3.05, avgWage: 23.50, region: 'South' },
  { state: 'Kansas', abbreviation: 'KS', population: 2.9, colIndex: 85.5, housingCost: 21.2, incomeTaxRate: 5.70, healthcareCost: 5.7, gasPrice: 3.15, avgWage: 24.00, region: 'Midwest' },
  { state: 'Nebraska', abbreviation: 'NE', population: 2.0, colIndex: 89.1, housingCost: 22.5, incomeTaxRate: 6.84, healthcareCost: 6.0, gasPrice: 3.25, avgWage: 24.50, region: 'Midwest' },
  { state: 'South Dakota', abbreviation: 'SD', population: 0.9, colIndex: 93.8, housingCost: 24.8, incomeTaxRate: 0.00, healthcareCost: 6.2, gasPrice: 3.35, avgWage: 23.80, region: 'Midwest' },
  { state: 'North Dakota', abbreviation: 'ND', population: 0.8, colIndex: 90.3, housingCost: 23.2, incomeTaxRate: 2.90, healthcareCost: 6.4, gasPrice: 3.45, avgWage: 26.20, region: 'Midwest' },
  { state: 'Montana', abbreviation: 'MT', population: 1.1, colIndex: 106.9, housingCost: 30.5, incomeTaxRate: 6.75, healthcareCost: 6.5, gasPrice: 3.75, avgWage: 24.00, region: 'West' },
  { state: 'Wyoming', abbreviation: 'WY', population: 0.6, colIndex: 94.0, housingCost: 25.5, incomeTaxRate: 0.00, healthcareCost: 6.0, gasPrice: 3.55, avgWage: 25.50, region: 'West' },
  { state: 'Idaho', abbreviation: 'ID', population: 1.9, colIndex: 102.1, housingCost: 27.8, incomeTaxRate: 6.00, healthcareCost: 5.8, gasPrice: 3.85, avgWage: 23.00, region: 'West' },
  { state: 'Utah', abbreviation: 'UT', population: 3.4, colIndex: 101.5, housingCost: 28.2, incomeTaxRate: 4.95, healthcareCost: 5.6, gasPrice: 3.95, avgWage: 26.00, region: 'West' },
  { state: 'Nevada', abbreviation: 'NV', population: 3.2, colIndex: 106.3, housingCost: 31.5, incomeTaxRate: 0.00, healthcareCost: 6.2, gasPrice: 4.15, avgWage: 25.50, region: 'West' },
  { state: 'New Mexico', abbreviation: 'NM', population: 2.1, colIndex: 88.9, housingCost: 22.5, incomeTaxRate: 5.90, healthcareCost: 5.4, gasPrice: 3.45, avgWage: 22.50, region: 'West' },
  { state: 'Oregon', abbreviation: 'OR', population: 4.2, colIndex: 113.1, housingCost: 32.5, incomeTaxRate: 9.90, healthcareCost: 6.8, gasPrice: 4.25, avgWage: 28.00, region: 'West' },
  { state: 'Alaska', abbreviation: 'AK', population: 0.7, colIndex: 125.2, housingCost: 35.2, incomeTaxRate: 0.00, healthcareCost: 10.5, gasPrice: 4.65, avgWage: 29.50, region: 'West' },
  { state: 'Alabama', abbreviation: 'AL', population: 5.0, colIndex: 84.1, housingCost: 20.2, incomeTaxRate: 5.00, healthcareCost: 5.2, gasPrice: 3.05, avgWage: 22.80, region: 'South' },
  { state: 'Arkansas', abbreviation: 'AR', population: 3.0, colIndex: 85.6, housingCost: 20.5, incomeTaxRate: 5.50, healthcareCost: 5.0, gasPrice: 3.10, avgWage: 22.00, region: 'South' },
  { state: 'Louisiana', abbreviation: 'LA', population: 4.6, colIndex: 89.9, housingCost: 22.5, incomeTaxRate: 6.00, healthcareCost: 5.8, gasPrice: 3.15, avgWage: 22.50, region: 'South' },
  { state: 'Mississippi', abbreviation: 'MS', population: 2.9, colIndex: 83.3, housingCost: 19.8, incomeTaxRate: 5.00, healthcareCost: 5.0, gasPrice: 2.95, avgWage: 20.50, region: 'South' },
  { state: 'South Carolina', abbreviation: 'SC', population: 5.3, colIndex: 88.5, housingCost: 22.0, incomeTaxRate: 7.00, healthcareCost: 5.6, gasPrice: 3.25, avgWage: 23.50, region: 'South' },
  { state: 'Kentucky', abbreviation: 'KY', population: 4.5, colIndex: 86.2, housingCost: 21.0, incomeTaxRate: 5.00, healthcareCost: 5.4, gasPrice: 3.20, avgWage: 22.80, region: 'South' },
  { state: 'West Virginia', abbreviation: 'WV', population: 1.8, colIndex: 84.6, housingCost: 19.5, incomeTaxRate: 6.50, healthcareCost: 5.8, gasPrice: 3.35, avgWage: 21.50, region: 'South' },
  { state: 'Maryland', abbreviation: 'MD', population: 6.2, colIndex: 119.5, housingCost: 33.5, incomeTaxRate: 5.75, healthcareCost: 6.8, gasPrice: 3.55, avgWage: 32.00, region: 'Northeast' },
  { state: 'Delaware', abbreviation: 'DE', population: 1.0, colIndex: 107.9, housingCost: 28.5, incomeTaxRate: 6.60, healthcareCost: 6.5, gasPrice: 3.45, avgWage: 27.50, region: 'Northeast' },
  { state: 'Rhode Island', abbreviation: 'RI', population: 1.1, colIndex: 112.5, housingCost: 31.0, incomeTaxRate: 5.99, healthcareCost: 7.0, gasPrice: 3.55, avgWage: 28.50, region: 'Northeast' },
  { state: 'Vermont', abbreviation: 'VT', population: 0.6, colIndex: 114.2, housingCost: 32.0, incomeTaxRate: 8.75, healthcareCost: 7.2, gasPrice: 3.65, avgWage: 26.50, region: 'Northeast' },
  { state: 'New Hampshire', abbreviation: 'NH', population: 1.4, colIndex: 109.7, housingCost: 30.0, incomeTaxRate: 5.00, healthcareCost: 6.8, gasPrice: 3.45, avgWage: 28.00, region: 'Northeast' },
  { state: 'Maine', abbreviation: 'ME', population: 1.4, colIndex: 111.8, housingCost: 30.5, incomeTaxRate: 7.15, healthcareCost: 6.9, gasPrice: 3.55, avgWage: 25.50, region: 'Northeast' }
];

// ============================================================================
// POLICY SCENARIOS CONFIGURATION
// ============================================================================

const POLICY_SCENARIOS: PolicyScenario[] = [
  {
    id: 'rent-control',
    name: 'Rent Control',
    description: 'Housing cost reduction through rent control policies',
    minValue: -30,
    maxValue: 0,
    step: 1,
    defaultValue: -15,
    unit: '%',
    category: 'housing',
    affectsColBy: 0.35 // Housing is ~35% of COL
  },
  {
    id: 'minimum-wage',
    name: 'Minimum Wage Increase',
    description: 'Increase minimum wage to boost purchasing power',
    minValue: 0,
    maxValue: 5,
    step: 0.5,
    defaultValue: 2,
    unit: '$/hr',
    category: 'wage',
    affectsColBy: -0.15 // Higher wages reduce effective COL
  },
  {
    id: 'income-tax',
    name: 'State Income Tax Elimination',
    description: 'Eliminate state income tax to increase disposable income',
    minValue: 0,
    maxValue: 100,
    step: 100,
    defaultValue: 0,
    unit: '% cut',
    category: 'tax',
    affectsColBy: -0.08 // Tax elimination reduces effective COL
  },
  {
    id: 'healthcare-costs',
    name: 'Healthcare Cost Reduction',
    description: 'Reduce healthcare costs through policy reforms',
    minValue: -30,
    maxValue: 0,
    step: 1,
    defaultValue: -10,
    unit: '%',
    category: 'healthcare',
    affectsColBy: 0.12 // Healthcare is ~12% of COL
  },
  {
    id: 'gas-prices',
    name: 'Gas Price Adjustment',
    description: 'Gas price changes affecting transportation costs',
    minValue: -25,
    maxValue: 25,
    step: 1,
    defaultValue: 25,
    unit: '%',
    category: 'gas',
    affectsColBy: 0.05 // Gas is ~5% of COL
  }
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const formatCurrency = (value: number): string => {
  if (value >= 1000000000) {
    return `$${(value / 1000000000).toFixed(1)}B`;
  }
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  return `$${value.toFixed(0)}`;
};

const formatPopulation = (value: number): string => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  return `${(value / 1000).toFixed(0)}K`;
};

const getRankChangeColor = (change: number): string => {
  if (change < -5) return '#22c55e'; // Big improvement - green
  if (change < 0) return '#84cc16'; // Improvement - light green
  if (change === 0) return '#6b7280'; // No change - gray
  if (change <= 5) return '#f59e0b'; // Worsening - orange
  return '#ef4444'; // Big worsening - red
};

const getColChangeColor = (change: number): string => {
  if (change < -5) return '#22c55e'; // Big decrease - green
  if (change < 0) return '#84cc16'; // Decrease - light green
  if (change === 0) return '#6b7280'; // No change - gray
  if (change <= 5) return '#f59e0b'; // Increase - orange
  return '#ef4444'; // Big increase - red
};

// ============================================================================
// CALCULATION LOGIC
// ============================================================================

const calculateNewColIndex = (
  state: StateData,
  adjustments: Record<string, PolicyAdjustment>
): number => {
  let colMultiplier = 1;

  // Rent control impact on housing
  const rentControl = adjustments['rent-control'];
  if (rentControl?.enabled) {
    const housingImpact = (rentControl.value / 100) * state.housingCost * 0.01 * POLICY_SCENARIOS.find(p => p.id === 'rent-control')!.affectsColBy;
    colMultiplier += housingImpact;
  }

  // Minimum wage impact (inverse - higher wages = lower effective COL)
  const minWage = adjustments['minimum-wage'];
  if (minWage?.enabled) {
    const wageImpact = -(minWage.value / state.avgWage) * POLICY_SCENARIOS.find(p => p.id === 'minimum-wage')!.affectsColBy;
    colMultiplier += wageImpact;
  }

  // Income tax elimination
  const incomeTax = adjustments['income-tax'];
  if (incomeTax?.enabled && incomeTax.value === 100) {
    const taxImpact = -(state.incomeTaxRate / 100) * POLICY_SCENARIOS.find(p => p.id === 'income-tax')!.affectsColBy;
    colMultiplier += taxImpact;
  }

  // Healthcare cost reduction
  const healthcare = adjustments['healthcare-costs'];
  if (healthcare?.enabled) {
    const healthcareImpact = (healthcare.value / 100) * POLICY_SCENARIOS.find(p => p.id === 'healthcare-costs')!.affectsColBy;
    colMultiplier += healthcareImpact;
  }

  // Gas price impact
  const gasPrice = adjustments['gas-prices'];
  if (gasPrice?.enabled) {
    const gasImpact = (gasPrice.value / 100) * POLICY_SCENARIOS.find(p => p.id === 'gas-prices')!.affectsColBy;
    colMultiplier += gasImpact;
  }

  return Math.max(50, state.colIndex * colMultiplier); // Floor at 50
};

const calculateBudgetImpact = (
  state: StateData,
  adjustments: Record<string, PolicyAdjustment>
): number => {
  let impact = 0;

  // Rent control budget impact (subsidies)
  const rentControl = adjustments['rent-control'];
  if (rentControl?.enabled) {
    impact += state.population * 0.5 * Math.abs(rentControl.value) * 100; // Simplified estimate
  }

  // Income tax elimination impact
  const incomeTax = adjustments['income-tax'];
  if (incomeTax?.enabled && incomeTax.value === 100) {
    impact -= state.population * state.incomeTaxRate * 5000; // Estimated revenue loss
  }

  // Healthcare cost reduction (federal/state subsidies)
  const healthcare = adjustments['healthcare-costs'];
  if (healthcare?.enabled) {
    impact += state.population * Math.abs(healthcare.value) * 50;
  }

  // Gas price impact (tax revenue changes)
  const gasPrice = adjustments['gas-prices'];
  if (gasPrice?.enabled) {
    impact += state.population * gasPrice.value * 20;
  }

  return impact * 1000000; // Convert to actual dollars
};

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface PolicySliderProps {
  scenario: PolicyScenario;
  adjustment: PolicyAdjustment;
  onChange: (value: number) => void;
  onToggle: (enabled: boolean) => void;
}

const PolicySlider: React.FC<PolicySliderProps> = ({ scenario, adjustment, onChange, onToggle }) => {
  const isEnabled = adjustment.enabled;

  return (
    <div
      className={`policy-slider ${isEnabled ? 'enabled' : 'disabled'}`}
      style={{
        padding: '16px',
        backgroundColor: isEnabled ? '#f0fdf4' : '#f9fafb',
        borderRadius: '12px',
        border: `2px solid ${isEnabled ? '#22c55e' : '#e5e7eb'}`,
        marginBottom: '16px',
        transition: 'all 0.3s ease'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' }}>
            {scenario.name}
          </h4>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#6b7280' }}>
            {scenario.description}
          </p>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => onToggle(e.target.checked)}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <span style={{ marginLeft: '8px', fontSize: '14px', color: '#374151' }}>
            {isEnabled ? 'Active' : 'Inactive'}
          </span>
        </label>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <input
          type="range"
          min={scenario.minValue}
          max={scenario.maxValue}
          step={scenario.step}
          value={adjustment.value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          disabled={!isEnabled}
          style={{
            flex: 1,
            height: '8px',
            borderRadius: '4px',
            background: isEnabled ? '#22c55e' : '#d1d5db',
            cursor: isEnabled ? 'pointer' : 'not-allowed',
            opacity: isEnabled ? 1 : 0.5
          }}
        />
        <div
          style={{
            minWidth: '80px',
            padding: '8px 12px',
            backgroundColor: isEnabled ? '#22c55e' : '#9ca3af',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 600,
            fontSize: '14px',
            textAlign: 'center'
          }}
        >
          {adjustment.value > 0 ? '+' : ''}{adjustment.value}{scenario.unit}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
        <span>{scenario.minValue}{scenario.unit}</span>
        <span>{scenario.maxValue}{scenario.unit}</span>
      </div>
    </div>
  );
};

interface ImpactSummaryProps {
  impacts: StateImpact[];
  totalPopulation: number;
  totalBudgetImpact: number;
}

const ImpactSummary: React.FC<ImpactSummaryProps> = ({ impacts, totalPopulation, totalBudgetImpact }) => {
  const improvedStates = impacts.filter(i => i.rankChange < 0).length;
  const worsenedStates = impacts.filter(i => i.rankChange > 0).length;
  const unchangedStates = impacts.filter(i => i.rankChange === 0).length;
  const avgColChange = impacts.reduce((sum, i) => sum + i.colChange, 0) / impacts.length;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}
    >
      <div style={{ padding: '16px', backgroundColor: '#ecfdf5', borderRadius: '12px', border: '1px solid #a7f3d0' }}>
        <div style={{ fontSize: '13px', color: '#059669', marginBottom: '4px' }}>States with Improved Rank</div>
        <div style={{ fontSize: '28px', fontWeight: 700, color: '#047857' }}>{improvedStates}</div>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>Better affordability</div>
      </div>

      <div style={{ padding: '16px', backgroundColor: '#fef2f2', borderRadius: '12px', border: '1px solid #fecaca' }}>
        <div style={{ fontSize: '13px', color: '#dc2626', marginBottom: '4px' }}>States with Worsened Rank</div>
        <div style={{ fontSize: '28px', fontWeight: 700, color: '#b91c1c' }}>{worsenedStates}</div>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>Reduced affordability</div>
      </div>

      <div style={{ padding: '16px', backgroundColor: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
        <div style={{ fontSize: '13px', color: '#2563eb', marginBottom: '4px' }}>Avg COL Change</div>
        <div style={{ fontSize: '28px', fontWeight: 700, color: '#1d4ed8' }}>
          {avgColChange > 0 ? '+' : ''}{avgColChange.toFixed(1)}%
        </div>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>Across all states</div>
      </div>

      <div style={{ padding: '16px', backgroundColor: '#fef3c7', borderRadius: '12px', border: '1px solid #fde68a' }}>
        <div style={{ fontSize: '13px', color: '#d97706', marginBottom: '4px' }}>Affected Population</div>
        <div style={{ fontSize: '28px', fontWeight: 700, color: '#b45309' }}>{formatPopulation(totalPopulation)}</div>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>Total residents</div>
      </div>

      <div style={{ padding: '16px', backgroundColor: '#f3e8ff', borderRadius: '12px', border: '1px solid #ddd6fe' }}>
        <div style={{ fontSize: '13px', color: '#7c3aed', marginBottom: '4px' }}>Budget Impact</div>
        <div style={{ fontSize: '28px', fontWeight: 700, color: '#6d28d9' }}>{formatCurrency(totalBudgetImpact)}</div>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>Est. annual cost</div>
      </div>
    </div>
  );
};

interface RankingsTableProps {
  impacts: StateImpact[];
  showChanges: boolean;
}

const RankingsTable: React.FC<RankingsTableProps> = ({ impacts, showChanges }) => {
  const [sortBy, setSortBy] = useState<'newRank' | 'rankChange' | 'colChange'>('newRank');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sortedImpacts = useMemo(() => {
    const sorted = [...impacts].sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'newRank':
          comparison = a.newRank - b.newRank;
          break;
        case 'rankChange':
          comparison = a.rankChange - b.rankChange;
          break;
        case 'colChange':
          comparison = a.colChange - b.colChange;
          break;
      }
      return sortDir === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [impacts, sortBy, sortDir]);

  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6' }}>
            <th style={{ padding: '12px', textAlign: 'left', cursor: 'pointer' }} onClick={() => handleSort('newRank')}>
              New Rank {sortBy === 'newRank' && (sortDir === 'asc' ? '↑' : '↓')}
            </th>
            <th style={{ padding: '12px', textAlign: 'left' }}>State</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Region</th>
            <th style={{ padding: '12px', textAlign: 'center', cursor: 'pointer' }} onClick={() => handleSort('rankChange')}>
              Rank Change {sortBy === 'rankChange' && (sortDir === 'asc' ? '↑' : '↓')}
            </th>
            <th style={{ padding: '12px', textAlign: 'right' }}>New COL Index</th>
            <th style={{ padding: '12px', textAlign: 'center', cursor: 'pointer' }} onClick={() => handleSort('colChange')}>
              COL Change {sortBy === 'colChange' && (sortDir === 'asc' ? '↑' : '↓')}
            </th>
            <th style={{ padding: '12px', textAlign: 'right' }}>Population</th>
            <th style={{ padding: '12px', textAlign: 'right' }}>Budget Impact</th>
          </tr>
        </thead>
        <tbody>
          {sortedImpacts.map((impact, index) => (
            <tr
              key={impact.state}
              style={{
                backgroundColor: index % 2 === 0 ? '#ffffff' : '#f9fafb',
                borderBottom: '1px solid #e5e7eb'
              }}
            >
              <td style={{ padding: '12px', fontWeight: 600 }}>#{impact.newRank}</td>
              <td style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 600 }}>{impact.state}</span>
                  <span style={{ fontSize: '12px', color: '#6b7280', backgroundColor: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>
                    {impact.abbreviation}
                  </span>
                </div>
              </td>
              <td style={{ padding: '12px', color: '#6b7280' }}>{impact.region}</td>
              <td style={{ padding: '12px', textAlign: 'center' }}>
                {showChanges && impact.rankChange !== 0 ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 600,
                      backgroundColor: impact.rankChange < 0 ? '#dcfce7' : '#fee2e2',
                      color: impact.rankChange < 0 ? '#166534' : '#991b1b'
                    }}
                  >
                    {impact.rankChange < 0 ? '↑' : '↓'} {Math.abs(impact.rankChange)}
                  </span>
                ) : (
                  <span style={{ color: '#9ca3af' }}>—</span>
                )}
              </td>
              <td style={{ padding: '12px', textAlign: 'right', fontWeight: 600 }}>
                {impact.newColIndex.toFixed(1)}
              </td>
              <td style={{ padding: '12px', textAlign: 'center' }}>
                {showChanges ? (
                  <span
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 600,
                      backgroundColor: impact.colChange < 0 ? '#dcfce7' : impact.colChange > 0 ? '#fee2e2' : '#f3f4f6',
                      color: impact.colChange < 0 ? '#166534' : impact.colChange > 0 ? '#991b1b' : '#6b7280'
                    }}
                  >
                    {impact.colChange > 0 ? '+' : ''}{impact.colChange.toFixed(1)}%
                  </span>
                ) : (
                  <span style={{ color: '#9ca3af' }}>—</span>
                )}
              </td>
              <td style={{ padding: '12px', textAlign: 'right' }}>
                {formatPopulation(impact.affectedPopulation * 1000000)}
              </td>
              <td style={{ padding: '12px', textAlign: 'right', fontFamily: 'monospace' }}>
                {formatCurrency(impact.budgetImpact)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const PolicyImpactSimulator: React.FC = () => {
  // Initialize policy adjustments
  const [adjustments, setAdjustments] = useState<Record<string, PolicyAdjustment>>(() => {
    const initial: Record<string, PolicyAdjustment> = {};
    POLICY_SCENARIOS.forEach(scenario => {
      initial[scenario.id] = {
        policyId: scenario.id,
        value: scenario.defaultValue,
        enabled: false
      };
    });
    return initial;
  });

  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');
  const [showComparison, setShowComparison] = useState(true);

  // Calculate impacts
  const impacts: StateImpact[] = useMemo(() => {
    const calculated = STATE_DATA.map((state, index) => {
      const newColIndex = calculateNewColIndex(state, adjustments);
      const colChange = newColIndex - state.colIndex;
      const budgetImpact = calculateBudgetImpact(state, adjustments);

      return {
        state: state.state,
        abbreviation: state.abbreviation,
        originalRank: index + 1,
        newRank: 0, // Will be calculated after sorting
        rankChange: 0, // Will be calculated after sorting
        originalColIndex: state.colIndex,
        newColIndex,
        colChange,
        affectedPopulation: state.population,
        budgetImpact,
        region: state.region
      };
    });

    // Sort by new COL index to determine new rankings
    const sortedByNewCol = [...calculated].sort((a, b) => a.newColIndex - b.newColIndex);

    // Assign new ranks and calculate rank changes
    return calculated.map(impact => {
      const newRank = sortedByNewCol.findIndex(s => s.state === impact.state) + 1;
      return {
        ...impact,
        newRank,
        rankChange: newRank - impact.originalRank
      };
    });
  }, [adjustments]);

  // Summary statistics
  const summaryStats = useMemo(() => {
    const totalPopulation = impacts.reduce((sum, i) => sum + i.affectedPopulation, 0) * 1000000;
    const totalBudgetImpact = impacts.reduce((sum, i) => sum + i.budgetImpact, 0);
    return { totalPopulation, totalBudgetImpact };
  }, [impacts]);

  // Chart data
  const chartData = useMemo(() => {
    return impacts
      .sort((a, b) => a.newColIndex - b.newColIndex)
      .slice(0, 20) // Top 20 for readability
      .map(impact => ({
        name: impact.abbreviation,
        originalCol: impact.originalColIndex,
        newCol: impact.newColIndex,
        change: impact.colChange,
        rankChange: impact.rankChange,
        region: impact.region
      }));
  }, [impacts]);

  // Handler functions
  const handlePolicyChange = useCallback((policyId: string, value: number) => {
    setAdjustments(prev => ({
      ...prev,
      [policyId]: { ...prev[policyId], value }
    }));
  }, []);

  const handlePolicyToggle = useCallback((policyId: string, enabled: boolean) => {
    setAdjustments(prev => ({
      ...prev,
      [policyId]: { ...prev[policyId], enabled }
    }));
  }, []);

  const resetAllPolicies = useCallback(() => {
    setAdjustments(prev => {
      const reset: Record<string, PolicyAdjustment> = {};
      Object.keys(prev).forEach(key => {
        reset[key] = { ...prev[key], enabled: false };
      });
      return reset;
    });
  }, []);

  const activePolicyCount = Object.values(adjustments).filter(a => a.enabled).length;

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, color: '#111827', margin: '0 0 8px 0' }}>
          Policy Impact Simulator
        </h1>
        <p style={{ fontSize: '16px', color: '#6b7280', margin: 0 }}>
          Test policy scenarios and see their real-time impact on state cost-of-living rankings
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '32px' }}>
        {/* Left Panel - Policy Controls */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1f2937', margin: 0 }}>
              Policy Scenarios
            </h2>
            <button
              onClick={resetAllPolicies}
              style={{
                padding: '8px 16px',
                backgroundColor: '#f3f4f6',
                border: 'none',
                borderRadius: '8px',
                fontSize: '13px',
                cursor: 'pointer',
                color: '#374151'
              }}
            >
              Reset All
            </button>
          </div>

          <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#eff6ff', borderRadius: '8px' }}>
            <span style={{ fontSize: '14px', color: '#1e40af' }}>
              <strong>{activePolicyCount}</strong> policies active
            </span>
          </div>

          {POLICY_SCENARIOS.map(scenario => (
            <PolicySlider
              key={scenario.id}
              scenario={scenario}
              adjustment={adjustments[scenario.id]}
              onChange={(value) => handlePolicyChange(scenario.id, value)}
              onToggle={(enabled) => handlePolicyToggle(scenario.id, enabled)}
            />
          ))}
        </div>

        {/* Right Panel - Results */}
        <div>
          {/* Impact Summary */}
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1f2937', margin: '0 0 16px 0' }}>
            Impact Summary
          </h2>
          <ImpactSummary
            impacts={impacts}
            totalPopulation={summaryStats.totalPopulation}
            totalBudgetImpact={summaryStats.totalBudgetImpact}
          />

          {/* View Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1f2937', margin: 0 }}>
              State Rankings
            </h2>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#374151' }}>
                <input
                  type="checkbox"
                  checked={showComparison}
                  onChange={(e) => setShowComparison(e.target.checked)}
                />
                Show Changes
              </label>
              <div style={{ display: 'flex', backgroundColor: '#f3f4f6', borderRadius: '8px', padding: '4px' }}>
                <button
                  onClick={() => setViewMode('table')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '14px',
                    cursor: 'pointer',
                    backgroundColor: viewMode === 'table' ? '#ffffff' : 'transparent',
                    color: viewMode === 'table' ? '#1f2937' : '#6b7280',
                    boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Table
                </button>
                <button
                  onClick={() => setViewMode('chart')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '14px',
                    cursor: 'pointer',
                    backgroundColor: viewMode === 'chart' ? '#ffffff' : 'transparent',
                    color: viewMode === 'chart' ? '#1f2937' : '#6b7280',
                    boxShadow: viewMode === 'chart' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Chart
                </button>
              </div>
            </div>
          </div>

          {/* Results Display */}
          {viewMode === 'table' ? (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
              <RankingsTable impacts={impacts} showChanges={showComparison} />
            </div>
          ) : (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px' }}>
              <ResponsiveContainer width="100%" height={500}>
                <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    label={{ value: 'COL Index', angle: -90, position: 'insideLeft' }}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                  />
                  <Legend />
                  <ReferenceLine y={100} stroke="#9ca3af" strokeDasharray="5 5" label="National Average" />
                  <Bar
                    dataKey="originalCol"
                    name="Original COL"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                    opacity={showComparison ? 0.5 : 1}
                  />
                  {showComparison && (
                    <Bar
                      dataKey="newCol"
                      name="New COL"
                      fill={(entry: any) => entry.change < 0 ? '#22c55e' : '#ef4444'}
                      radius={[4, 4, 0, 0]}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.change < 0 ? '#22c55e' : entry.change > 0 ? '#ef4444' : '#3b82f6'} />
                      ))}
                    </Bar>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Scatter Plot - COL Change vs Rank Change */}
          {showComparison && (
            <div style={{ marginTop: '24px', backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', padding: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1f2937', margin: '0 0 16px 0' }}>
                COL Change vs Rank Change Analysis
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    type="number"
                    dataKey="colChange"
                    name="COL Change %"
                    label={{ value: 'COL Change (%)', position: 'insideBottom', offset: -10 }}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="rankChange"
                    name="Rank Change"
                    label={{ value: 'Rank Change', angle: -90, position: 'insideLeft' }}
                    tick={{ fontSize: 12 }}
                  />
                  <ZAxis type="number" dataKey="originalCol" range={[50, 400]} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div style={{ backgroundColor: '#fff', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                            <p style={{ margin: '0 0 4px 0', fontWeight: 600 }}>{data.name}</p>
                            <p style={{ margin: '0', fontSize: '13px', color: '#6b7280' }}>COL Change: {data.change > 0 ? '+' : ''}{data.change.toFixed(1)}%</p>
                            <p style={{ margin: '0', fontSize: '13px', color: '#6b7280' }}>Rank Change: {data.rankChange > 0 ? '+' : ''}{data.rankChange}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine x={0} stroke="#9ca3af" strokeDasharray="5 5" />
                  <ReferenceLine y={0} stroke="#9ca3af" strokeDasharray="5 5" />
                  <Scatter name="States" data={impacts.map(i => ({
                    name: i.abbreviation,
                    colChange: i.colChange,
                    rankChange: i.rankChange,
                    originalCol: i.originalColIndex
                  }))} fill="#3b82f6">
                    {impacts.map((entry, index) => (
                      <Cell
                        key={`scatter-cell-${index}`}
                        fill={entry.colChange < 0 ? '#22c55e' : entry.colChange > 0 ? '#ef4444' : '#3b82f6'}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px', fontSize: '13px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '12px', height: '12px', backgroundColor: '#22c55e', borderRadius: '50%' }} />
                  <span>COL Decreased (Good)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '12px', height: '12px', backgroundColor: '#ef4444', borderRadius: '50%' }} />
                  <span>COL Increased (Bad)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{ marginTop: '48px', padding: '24px', backgroundColor: '#f9fafb', borderRadius: '12px', textAlign: 'center' }}>
        <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>
          Epsilon-30 Policy Impact Simulator | Data estimates for demonstration purposes |
          Not intended for actual policy decisions
        </p>
      </div>
    </div>
  );
};

export default PolicyImpactSimulator;
