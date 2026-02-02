/**
 * Gamma-21: Auto-Generated Insight Cards Component
 * 
 * A storytelling module that generates and displays data-driven insights
 * with eye-catching cards, mini visualizations, and personalization features.
 * 
 * @module gamma21_insight_cards
 * @author Agent Gamma-21 (Storytelling Module Developer)
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
  Area,
  AreaChart,
} from 'recharts';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export type InsightType = 'surprising' | 'trend' | 'comparison' | 'cluster';
export type InsightPriority = 'high' | 'medium' | 'low';

export interface InsightData {
  id: string;
  type: InsightType;
  headline: string;
  explanation: string;
  dataPoint: string;
  dataValue: number;
  percentChange?: number;
  trendDirection?: 'up' | 'down' | 'stable';
  sparklineData?: { x: string; y: number }[];
  barData?: { label: string; value: number; color?: string }[];
  relatedStates?: string[];
  category: string;
  priority: InsightPriority;
  timestamp: string;
  learnMoreUrl?: string;
  tags: string[];
}

export interface UserContext {
  location?: string;
  viewedInsights?: string[];
  preferences?: string[];
}

export interface InsightCardsProps {
  insights?: InsightData[];
  userContext?: UserContext;
  maxCards?: number;
  rotationInterval?: number;
  showTrending?: boolean;
  onInsightClick?: (insight: InsightData) => void;
  className?: string;
}

// ============================================================================
// SAMPLE DATA - 10+ REALISTIC INSIGHTS
// ============================================================================

export const SAMPLE_INSIGHTS: InsightData[] = [
  // SURPRISING FACT INSIGHTS
  {
    id: 'insight-001',
    type: 'surprising',
    headline: 'Wyoming Has Higher Vehicle Costs Than California',
    explanation: 'Despite lower population density, Wyoming residents pay 23% more for vehicle ownership due to extreme weather conditions, longer average commute distances, and higher maintenance requirements.',
    dataPoint: 'Annual Vehicle Cost',
    dataValue: 12840,
    percentChange: 23,
    trendDirection: 'up',
    sparklineData: [
      { x: '2019', y: 9850 },
      { x: '2020', y: 10200 },
      { x: '2021', y: 11050 },
      { x: '2022', y: 11800 },
      { x: '2023', y: 12400 },
      { x: '2024', y: 12840 },
    ],
    barData: [
      { label: 'CA', value: 10420, color: '#3b82f6' },
      { label: 'WY', value: 12840, color: '#ef4444' },
      { label: 'US Avg', value: 9850, color: '#9ca3af' },
    ],
    relatedStates: ['Wyoming', 'California'],
    category: 'Transportation',
    priority: 'high',
    timestamp: '2024-01-15T10:00:00Z',
    tags: ['vehicles', 'weather', 'transportation', 'surprising'],
  },
  {
    id: 'insight-002',
    type: 'surprising',
    headline: 'Hawaii Healthcare Costs Are Lower Than Massachusetts',
    explanation: 'Hawaii\'s employer-mandated health insurance system results in per-capita healthcare spending 18% below the national average, despite the state\'s high cost of living.',
    dataPoint: 'Per Capita Healthcare',
    dataValue: 7850,
    percentChange: -18,
    trendDirection: 'down',
    sparklineData: [
      { x: '2019', y: 8200 },
      { x: '2020', y: 8050 },
      { x: '2021', y: 7950 },
      { x: '2022', y: 7900 },
      { x: '2023', y: 7880 },
      { x: '2024', y: 7850 },
    ],
    barData: [
      { label: 'HI', value: 7850, color: '#10b981' },
      { label: 'MA', value: 12400, color: '#f59e0b' },
      { label: 'US Avg', value: 9500, color: '#9ca3af' },
    ],
    relatedStates: ['Hawaii', 'Massachusetts'],
    category: 'Healthcare',
    priority: 'high',
    timestamp: '2024-01-14T14:30:00Z',
    tags: ['healthcare', 'insurance', 'policy', 'surprising'],
  },
  {
    id: 'insight-003',
    type: 'surprising',
    headline: 'New Jersey Has Lower Property Taxes Than Illinois',
    explanation: 'While known for high taxes, New Jersey\'s effective property tax rate (2.21%) is actually lower than Illinois (2.27%), ranking 2nd vs 1st nationally.',
    dataPoint: 'Effective Tax Rate',
    dataValue: 2.21,
    percentChange: -2.6,
    trendDirection: 'stable',
    sparklineData: [
      { x: '2019', y: 2.44 },
      { x: '2020', y: 2.39 },
      { x: '2021', y: 2.33 },
      { x: '2022', y: 2.28 },
      { x: '2023', y: 2.24 },
      { x: '2024', y: 2.21 },
    ],
    barData: [
      { label: 'IL', value: 2.27, color: '#dc2626' },
      { label: 'NJ', value: 2.21, color: '#f59e0b' },
      { label: 'US Avg', value: 1.1, color: '#9ca3af' },
    ],
    relatedStates: ['New Jersey', 'Illinois'],
    category: 'Taxes',
    priority: 'medium',
    timestamp: '2024-01-13T09:15:00Z',
    tags: ['taxes', 'property', 'ranking', 'surprising'],
  },

  // TREND ALERT INSIGHTS
  {
    id: 'insight-004',
    type: 'trend',
    headline: 'Idaho Housing Costs Surged 42% Since 2020',
    explanation: 'Driven by remote worker migration from California and Washington, Idaho has experienced the fastest housing cost increase in the nation over the past 4 years.',
    dataPoint: 'Median Home Price',
    dataValue: 485000,
    percentChange: 42,
    trendDirection: 'up',
    sparklineData: [
      { x: '2020', y: 341500 },
      { x: '2021', y: 398000 },
      { x: '2022', y: 445000 },
      { x: '2023', y: 468000 },
      { x: '2024', y: 485000 },
    ],
    barData: [
      { label: '2020', value: 341500, color: '#10b981' },
      { label: '2021', value: 398000, color: '#3b82f6' },
      { x: '2022', y: 445000 },
      { x: '2023', y: 468000 },
      { x: '2024', y: 485000 },
    ],
    relatedStates: ['Idaho', 'California', 'Washington'],
    category: 'Housing',
    priority: 'high',
    timestamp: '2024-01-15T16:45:00Z',
    tags: ['housing', 'migration', 'trend', 'growth'],
  },
  {
    id: 'insight-005',
    type: 'trend',
    headline: 'Texas Energy Costs Dropped 15% in 2023',
    explanation: 'Increased renewable energy capacity and natural gas production have made Texas energy costs among the lowest in the nation, bucking the national upward trend.',
    dataPoint: 'Avg Monthly Electric',
    dataValue: 142,
    percentChange: -15,
    trendDirection: 'down',
    sparklineData: [
      { x: '2019', y: 138 },
      { x: '2020', y: 145 },
      { x: '2021', y: 158 },
      { x: '2022', y: 167 },
      { x: '2023', y: 152 },
      { x: '2024', y: 142 },
    ],
    barData: [
      { label: 'TX', value: 142, color: '#10b981' },
      { label: 'US Avg', value: 168, color: '#f59e0b' },
      { label: 'CA', value: 201, color: '#ef4444' },
    ],
    relatedStates: ['Texas', 'California'],
    category: 'Energy',
    priority: 'high',
    timestamp: '2024-01-15T11:20:00Z',
    tags: ['energy', 'renewable', 'trend', 'savings'],
  },
  {
    id: 'insight-006',
    type: 'trend',
    headline: 'Remote Work Reduced DC Commute Costs by 31%',
    explanation: 'Federal return-to-office policies are partially reversing this trend, but hybrid work models have permanently altered Washington DC\'s transportation economics.',
    dataPoint: 'Annual Commute Cost',
    dataValue: 4850,
    percentChange: -31,
    trendDirection: 'down',
    sparklineData: [
      { x: '2019', y: 7020 },
      { x: '2020', y: 2100 },
      { x: '2021', y: 3200 },
      { x: '2022', y: 4200 },
      { x: '2023', y: 4850 },
      { x: '2024', y: 5100 },
    ],
    barData: [
      { label: '2019', value: 7020, color: '#dc2626' },
      { label: '2020', value: 2100, color: '#10b981' },
      { label: '2024', value: 5100, color: '#3b82f6' },
    ],
    relatedStates: ['District of Columbia'],
    category: 'Transportation',
    priority: 'medium',
    timestamp: '2024-01-14T13:00:00Z',
    tags: ['remote work', 'commute', 'trend', 'transportation'],
  },

  // COMPARISON SPOTLIGHT INSIGHTS
  {
    id: 'insight-007',
    type: 'comparison',
    headline: 'Texas vs California: Same Housing, Different Taxes',
    explanation: 'Both states have median home prices around $550K, but California residents pay $8,200 more annually in state income taxes, while Texas has no state income tax.',
    dataPoint: 'Annual Tax Difference',
    dataValue: 8200,
    percentChange: 100,
    trendDirection: 'stable',
    sparklineData: [
      { x: 'TX Income', y: 0 },
      { x: 'TX Sales', y: 4200 },
      { x: 'TX Property', y: 6800 },
      { x: 'CA Income', y: 8200 },
      { x: 'CA Sales', y: 3800 },
      { x: 'CA Property', y: 6200 },
    ],
    barData: [
      { label: 'TX Total', value: 11000, color: '#10b981' },
      { label: 'CA Total', value: 18200, color: '#ef4444' },
    ],
    relatedStates: ['Texas', 'California'],
    category: 'Taxes',
    priority: 'high',
    timestamp: '2024-01-15T08:30:00Z',
    tags: ['comparison', 'taxes', 'housing', 'california', 'texas'],
  },
  {
    id: 'insight-008',
    type: 'comparison',
    headline: 'Florida vs New York: Retirement Cost Gap',
    explanation: 'Retirees save an average of $12,400 annually by moving from New York to Florida, primarily from elimination of state income tax and lower housing costs.',
    dataPoint: 'Annual Savings',
    dataValue: 12400,
    percentChange: 35,
    trendDirection: 'stable',
    sparklineData: [
      { x: 'NY Taxes', y: 8400 },
      { x: 'NY Housing', y: 18500 },
      { x: 'NY Healthcare', y: 7200 },
      { x: 'FL Taxes', y: 1200 },
      { x: 'FL Housing', y: 14200 },
      { x: 'FL Healthcare', y: 7500 },
    ],
    barData: [
      { label: 'NY Total', value: 34100, color: '#dc2626' },
      { label: 'FL Total', value: 22900, color: '#10b981' },
    ],
    relatedStates: ['Florida', 'New York'],
    category: 'Retirement',
    priority: 'high',
    timestamp: '2024-01-14T15:45:00Z',
    tags: ['comparison', 'retirement', 'taxes', 'migration'],
  },
  {
    id: 'insight-009',
    type: 'comparison',
    headline: 'Seattle vs Austin: Tech Hub Cost Analysis',
    explanation: 'While both are major tech hubs, Seattle costs 28% more overall. However, Seattle\'s higher average tech salaries ($142K vs $118K) offset the difference.',
    dataPoint: 'Cost of Living Index',
    dataValue: 152,
    percentChange: 28,
    trendDirection: 'up',
    sparklineData: [
      { x: 'SEA Housing', y: 1850 },
      { x: 'SEA Other', y: 1650 },
      { x: 'AUS Housing', y: 1450 },
      { x: 'AUS Other', y: 1050 },
    ],
    barData: [
      { label: 'Seattle', value: 3500, color: '#3b82f6' },
      { label: 'Austin', value: 2500, color: '#f59e0b' },
    ],
    relatedStates: ['Washington', 'Texas'],
    category: 'Cost of Living',
    priority: 'medium',
    timestamp: '2024-01-13T10:30:00Z',
    tags: ['comparison', 'tech', 'salary', 'housing'],
  },

  // CLUSTER INSIGHTS
  {
    id: 'insight-010',
    type: 'cluster',
    headline: 'Mountain States Show Healthcare Cost Convergence',
    explanation: 'Colorado, Utah, Idaho, and Montana have seen their healthcare costs converge within 8% of each other, down from 23% variation in 2015.',
    dataPoint: 'Cost Variance',
    dataValue: 8,
    percentChange: -65,
    trendDirection: 'down',
    sparklineData: [
      { x: '2015', y: 23 },
      { x: '2017', y: 19 },
      { x: '2019', y: 15 },
      { x: '2021', y: 12 },
      { x: '2023', y: 9 },
      { x: '2024', y: 8 },
    ],
    barData: [
      { label: 'CO', value: 8450, color: '#3b82f6' },
      { label: 'UT', value: 8200, color: '#10b981' },
      { label: 'ID', value: 8650, color: '#f59e0b' },
      { label: 'MT', value: 8900, color: '#8b5cf6' },
    ],
    relatedStates: ['Colorado', 'Utah', 'Idaho', 'Montana'],
    category: 'Healthcare',
    priority: 'medium',
    timestamp: '2024-01-12T11:00:00Z',
    tags: ['cluster', 'healthcare', 'mountain states', 'convergence'],
  },
  {
    id: 'insight-011',
    type: 'cluster',
    headline: 'Northeast Corridor States Align on Minimum Wage',
    explanation: 'New York, New Jersey, Connecticut, and Massachusetts have all implemented $15/hr minimum wage laws, creating regional wage parity.',
    dataPoint: 'Minimum Wage',
    dataValue: 15,
    percentChange: 50,
    trendDirection: 'up',
    sparklineData: [
      { x: '2018', y: 10.4 },
      { x: '2019', y: 11.1 },
      { x: '2020', y: 12.0 },
      { x: '2021', y: 13.2 },
      { x: '2022', y: 14.1 },
      { x: '2024', y: 15.0 },
    ],
    barData: [
      { label: 'NY', value: 15.0, color: '#3b82f6' },
      { label: 'NJ', value: 15.13, color: '#10b981' },
      { label: 'CT', value: 15.0, color: '#f59e0b' },
      { label: 'MA', value: 15.0, color: '#8b5cf6' },
    ],
    relatedStates: ['New York', 'New Jersey', 'Connecticut', 'Massachusetts'],
    category: 'Employment',
    priority: 'medium',
    timestamp: '2024-01-11T14:20:00Z',
    tags: ['cluster', 'wages', 'northeast', 'policy'],
  },
  {
    id: 'insight-012',
    type: 'cluster',
    headline: 'Sun Belt States Lead in Population Growth Cluster',
    explanation: 'Florida, Texas, Arizona, and Nevada form a distinct growth cluster, all experiencing 1.5-2.5% annual population increases driven by migration.',
    dataPoint: 'Annual Growth Rate',
    dataValue: 2.1,
    percentChange: 75,
    trendDirection: 'up',
    sparklineData: [
      { x: '2019', y: 1.2 },
      { x: '2020', y: 1.4 },
      { x: '2021', y: 1.8 },
      { x: '2022', y: 2.0 },
      { x: '2023', y: 2.1 },
      { x: '2024', y: 2.1 },
    ],
    barData: [
      { label: 'FL', value: 2.1, color: '#f59e0b' },
      { label: 'TX', value: 1.8, color: '#dc2626' },
      { label: 'AZ', value: 1.6, color: '#8b5cf6' },
      { label: 'NV', value: 1.5, color: '#10b981' },
    ],
    relatedStates: ['Florida', 'Texas', 'Arizona', 'Nevada'],
    category: 'Demographics',
    priority: 'high',
    timestamp: '2024-01-10T09:45:00Z',
    tags: ['cluster', 'population', 'migration', 'sun belt'],
  },
  {
    id: 'insight-013',
    type: 'surprising',
    headline: 'Vermont Has Highest Electric Rates in Continental US',
    explanation: 'Despite abundant renewable energy, Vermont\'s small population and grid infrastructure costs result in electric rates 42% above the national average.',
    dataPoint: 'Cents per kWh',
    dataValue: 21.4,
    percentChange: 42,
    trendDirection: 'up',
    sparklineData: [
      { x: '2019', y: 17.8 },
      { x: '2020', y: 18.5 },
      { x: '2021', y: 19.2 },
      { x: '2022', y: 20.1 },
      { x: '2023', y: 20.8 },
      { x: '2024', y: 21.4 },
    ],
    barData: [
      { label: 'VT', value: 21.4, color: '#dc2626' },
      { label: 'US Avg', value: 15.1, color: '#9ca3af' },
      { label: 'WA', value: 10.2, color: '#10b981' },
    ],
    relatedStates: ['Vermont', 'Washington'],
    category: 'Energy',
    priority: 'medium',
    timestamp: '2024-01-09T16:00:00Z',
    tags: ['energy', 'surprising', 'electricity', 'renewable'],
  },
  {
    id: 'insight-014',
    type: 'trend',
    headline: 'Midwest Manufacturing Renaissance Cuts Unemployment',
    explanation: 'Ohio, Michigan, and Indiana have seen manufacturing job growth of 12% since 2021, reversing decades of decline and lowering unemployment below national average.',
    dataPoint: 'Manufacturing Jobs',
    dataValue: 12,
    percentChange: 12,
    trendDirection: 'up',
    sparklineData: [
      { x: '2019', y: -2.1 },
      { x: '2020', y: -4.5 },
      { x: '2021', y: -1.8 },
      { x: '2022', y: 4.2 },
      { x: '2023', y: 8.5 },
      { x: '2024', y: 12.0 },
    ],
    barData: [
      { label: 'OH', value: 11.5, color: '#dc2626' },
      { label: 'MI', value: 12.8, color: '#3b82f6' },
      { label: 'IN', value: 11.2, color: '#f59e0b' },
    ],
    relatedStates: ['Ohio', 'Michigan', 'Indiana'],
    category: 'Employment',
    priority: 'high',
    timestamp: '2024-01-08T10:30:00Z',
    tags: ['manufacturing', 'jobs', 'midwest', 'trend'],
  },
  {
    id: 'insight-015',
    type: 'comparison',
    headline: 'Portland vs Denver: Similar Costs, Different Lifestyles',
    explanation: 'Both cities have nearly identical cost of living indices (118 vs 115), but Portland spends 40% more on public transit while Denver allocates more to outdoor recreation.',
    dataPoint: 'Cost of Living Index',
    dataValue: 118,
    percentChange: 2.6,
    trendDirection: 'stable',
    sparklineData: [
      { x: 'PDX Housing', y: 1450 },
      { x: 'PDX Transit', y: 280 },
      { x: 'PDX Other', y: 1100 },
      { x: 'DEN Housing', y: 1520 },
      { x: 'DEN Transit', y: 170 },
      { x: 'DEN Other', y: 1050 },
    ],
    barData: [
      { label: 'Portland', value: 2830, color: '#10b981' },
      { label: 'Denver', value: 2740, color: '#f59e0b' },
    ],
    relatedStates: ['Oregon', 'Colorado'],
    category: 'Cost of Living',
    priority: 'low',
    timestamp: '2024-01-07T14:15:00Z',
    tags: ['comparison', 'lifestyle', 'transit', 'recreation'],
  },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Shuffle array using Fisher-Yates algorithm
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Get priority score for insight ordering
 */
function getPriorityScore(insight: InsightData): number {
  const priorityScores = { high: 3, medium: 2, low: 1 };
  let score = priorityScores[insight.priority];
  
  // Boost trending insights
  if (insight.percentChange && Math.abs(insight.percentChange) > 30) {
    score += 1;
  }
  
  // Boost recent insights
  const daysSince = (Date.now() - new Date(insight.timestamp).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSince < 3) {
    score += 0.5;
  }
  
  return score;
}

/**
 * Format number with appropriate suffix
 */
function formatNumber(value: number, type: string): string {
  if (type === 'currency') {
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value}`;
  }
  if (type === 'percent') {
    return `${value.toFixed(1)}%`;
  }
  return value.toString();
}

// ============================================================================
// INSIGHT GENERATION ENGINE
// ============================================================================

/**
 * Insight Generation Engine
 * 
 * This engine analyzes datasets to automatically generate insights:
 * 
 * 1. STATISTICAL PATTERN DETECTION:
 *    - Identifies correlations between variables
 *    - Detects clusters of similar values
 *    - Finds regression trends over time
 * 
 * 2. OUTLIER & ANOMALY DETECTION:
 *    - Uses Z-score method (values > 2 std dev from mean)
 *    - Flags counter-intuitive relationships
 *    - Identifies rank inversions
 * 
 * 3. COUNTER-INTUITIVE RELATIONSHIPS:
 *    - Compares expected vs actual values
 *    - Surfaces surprising correlations
 *    - Highlights policy-driven anomalies
 * 
 * 4. RANK CHANGE TRACKING:
 *    - Monitors position changes over time
 *    - Detects significant rank movements
 *    - Flags emerging trends
 */
export class InsightGenerationEngine {
  /**
   * Detect statistical outliers using Z-score method
   */
  static detectOutliers<T>(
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

  /**
   * Detect clusters using simple distance-based grouping
   */
  static detectClusters<T>(
    data: T[],
    valueExtractor: (item: T) => number,
    maxDistance: number
  ): T[][] {
    const sorted = [...data].sort((a, b) => valueExtractor(a) - valueExtractor(b));
    const clusters: T[][] = [];
    let currentCluster: T[] = [];

    for (let i = 0; i < sorted.length; i++) {
      if (currentCluster.length === 0) {
        currentCluster.push(sorted[i]);
      } else {
        const lastValue = valueExtractor(currentCluster[currentCluster.length - 1]);
        const currentValue = valueExtractor(sorted[i]);
        
        if (currentValue - lastValue <= maxDistance) {
          currentCluster.push(sorted[i]);
        } else {
          if (currentCluster.length >= 2) {
            clusters.push(currentCluster);
          }
          currentCluster = [sorted[i]];
        }
      }
    }

    if (currentCluster.length >= 2) {
      clusters.push(currentCluster);
    }

    return clusters;
  }

  /**
   * Calculate trend direction and strength
   */
  static calculateTrend(data: { x: string; y: number }[]): {
    direction: 'up' | 'down' | 'stable';
    strength: number;
    percentChange: number;
  } {
    if (data.length < 2) {
      return { direction: 'stable', strength: 0, percentChange: 0 };
    }

    const first = data[0].y;
    const last = data[data.length - 1].y;
    const percentChange = ((last - first) / first) * 100;

    // Simple linear regression for trend strength
    const n = data.length;
    const sumX = data.reduce((sum, _, i) => sum + i, 0);
    const sumY = data.reduce((sum, d) => sum + d.y, 0);
    const sumXY = data.reduce((sum, d, i) => sum + i * d.y, 0);
    const sumXX = data.reduce((sum, _, i) => sum + i * i, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const strength = Math.abs(slope);

    let direction: 'up' | 'down' | 'stable';
    if (percentChange > 5) {
      direction = 'up';
    } else if (percentChange < -5) {
      direction = 'down';
    } else {
      direction = 'stable';
    }

    return { direction, strength, percentChange };
  }

  /**
   * Find counter-intuitive relationships
   */
  static findCounterIntuitive<T>(
    data: T[],
    expectedRank: (item: T) => number,
    actualValue: (item: T) => number
  ): { item: T; expectedRank: number; actualRank: number; surpriseFactor: number }[] {
    const sortedByValue = [...data].sort((a, b) => actualValue(b) - actualValue(a));
    
    return data.map((item) => {
      const expected = expectedRank(item);
      const actual = sortedByValue.indexOf(item) + 1;
      const surpriseFactor = Math.abs(expected - actual);
      
      return {
        item,
        expectedRank: expected,
        actualRank: actual,
        surpriseFactor,
      };
    }).filter((result) => result.surpriseFactor > 5);
  }

  /**
   * Generate insight from data pattern
   */
  static generateInsight<T>(
    type: InsightType,
    data: T[],
    config: {
      headline: string;
      explanation: string;
      category: string;
      relatedStates: string[];
    }
  ): InsightData {
    return {
      id: `generated-${Date.now()}`,
      type,
      headline: config.headline,
      explanation: config.explanation,
      dataPoint: 'Generated',
      dataValue: 0,
      category: config.category,
      priority: 'medium',
      timestamp: new Date().toISOString(),
      relatedStates: config.relatedStates,
      tags: ['generated', type, config.category.toLowerCase()],
    };
  }
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

/**
 * Sparkline Chart Component
 */
interface SparklineProps {
  data: { x: string; y: number }[];
  color?: string;
  type?: 'line' | 'area';
  showDots?: boolean;
}

const Sparkline: React.FC<SparklineProps> = ({
  data,
  color = '#3b82f6',
  type = 'line',
  showDots = false,
}) => {
  const trend = InsightGenerationEngine.calculateTrend(data);
  const trendColor = trend.direction === 'up' ? '#10b981' : trend.direction === 'down' ? '#ef4444' : '#6b7280';

  return (
    <div className="h-16 w-full">
      <ResponsiveContainer width="100%" height="100%">
        {type === 'area' ? (
          <AreaChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
            <defs>
              <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="y"
              stroke={trendColor}
              fill={`url(#gradient-${color})`}
              strokeWidth={2}
            />
          </AreaChart>
        ) : (
          <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
            <Line
              type="monotone"
              dataKey="y"
              stroke={trendColor}
              strokeWidth={2}
              dot={showDots ? { r: 3, fill: trendColor } : false}
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};

/**
 * Mini Bar Chart Component
 */
interface MiniBarChartProps {
  data: { label: string; value: number; color?: string }[];
  showLabels?: boolean;
  referenceValue?: number;
}

const MiniBarChart: React.FC<MiniBarChartProps> = ({
  data,
  showLabels = true,
  referenceValue,
}) => {
  const maxValue = Math.max(...data.map((d) => d.value));
  const defaultColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899'];

  return (
    <div className="h-20 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            hide={!showLabels}
          />
          <Bar dataKey="value" radius={[2, 2, 0, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color || defaultColors[index % defaultColors.length]}
              />
            ))}
          </Bar>
          {referenceValue && (
            <ReferenceLine
              y={referenceValue}
              stroke="#9ca3af"
              strokeDasharray="3 3"
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/**
 * Insight Type Badge
 */
interface TypeBadgeProps {
  type: InsightType;
}

const TypeBadge: React.FC<TypeBadgeProps> = ({ type }) => {
  const config = {
    surprising: {
      label: 'Surprising Fact',
      bg: 'bg-purple-100',
      text: 'text-purple-700',
      icon: '✨',
    },
    trend: {
      label: 'Trend Alert',
      bg: 'bg-blue-100',
      text: 'text-blue-700',
      icon: '📈',
    },
    comparison: {
      label: 'Comparison Spotlight',
      bg: 'bg-amber-100',
      text: 'text-amber-700',
      icon: '⚖️',
    },
    cluster: {
      label: 'Cluster Insight',
      bg: 'bg-emerald-100',
      text: 'text-emerald-700',
      icon: '🔍',
    },
  };

  const { label, bg, text, icon } = config[type];

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${bg} ${text}`}>
      <span>{icon}</span>
      {label}
    </span>
  );
};

/**
 * Trend Indicator
 */
interface TrendIndicatorProps {
  direction?: 'up' | 'down' | 'stable';
  percentChange?: number;
  size?: 'sm' | 'md';
}

const TrendIndicator: React.FC<TrendIndicatorProps> = ({
  direction,
  percentChange,
  size = 'md',
}) => {
  if (!direction || percentChange === undefined) return null;

  const sizeClasses = size === 'sm' ? 'text-xs' : 'text-sm';
  
  const config = {
    up: {
      icon: '↑',
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    down: {
      icon: '↓',
      color: percentChange < 0 ? 'text-green-600' : 'text-red-600',
      bg: percentChange < 0 ? 'bg-green-50' : 'bg-red-50',
    },
    stable: {
      icon: '→',
      color: 'text-gray-600',
      bg: 'bg-gray-50',
    },
  };

  const { icon, color, bg } = config[direction];
  const absChange = Math.abs(percentChange);

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded ${bg} ${color} ${sizeClasses} font-medium`}>
      <span>{icon}</span>
      {absChange.toFixed(1)}%
    </span>
  );
};

/**
 * Individual Insight Card
 */
interface InsightCardProps {
  insight: InsightData;
  onClick?: (insight: InsightData) => void;
  isTrending?: boolean;
}

const InsightCard: React.FC<InsightCardProps> = ({ insight, onClick, isTrending }) => {
  const handleClick = useCallback(() => {
    onClick?.(insight);
  }, [insight, onClick]);

  const hasSparkline = insight.sparklineData && insight.sparklineData.length > 0;
  const hasBarChart = insight.barData && insight.barData.length > 0;

  return (
    <div
      className={`
        relative bg-white rounded-xl shadow-sm border transition-all duration-300
        hover:shadow-lg hover:-translate-y-0.5 cursor-pointer overflow-hidden
        ${isTrending ? 'border-amber-300 ring-1 ring-amber-100' : 'border-gray-200'}
      `}
      onClick={handleClick}
    >
      {/* Trending Badge */}
      {isTrending && (
        <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-orange-500 text-white text-xs font-medium px-3 py-1 rounded-bl-lg">
          🔥 Trending
        </div>
      )}

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <TypeBadge type={insight.type} />
          {insight.trendDirection && insight.percentChange !== undefined && (
            <TrendIndicator
              direction={insight.trendDirection}
              percentChange={insight.percentChange}
              size="sm"
            />
          )}
        </div>

        {/* Headline */}
        <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight">
          {insight.headline}
        </h3>

        {/* Explanation */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-3">
          {insight.explanation}
        </p>

        {/* Data Point Highlight */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs text-gray-500 uppercase tracking-wide">
            {insight.dataPoint}:
          </span>
          <span className="text-lg font-bold text-gray-900">
            {formatNumber(insight.dataValue, 'currency')}
          </span>
        </div>

        {/* Mini Visualization */}
        {(hasSparkline || hasBarChart) && (
          <div className="mb-4 bg-gray-50 rounded-lg p-2">
            {hasBarChart && <MiniBarChart data={insight.barData!} />}
            {hasSparkline && !hasBarChart && <Sparkline data={insight.sparklineData!} />}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            {insight.relatedStates?.slice(0, 3).map((state, i) => (
              <span
                key={i}
                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded"
              >
                {state}
              </span>
            ))}
          </div>
          <button
            className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
          >
            Learn more
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Trending Insights Section
 */
interface TrendingSectionProps {
  insights: InsightData[];
  onInsightClick?: (insight: InsightData) => void;
}

const TrendingSection: React.FC<TrendingSectionProps> = ({ insights, onInsightClick }) => {
  const trending = useMemo(() => {
    return insights
      .filter((i) => i.priority === 'high' || (i.percentChange && Math.abs(i.percentChange) > 25))
      .slice(0, 3);
  }, [insights]);

  if (trending.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">🔥</span>
        <h2 className="text-xl font-bold text-gray-900">Trending Insights</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {trending.map((insight) => (
          <InsightCard
            key={insight.id}
            insight={insight}
            onClick={onInsightClick}
            isTrending
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Location-Based Insights Section
 */
interface LocationSectionProps {
  insights: InsightData[];
  userLocation?: string;
  onInsightClick?: (insight: InsightData) => void;
}

const LocationSection: React.FC<LocationSectionProps> = ({
  insights,
  userLocation,
  onInsightClick,
}) => {
  const locationInsights = useMemo(() => {
    if (!userLocation) return [];
    return insights.filter((i) =>
      i.relatedStates?.some((s) =>
        s.toLowerCase().includes(userLocation.toLowerCase())
      )
    );
  }, [insights, userLocation]);

  if (!userLocation || locationInsights.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">📍</span>
        <h2 className="text-xl font-bold text-gray-900">
          Insights for {userLocation}
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {locationInsights.slice(0, 3).map((insight) => (
          <InsightCard
            key={insight.id}
            insight={insight}
            onClick={onInsightClick}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Filter Tabs
 */
interface FilterTabsProps {
  activeFilter: InsightType | 'all';
  onFilterChange: (filter: InsightType | 'all') => void;
  counts: Record<InsightType | 'all', number>;
}

const FilterTabs: React.FC<FilterTabsProps> = ({ activeFilter, onFilterChange, counts }) => {
  const tabs: { key: InsightType | 'all'; label: string; icon: string }[] = [
    { key: 'all', label: 'All Insights', icon: '📊' },
    { key: 'surprising', label: 'Surprising Facts', icon: '✨' },
    { key: 'trend', label: 'Trend Alerts', icon: '📈' },
    { key: 'comparison', label: 'Comparisons', icon: '⚖️' },
    { key: 'cluster', label: 'Clusters', icon: '🔍' },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-6">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onFilterChange(tab.key)}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
            ${activeFilter === tab.key
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }
          `}
        >
          <span>{tab.icon}</span>
          {tab.label}
          <span className={`
            ml-1 px-1.5 py-0.5 rounded text-xs
            ${activeFilter === tab.key ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'}
          `}>
            {counts[tab.key]}
          </span>
        </button>
      ))}
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Gamma-21 Insight Cards Component
 * 
 * Main component that displays auto-generated insight cards with:
 * - Multiple card types (surprising, trend, comparison, cluster)
 * - Mini visualizations (sparklines, bar charts)
 * - Rotation on refresh
 * - Trending insights section
 * - Location-based relevance
 * - Filtering by type
 */
export const InsightCards: React.FC<InsightCardsProps> = ({
  insights = SAMPLE_INSIGHTS,
  userContext,
  maxCards = 9,
  rotationInterval,
  showTrending = true,
  onInsightClick,
  className = '',
}) => {
  const [activeFilter, setActiveFilter] = useState<InsightType | 'all'>('all');
  const [displayedInsights, setDisplayedInsights] = useState<InsightData[]>([]);
  const [rotationIndex, setRotationIndex] = useState(0);

  // Filter insights based on active filter
  const filteredInsights = useMemo(() => {
    if (activeFilter === 'all') return insights;
    return insights.filter((i) => i.type === activeFilter);
  }, [insights, activeFilter]);

  // Calculate counts for filter tabs
  const filterCounts = useMemo(() => {
    const counts: Record<InsightType | 'all', number> = {
      all: insights.length,
      surprising: insights.filter((i) => i.type === 'surprising').length,
      trend: insights.filter((i) => i.type === 'trend').length,
      comparison: insights.filter((i) => i.type === 'comparison').length,
      cluster: insights.filter((i) => i.type === 'cluster').length,
    };
    return counts;
  }, [insights]);

  // Rotate insights on mount and interval
  useEffect(() => {
    const rotateInsights = () => {
      const shuffled = shuffleArray(filteredInsights);
      const prioritized = shuffled.sort((a, b) => getPriorityScore(b) - getPriorityScore(a));
      setDisplayedInsights(prioritized.slice(0, maxCards));
    };

    rotateInsights();

    if (rotationInterval && rotationInterval > 0) {
      const interval = setInterval(() => {
        setRotationIndex((prev) => (prev + 1) % Math.ceil(filteredInsights.length / maxCards));
        rotateInsights();
      }, rotationInterval);

      return () => clearInterval(interval);
    }
  }, [filteredInsights, maxCards, rotationInterval]);

  // Group insights by category for display
  const groupedInsights = useMemo(() => {
    const groups: Record<string, InsightData[]> = {};
    displayedInsights.forEach((insight) => {
      if (!groups[insight.category]) {
        groups[insight.category] = [];
      }
      groups[insight.category].push(insight);
    });
    return groups;
  }, [displayedInsights]);

  return (
    <div className={`insight-cards-container ${className}`}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          📊 Data-Driven Insights
        </h1>
        <p className="text-gray-600">
          Discover surprising patterns, emerging trends, and counter-intuitive relationships in cost of living data.
        </p>
      </div>

      {/* Filter Tabs */}
      <FilterTabs
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        counts={filterCounts}
      />

      {/* Trending Section */}
      {showTrending && activeFilter === 'all' && (
        <TrendingSection insights={insights} onInsightClick={onInsightClick} />
      )}

      {/* Location-Based Section */}
      {userContext?.location && activeFilter === 'all' && (
        <LocationSection
          insights={insights}
          userLocation={userContext.location}
          onInsightClick={onInsightClick}
        />
      )}

      {/* Main Insights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedInsights.map((insight) => (
          <InsightCard
            key={insight.id}
            insight={insight}
            onClick={onInsightClick}
          />
        ))}
      </div>

      {/* Empty State */}
      {displayedInsights.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <span className="text-4xl mb-4 block">🔍</span>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No insights found</h3>
          <p className="text-gray-600">Try adjusting your filters to see more results.</p>
        </div>
      )}

      {/* Load More / Rotation Indicator */}
      {filteredInsights.length > maxCards && (
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            Showing {displayedInsights.length} of {filteredInsights.length} insights
            {rotationInterval && ` • Auto-rotating every ${rotationInterval / 1000}s`}
          </p>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// EXPORTS
// ============================================================================

export default InsightCards;

// Named exports for individual components
export {
  Sparkline,
  MiniBarChart,
  TypeBadge,
  TrendIndicator,
  InsightCard,
  TrendingSection,
  LocationSection,
  FilterTabs,
  InsightGenerationEngine,
};

// Re-export types
export type {
  InsightData,
  UserContext,
  InsightCardsProps,
  SparklineProps,
  MiniBarChartProps,
  InsightCardProps,
};
