/**
 * Gamma-19: Correlation Matrix Heatmap Component
 * 
 * A comprehensive correlation analysis tool for cost of living indicators.
 * Features:
 * - Pearson correlation heatmap with statistical significance
 * - Interactive scatter plot modal
 * - Correlation strength filtering
 * - Hierarchical clustering for reordering
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { mean, standardDeviation, sqrt } from 'simple-statistics';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface IndicatorData {
  id: string;
  name: string;
  category: 'housing' | 'insurance' | 'transportation' | 'healthcare' | 'income' | 'demographics' | 'risk';
  values: number[];
  unit: string;
}

interface CorrelationCell {
  row: string;
  col: string;
  correlation: number;
  pValue: number;
  significant: boolean;
  sampleSize: number;
}

interface ScatterPoint {
  x: number;
  y: number;
  label?: string;
}

interface CorrelationMatrixProps {
  data?: IndicatorData[];
  width?: number;
  height?: number;
  onCorrelationClick?: (indicator1: string, indicator2: string, correlation: number) => void;
}

// ============================================================================
// MOCK DATA - Cost of Living Indicators
// ============================================================================

export const mockIndicatorData: IndicatorData[] = [
  {
    id: 'housing_cost',
    name: 'Housing Cost Index',
    category: 'housing',
    unit: 'Index (100=US avg)',
    values: [185.2, 142.3, 98.5, 156.7, 201.4, 89.2, 134.8, 167.5, 112.3, 145.6, 178.9, 95.4, 128.7, 189.3, 156.2]
  },
  {
    id: 'median_wage',
    name: 'Median Wage',
    category: 'income',
    unit: '$/hour',
    values: [32.50, 28.75, 22.40, 29.80, 38.20, 19.50, 26.30, 31.40, 24.60, 27.90, 35.10, 21.30, 25.80, 36.70, 29.40]
  },
  {
    id: 'home_insurance',
    name: 'Home Insurance Premium',
    category: 'insurance',
    unit: '$/year',
    values: [2450, 1850, 1420, 3200, 2100, 1280, 1650, 2800, 1520, 1950, 2250, 1380, 1780, 2650, 2050]
  },
  {
    id: 'disaster_risk',
    name: 'Natural Disaster Risk Score',
    category: 'risk',
    unit: 'Score (0-100)',
    values: [78, 45, 62, 85, 55, 38, 52, 72, 48, 58, 68, 42, 50, 75, 60]
  },
  {
    id: 'transport_cost',
    name: 'Transportation Cost Index',
    category: 'transportation',
    unit: 'Index (100=US avg)',
    values: [125.3, 108.5, 95.2, 118.7, 132.4, 88.6, 102.3, 128.9, 96.4, 110.2, 135.6, 92.1, 105.8, 130.2, 115.7]
  },
  {
    id: 'pop_density',
    name: 'Population Density',
    category: 'demographics',
    unit: 'people/sq mi',
    values: [2850, 1250, 450, 3200, 1850, 280, 890, 2100, 520, 1100, 2400, 340, 780, 1950, 1450]
  },
  {
    id: 'healthcare_cost',
    name: 'Healthcare Cost Index',
    category: 'healthcare',
    unit: 'Index (100=US avg)',
    values: [118.5, 105.2, 92.8, 125.6, 132.3, 88.4, 98.7, 115.2, 94.5, 108.9, 128.4, 90.2, 102.6, 121.8, 112.5]
  },
  {
    id: 'elderly_pct',
    name: 'Elderly Population %',
    category: 'demographics',
    unit: '%',
    values: [16.2, 18.5, 21.3, 14.8, 15.6, 22.4, 19.7, 16.8, 20.5, 17.9, 15.2, 23.1, 18.3, 16.5, 17.2]
  },
  {
    id: 'col_index',
    name: 'Overall Cost of Living',
    category: 'income',
    unit: 'Index (100=US avg)',
    values: [142.5, 118.3, 89.7, 135.2, 158.6, 82.4, 108.5, 145.8, 95.3, 115.7, 152.3, 85.6, 105.2, 148.9, 128.4]
  },
  {
    id: 'median_income',
    name: 'Median Household Income',
    category: 'income',
    unit: '$1000s',
    values: [78.5, 65.2, 48.3, 72.8, 95.4, 42.6, 58.9, 82.3, 52.1, 62.5, 88.7, 45.8, 56.2, 85.6, 68.9]
  },
  {
    id: 'rent_cost',
    name: 'Average Rent',
    category: 'housing',
    unit: '$/month',
    values: [2850, 1950, 1250, 2450, 3200, 980, 1580, 2650, 1320, 1850, 2950, 1050, 1520, 2750, 2100]
  },
  {
    id: 'auto_insurance',
    name: 'Auto Insurance Premium',
    category: 'insurance',
    unit: '$/year',
    values: [1850, 1420, 1150, 2100, 1650, 980, 1250, 1950, 1080, 1380, 1750, 1020, 1320, 1880, 1580]
  },
  {
    id: 'commute_time',
    name: 'Average Commute Time',
    category: 'transportation',
    unit: 'minutes',
    values: [42.5, 32.8, 22.4, 38.6, 35.2, 18.5, 28.3, 40.2, 24.6, 30.5, 38.9, 20.2, 26.8, 39.5, 33.7]
  },
  {
    id: 'health_insurance',
    name: 'Health Insurance Cost',
    category: 'healthcare',
    unit: '$/month',
    values: [485, 420, 350, 520, 580, 295, 385, 465, 340, 405, 545, 310, 375, 495, 435]
  },
  {
    id: 'unemployment',
    name: 'Unemployment Rate',
    category: 'demographics',
    unit: '%',
    values: [4.2, 5.8, 6.5, 4.8, 3.9, 7.2, 5.5, 4.5, 6.8, 5.2, 4.1, 7.5, 5.9, 4.3, 5.1]
  }
];

// City labels for scatter plot
const cityLabels = [
  'San Francisco', 'Seattle', 'Austin', 'NYC', 'Boston',
  'Phoenix', 'Denver', 'LA', 'Nashville', 'Chicago',
  'DC', 'Indianapolis', 'Portland', 'San Diego', 'Miami'
];

// ============================================================================
// STATISTICAL FUNCTIONS
// ============================================================================

/**
 * Calculate Pearson correlation coefficient between two arrays
 */
function calculatePearsonCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n !== y.length || n === 0) return 0;
  
  const xMean = mean(x);
  const yMean = mean(y);
  
  let numerator = 0;
  let xDenom = 0;
  let yDenom = 0;
  
  for (let i = 0; i < n; i++) {
    const xDiff = x[i] - xMean;
    const yDiff = y[i] - yMean;
    numerator += xDiff * yDiff;
    xDenom += xDiff * xDiff;
    yDenom += yDiff * yDiff;
  }
  
  if (xDenom === 0 || yDenom === 0) return 0;
  
  return numerator / sqrt(xDenom * yDenom);
}

/**
 * Calculate p-value for correlation using t-distribution
 */
function calculatePValue(r: number, n: number): number {
  if (n <= 2 || Math.abs(r) >= 1) return 1;
  
  const t = r * sqrt((n - 2) / (1 - r * r));
  // Approximate p-value using t-distribution
  const df = n - 2;
  // Using a simplified approximation
  const pValue = 2 * (1 - tCDF(Math.abs(t), df));
  return Math.min(1, Math.max(0, pValue));
}

/**
 * Approximate cumulative distribution function for t-distribution
 */
function tCDF(t: number, df: number): number {
  const x = df / (df + t * t);
  const a = df / 2;
  const b = 0.5;
  return 1 - 0.5 * betaIncomplete(x, a, b);
}

/**
 * Incomplete beta function approximation
 */
function betaIncomplete(x: number, a: number, b: number): number {
  if (x < 0 || x > 1) return 0;
  if (x === 0 || x === 1) return x;
  
  // Simplified approximation
  const lbeta = Math.log(Math.pow(x, a) * Math.pow(1 - x, b) / beta(a, b));
  const sum = 1 + (a * b * x) / (a + 1) + 
              (a * (a + 1) * b * (b + 1) * x * x) / ((a + 1) * (a + 2) * 2) +
              (a * (a + 1) * (a + 2) * b * (b + 1) * (b + 2) * Math.pow(x, 3)) / 
              ((a + 1) * (a + 2) * (a + 3) * 6);
  
  return Math.exp(lbeta) * sum / a;
}

function beta(a: number, b: number): number {
  return Math.exp(logGamma(a) + logGamma(b) - logGamma(a + b));
}

function logGamma(z: number): number {
  // Lanczos approximation
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
  ];
  
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  
  z -= 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) {
    x += p[i] / (z + i);
  }
  
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/**
 * Hierarchical clustering for correlation matrix reordering
 */
function hierarchicalClustering(correlations: CorrelationCell[], indicators: string[]): string[] {
  const n = indicators.length;
  if (n <= 2) return indicators;
  
  // Create distance matrix (1 - |correlation|)
  const distMatrix: number[][] = Array(n).fill(0).map(() => Array(n).fill(1));
  
  for (const cell of correlations) {
    const i = indicators.indexOf(cell.row);
    const j = indicators.indexOf(cell.col);
    if (i >= 0 && j >= 0) {
      distMatrix[i][j] = 1 - Math.abs(cell.correlation);
      distMatrix[j][i] = 1 - Math.abs(cell.correlation);
    }
  }
  
  // Simple hierarchical clustering - nearest neighbor
  const clusters: number[][] = indicators.map((_, i) => [i]);
  const used = new Set<number>();
  const order: number[] = [];
  
  // Start with most correlated pair
  let minDist = Infinity;
  let startPair: [number, number] = [0, 1];
  
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (distMatrix[i][j] < minDist) {
        minDist = distMatrix[i][j];
        startPair = [i, j];
      }
    }
  }
  
  order.push(startPair[0], startPair[1]);
  used.add(startPair[0]);
  used.add(startPair[1]);
  
  // Add remaining items based on minimum distance to existing cluster
  while (order.length < n) {
    let bestIdx = -1;
    let bestDist = Infinity;
    
    for (let i = 0; i < n; i++) {
      if (used.has(i)) continue;
      
      let avgDist = 0;
      for (const j of order) {
        avgDist += distMatrix[i][j];
      }
      avgDist /= order.length;
      
      if (avgDist < bestDist) {
        bestDist = avgDist;
        bestIdx = i;
      }
    }
    
    if (bestIdx >= 0) {
      order.push(bestIdx);
      used.add(bestIdx);
    }
  }
  
  return order.map(i => indicators[i]);
}

// ============================================================================
// COMPONENT: CorrelationMatrix
// ============================================================================

const CorrelationMatrix: React.FC<CorrelationMatrixProps> = ({
  data = mockIndicatorData,
  width = 800,
  height = 700,
  onCorrelationClick
}) => {
  // State
  const [filteredIndicators, setFilteredIndicators] = useState<string[]>([]);
  const [correlationThreshold, setCorrelationThreshold] = useState<number>(0);
  const [hoveredCell, setHoveredCell] = useState<CorrelationCell | null>(null);
  const [selectedPair, setSelectedPair] = useState<{row: string, col: string} | null>(null);
  const [showScatterModal, setShowScatterModal] = useState(false);
  const [clusteredOrder, setClusteredOrder] = useState<string[]>([]);
  const [useClustering, setUseClustering] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Calculate correlations
  const correlations = useMemo(() => {
    const result: CorrelationCell[] = [];
    const indicatorIds = data.map(d => d.id);
    
    for (let i = 0; i < data.length; i++) {
      for (let j = i + 1; j < data.length; j++) {
        const corr = calculatePearsonCorrelation(data[i].values, data[j].values);
        const n = data[i].values.length;
        const pValue = calculatePValue(corr, n);
        
        result.push({
          row: data[i].id,
          col: data[j].id,
          correlation: corr,
          pValue,
          significant: pValue < 0.05,
          sampleSize: n
        });
        
        // Add symmetric entry
        result.push({
          row: data[j].id,
          col: data[i].id,
          correlation: corr,
          pValue,
          significant: pValue < 0.05,
          sampleSize: n
        });
      }
      
      // Add diagonal (self-correlation = 1)
      result.push({
        row: data[i].id,
        col: data[i].id,
        correlation: 1,
        pValue: 0,
        significant: true,
        sampleSize: data[i].values.length
      });
    }
    
    return result;
  }, [data]);

  // Initialize clustered order
  useEffect(() => {
    const indicatorIds = data.map(d => d.id);
    const clustered = hierarchicalClustering(correlations, indicatorIds);
    setClusteredOrder(clustered);
  }, [correlations, data]);

  // Get ordered indicators
  const orderedIndicators = useMemo(() => {
    let indicators = useClustering && clusteredOrder.length > 0 
      ? clusteredOrder 
      : data.map(d => d.id);
    
    // Apply category filter
    if (categoryFilter !== 'all') {
      const filtered = data.filter(d => d.category === categoryFilter).map(d => d.id);
      indicators = indicators.filter(id => filtered.includes(id));
    }
    
    return indicators;
  }, [data, clusteredOrder, useClustering, categoryFilter]);

  // Filter correlations based on threshold
  const visibleCorrelations = useMemo(() => {
    return correlations.filter(c => {
      const inSet = orderedIndicators.includes(c.row) && orderedIndicators.includes(c.col);
      const passesThreshold = Math.abs(c.correlation) >= correlationThreshold;
      return inSet && (c.row === c.col || passesThreshold);
    });
  }, [correlations, orderedIndicators, correlationThreshold]);

  // Get correlation for a specific pair
  const getCorrelation = useCallback((row: string, col: string): CorrelationCell | undefined => {
    return correlations.find(c => c.row === row && c.col === col);
  }, [correlations]);

  // Color scale
  const colorScale = useCallback((value: number): string => {
    if (value >= 0) {
      return d3.interpolateBlues(value);
    } else {
      return d3.interpolateReds(Math.abs(value));
    }
  }, []);

  // Get text color based on background
  const getTextColor = (value: number): string => {
    return Math.abs(value) > 0.5 ? 'white' : '#333';
  };

  // Handle cell click
  const handleCellClick = (cell: CorrelationCell) => {
    if (cell.row === cell.col) return;
    setSelectedPair({ row: cell.row, col: cell.col });
    setShowScatterModal(true);
    if (onCorrelationClick) {
      onCorrelationClick(cell.row, cell.col, cell.correlation);
    }
  };

  // Get scatter plot data
  const getScatterData = useCallback((): ScatterPoint[] => {
    if (!selectedPair) return [];
    
    const rowData = data.find(d => d.id === selectedPair.row);
    const colData = data.find(d => d.id === selectedPair.col);
    
    if (!rowData || !colData) return [];
    
    return rowData.values.map((x, i) => ({
      x,
      y: colData.values[i],
      label: cityLabels[i]
    }));
  }, [selectedPair, data]);

  // Get indicator info
  const getIndicatorInfo = (id: string) => data.find(d => d.id === id);

  // Calculate statistics for display
  const keyCorrelations = useMemo(() => {
    const keyPairs = [
      { pair: ['housing_cost', 'median_wage'], label: 'Housing vs Wages' },
      { pair: ['home_insurance', 'disaster_risk'], label: 'Insurance vs Disaster Risk' },
      { pair: ['transport_cost', 'pop_density'], label: 'Transport vs Density' },
      { pair: ['healthcare_cost', 'elderly_pct'], label: 'Healthcare vs Elderly' },
      { pair: ['col_index', 'median_income'], label: 'COL vs Income' }
    ];
    
    return keyPairs.map(({ pair, label }) => {
      const corr = correlations.find(c => c.row === pair[0] && c.col === pair[1]);
      return {
        label,
        correlation: corr?.correlation || 0,
        significant: corr?.significant || false,
        pValue: corr?.pValue || 1
      };
    });
  }, [correlations]);

  // Find strongest correlations
  const strongestCorrelations = useMemo(() => {
    const uniqueCorrs = correlations.filter(c => c.row < c.col);
    return uniqueCorrs
      .sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation))
      .slice(0, 5);
  }, [correlations]);

  // Dimensions
  const margin = { top: 80, right: 40, bottom: 100, left: 120 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const cellSize = Math.min(
    innerWidth / orderedIndicators.length,
    innerHeight / orderedIndicators.length
  );

  // Category colors
  const categoryColors: Record<string, string> = {
    housing: '#e74c3c',
    insurance: '#f39c12',
    transportation: '#27ae60',
    healthcare: '#9b59b6',
    income: '#3498db',
    demographics: '#1abc9c',
    risk: '#e67e22'
  };

  return (
    <div className="correlation-matrix-container" style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* Header & Controls */}
      <div style={{ 
        padding: '20px', 
        background: '#f8f9fa', 
        borderRadius: '8px 8px 0 0',
        border: '1px solid #dee2e6',
        borderBottom: 'none'
      }}>
        <h2 style={{ margin: '0 0 15px 0', color: '#2c3e50' }}>
          Cost of Living Correlation Matrix
        </h2>
        
        {/* Controls */}
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Correlation Threshold */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '5px' }}>
              Min |Correlation|: {correlationThreshold.toFixed(2)}
            </label>
            <input
              type="range"
              min="0"
              max="0.9"
              step="0.1"
              value={correlationThreshold}
              onChange={(e) => setCorrelationThreshold(parseFloat(e.target.value))}
              style={{ width: '150px' }}
            />
          </div>
          
          {/* Category Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#666', marginBottom: '5px' }}>
              Category Filter
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '5px 10px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="all">All Categories</option>
              <option value="housing">Housing</option>
              <option value="insurance">Insurance</option>
              <option value="transportation">Transportation</option>
              <option value="healthcare">Healthcare</option>
              <option value="income">Income</option>
              <option value="demographics">Demographics</option>
              <option value="risk">Risk</option>
            </select>
          </div>
          
          {/* Clustering Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              id="clustering"
              checked={useClustering}
              onChange={(e) => setUseClustering(e.target.checked)}
            />
            <label htmlFor="clustering" style={{ fontSize: '13px', cursor: 'pointer' }}>
              Hierarchical Clustering
            </label>
          </div>
          
          {/* Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            <span style={{ fontSize: '12px', color: '#666' }}>Legend:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div style={{ width: '20px', height: '20px', background: d3.interpolateReds(1), borderRadius: '3px' }}></div>
              <span style={{ fontSize: '11px' }}>-1</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div style={{ width: '20px', height: '20px', background: '#fff', border: '1px solid #ccc', borderRadius: '3px' }}></div>
              <span style={{ fontSize: '11px' }}>0</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div style={{ width: '20px', height: '20px', background: d3.interpolateBlues(1), borderRadius: '3px' }}></div>
              <span style={{ fontSize: '11px' }}>+1</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Heatmap */}
      <div style={{ 
        position: 'relative', 
        background: '#fff',
        border: '1px solid #dee2e6',
        borderRadius: '0 0 8px 8px',
        overflow: 'auto'
      }}>
        <svg width={width} height={height}>
          <g transform={`translate(${margin.left},${margin.top})`}>
            {/* Grid cells */}
            {orderedIndicators.map((rowId, rowIdx) => 
              orderedIndicators.map((colId, colIdx) => {
                const cell = getCorrelation(rowId, colId);
                if (!cell) return null;
                
                const x = colIdx * cellSize;
                const y = rowIdx * cellSize;
                const isDiagonal = rowId === colId;
                
                return (
                  <g key={`${rowId}-${colId}`}>
                    <rect
                      x={x}
                      y={y}
                      width={cellSize - 1}
                      height={cellSize - 1}
                      fill={isDiagonal ? '#f0f0f0' : colorScale(cell.correlation)}
                      stroke="#fff"
                      strokeWidth={0.5}
                      style={{ cursor: isDiagonal ? 'default' : 'pointer' }}
                      onMouseEnter={() => setHoveredCell(cell)}
                      onMouseLeave={() => setHoveredCell(null)}
                      onClick={() => handleCellClick(cell)}
                    />
                    {!isDiagonal && (
                      <text
                        x={x + cellSize / 2}
                        y={y + cellSize / 2}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={Math.max(8, cellSize / 4)}
                        fill={getTextColor(cell.correlation)}
                        style={{ pointerEvents: 'none' }}
                      >
                        {cell.correlation.toFixed(2)}
                        {cell.significant && (
                          <tspan fontSize={cellSize / 6} baselineShift="super">*</tspan>
                        )}
                      </text>
                    )}
                  </g>
                );
              })
            )}
            
            {/* Row labels */}
            {orderedIndicators.map((id, idx) => {
              const info = getIndicatorInfo(id);
              return (
                <text
                  key={`row-label-${id}`}
                  x={-10}
                  y={idx * cellSize + cellSize / 2}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize={11}
                  fill={categoryColors[info?.category || ''] || '#333'}
                  fontWeight={500}
                >
                  {info?.name || id}
                </text>
              );
            })}
            
            {/* Column labels */}
            {orderedIndicators.map((id, idx) => {
              const info = getIndicatorInfo(id);
              return (
                <text
                  key={`col-label-${id}`}
                  x={idx * cellSize + cellSize / 2}
                  y={-10}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fontSize={11}
                  fill={categoryColors[info?.category || ''] || '#333'}
                  fontWeight={500}
                  transform={`rotate(-45, ${idx * cellSize + cellSize / 2}, -10)`}
                >
                  {info?.name || id}
                </text>
              );
            })}
          </g>
        </svg>
        
        {/* Hover tooltip */}
        {hoveredCell && (
          <div style={{
            position: 'absolute',
            left: '20px',
            bottom: '20px',
            background: 'rgba(0,0,0,0.9)',
            color: '#fff',
            padding: '12px 16px',
            borderRadius: '6px',
            fontSize: '13px',
            maxWidth: '300px',
            zIndex: 100
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
              Correlation Details
            </div>
            <div style={{ marginBottom: '4px' }}>
              <span style={{ color: '#aaa' }}>Indicators:</span>
            </div>
            <div style={{ marginLeft: '8px', marginBottom: '8px' }}>
              {getIndicatorInfo(hoveredCell.row)?.name} ↔ {getIndicatorInfo(hoveredCell.col)?.name}
            </div>
            <div style={{ marginBottom: '4px' }}>
              <span style={{ color: '#aaa' }}>Pearson r:</span>{' '}
              <span style={{ 
                color: hoveredCell.correlation > 0 ? '#4ade80' : '#f87171',
                fontWeight: 'bold'
              }}>
                {hoveredCell.correlation.toFixed(4)}
              </span>
            </div>
            <div style={{ marginBottom: '4px' }}>
              <span style={{ color: '#aaa' }}>P-value:</span>{' '}
              {hoveredCell.pValue.toFixed(4)}
              {hoveredCell.significant && (
                <span style={{ color: '#4ade80', marginLeft: '8px' }}>✓ Significant</span>
              )}
            </div>
            <div>
              <span style={{ color: '#aaa' }}>Sample size:</span>{' '}
              {hoveredCell.sampleSize} cities
            </div>
          </div>
        )}
      </div>

      {/* Statistics Panel */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '20px',
        marginTop: '20px'
      }}>
        {/* Key Correlations */}
        <div style={{ 
          background: '#f8f9fa', 
          padding: '15px', 
          borderRadius: '8px',
          border: '1px solid #dee2e6'
        }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#2c3e50' }}>
            Key Correlations of Interest
          </h3>
          <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #ddd' }}>
                <th style={{ textAlign: 'left', padding: '6px' }}>Pair</th>
                <th style={{ textAlign: 'center', padding: '6px' }}>r</th>
                <th style={{ textAlign: 'center', padding: '6px' }}>Sig</th>
              </tr>
            </thead>
            <tbody>
              {keyCorrelations.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '6px' }}>{item.label}</td>
                  <td style={{ 
                    textAlign: 'center', 
                    padding: '6px',
                    color: item.correlation > 0 ? '#27ae60' : '#e74c3c',
                    fontWeight: 'bold'
                  }}>
                    {item.correlation.toFixed(3)}
                  </td>
                  <td style={{ textAlign: 'center', padding: '6px' }}>
                    {item.significant ? '✓' : '✗'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Strongest Correlations */}
        <div style={{ 
          background: '#f8f9fa', 
          padding: '15px', 
          borderRadius: '8px',
          border: '1px solid #dee2e6'
        }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#2c3e50' }}>
            Top 5 Strongest Correlations
          </h3>
          <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #ddd' }}>
                <th style={{ textAlign: 'left', padding: '6px' }}>Pair</th>
                <th style={{ textAlign: 'center', padding: '6px' }}>|r|</th>
              </tr>
            </thead>
            <tbody>
              {strongestCorrelations.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '6px' }}>
                    {getIndicatorInfo(item.row)?.name} ↔ {getIndicatorInfo(item.col)?.name}
                  </td>
                  <td style={{ 
                    textAlign: 'center', 
                    padding: '6px',
                    color: Math.abs(item.correlation) > 0.7 ? '#27ae60' : '#f39c12',
                    fontWeight: 'bold'
                  }}>
                    {Math.abs(item.correlation).toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scatter Plot Modal */}
      {showScatterModal && selectedPair && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={() => setShowScatterModal(false)}>
          <div 
            style={{
              background: '#fff',
              borderRadius: '12px',
              padding: '20px',
              maxWidth: '700px',
              width: '90%',
              maxHeight: '80vh',
              overflow: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0, color: '#2c3e50' }}>
                Scatter Plot: {getIndicatorInfo(selectedPair.row)?.name} vs {getIndicatorInfo(selectedPair.col)?.name}
              </h3>
              <button
                onClick={() => setShowScatterModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                ×
              </button>
            </div>
            
            <ScatterPlot 
              data={getScatterData()}
              xLabel={getIndicatorInfo(selectedPair.row)?.name || ''}
              yLabel={getIndicatorInfo(selectedPair.col)?.name || ''}
              xUnit={getIndicatorInfo(selectedPair.row)?.unit || ''}
              yUnit={getIndicatorInfo(selectedPair.col)?.unit || ''}
              width={600}
              height={400}
            />
            
            <div style={{ marginTop: '15px', fontSize: '13px', color: '#666' }}>
              <strong>Correlation:</strong>{' '}
              {(() => {
                const corr = getCorrelation(selectedPair.row, selectedPair.col);
                return corr ? `${corr.correlation.toFixed(4)} (p=${corr.pValue.toFixed(4)})` : 'N/A';
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COMPONENT: ScatterPlot
// ============================================================================

interface ScatterPlotProps {
  data: ScatterPoint[];
  xLabel: string;
  yLabel: string;
  xUnit: string;
  yUnit: string;
  width: number;
  height: number;
}

const ScatterPlot: React.FC<ScatterPlotProps> = ({
  data,
  xLabel,
  yLabel,
  xUnit,
  yUnit,
  width,
  height
}) => {
  const margin = { top: 20, right: 30, bottom: 60, left: 70 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // Scales
  const xExtent = d3.extent(data, d => d.x) as [number, number];
  const yExtent = d3.extent(data, d => d.y) as [number, number];
  
  const xPadding = (xExtent[1] - xExtent[0]) * 0.1;
  const yPadding = (yExtent[1] - yExtent[0]) * 0.1;
  
  const xScale = d3.scaleLinear()
    .domain([xExtent[0] - xPadding, xExtent[1] + xPadding])
    .range([0, innerWidth]);
  
  const yScale = d3.scaleLinear()
    .domain([yExtent[0] - yPadding, yExtent[1] + yPadding])
    .range([innerHeight, 0]);

  // Calculate regression line
  const regression = useMemo(() => {
    const n = data.length;
    const xMean = mean(data.map(d => d.x));
    const yMean = mean(data.map(d => d.y));
    
    let numerator = 0;
    let denominator = 0;
    
    for (const d of data) {
      numerator += (d.x - xMean) * (d.y - yMean);
      denominator += (d.x - xMean) ** 2;
    }
    
    const slope = denominator !== 0 ? numerator / denominator : 0;
    const intercept = yMean - slope * xMean;
    
    return { slope, intercept };
  }, [data]);

  const lineX1 = xExtent[0] - xPadding;
  const lineX2 = xExtent[1] + xPadding;
  const lineY1 = regression.slope * lineX1 + regression.intercept;
  const lineY2 = regression.slope * lineX2 + regression.intercept;

  return (
    <svg width={width} height={height}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {/* Grid lines */}
        <g opacity={0.2}>
          {xScale.ticks(5).map(tick => (
            <line
              key={`x-grid-${tick}`}
              x1={xScale(tick)}
              y1={0}
              x2={xScale(tick)}
              y2={innerHeight}
              stroke="#999"
              strokeDasharray="2,2"
            />
          ))}
          {yScale.ticks(5).map(tick => (
            <line
              key={`y-grid-${tick}`}
              x1={0}
              y1={yScale(tick)}
              x2={innerWidth}
              y2={yScale(tick)}
              stroke="#999"
              strokeDasharray="2,2"
            />
          ))}
        </g>
        
        {/* Axes */}
        <line x1={0} y1={innerHeight} x2={innerWidth} y2={innerHeight} stroke="#333" />
        <line x1={0} y1={0} x2={0} y2={innerHeight} stroke="#333" />
        
        {/* X axis ticks and labels */}
        {xScale.ticks(5).map(tick => (
          <g key={`x-tick-${tick}`} transform={`translate(${xScale(tick)},${innerHeight})`}>
            <line y2={6} stroke="#333" />
            <text y={18} textAnchor="middle" fontSize={11} fill="#666">
              {tick.toFixed(0)}
            </text>
          </g>
        ))}
        
        {/* Y axis ticks and labels */}
        {yScale.ticks(5).map(tick => (
          <g key={`y-tick-${tick}`} transform={`translate(0,${yScale(tick)})`}>
            <line x2={-6} stroke="#333" />
            <text x={-10} dy="0.32em" textAnchor="end" fontSize={11} fill="#666">
              {tick.toFixed(0)}
            </text>
          </g>
        ))}
        
        {/* Axis labels */}
        <text
          x={innerWidth / 2}
          y={innerHeight + 45}
          textAnchor="middle"
          fontSize={12}
          fill="#333"
          fontWeight={500}
        >
          {xLabel} ({xUnit})
        </text>
        <text
          transform={`rotate(-90)`}
          x={-innerHeight / 2}
          y={-50}
          textAnchor="middle"
          fontSize={12}
          fill="#333"
          fontWeight={500}
        >
          {yLabel} ({yUnit})
        </text>
        
        {/* Regression line */}
        <line
          x1={xScale(lineX1)}
          y1={yScale(lineY1)}
          x2={xScale(lineX2)}
          y2={yScale(lineY2)}
          stroke="#e74c3c"
          strokeWidth={2}
          strokeDasharray="5,5"
          opacity={0.7}
        />
        
        {/* Data points */}
        {data.map((d, i) => (
          <g key={i}>
            <circle
              cx={xScale(d.x)}
              cy={yScale(d.y)}
              r={6}
              fill="#3498db"
              stroke="#fff"
              strokeWidth={2}
              style={{ cursor: 'pointer' }}
            >
              <title>{d.label}</title>
            </circle>
          </g>
        ))}
        
        {/* Point labels on hover would go here */}
      </g>
    </svg>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = `
  .correlation-matrix-container {
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }
  
  .correlation-matrix-container rect:hover {
    stroke: #333;
    stroke-width: 2;
  }
  
  .correlation-matrix-container input[type="range"] {
    -webkit-appearance: none;
    height: 6px;
    border-radius: 3px;
    background: linear-gradient(to right, #fff, #2171b5);
    outline: none;
  }
  
  .correlation-matrix-container input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #2171b5;
    cursor: pointer;
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);
}

// ============================================================================
// EXPORTS
// ============================================================================

export default CorrelationMatrix;
export { calculatePearsonCorrelation, hierarchicalClustering };
export type { IndicatorData, CorrelationCell, ScatterPoint };
