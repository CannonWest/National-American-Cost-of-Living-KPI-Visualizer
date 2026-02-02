/**
 * Gamma-17: Interactive Choropleth US Map Component
 * 
 * Features:
 * - D3.js-based US state choropleth map
 * - 7 indicator layers (housing, transport, healthcare, groceries, utilities, taxes, composite)
 * - Zoom, pan, and multi-select interactions
 * - Colorblind-friendly palette
 * - Hover tooltips and detailed sidebar
 * - Responsive design with mobile touch support
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import { Topology, GeometryCollection } from 'topojson-specification';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export type IndicatorType = 
  | 'housing' 
  | 'transport' 
  | 'healthcare' 
  | 'groceries' 
  | 'utilities' 
  | 'taxes' 
  | 'composite';

export interface StateData {
  id: string;           // FIPS code
  name: string;         // State name
  housing: number;      // Housing cost index
  transport: number;    // Transportation cost index
  healthcare: number;   // Healthcare cost index
  groceries: number;    // Groceries cost index
  utilities: number;    // Utilities cost index
  taxes: number;        // Tax burden index
  composite: number;    // Composite cost of living index
  population: number;   // Population for context
  medianIncome: number; // Median household income
}

export interface MapConfig {
  width: number;
  height: number;
  margin: { top: number; right: number; bottom: number; left: number };
  colorScheme: string[];
  transitionDuration: number;
}

// ============================================================================
// MOCK DATA - Cost of Living Index by State (100 = National Average)
// ============================================================================

const MOCK_STATE_DATA: StateData[] = [
  { id: '01', name: 'Alabama', housing: 72, transport: 92, healthcare: 85, groceries: 95, utilities: 105, taxes: 78, composite: 88, population: 5024279, medianIncome: 53913 },
  { id: '02', name: 'Alaska', housing: 128, transport: 125, healthcare: 145, groceries: 130, utilities: 155, taxes: 72, composite: 126, population: 733391, medianIncome: 77640 },
  { id: '04', name: 'Arizona', housing: 108, transport: 98, healthcare: 95, groceries: 102, utilities: 105, taxes: 82, composite: 98, population: 7151502, medianIncome: 61937 },
  { id: '05', name: 'Arkansas', housing: 68, transport: 88, healthcare: 78, groceries: 92, utilities: 95, taxes: 82, composite: 84, population: 3011524, medianIncome: 50784 },
  { id: '06', name: 'California', housing: 165, transport: 118, healthcare: 110, groceries: 115, utilities: 125, taxes: 92, composite: 142, population: 39538223, medianIncome: 75235 },
  { id: '08', name: 'Colorado', housing: 128, transport: 102, healthcare: 102, groceries: 98, utilities: 95, taxes: 78, composite: 105, population: 5773714, medianIncome: 72931 },
  { id: '09', name: 'Connecticut', housing: 118, transport: 108, healthcare: 105, groceries: 108, utilities: 125, taxes: 105, composite: 112, population: 3605944, medianIncome: 78444 },
  { id: '10', name: 'Delaware', housing: 98, transport: 105, healthcare: 102, groceries: 108, utilities: 98, taxes: 88, composite: 100, population: 989948, medianIncome: 68687 },
  { id: '11', name: 'District of Columbia', housing: 155, transport: 105, healthcare: 108, groceries: 110, utilities: 95, taxes: 88, composite: 120, population: 689545, medianIncome: 86200 },
  { id: '12', name: 'Florida', housing: 108, transport: 105, healthcare: 98, groceries: 102, utilities: 105, taxes: 72, composite: 99, population: 21538187, medianIncome: 55660 },
  { id: '13', name: 'Georgia', housing: 88, transport: 95, healthcare: 92, groceries: 98, utilities: 95, taxes: 82, composite: 92, population: 10711908, medianIncome: 58756 },
  { id: '15', name: 'Hawaii', housing: 195, transport: 135, healthcare: 118, groceries: 158, utilities: 175, taxes: 82, composite: 150, population: 1455271, medianIncome: 83173 },
  { id: '16', name: 'Idaho', housing: 118, transport: 105, healthcare: 92, groceries: 95, utilities: 88, taxes: 78, composite: 98, population: 1839106, medianIncome: 58915 },
  { id: '17', name: 'Illinois', housing: 88, transport: 110, healthcare: 98, groceries: 98, utilities: 95, taxes: 108, composite: 99, population: 12812508, medianIncome: 68428 },
  { id: '18', name: 'Indiana', housing: 78, transport: 98, healthcare: 95, groceries: 92, utilities: 92, taxes: 88, composite: 90, population: 6785528, medianIncome: 57603 },
  { id: '19', name: 'Iowa', housing: 72, transport: 95, healthcare: 92, groceries: 95, utilities: 88, taxes: 85, composite: 88, population: 3190369, medianIncome: 61837 },
  { id: '20', name: 'Kansas', housing: 75, transport: 92, healthcare: 92, groceries: 95, utilities: 102, taxes: 82, composite: 89, population: 2937880, medianIncome: 59597 },
  { id: '21', name: 'Kentucky', housing: 72, transport: 95, healthcare: 88, groceries: 92, utilities: 95, taxes: 88, composite: 88, population: 4505836, medianIncome: 52238 },
  { id: '22', name: 'Louisiana', housing: 78, transport: 95, healthcare: 98, groceries: 98, utilities: 88, taxes: 72, composite: 88, population: 4657757, medianIncome: 50800 },
  { id: '23', name: 'Maine', housing: 108, transport: 105, healthcare: 115, groceries: 108, utilities: 118, taxes: 92, composite: 108, population: 1362359, medianIncome: 59489 },
  { id: '24', name: 'Maryland', housing: 125, transport: 105, healthcare: 95, groceries: 108, utilities: 105, taxes: 85, composite: 107, population: 6177224, medianIncome: 84805 },
  { id: '25', name: 'Massachusetts', housing: 158, transport: 108, healthcare: 115, groceries: 110, utilities: 132, taxes: 88, composite: 125, population: 7001399, medianIncome: 84385 },
  { id: '26', name: 'Michigan', housing: 82, transport: 105, healthcare: 92, groceries: 95, utilities: 102, taxes: 78, composite: 92, population: 10037261, medianIncome: 59584 },
  { id: '27', name: 'Minnesota', housing: 95, transport: 102, healthcare: 105, groceries: 102, utilities: 95, taxes: 95, composite: 99, population: 5737915, medianIncome: 71817 },
  { id: '28', name: 'Mississippi', housing: 68, transport: 92, healthcare: 88, groceries: 92, utilities: 95, taxes: 78, composite: 85, population: 2961279, medianIncome: 46637 },
  { id: '29', name: 'Missouri', housing: 78, transport: 95, healthcare: 92, groceries: 98, utilities: 98, taxes: 85, composite: 91, population: 6154913, medianIncome: 57409 },
  { id: '30', name: 'Montana', housing: 112, transport: 105, healthcare: 108, groceries: 105, utilities: 92, taxes: 78, composite: 100, population: 1084225, medianIncome: 56539 },
  { id: '31', name: 'Nebraska', housing: 78, transport: 95, healthcare: 95, groceries: 95, utilities: 95, taxes: 88, composite: 91, population: 1961504, medianIncome: 63481 },
  { id: '32', name: 'Nevada', housing: 118, transport: 112, healthcare: 98, groceries: 108, utilities: 95, taxes: 72, composite: 101, population: 3104614, medianIncome: 60365 },
  { id: '33', name: 'New Hampshire', housing: 118, transport: 102, healthcare: 115, groceries: 102, utilities: 125, taxes: 78, composite: 107, population: 1377529, medianIncome: 77933 },
  { id: '34', name: 'New Jersey', housing: 142, transport: 108, healthcare: 105, groceries: 108, utilities: 105, taxes: 82, composite: 115, population: 9288994, medianIncome: 85245 },
  { id: '35', name: 'New Mexico', housing: 88, transport: 98, healthcare: 102, groceries: 95, utilities: 88, taxes: 78, composite: 92, population: 2117522, medianIncome: 51945 },
  { id: '36', name: 'New York', housing: 148, transport: 115, healthcare: 108, groceries: 112, utilities: 98, taxes: 108, composite: 120, population: 20201249, medianIncome: 71117 },
  { id: '37', name: 'North Carolina', housing: 92, transport: 95, healthcare: 105, groceries: 102, utilities: 95, taxes: 82, composite: 95, population: 10439388, medianIncome: 57341 },
  { id: '38', name: 'North Dakota', housing: 88, transport: 98, healthcare: 102, groceries: 102, utilities: 95, taxes: 78, composite: 94, population: 779094, medianIncome: 64894 },
  { id: '39', name: 'Ohio', housing: 78, transport: 95, healthcare: 95, groceries: 98, utilities: 92, taxes: 88, composite: 91, population: 11799448, medianIncome: 58642 },
  { id: '40', name: 'Oklahoma', housing: 72, transport: 92, healthcare: 88, groceries: 92, utilities: 88, taxes: 78, composite: 85, population: 3959353, medianIncome: 53940 },
  { id: '41', name: 'Oregon', housing: 132, transport: 115, healthcare: 112, groceries: 115, utilities: 88, taxes: 78, composite: 108, population: 4237256, medianIncome: 65227 },
  { id: '42', name: 'Pennsylvania', housing: 88, transport: 108, healthcare: 95, groceries: 102, utilities: 105, taxes: 82, composite: 97, population: 13002700, medianIncome: 63963 },
  { id: '44', name: 'Rhode Island', housing: 108, transport: 102, healthcare: 105, groceries: 102, utilities: 125, taxes: 82, composite: 104, population: 1097379, medianIncome: 67167 },
  { id: '45', name: 'South Carolina', housing: 88, transport: 92, healthcare: 95, groceries: 102, utilities: 112, taxes: 78, composite: 94, population: 5118425, medianIncome: 56227 },
  { id: '46', name: 'South Dakota', housing: 92, transport: 92, healthcare: 95, groceries: 102, utilities: 88, taxes: 72, composite: 91, population: 886667, medianIncome: 59463 },
  { id: '47', name: 'Tennessee', housing: 88, transport: 92, healthcare: 88, groceries: 95, utilities: 95, taxes: 72, composite: 88, population: 6910840, medianIncome: 54833 },
  { id: '48', name: 'Texas', housing: 92, transport: 95, healthcare: 95, groceries: 92, utilities: 108, taxes: 72, composite: 92, population: 29145505, medianIncome: 61874 },
  { id: '49', name: 'Utah', housing: 118, transport: 102, healthcare: 88, groceries: 98, utilities: 92, taxes: 78, composite: 98, population: 3271616, medianIncome: 77432 },
  { id: '50', name: 'Vermont', housing: 112, transport: 105, healthcare: 108, groceries: 110, utilities: 118, taxes: 88, composite: 107, population: 643077, medianIncome: 63001 },
  { id: '51', name: 'Virginia', housing: 112, transport: 95, healthcare: 102, groceries: 98, utilities: 98, taxes: 78, composite: 98, population: 8631393, medianIncome: 76456 },
  { id: '53', name: 'Washington', housing: 132, transport: 112, healthcare: 118, groceries: 108, utilities: 88, taxes: 72, composite: 108, population: 7705281, medianIncome: 77327 },
  { id: '54', name: 'West Virginia', housing: 62, transport: 92, healthcare: 92, groceries: 98, utilities: 88, taxes: 82, composite: 86, population: 1793716, medianIncome: 46709 },
  { id: '55', name: 'Wisconsin', housing: 88, transport: 98, healthcare: 112, groceries: 102, utilities: 95, taxes: 88, composite: 97, population: 5893718, medianIncome: 63293 },
  { id: '56', name: 'Wyoming', housing: 95, transport: 105, healthcare: 102, groceries: 108, utilities: 88, taxes: 72, composite: 95, population: 576851, medianIncome: 65003 },
];

// ============================================================================
// CONFIGURATION
// ============================================================================

const INDICATOR_CONFIG: Record<IndicatorType, { label: string; unit: string; description: string }> = {
  housing: { label: 'Housing', unit: 'index', description: 'Housing cost index (100 = national average)' },
  transport: { label: 'Transportation', unit: 'index', description: 'Transportation cost index (100 = national average)' },
  healthcare: { label: 'Healthcare', unit: 'index', description: 'Healthcare cost index (100 = national average)' },
  groceries: { label: 'Groceries', unit: 'index', description: 'Groceries cost index (100 = national average)' },
  utilities: { label: 'Utilities', unit: 'index', description: 'Utilities cost index (100 = national average)' },
  taxes: { label: 'Taxes', unit: 'index', description: 'Tax burden index (100 = national average)' },
  composite: { label: 'Composite', unit: 'index', description: 'Overall cost of living index (100 = national average)' },
};

// Colorblind-friendly palette (Viridis-inspired, avoids red-green)
const COLOR_SCALE = [
  '#440154', '#472878', '#3e4a89', '#31688e', '#26828e',
  '#21918c', '#35b779', '#90d743', '#fde725'
];

const DEFAULT_CONFIG: MapConfig = {
  width: 960,
  height: 600,
  margin: { top: 20, right: 20, bottom: 20, left: 20 },
  colorScheme: COLOR_SCALE,
  transitionDuration: 300,
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const formatNumber = (num: number, decimals: number = 1): string => {
  return num.toFixed(decimals);
};

const formatCurrency = (num: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
};

const formatPopulation = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface TooltipProps {
  data: StateData | null;
  indicator: IndicatorType;
  x: number;
  y: number;
  visible: boolean;
}

const Tooltip: React.FC<TooltipProps> = ({ data, indicator, x, y, visible }) => {
  if (!visible || !data) return null;

  const config = INDICATOR_CONFIG[indicator];
  const value = data[indicator];

  return (
    <div
      className="absolute z-50 bg-white rounded-lg shadow-xl border border-gray-200 p-3 pointer-events-none transition-opacity duration-150"
      style={{
        left: x + 15,
        top: y - 10,
        opacity: visible ? 1 : 0,
        minWidth: '180px',
      }}
    >
      <div className="font-semibold text-gray-900 text-sm mb-1">{data.name}</div>
      <div className="text-xs text-gray-500 mb-2">{config.description}</div>
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">{config.label}:</span>
        <span className="font-bold text-indigo-600">{formatNumber(value)}</span>
      </div>
      <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
        <div className="flex justify-between">
          <span>Population:</span>
          <span>{formatPopulation(data.population)}</span>
        </div>
        <div className="flex justify-between">
          <span>Median Income:</span>
          <span>{formatCurrency(data.medianIncome)}</span>
        </div>
      </div>
    </div>
  );
};

interface LegendProps {
  colorScale: d3.ScaleQuantile<number, string>;
  indicator: IndicatorType;
}

const Legend: React.FC<LegendProps> = ({ colorScale, indicator }) => {
  const config = INDICATOR_CONFIG[indicator];
  const domain = colorScale.domain();
  const range = colorScale.range();
  const thresholds = colorScale.quantiles();

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
      <div className="font-semibold text-sm text-gray-800 mb-2">{config.label} Index</div>
      <div className="flex items-center gap-1">
        {range.map((color, i) => (
          <div key={i} className="flex flex-col items-center">
            <div
              className="w-8 h-4 rounded-sm"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs text-gray-500 mt-1">
              {i === 0 ? `<${formatNumber(thresholds[0])}` :
               i === range.length - 1 ? `>${formatNumber(thresholds[thresholds.length - 1])}` :
               `${formatNumber(thresholds[i - 1])}-${formatNumber(thresholds[i])}`}
            </span>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>Low</span>
        <span>High</span>
      </div>
    </div>
  );
};

interface SidebarProps {
  selectedStates: StateData[];
  indicator: IndicatorType;
  onClose: () => void;
  onRemoveState: (stateId: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ selectedStates, indicator, onClose, onRemoveState }) => {
  if (selectedStates.length === 0) return null;

  const config = INDICATOR_CONFIG[indicator];

  return (
    <div className="absolute right-4 top-4 bottom-4 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col z-40">
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-gray-900">State Details</h3>
          <p className="text-xs text-gray-500">{selectedStates.length} state(s) selected</p>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-200 rounded-full transition-colors"
        >
          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {selectedStates.map((state) => (
          <div key={state.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-900">{state.name}</h4>
              <button
                onClick={() => onRemoveState(state.id)}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center p-2 bg-white rounded border border-gray-100">
                <span className="text-sm text-gray-600">{config.label}</span>
                <span className="font-bold text-indigo-600">{formatNumber(state[indicator])}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-white rounded border border-gray-100">
                  <div className="text-gray-500">Population</div>
                  <div className="font-medium text-gray-900">{formatPopulation(state.population)}</div>
                </div>
                <div className="p-2 bg-white rounded border border-gray-100">
                  <div className="text-gray-500">Median Income</div>
                  <div className="font-medium text-gray-900">{formatCurrency(state.medianIncome)}</div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-2">All Indices</div>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  {Object.entries(INDICATOR_CONFIG).map(([key, cfg]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-gray-500">{cfg.label}:</span>
                      <span className={key === indicator ? 'font-bold text-indigo-600' : 'text-gray-700'}>
                        {formatNumber(state[key as IndicatorType])}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedStates.length > 1 && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="text-xs font-medium text-gray-500 mb-2">Comparison</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-600">Highest {config.label}:</span>
              <span className="font-medium text-gray-900">
                {selectedStates.reduce((max, s) => s[indicator] > max[indicator] ? s : max).name}
                {' '}({formatNumber(Math.max(...selectedStates.map(s => s[indicator])))})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Lowest {config.label}:</span>
              <span className="font-medium text-gray-900">
                {selectedStates.reduce((min, s) => s[indicator] < min[indicator] ? s : min).name}
                {' '}({formatNumber(Math.min(...selectedStates.map(s => s[indicator])))})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Average {config.label}:</span>
              <span className="font-medium text-gray-900">
                {formatNumber(selectedStates.reduce((sum, s) => sum + s[indicator], 0) / selectedStates.length)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ControlsProps {
  currentIndicator: IndicatorType;
  onIndicatorChange: (indicator: IndicatorType) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  isLoading: boolean;
}

const Controls: React.FC<ControlsProps> = ({
  currentIndicator,
  onIndicatorChange,
  onZoomIn,
  onZoomOut,
  onReset,
  isLoading,
}) => {
  return (
    <div className="absolute left-4 top-4 z-30 space-y-4">
      {/* Indicator Selector */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-3">
        <label className="block text-xs font-medium text-gray-500 mb-2">Select Indicator</label>
        <select
          value={currentIndicator}
          onChange={(e) => onIndicatorChange(e.target.value as IndicatorType)}
          className="w-48 px-3 py-2 bg-gray-50 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          disabled={isLoading}
        >
          {Object.entries(INDICATOR_CONFIG).map(([key, config]) => (
            <option key={key} value={key}>
              {config.label}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-gray-500">
          {INDICATOR_CONFIG[currentIndicator].description}
        </p>
      </div>

      {/* Zoom Controls */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-2 flex flex-col gap-1">
        <button
          onClick={onZoomIn}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="Zoom In"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </button>
        <button
          onClick={onZoomOut}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="Zoom Out"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        <button
          onClick={onReset}
          className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          title="Reset View"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Instructions */}
      <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md border border-gray-200 p-3 max-w-xs">
        <div className="text-xs text-gray-600 space-y-1">
          <p><span className="font-medium">Click</span> a state to view details</p>
          <p><span className="font-medium">Ctrl+Click</span> to multi-select</p>
          <p><span className="font-medium">Scroll</span> to zoom</p>
          <p><span className="font-medium">Drag</span> to pan</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN MAP COMPONENT
// ============================================================================

export interface ChoroplethMapProps {
  data?: StateData[];
  config?: Partial<MapConfig>;
  onStateClick?: (state: StateData) => void;
  className?: string;
}

export const ChoroplethMap: React.FC<ChoroplethMapProps> = ({
  data = MOCK_STATE_DATA,
  config: userConfig = {},
  onStateClick,
  className = '',
}) => {
  const config = useMemo(() => ({ ...DEFAULT_CONFIG, ...userConfig }), [userConfig]);
  
  // Refs
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const pathRef = useRef<d3.GeoPath<any, d3.GeoPermissibleObjects> | null>(null);
  
  // State
  const [currentIndicator, setCurrentIndicator] = useState<IndicatorType>('composite');
  const [selectedStates, setSelectedStates] = useState<StateData[]>([]);
  const [hoveredState, setHoveredState] = useState<StateData | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Create data lookup
  const dataById = useMemo(() => {
    const map = new Map<string, StateData>();
    data.forEach(d => map.set(d.id, d));
    return map;
  }, [data]);

  // Create color scale
  const colorScale = useMemo(() => {
    const values = data.map(d => d[currentIndicator]);
    return d3.scaleQuantile<string, string>()
      .domain(values)
      .range(config.colorScheme);
  }, [data, currentIndicator, config.colorScheme]);

  // Load US map data
  useEffect(() => {
    const loadMapData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch US states TopoJSON
        const response = await fetch('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json');
        const us = await response.json() as Topology;
        
        if (!svgRef.current) return;

        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove();

        // Create projection
        const projection = d3.geoAlbersUsa()
          .translate([config.width / 2, config.height / 2])
          .scale(config.width * 1.2);

        const path = d3.geoPath().projection(projection);
        pathRef.current = path;

        // Create zoom behavior
        const zoom = d3.zoom<SVGSVGElement, unknown>()
          .scaleExtent([0.8, 8])
          .on('zoom', (event) => {
            g.attr('transform', event.transform);
          });

        zoomRef.current = zoom;
        svg.call(zoom);

        // Create main group
        const g = svg.append('g');
        gRef.current = g;

        // Convert TopoJSON to GeoJSON
        const statesFeature = feature(us, us.objects.states as GeometryCollection);

        // Draw states
        g.selectAll('path.state')
          .data(statesFeature.features)
          .enter()
          .append('path')
          .attr('class', 'state')
          .attr('d', path as any)
          .attr('fill', (d: any) => {
            const stateData = dataById.get(d.id as string);
            return stateData ? colorScale(stateData[currentIndicator]) : '#ccc';
          })
          .attr('stroke', '#fff')
          .attr('stroke-width', 0.5)
          .style('cursor', 'pointer')
          .on('mouseenter', function(event: any, d: any) {
            const stateData = dataById.get(d.id as string);
            if (stateData) {
              setHoveredState(stateData);
              d3.select(this)
                .attr('stroke', '#1f2937')
                .attr('stroke-width', 2);
            }
          })
          .on('mousemove', function(event: any) {
            const containerRect = containerRef.current?.getBoundingClientRect();
            if (containerRect) {
              setTooltipPos({
                x: event.clientX - containerRect.left,
                y: event.clientY - containerRect.top,
              });
            }
          })
          .on('mouseleave', function() {
            setHoveredState(null);
            const isSelected = selectedStates.some(s => {
              const d = d3.select(this).datum() as any;
              return s.id === d.id;
            });
            d3.select(this)
              .attr('stroke', isSelected ? '#4f46e5' : '#fff')
              .attr('stroke-width', isSelected ? 3 : 0.5);
          })
          .on('click', function(event: any, d: any) {
            event.stopPropagation();
            const stateData = dataById.get(d.id as string);
            if (!stateData) return;

            const isCtrlPressed = event.ctrlKey || event.metaKey;
            
            if (isCtrlPressed) {
              // Multi-select
              setSelectedStates(prev => {
                const exists = prev.find(s => s.id === stateData.id);
                if (exists) {
                  d3.select(this)
                    .attr('stroke', '#fff')
                    .attr('stroke-width', 0.5);
                  return prev.filter(s => s.id !== stateData.id);
                } else {
                  d3.select(this)
                    .attr('stroke', '#4f46e5')
                    .attr('stroke-width', 3);
                  return [...prev, stateData];
                }
              });
            } else {
              // Single select
              g.selectAll('path.state')
                .attr('stroke', '#fff')
                .attr('stroke-width', 0.5);
              
              d3.select(this)
                .attr('stroke', '#4f46e5')
                .attr('stroke-width', 3);
              
              setSelectedStates([stateData]);
              
              // Zoom to state
              const bounds = path.bounds(d as any);
              const dx = bounds[1][0] - bounds[0][0];
              const dy = bounds[1][1] - bounds[0][1];
              const x = (bounds[0][0] + bounds[1][0]) / 2;
              const y = (bounds[0][1] + bounds[1][1]) / 2;
              const scale = Math.max(1, Math.min(8, 0.9 / Math.max(dx / config.width, dy / config.height)));
              const translate = [config.width / 2 - scale * x, config.height / 2 - scale * y];

              svg.transition()
                .duration(config.transitionDuration)
                .call(zoom.transform as any, d3.zoomIdentity.translate(translate[0], translate[1]).scale(scale));
            }

            onStateClick?.(stateData);
          });

        // Draw state borders
        g.append('path')
          .datum(feature(us, us.objects.nation as GeometryCollection))
          .attr('fill', 'none')
          .attr('stroke', '#374151')
          .attr('stroke-width', 1)
          .attr('d', path as any);

        setMapLoaded(true);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading map data:', error);
        setIsLoading(false);
      }
    };

    loadMapData();
  }, []);

  // Update colors when indicator changes
  useEffect(() => {
    if (!gRef.current || !mapLoaded) return;

    const g = gRef.current;
    
    g.selectAll<SVGPathElement, any>('path.state')
      .transition()
      .duration(config.transitionDuration)
      .attr('fill', function(d: any) {
        const stateData = dataById.get(d.id as string);
        return stateData ? colorScale(stateData[currentIndicator]) : '#ccc';
      });
  }, [currentIndicator, colorScale, dataById, mapLoaded, config.transitionDuration]);

  // Update selected state highlighting
  useEffect(() => {
    if (!gRef.current || !mapLoaded) return;

    const g = gRef.current;
    const selectedIds = new Set(selectedStates.map(s => s.id));

    g.selectAll<SVGPathElement, any>('path.state')
      .attr('stroke', function(d: any) {
        return selectedIds.has(d.id as string) ? '#4f46e5' : '#fff';
      })
      .attr('stroke-width', function(d: any) {
        return selectedIds.has(d.id as string) ? 3 : 0.5;
      });
  }, [selectedStates, mapLoaded]);

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition()
      .duration(config.transitionDuration)
      .call(zoomRef.current.scaleBy as any, 1.3);
  }, [config.transitionDuration]);

  const handleZoomOut = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition()
      .duration(config.transitionDuration)
      .call(zoomRef.current.scaleBy as any, 1 / 1.3);
  }, [config.transitionDuration]);

  const handleReset = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.transition()
      .duration(config.transitionDuration)
      .call(zoomRef.current.transform as any, d3.zoomIdentity);
    setSelectedStates([]);
  }, [config.transitionDuration]);

  // Handle indicator change
  const handleIndicatorChange = useCallback((indicator: IndicatorType) => {
    setCurrentIndicator(indicator);
  }, []);

  // Handle sidebar close
  const handleSidebarClose = useCallback(() => {
    setSelectedStates([]);
  }, []);

  // Handle state removal from sidebar
  const handleRemoveState = useCallback((stateId: string) => {
    setSelectedStates(prev => prev.filter(s => s.id !== stateId));
  }, []);

  // Clear selection on background click
  const handleBackgroundClick = useCallback(() => {
    setSelectedStates([]);
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-full min-h-[500px] bg-gray-50 rounded-xl overflow-hidden ${className}`}
      onClick={handleBackgroundClick}
    >
      {/* Loading State */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-50">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
            <p className="mt-4 text-sm text-gray-600">Loading map data...</p>
          </div>
        </div>
      )}

      {/* SVG Map */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${config.width} ${config.height}`}
        className="w-full h-full"
        style={{ touchAction: 'none' }}
        onClick={(e) => e.stopPropagation()}
      />

      {/* Controls */}
      <Controls
        currentIndicator={currentIndicator}
        onIndicatorChange={handleIndicatorChange}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onReset={handleReset}
        isLoading={isLoading}
      />

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-30">
        <Legend colorScale={colorScale} indicator={currentIndicator} />
      </div>

      {/* Tooltip */}
      <Tooltip
        data={hoveredState}
        indicator={currentIndicator}
        x={tooltipPos.x}
        y={tooltipPos.y}
        visible={!!hoveredState}
      />

      {/* Sidebar */}
      <Sidebar
        selectedStates={selectedStates}
        indicator={currentIndicator}
        onClose={handleSidebarClose}
        onRemoveState={handleRemoveState}
      />

      {/* Mobile Touch Instructions */}
      <div className="absolute bottom-4 right-4 z-30 md:hidden">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md border border-gray-200 p-2">
          <p className="text-xs text-gray-600">Pinch to zoom • Tap for details</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// WRAPPER COMPONENT WITH PAGE LAYOUT
// ============================================================================

export interface GeospatialMapPageProps {
  title?: string;
  description?: string;
}

export const GeospatialMapPage: React.FC<GeospatialMapPageProps> = ({
  title = 'US Cost of Living Index Map',
  description = 'Interactive choropleth map showing cost of living indices across US states. Data represents index values where 100 equals the national average.',
}) => {
  const [lastClickedState, setLastClickedState] = useState<StateData | null>(null);

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          <p className="mt-2 text-gray-600 max-w-3xl">{description}</p>
        </div>

        {/* Map Container */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="h-[600px] lg:h-[700px]">
            <ChoroplethMap
              onStateClick={setLastClickedState}
              className="rounded-none"
            />
          </div>
        </div>

        {/* Data Summary */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Highest Cost of Living</h3>
            <p className="text-3xl font-bold text-indigo-600">
              {MOCK_STATE_DATA.reduce((max, s) => s.composite > max.composite ? s : max).name}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Index: {MOCK_STATE_DATA.reduce((max, s) => s.composite > max.composite ? s : max).composite}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Lowest Cost of Living</h3>
            <p className="text-3xl font-bold text-green-600">
              {MOCK_STATE_DATA.reduce((min, s) => s.composite < min.composite ? s : min).name}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Index: {MOCK_STATE_DATA.reduce((min, s) => s.composite < min.composite ? s : min).composite}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">National Average</h3>
            <p className="text-3xl font-bold text-gray-700">
              {formatNumber(MOCK_STATE_DATA.reduce((sum, s) => sum + s.composite, 0) / MOCK_STATE_DATA.length)}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Across {MOCK_STATE_DATA.length} states & DC
            </p>
          </div>
        </div>

        {/* Last Clicked State */}
        {lastClickedState && (
          <div className="mt-6 bg-indigo-50 rounded-xl border border-indigo-200 p-4">
            <p className="text-sm text-indigo-800">
              <span className="font-semibold">Last selected:</span> {lastClickedState.name} 
              {' '}(Composite Index: {lastClickedState.composite})
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Data source: Mock data for demonstration purposes. Index values where 100 = national average.</p>
          <p className="mt-1">Built with D3.js, React, and TopoJSON</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// EXPORTS
// ============================================================================

export default ChoroplethMap;
export { MOCK_STATE_DATA, INDICATOR_CONFIG, COLOR_SCALE };
