/**
 * Map View
 * Agent Zeta-33 Integration Layer
 * 
 * Geospatial visualization of state data.
 * Based on Gamma-17 GeospatialMap component.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ZoomIn, ZoomOut, RotateCcw, Info } from 'lucide-react';
import { API } from '../services/api';
import { cn, getColorForValue } from '../utils';
import type { StateData } from '../types';

// ============================================================================
// MOCK US STATES DATA (Simplified paths for demonstration)
// In production, this would come from a GeoJSON file
// ============================================================================

const STATE_PATHS: Record<string, string> = {
  CA: 'M50,150 L80,150 L80,200 L50,200 Z',
  TX: '200,250 L280,250 L280,320 L200,320 Z',
  NY: '450,80 L500,80 L500,120 L450,120 Z',
  FL: '420,280 L480,280 L480,340 L420,340 Z',
  WA: '50,20 L100,20 L100,60 L50,60 Z',
  // Simplified paths for demo - full implementation would use proper GeoJSON
};

// ============================================================================
// COLOR SCALES
// ============================================================================

const COLOR_SCALES = {
  cost_index: ['#fef3c7', '#fcd34d', '#f59e0b', '#d97706', '#92400e'],
  median_income: ['#dbeafe', '#93c5fd', '#3b82f6', '#2563eb', '#1e40af'],
  unemployment_rate: ['#fee2e2', '#fca5a5', '#ef4444', '#dc2626', '#991b1b'],
  quality_of_life: ['#d1fae5', '#6ee7b7', '#10b981', '#059669', '#047857'],
};

// ============================================================================
// MAP CONTROLS COMPONENT
// ============================================================================

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

const MapControls: React.FC<MapControlsProps> = ({ onZoomIn, onZoomOut, onReset }) => (
  <div className="absolute bottom-4 right-4 flex flex-col gap-2">
    <button
      onClick={onZoomIn}
      className="p-2 bg-white rounded-lg shadow-md hover:bg-gray-50 transition-colors"
      aria-label="Zoom in"
    >
      <ZoomIn className="w-5 h-5" />
    </button>
    <button
      onClick={onZoomOut}
      className="p-2 bg-white rounded-lg shadow-md hover:bg-gray-50 transition-colors"
      aria-label="Zoom out"
    >
      <ZoomOut className="w-5 h-5" />
    </button>
    <button
      onClick={onReset}
      className="p-2 bg-white rounded-lg shadow-md hover:bg-gray-50 transition-colors"
      aria-label="Reset view"
    >
      <RotateCcw className="w-5 h-5" />
    </button>
  </div>
);

// ============================================================================
// LEGEND COMPONENT
// ============================================================================

interface LegendProps {
  title: string;
  min: number;
  max: number;
  colors: string[];
}

const Legend: React.FC<LegendProps> = ({ title, min, max, colors }) => (
  <div className="absolute bottom-4 left-4 bg-white rounded-xl shadow-md p-4">
    <h4 className="font-medium text-gray-900 mb-2">{title}</h4>
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500">{min}</span>
      <div className="flex">
        {colors.map((color, i) => (
          <div
            key={i}
            className="w-8 h-4"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      <span className="text-xs text-gray-500">{max}</span>
    </div>
  </div>
);

// ============================================================================
// STATE TOOLTIP COMPONENT
// ============================================================================

interface StateTooltipProps {
  state: StateData;
  value: number;
  x: number;
  y: number;
}

const StateTooltip: React.FC<StateTooltipProps> = ({ state, value, x, y }) => (
  <div
    className="absolute z-50 bg-white rounded-lg shadow-lg p-3 pointer-events-none"
    style={{ left: x + 10, top: y - 10 }}
  >
    <h4 className="font-semibold text-gray-900">{state.name}</h4>
    <p className="text-sm text-gray-600">Value: {value.toFixed(1)}</p>
    <p className="text-sm text-gray-500">Population: {(state.population / 1000000).toFixed(1)}M</p>
  </div>
);

// ============================================================================
// MAIN MAP VIEW
// ============================================================================

const MapView: React.FC = () => {
  const [selectedMetric, setSelectedMetric] = useState<keyof typeof COLOR_SCALES>('cost_index');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [tooltip, setTooltip] = useState<{ state: StateData; value: number; x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const { data: statesData } = useQuery({
    queryKey: ['states', 'list'],
    queryFn: () => API.states.list({ limit: 51 }),
  });

  // Mock state values - in production would come from API
  const stateValues = useMemo(() => {
    const states = statesData?.data || [];
    return states.reduce((acc, state) => {
      acc[state.id] = Math.random() * 100 + 50; // Random value for demo
      return acc;
    }, {} as Record<string, number>);
  }, [statesData]);

  const handleZoomIn = () => setZoom(z => Math.min(z * 1.2, 5));
  const handleZoomOut = () => setZoom(z => Math.max(z / 1.2, 0.5));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent, state: StateData) => {
    const value = stateValues[state.id] || 0;
    setTooltip({
      state,
      value,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  const getStateColor = (stateId: string) => {
    const value = stateValues[stateId];
    if (!value) return '#e5e7eb';
    const colors = COLOR_SCALES[selectedMetric];
    return getColorForValue(value, 50, 150, colors);
  };

  const colors = COLOR_SCALES[selectedMetric];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Geographic Map</h1>
        <p className="text-gray-600">Visualize state data across the United States</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">Metric:</span>
          <select
            value={selectedMetric}
            onChange={(e) => setSelectedMetric(e.target.value as keyof typeof COLOR_SCALES)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="cost_index">Cost of Living Index</option>
            <option value="median_income">Median Income</option>
            <option value="unemployment_rate">Unemployment Rate</option>
            <option value="quality_of_life">Quality of Life</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-500 ml-auto">
          <Info className="w-4 h-4" />
          <span>Hover over states for details</span>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative bg-white rounded-xl border border-gray-200 overflow-hidden" style={{ height: '500px' }}>
        <svg
          ref={svgRef}
          viewBox="0 0 600 400"
          className="w-full h-full"
          style={{
            transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
            transformOrigin: 'center',
          }}
        >
          {/* Background */}
          <rect width="600" height="400" fill="#f9fafb" />
          
          {/* State shapes - simplified for demo */}
          {statesData?.data?.map((state) => (
            <g key={state.id}>
              {/* Simplified state representation as circles */}
              <circle
                cx={100 + (state.id.charCodeAt(0) % 10) * 50}
                cy={100 + (state.id.charCodeAt(1) % 6) * 50}
                r="20"
                fill={getStateColor(state.id)}
                stroke="#fff"
                strokeWidth="2"
                className="cursor-pointer hover:stroke-gray-400 transition-colors"
                onMouseMove={(e) => handleMouseMove(e, state)}
                onMouseLeave={handleMouseLeave}
              />
              <text
                x={100 + (state.id.charCodeAt(0) % 10) * 50}
                y={100 + (state.id.charCodeAt(1) % 6) * 50}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-xs font-bold pointer-events-none"
                fill="#fff"
              >
                {state.id}
              </text>
            </g>
          ))}
        </svg>

        {/* Controls */}
        <MapControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onReset={handleReset}
        />

        {/* Legend */}
        <Legend
          title={selectedMetric.replace('_', ' ').toUpperCase()}
          min={50}
          max={150}
          colors={colors}
        />

        {/* Tooltip */}
        {tooltip && (
          <StateTooltip
            state={tooltip.state}
            value={tooltip.value}
            x={tooltip.x - (svgRef.current?.getBoundingClientRect().left || 0)}
            y={tooltip.y - (svgRef.current?.getBoundingClientRect().top || 0)}
          />
        )}
      </div>

      {/* Note */}
      <div className="bg-amber-50 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-medium text-amber-900">Demo Implementation</h4>
          <p className="text-sm text-amber-700">
            This is a simplified demonstration. Production implementation would use 
            proper GeoJSON data with accurate state boundaries and topological relationships.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MapView;
