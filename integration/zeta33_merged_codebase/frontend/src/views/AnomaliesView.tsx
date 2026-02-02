/**
 * Anomalies View
 * Agent Zeta-33 Integration Layer
 * 
 * Detected anomalies and unusual patterns in state data.
 * Based on Epsilon-31 Anomaly Detection System.
 */

import React, { useState } from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, MapPin, Activity, Filter } from 'lucide-react';
import { cn } from '../utils';
import type { AnomalyDetection, SeverityLevel, AnomalyType } from '../types';

// Mock anomaly data
const MOCK_ANOMALIES: AnomalyDetection[] = [
  {
    state: 'Idaho',
    stateCode: 'ID',
    anomalyType: 'rapid_growth',
    severity: 'critical',
    severityScore: 92,
    indicator: 'housing',
    currentValue: 40.5,
    expectedValue: 8.2,
    deviationPercent: 394,
    zScore: 3.8,
    timePeriod: '2024',
    regionContext: { region: 'West' },
    neighborComparison: { neighbors: ['WA', 'OR', 'MT', 'WY', 'UT', 'NV'], neighborMeanChange: 12.3 },
    explanationHypothesis: 'Idaho experiencing housing cost surge due to remote work migration from high-cost states.',
    relatedEvents: ['Boise metro area population growth +3.2%', 'Major tech companies establishing remote work hubs'],
    confidence: 0.92,
    detectionTimestamp: new Date().toISOString(),
  },
  {
    state: 'Florida',
    stateCode: 'FL',
    anomalyType: 'multi_indicator_shift',
    severity: 'high',
    severityScore: 78,
    indicator: 'multiple',
    currentValue: 4,
    expectedValue: 1,
    deviationPercent: 300,
    zScore: 3.2,
    timePeriod: '2024',
    regionContext: { region: 'South' },
    neighborComparison: {},
    explanationHypothesis: 'Broad-based cost increases across housing, food, and healthcare suggest structural economic shift.',
    relatedEvents: ['Population growth of +1.9% leads nation', 'Property insurance crisis: major carriers exiting'],
    confidence: 0.85,
    detectionTimestamp: new Date().toISOString(),
  },
  {
    state: 'California',
    stateCode: 'CA',
    anomalyType: 'sudden_decline',
    severity: 'medium',
    severityScore: 65,
    indicator: 'transportation',
    currentValue: -22.5,
    expectedValue: 3.2,
    deviationPercent: -803,
    zScore: -2.8,
    timePeriod: '2024',
    regionContext: { region: 'West' },
    neighborComparison: {},
    explanationHypothesis: 'California transportation costs declining due to remote work reducing commute needs.',
    relatedEvents: ['Remote work stabilizing at 30% of workforce', 'EV adoption rate: 25% of new vehicle sales'],
    confidence: 0.78,
    detectionTimestamp: new Date().toISOString(),
  },
  {
    state: 'Arizona',
    stateCode: 'AZ',
    anomalyType: 'divergent_from_region',
    severity: 'high',
    severityScore: 72,
    indicator: 'overall_col',
    currentValue: 18.5,
    expectedValue: 10.2,
    deviationPercent: 81,
    zScore: 2.6,
    timePeriod: '2024',
    regionContext: { region: 'West' },
    neighborComparison: { neighbors: ['CA', 'NV', 'UT', 'NM', 'CO'], neighborMeanChange: 10.2 },
    explanationHypothesis: 'Arizona diverging from Southwest neighbors due to Phoenix metro rapid growth.',
    relatedEvents: ['TSMC semiconductor plant construction', 'Phoenix metro fastest-growing large metro'],
    confidence: 0.82,
    detectionTimestamp: new Date().toISOString(),
  },
  {
    state: 'Tennessee',
    stateCode: 'TN',
    anomalyType: 'rank_jump',
    severity: 'medium',
    severityScore: 68,
    indicator: 'col_rank',
    currentValue: 18,
    expectedValue: 28,
    deviationPercent: -36,
    zScore: 2.0,
    timePeriod: '2024',
    regionContext: { region: 'South' },
    neighborComparison: {},
    explanationHypothesis: 'Tennessee rank improvement driven by Nashville/Davidson County rapid appreciation.',
    relatedEvents: ['Nashville population growth +2.1%', 'Oracle, Amazon expanding operations'],
    confidence: 0.80,
    detectionTimestamp: new Date().toISOString(),
  },
];

const SEVERITY_CONFIG: Record<SeverityLevel, { color: string; icon: React.ElementType; label: string }> = {
  critical: { color: 'bg-red-100 text-red-700 border-red-200', icon: AlertTriangle, label: 'Critical' },
  high: { color: 'bg-orange-100 text-orange-700 border-orange-200', icon: TrendingUp, label: 'High' },
  medium: { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: Activity, label: 'Medium' },
  low: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: TrendingDown, label: 'Low' },
};

const ANOMALY_TYPE_LABELS: Record<AnomalyType, string> = {
  rapid_growth: 'Rapid Growth',
  sudden_decline: 'Sudden Decline',
  divergent_from_region: 'Divergent from Region',
  multi_indicator_shift: 'Multi-Indicator Shift',
  volatility_spike: 'Volatility Spike',
  rank_jump: 'Rank Jump',
};

const AnomaliesView: React.FC = () => {
  const [filterSeverity, setFilterSeverity] = useState<SeverityLevel | 'all'>('all');
  const [filterType, setFilterType] = useState<AnomalyType | 'all'>('all');

  const filteredAnomalies = MOCK_ANOMALIES.filter(anomaly => {
    if (filterSeverity !== 'all' && anomaly.severity !== filterSeverity) return false;
    if (filterType !== 'all' && anomaly.anomalyType !== filterType) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Anomaly Detection</h1>
        <p className="text-gray-600">Identified unusual patterns and outliers in state data</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(['critical', 'high', 'medium', 'low'] as SeverityLevel[]).map((severity) => {
          const count = MOCK_ANOMALIES.filter(a => a.severity === severity).length;
          const config = SEVERITY_CONFIG[severity];
          const Icon = config.icon;
          
          return (
            <div key={severity} className={cn("p-4 rounded-xl border", config.color)}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className="w-5 h-5" />
                <span className="font-medium">{config.label}</span>
              </div>
              <p className="text-2xl font-bold">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filter:</span>
        </div>
        
        <select
          value={filterSeverity}
          onChange={(e) => setFilterSeverity(e.target.value as SeverityLevel | 'all')}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as AnomalyType | 'all')}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">All Types</option>
          <option value="rapid_growth">Rapid Growth</option>
          <option value="sudden_decline">Sudden Decline</option>
          <option value="divergent_from_region">Divergent from Region</option>
          <option value="multi_indicator_shift">Multi-Indicator Shift</option>
          <option value="rank_jump">Rank Jump</option>
        </select>
      </div>

      {/* Anomalies List */}
      <div className="space-y-4">
        {filteredAnomalies.map((anomaly, index) => {
          const severityConfig = SEVERITY_CONFIG[anomaly.severity];
          const SeverityIcon = severityConfig.icon;
          
          return (
            <div
              key={index}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden"
            >
              <div className={cn("px-4 py-3 border-b flex items-center justify-between", severityConfig.color)}>
                <div className="flex items-center gap-3">
                  <SeverityIcon className="w-5 h-5" />
                  <span className="font-semibold">{anomaly.state}</span>
                  <span className="text-sm opacity-75">({anomaly.stateCode})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-white/50 rounded text-sm font-medium">
                    Score: {anomaly.severityScore}
                  </span>
                  <span className="text-sm opacity-75">
                    {Math.round(anomaly.confidence * 100)}% confidence
                  </span>
                </div>
              </div>
              
              <div className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Main Info */}
                  <div className="md:col-span-2">
                    <h3 className="font-semibold text-gray-900 mb-2">
                      {ANOMALY_TYPE_LABELS[anomaly.anomalyType]}
                    </h3>
                    <p className="text-gray-600 mb-4">{anomaly.explanationHypothesis}</p>
                    
                    {anomaly.relatedEvents.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Related Events:</h4>
                        <ul className="space-y-1">
                          {anomaly.relatedEvents.map((event, i) => (
                            <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                              <span className="text-blue-500">•</span>
                              {event}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  
                  {/* Metrics */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Metrics</h4>
                    <div className="space-y-3">
                      <div>
                        <span className="text-xs text-gray-500">Current Value</span>
                        <p className="font-semibold">{anomaly.currentValue.toFixed(1)}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Expected Value</span>
                        <p className="font-semibold">{anomaly.expectedValue.toFixed(1)}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Deviation</span>
                        <p className={cn(
                          "font-semibold",
                          anomaly.deviationPercent > 0 ? 'text-red-600' : 'text-green-600'
                        )}>
                          {anomaly.deviationPercent > 0 ? '+' : ''}{anomaly.deviationPercent.toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">Z-Score</span>
                        <p className="font-semibold">{anomaly.zScore.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredAnomalies.length === 0 && (
        <div className="bg-green-50 rounded-xl p-12 text-center">
          <Activity className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <p className="text-green-700">No anomalies match your filters</p>
        </div>
      )}
    </div>
  );
};

export default AnomaliesView;
