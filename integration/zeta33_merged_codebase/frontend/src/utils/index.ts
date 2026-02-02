/**
 * Unified Utility Functions
 * Agent Zeta-33 Integration Layer
 * 
 * Shared utility functions consolidated from all Gamma components.
 */

import type { SortDirection } from '../types';

// ============================================================================
// FORMATTING UTILITIES
// ============================================================================

/**
 * Format a number as currency
 */
export function formatCurrency(value: number, options?: { compact?: boolean; decimals?: number }): string {
  const { compact = false, decimals = 0 } = options || {};
  
  if (compact) {
    if (value >= 1_000_000_000) {
      return `$${(value / 1_000_000_000).toFixed(decimals || 1)}B`;
    }
    if (value >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(decimals || 1)}M`;
    }
    if (value >= 1_000) {
      return `$${(value / 1_000).toFixed(decimals || 1)}K`;
    }
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Format a number with appropriate suffix
 */
export function formatNumber(value: number, type: 'currency' | 'percent' | 'number' = 'number'): string {
  if (type === 'currency') {
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value.toFixed(0)}`;
  }
  if (type === 'percent') {
    return `${value.toFixed(1)}%`;
  }
  return value.toLocaleString();
}

/**
 * Format population numbers
 */
export function formatPopulation(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return value.toString();
}

/**
 * Format a percentage change with sign
 */
export function formatPercentChange(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

// ============================================================================
// COLOR UTILITIES
// ============================================================================

/**
 * Get color for rank change (green = improvement, red = worsening)
 */
export function getRankChangeColor(change: number): string {
  if (change < -5) return '#22c55e'; // Big improvement
  if (change < 0) return '#84cc16';  // Improvement
  if (change === 0) return '#6b7280'; // No change
  if (change <= 5) return '#f59e0b';  // Worsening
  return '#ef4444';                   // Big worsening
}

/**
 * Get color for cost of living change
 */
export function getColChangeColor(change: number): string {
  if (change < -5) return '#22c55e';  // Big decrease (good)
  if (change < 0) return '#84cc16';   // Decrease
  if (change === 0) return '#6b7280'; // No change
  if (change <= 5) return '#f59e0b';  // Increase
  return '#ef4444';                   // Big increase (bad)
}

/**
 * Get color based on value in a range
 */
export function getColorForValue(value: number, min: number, max: number, colors: string[]): string {
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const index = Math.floor(normalized * (colors.length - 1));
  return colors[index];
}

/**
 * Generate a color scale for choropleth maps
 */
export function generateColorScale(steps: number = 5): string[] {
  const baseColors = ['#fef3c7', '#fcd34d', '#f59e0b', '#d97706', '#92400e'];
  return baseColors.slice(0, steps);
}

// ============================================================================
// ARRAY UTILITIES
// ============================================================================

/**
 * Shuffle array using Fisher-Yates algorithm
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Group array items by a key
 */
export function groupBy<T>(array: T[], keyExtractor: (item: T) => string): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const key = keyExtractor(item);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

/**
 * Sort array with null handling
 */
export function sortWithNulls<T>(
  array: T[],
  keyExtractor: (item: T) => number | null | undefined,
  direction: SortDirection = 'asc'
): T[] {
  return [...array].sort((a, b) => {
    const aVal = keyExtractor(a);
    const bVal = keyExtractor(b);
    
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    
    return direction === 'asc' ? aVal - bVal : bVal - aVal;
  });
}

// ============================================================================
// STATISTICAL UTILITIES
// ============================================================================

/**
 * Calculate Z-score for a value
 */
export function calculateZScore(value: number, mean: number, std: number): number {
  if (std === 0) return 0;
  return (value - mean) / std;
}

/**
 * Calculate percentile rank
 */
export function calculatePercentile(value: number, sortedValues: number[]): number {
  const count = sortedValues.filter(v => v < value).length;
  return Math.round((count / sortedValues.length) * 100);
}

/**
 * Calculate linear regression trend
 */
export function calculateTrend(data: { x: number; y: number }[]): {
  slope: number;
  intercept: number;
  r2: number;
} {
  const n = data.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 };
  
  const sumX = data.reduce((sum, d) => sum + d.x, 0);
  const sumY = data.reduce((sum, d) => sum + d.y, 0);
  const sumXY = data.reduce((sum, d) => sum + d.x * d.y, 0);
  const sumXX = data.reduce((sum, d) => sum + d.x * d.x, 0);
  const sumYY = data.reduce((sum, d) => sum + d.y * d.y, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  const ssTot = sumYY - (sumY * sumY) / n;
  const ssRes = sumYY - slope * sumXY - intercept * sumY;
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  
  return { slope, intercept, r2 };
}

/**
 * Detect outliers using Z-score method
 */
export function detectOutliers<T>(
  data: T[],
  valueExtractor: (item: T) => number,
  threshold: number = 2
): { item: T; zScore: number; isHigh: boolean }[] {
  const values = data.map(valueExtractor);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const stdDev = Math.sqrt(
    values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
  );

  return data
    .map((item) => {
      const value = valueExtractor(item);
      const zScore = (value - mean) / stdDev;
      return {
        item,
        zScore: Math.abs(zScore),
        isHigh: zScore > 0,
      };
    })
    .filter((result) => result.zScore > threshold);
}

// ============================================================================
// STRING UTILITIES
// ============================================================================

/**
 * Convert camelCase to Title Case
 */
export function camelToTitle(str: string): string {
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

/**
 * Generate a unique ID
 */
export function generateId(prefix: string = ''): string {
  return `${prefix}${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================================================
// DATE UTILITIES
// ============================================================================

/**
 * Format date to relative time (e.g., "2 days ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

/**
 * Format year range for display
 */
export function formatYearRange(start: number, end: number): string {
  if (start === end) return start.toString();
  return `${start}-${end}`;
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

/**
 * Validate state abbreviation
 */
export function isValidStateCode(code: string): boolean {
  const validCodes = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC'
  ];
  return validCodes.includes(code.toUpperCase());
}

/**
 * Safely parse a number, returning default if invalid
 */
export function safeParseNumber(value: unknown, defaultValue: number = 0): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
  }
  return defaultValue;
}

// ============================================================================
// CSS/STYLE UTILITIES
// ============================================================================

/**
 * Merge Tailwind classes with conditional logic
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Generate responsive grid classes
 */
export function getGridClasses(cols: { sm?: number; md?: number; lg?: number; xl?: number }): string {
  const classes: string[] = ['grid'];
  if (cols.sm) classes.push(`grid-cols-${cols.sm}`);
  if (cols.md) classes.push(`md:grid-cols-${cols.md}`);
  if (cols.lg) classes.push(`lg:grid-cols-${cols.lg}`);
  if (cols.xl) classes.push(`xl:grid-cols-${cols.xl}`);
  return classes.join(' ');
}
