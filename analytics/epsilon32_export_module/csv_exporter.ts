/**
 * CSV Exporter Module - Epsilon-32 Export System
 * Handles CSV data exports with PapaParse integration
 */

import Papa from 'papaparse';

// Type definitions
export interface StateData {
  stateCode: string;
  stateName: string;
  rank: number;
  score: number;
  indicators: Record<string, number | string>;
  trend?: 'up' | 'down' | 'stable';
  change?: number;
  region?: string;
  population?: number;
}

export interface TimeSeriesData {
  stateCode: string;
  stateName: string;
  year: number;
  month?: number;
  quarter?: number;
  indicators: Record<string, number>;
}

export interface IndicatorConfig {
  key: string;
  label: string;
  unit?: string;
  category?: string;
  description?: string;
}

export interface ExportOptions {
  includeMetadata?: boolean;
  includeHeaders?: boolean;
  delimiter?: string;
  encoding?: string;
  bom?: boolean;
}

export interface FilterOptions {
  states?: string[];
  indicators?: string[];
  regions?: string[];
  minRank?: number;
  maxRank?: number;
  minScore?: number;
  maxScore?: number;
}

/**
 * Default export options
 */
const DEFAULT_OPTIONS: ExportOptions = {
  includeMetadata: true,
  includeHeaders: true,
  delimiter: ',',
  encoding: 'utf-8',
  bom: true
};

/**
 * Generate metadata rows for CSV
 */
function generateMetadata(
  title: string,
  description: string,
  generatedAt: string
): Record<string, string>[] {
  return [
    { field: 'Title', value: title },
    { field: 'Description', value: description },
    { field: 'Generated At', value: generatedAt },
    { field: 'Source', value: 'State Analytics Dashboard' },
    { field: 'Version', value: '1.0.0' }
  ];
}

/**
 * Export full dataset to CSV
 */
export function exportFullDataset(
  states: StateData[],
  indicators: IndicatorConfig[],
  options: ExportOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Build headers
  const headers = [
    'Rank',
    'State Code',
    'State Name',
    'Region',
    'Overall Score',
    'Trend',
    'Change',
    'Population',
    ...indicators.map(ind => ind.label)
  ];
  
  // Build data rows
  const data = states.map(state => {
    const row: Record<string, string | number> = {
      'Rank': state.rank,
      'State Code': state.stateCode,
      'State Name': state.stateName,
      'Region': state.region || '',
      'Overall Score': state.score.toFixed(2),
      'Trend': state.trend || '',
      'Change': state.change !== undefined ? state.change : '',
      'Population': state.population || ''
    };
    
    indicators.forEach(ind => {
      row[ind.label] = state.indicators[ind.key] ?? '';
    });
    
    return row;
  });
  
  // Add metadata if requested
  let output = '';
  if (opts.includeMetadata) {
    const metadata = generateMetadata(
      'Full State Rankings Dataset',
      'Complete dataset of all 50 states with all indicators',
      new Date().toISOString()
    );
    output += Papa.unparse(metadata, {
      delimiter: opts.delimiter,
      header: false
    }) + '\n\n';
  }
  
  // Add main data
  output += Papa.unparse(data, {
    delimiter: opts.delimiter,
    header: opts.includeHeaders,
    columns: headers
  });
  
  return opts.bom ? '\ufeff' + output : output;
}

/**
 * Export filtered dataset to CSV
 */
export function exportFilteredDataset(
  states: StateData[],
  indicators: IndicatorConfig[],
  filters: FilterOptions,
  options: ExportOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Apply filters
  let filteredStates = [...states];
  
  if (filters.states && filters.states.length > 0) {
    filteredStates = filteredStates.filter(s => 
      filters.states!.includes(s.stateCode) || filters.states!.includes(s.stateName)
    );
  }
  
  if (filters.regions && filters.regions.length > 0) {
    filteredStates = filteredStates.filter(s => 
      filters.regions!.includes(s.region || '')
    );
  }
  
  if (filters.minRank !== undefined) {
    filteredStates = filteredStates.filter(s => s.rank >= filters.minRank!);
  }
  
  if (filters.maxRank !== undefined) {
    filteredStates = filteredStates.filter(s => s.rank <= filters.maxRank!);
  }
  
  if (filters.minScore !== undefined) {
    filteredStates = filteredStates.filter(s => s.score >= filters.minScore!);
  }
  
  if (filters.maxScore !== undefined) {
    filteredStates = filteredStates.filter(s => s.score <= filters.maxScore!);
  }
  
  // Filter indicators
  let filteredIndicators = [...indicators];
  if (filters.indicators && filters.indicators.length > 0) {
    filteredIndicators = filteredIndicators.filter(ind => 
      filters.indicators!.includes(ind.key) || filters.indicators!.includes(ind.label)
    );
  }
  
  // Build headers
  const headers = [
    'Rank',
    'State Code',
    'State Name',
    'Overall Score',
    ...filteredIndicators.map(ind => ind.label)
  ];
  
  // Build data rows
  const data = filteredStates.map(state => {
    const row: Record<string, string | number> = {
      'Rank': state.rank,
      'State Code': state.stateCode,
      'State Name': state.stateName,
      'Overall Score': state.score.toFixed(2)
    };
    
    filteredIndicators.forEach(ind => {
      row[ind.label] = state.indicators[ind.key] ?? '';
    });
    
    return row;
  });
  
  // Add metadata
  let output = '';
  if (opts.includeMetadata) {
    const filterDesc = Object.entries(filters)
      .filter(([_, v]) => v !== undefined && (Array.isArray(v) ? v.length > 0 : true))
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
      .join('; ');
    
    const metadata = generateMetadata(
      'Filtered State Rankings Dataset',
      `Filtered dataset. Filters: ${filterDesc || 'None'}`,
      new Date().toISOString()
    );
    output += Papa.unparse(metadata, {
      delimiter: opts.delimiter,
      header: false
    }) + '\n\n';
  }
  
  // Add main data
  output += Papa.unparse(data, {
    delimiter: opts.delimiter,
    header: opts.includeHeaders,
    columns: headers
  });
  
  return opts.bom ? '\ufeff' + output : output;
}

/**
 * Export time-series data to CSV
 */
export function exportTimeSeriesData(
  timeSeriesData: TimeSeriesData[],
  indicators: IndicatorConfig[],
  options: ExportOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Build headers
  const headers = [
    'State Code',
    'State Name',
    'Year',
    'Quarter',
    'Month',
    ...indicators.map(ind => ind.label)
  ];
  
  // Build data rows
  const data = timeSeriesData.map(record => {
    const row: Record<string, string | number> = {
      'State Code': record.stateCode,
      'State Name': record.stateName,
      'Year': record.year,
      'Quarter': record.quarter || '',
      'Month': record.month || ''
    };
    
    indicators.forEach(ind => {
      row[ind.label] = record.indicators[ind.key] ?? '';
    });
    
    return row;
  });
  
  // Add metadata
  let output = '';
  if (opts.includeMetadata) {
    const years = [...new Set(timeSeriesData.map(d => d.year))].sort();
    const metadata = generateMetadata(
      'Time-Series State Data',
      `Historical data from ${years[0]} to ${years[years.length - 1]}`,
      new Date().toISOString()
    );
    output += Papa.unparse(metadata, {
      delimiter: opts.delimiter,
      header: false
    }) + '\n\n';
  }
  
  // Add main data
  output += Papa.unparse(data, {
    delimiter: opts.delimiter,
    header: opts.includeHeaders,
    columns: headers
  });
  
  return opts.bom ? '\ufeff' + output : output;
}

/**
 * Export normalized data (z-scores, percentiles)
 */
export function exportNormalizedData(
  states: StateData[],
  indicators: IndicatorConfig[],
  normalizationType: 'zscore' | 'percentile' | 'minmax' = 'zscore',
  options: ExportOptions = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  // Calculate normalization
  const normalizedData = states.map(state => {
    const row: Record<string, string | number> = {
      'Rank': state.rank,
      'State Code': state.stateCode,
      'State Name': state.stateName
    };
    
    indicators.forEach(ind => {
      const value = state.indicators[ind.key] as number;
      const allValues = states.map(s => s.indicators[ind.key] as number).filter(v => !isNaN(v));
      
      let normalizedValue: number;
      
      switch (normalizationType) {
        case 'zscore':
          const mean = allValues.reduce((a, b) => a + b, 0) / allValues.length;
          const std = Math.sqrt(allValues.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / allValues.length);
          normalizedValue = std > 0 ? (value - mean) / std : 0;
          break;
          
        case 'percentile':
          const sorted = [...allValues].sort((a, b) => a - b);
          const index = sorted.indexOf(value);
          normalizedValue = (index / sorted.length) * 100;
          break;
          
        case 'minmax':
          const min = Math.min(...allValues);
          const max = Math.max(...allValues);
          normalizedValue = max > min ? (value - min) / (max - min) : 0;
          break;
          
        default:
          normalizedValue = value;
      }
      
      row[`${ind.label} (${normalizationType})`] = normalizedValue.toFixed(4);
    });
    
    return row;
  });
  
  // Add metadata
  let output = '';
  if (opts.includeMetadata) {
    const metadata = generateMetadata(
      `Normalized State Data (${normalizationType})`,
      `Data normalized using ${normalizationType} method`,
      new Date().toISOString()
    );
    output += Papa.unparse(metadata, {
      delimiter: opts.delimiter,
      header: false
    }) + '\n\n';
  }
  
  // Add main data
  output += Papa.unparse(normalizedData, {
    delimiter: opts.delimiter,
    header: opts.includeHeaders
  });
  
  return opts.bom ? '\ufeff' + output : output;
}

/**
 * Export indicator definitions/metadata
 */
export function exportIndicatorMetadata(indicators: IndicatorConfig[]): string {
  const data = indicators.map(ind => ({
    'Indicator Key': ind.key,
    'Label': ind.label,
    'Unit': ind.unit || '',
    'Category': ind.category || '',
    'Description': ind.description || ''
  }));
  
  return Papa.unparse(data, {
    header: true
  });
}

/**
 * Download CSV content as file
 */
export function downloadCSV(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Parse CSV file to data
 */
export function parseCSV(file: File): Promise<Papa.ParseResult<Record<string, string>>> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results),
      error: (error) => reject(error)
    });
  });
}

/**
 * Generate CSV preview (first N rows)
 */
export function generateCSVPreview(
  csvContent: string,
  maxRows: number = 5
): string {
  const lines = csvContent.split('\n');
  const previewLines = lines.slice(0, maxRows + 1); // +1 for header
  return previewLines.join('\n');
}

/**
 * Get export statistics
 */
export function getExportStats(
  states: StateData[],
  filters?: FilterOptions
): {
  totalStates: number;
  totalIndicators: number;
  dateRange: { start: string; end: string } | null;
  fileSizeEstimate: string;
} {
  const filteredCount = filters 
    ? exportFilteredDataset(states, [], filters).length 
    : exportFullDataset(states, []).length;
  
  return {
    totalStates: states.length,
    totalIndicators: Object.keys(states[0]?.indicators || {}).length,
    dateRange: null, // Would be populated from actual data
    fileSizeEstimate: `${(filteredCount / 1024).toFixed(2)} KB`
  };
}

export default {
  exportFullDataset,
  exportFilteredDataset,
  exportTimeSeriesData,
  exportNormalizedData,
  exportIndicatorMetadata,
  downloadCSV,
  parseCSV,
  generateCSVPreview,
  getExportStats
};
