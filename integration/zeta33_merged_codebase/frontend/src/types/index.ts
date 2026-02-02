/**
 * Unified Type Definitions
 * Agent Zeta-33 Integration Layer
 * 
 * This file contains all shared TypeScript types used across the frontend.
 * Consolidated from Gamma-16 through Gamma-22 components.
 */

// ============================================================================
// CORE STATE TYPES
// ============================================================================

export interface StateData {
  id: string;
  name: string;
  abbreviation: string;
  region: Region;
  division?: string;
  population: number;
  populationDensity?: number;
  medianAge?: number;
  fipsCode?: string;
}

export type Region = 'northeast' | 'southeast' | 'midwest' | 'southwest' | 'west' | 'pacific' | 'mountain';

export type PoliticalLeaning = 'strong_democrat' | 'lean_democrat' | 'swing' | 'lean_republican' | 'strong_republican';

export interface StateDetail extends StateData {
  costIndex: number;
  costRank: number;
  medianIncome: number;
  incomeRank: number;
  unemploymentRate: number;
  qualityOfLifeScore: number;
  politicalLeaning: PoliticalLeaning;
  clusterId?: string;
  indicators: StateIndicators;
  history?: StateHistory[];
}

export interface StateIndicators {
  housing: HousingIndicators;
  taxes: TaxIndicators;
  healthcare: HealthcareIndicators;
  education: EducationIndicators;
}

export interface HousingIndicators {
  medianHomePrice: number;
  medianRent: number;
  priceToIncomeRatio: number;
  affordabilityIndex: number;
}

export interface TaxIndicators {
  stateTaxRate: number;
  propertyTaxRate: number;
  salesTaxRate: number;
  overallTaxBurden: number;
}

export interface HealthcareIndicators {
  healthcareIndex: number;
  uninsuredRate: number;
  physiciansPer100k: number;
}

export interface EducationIndicators {
  highSchoolGraduationRate: number;
  bachelorsDegreeRate: number;
  avgTestScores: number;
}

export interface StateHistory {
  year: number;
  costIndex: number;
  medianIncome: number;
}

// ============================================================================
// INDICATOR TYPES
// ============================================================================

export type IndicatorType = 
  | 'cost_index' 
  | 'median_income' 
  | 'unemployment_rate' 
  | 'housing_affordability' 
  | 'quality_of_life' 
  | 'education_index' 
  | 'healthcare_index' 
  | 'tax_burden';

export interface Indicator {
  id: IndicatorType;
  name: string;
  category: IndicatorCategory;
  description: string;
  unit: string;
  source: string;
  updateFrequency: string;
  minValue: number;
  maxValue: number;
  nationalAverage: number;
}

export type IndicatorCategory = 
  | 'cost' 
  | 'income' 
  | 'housing' 
  | 'taxes' 
  | 'healthcare' 
  | 'education' 
  | 'employment' 
  | 'quality_of_life';

export interface IndicatorRanking {
  rank: number;
  stateId: string;
  stateName: string;
  value: number;
  percentile: number;
  change1yr?: number;
}

export interface IndicatorRankResponse {
  indicator: Indicator;
  rankings: IndicatorRanking[];
}

// ============================================================================
// CLUSTER TYPES
// ============================================================================

export interface Cluster {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  centroid: ClusterCentroid;
  characteristics: string[];
  states: string[];
}

export interface ClusterCentroid {
  costIndex: number;
  medianIncome: number;
  qualityOfLife: number;
}

export interface SimilarState {
  stateId: string;
  stateName: string;
  similarityScore: number;
  distance: number;
  commonFactors: string[];
}

// ============================================================================
// TREND & TIMELINE TYPES
// ============================================================================

export interface TrendDataPoint {
  period: string;
  value: number;
  changePct?: number;
}

export interface TrendSeries {
  stateId: string;
  indicatorId: string;
  dataPoints: TrendDataPoint[];
}

export interface TrendSummary {
  overallChangePct: number;
  cagr: number;
  volatility: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface TrendsResponse {
  states: StateData[];
  indicators: Indicator[];
  timeRange: {
    start: number;
    end: number;
    granularity: 'yearly' | 'quarterly' | 'monthly';
  };
  series: TrendSeries[];
  summary: TrendSummary;
}

// ============================================================================
// INSIGHT TYPES (From Gamma-21)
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

// ============================================================================
// ANOMALY TYPES (From Epsilon-31)
// ============================================================================

export type AnomalyType = 
  | 'rapid_growth' 
  | 'sudden_decline' 
  | 'divergent_from_region' 
  | 'multi_indicator_shift' 
  | 'volatility_spike' 
  | 'rank_jump';

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';

export interface AnomalyDetection {
  state: string;
  stateCode: string;
  anomalyType: AnomalyType;
  severity: SeverityLevel;
  severityScore: number;
  indicator: string;
  currentValue: number;
  expectedValue: number;
  deviationPercent: number;
  zScore: number;
  timePeriod: string;
  regionContext: Record<string, unknown>;
  neighborComparison: Record<string, unknown>;
  explanationHypothesis: string;
  relatedEvents: string[];
  confidence: number;
  detectionTimestamp: string;
}

// ============================================================================
// POLICY SIMULATOR TYPES (From Epsilon-30)
// ============================================================================

export interface PolicyScenario {
  id: string;
  name: string;
  description: string;
  minValue: number;
  maxValue: number;
  step: number;
  defaultValue: number;
  unit: string;
  category: 'housing' | 'wage' | 'tax' | 'healthcare' | 'gas';
  affectsColBy: number;
}

export interface PolicyAdjustment {
  policyId: string;
  value: number;
  enabled: boolean;
}

export interface StateImpact {
  state: string;
  abbreviation: string;
  originalRank: number;
  newRank: number;
  rankChange: number;
  originalColIndex: number;
  newColIndex: number;
  colChange: number;
  affectedPopulation: number;
  budgetImpact: number;
  region: string;
}

// ============================================================================
// FORECAST TYPES (From Epsilon-28)
// ============================================================================

export interface ForecastData {
  state: string;
  year: number;
  costIndex: number;
  ci80Lower: number;
  ci80Upper: number;
  ci95Lower: number;
  ci95Upper: number;
  cpiInflation: number;
  wageGrowthPct: number;
  housingStartsIndex: number;
  interestRate: number;
  populationChangePct: number;
}

export type ForecastScenario = 'base' | 'high_inflation' | 'recession';

// ============================================================================
// COMPARISON TYPES
// ============================================================================

export interface StateComparison {
  stateId: string;
  name: string;
  scores: Record<string, ScoreDetail>;
}

export interface ScoreDetail {
  value: number;
  percentile: number;
  normalized: number;
}

export interface ComparisonSummary {
  bestValue?: string;
  highestIncome?: string;
  bestQualityOfLife?: string;
  mostAffordable?: string;
}

// ============================================================================
// TABLE TYPES (From Gamma-22 Accessibility)
// ============================================================================

export type SortDirection = 'asc' | 'desc' | null;

export interface Column<T = unknown> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  render?: (row: T, index: number) => React.ReactNode;
  ariaLabel?: (row: T) => string;
}

// ============================================================================
// CHART TYPES
// ============================================================================

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
  category?: string;
}

export interface ChartDataSeries {
  name: string;
  data: ChartDataPoint[];
  color?: string;
}

export type ChartType = 'bar' | 'line' | 'pie' | 'donut' | 'scatter' | 'choropleth';

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ApiMeta {
  requestId: string;
  timestamp: string;
}

export interface ApiPagination {
  limit: number;
  cursor?: string;
  hasMore: boolean;
  totalCount: number;
}

export interface ApiResponse<T> {
  data: T;
  pagination?: ApiPagination;
  meta: ApiMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// ============================================================================
// UI TYPES
// ============================================================================

export type ViewMode = 'table' | 'chart' | 'map' | 'compare';

export interface FilterState {
  region?: Region[];
  minPopulation?: number;
  maxPopulation?: number;
  politicalLeaning?: PoliticalLeaning[];
  clusterId?: string[];
}

export interface SortState {
  column: string;
  direction: SortDirection;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  cursor?: string;
}
