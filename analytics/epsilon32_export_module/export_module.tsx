/**
 * Main Export Module - Epsilon-32 Export System
 * Central export hub for PDF, CSV, and widget generation
 */

import React, { useState, useCallback } from 'react';
import {
  generateComparisonReport,
  generateFullRankingReport,
  generateIndicatorReport,
  downloadPDF,
  StateData,
  IndicatorConfig,
  ReportConfig
} from './pdf_generator';

import {
  exportFullDataset,
  exportFilteredDataset,
  exportTimeSeriesData,
  exportNormalizedData,
  exportIndicatorMetadata,
  downloadCSV,
  FilterOptions,
  ExportOptions
} from './csv_exporter';

import {
  StateRankingWidget,
  StateComparisonWidget,
  MiniMapWidget,
  generateEmbedCode,
  WidgetConfig
} from './widget_components';

// Re-export types
export type { StateData, IndicatorConfig, ReportConfig, FilterOptions, ExportOptions, WidgetConfig };

// Export the widget components
export { StateRankingWidget, StateComparisonWidget, MiniMapWidget, generateEmbedCode };

/**
 * Export format types
 */
export type ExportFormat = 'pdf' | 'csv' | 'json' | 'widget';

export type PDFReportType = 'comparison' | 'full-ranking' | 'indicator';

export type CSVExportType = 'full' | 'filtered' | 'timeseries' | 'normalized' | 'metadata';

/**
 * Export request configuration
 */
export interface ExportRequest {
  format: ExportFormat;
  reportType?: PDFReportType | CSVExportType;
  states?: StateData[];
  indicators?: IndicatorConfig[];
  filters?: FilterOptions;
  options?: ExportOptions;
  filename?: string;
}

/**
 * Export result
 */
export interface ExportResult {
  success: boolean;
  blob?: Blob;
  url?: string;
  error?: string;
  filename: string;
}

/**
 * Usage tracking for API calls
 */
interface UsageRecord {
  timestamp: string;
  endpoint: string;
  format: string;
  status: 'success' | 'error';
  responseTime: number;
  clientId?: string;
}

/**
 * Export Manager Class
 * Centralized export functionality
 */
export class ExportManager {
  private usageLog: UsageRecord[] = [];
  private maxLogSize: number = 1000;

  /**
   * Track API usage
   */
  trackUsage(record: Omit<UsageRecord, 'timestamp'>): void {
    const entry: UsageRecord = {
      ...record,
      timestamp: new Date().toISOString()
    };
    
    this.usageLog.push(entry);
    
    // Trim log if too large
    if (this.usageLog.length > this.maxLogSize) {
      this.usageLog = this.usageLog.slice(-this.maxLogSize);
    }
  }

  /**
   * Get usage statistics
   */
  getUsageStats(timeRange?: { start: Date; end: Date }): {
    totalCalls: number;
    successRate: number;
    averageResponseTime: number;
    callsByFormat: Record<string, number>;
    callsByEndpoint: Record<string, number>;
  } {
    let filtered = this.usageLog;
    
    if (timeRange) {
      filtered = this.usageLog.filter(r => {
        const ts = new Date(r.timestamp);
        return ts >= timeRange.start && ts <= timeRange.end;
      });
    }
    
    const totalCalls = filtered.length;
    const successfulCalls = filtered.filter(r => r.status === 'success').length;
    const avgResponseTime = filtered.reduce((sum, r) => sum + r.responseTime, 0) / totalCalls || 0;
    
    const callsByFormat: Record<string, number> = {};
    const callsByEndpoint: Record<string, number> = {};
    
    filtered.forEach(r => {
      callsByFormat[r.format] = (callsByFormat[r.format] || 0) + 1;
      callsByEndpoint[r.endpoint] = (callsByEndpoint[r.endpoint] || 0) + 1;
    });
    
    return {
      totalCalls,
      successRate: totalCalls > 0 ? (successfulCalls / totalCalls) * 100 : 0,
      averageResponseTime: avgResponseTime,
      callsByFormat,
      callsByEndpoint
    };
  }

  /**
   * Export to PDF
   */
  async exportToPDF(
    reportType: PDFReportType,
    states: StateData[],
    indicators: IndicatorConfig[],
    options?: {
      title?: string;
      subtitle?: string;
      indicatorKey?: string;
    }
  ): Promise<ExportResult> {
    const startTime = performance.now();
    
    try {
      const reportConfig: ReportConfig = {
        title: options?.title || 'State Analytics Report',
        subtitle: options?.subtitle,
        date: new Date().toLocaleDateString()
      };
      
      let blob: Blob;
      let filename: string;
      
      switch (reportType) {
        case 'comparison':
          if (states.length < 2) {
            throw new Error('At least 2 states required for comparison');
          }
          blob = await generateComparisonReport(
            { states, indicators },
            reportConfig
          );
          filename = `state-comparison-${Date.now()}.pdf`;
          break;
          
        case 'full-ranking':
          blob = await generateFullRankingReport(states, indicators, reportConfig);
          filename = `state-rankings-${Date.now()}.pdf`;
          break;
          
        case 'indicator':
          if (!options?.indicatorKey) {
            throw new Error('Indicator key required for indicator report');
          }
          const indicator = indicators.find(i => i.key === options.indicatorKey);
          if (!indicator) {
            throw new Error(`Indicator ${options.indicatorKey} not found`);
          }
          blob = await generateIndicatorReport(indicator, states, reportConfig);
          filename = `indicator-${options.indicatorKey}-${Date.now()}.pdf`;
          break;
          
        default:
          throw new Error(`Unknown PDF report type: ${reportType}`);
      }
      
      this.trackUsage({
        endpoint: `/export/pdf/${reportType}`,
        format: 'pdf',
        status: 'success',
        responseTime: performance.now() - startTime
      });
      
      return {
        success: true,
        blob,
        filename
      };
    } catch (error) {
      this.trackUsage({
        endpoint: `/export/pdf/${reportType}`,
        format: 'pdf',
        status: 'error',
        responseTime: performance.now() - startTime
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        filename: ''
      };
    }
  }

  /**
   * Export to CSV
   */
  exportToCSV(
    exportType: CSVExportType,
    states: StateData[],
    indicators: IndicatorConfig[],
    options?: {
      filters?: FilterOptions;
      timeSeriesData?: any[];
      normalizationType?: 'zscore' | 'percentile' | 'minmax';
      exportOptions?: ExportOptions;
    }
  ): ExportResult {
    const startTime = performance.now();
    
    try {
      let content: string;
      let filename: string;
      
      switch (exportType) {
        case 'full':
          content = exportFullDataset(states, indicators, options?.exportOptions);
          filename = `state-rankings-full-${Date.now()}.csv`;
          break;
          
        case 'filtered':
          if (!options?.filters) {
            throw new Error('Filters required for filtered export');
          }
          content = exportFilteredDataset(
            states,
            indicators,
            options.filters,
            options?.exportOptions
          );
          filename = `state-rankings-filtered-${Date.now()}.csv`;
          break;
          
        case 'timeseries':
          if (!options?.timeSeriesData) {
            throw new Error('Time series data required');
          }
          content = exportTimeSeriesData(
            options.timeSeriesData,
            indicators,
            options?.exportOptions
          );
          filename = `state-timeseries-${Date.now()}.csv`;
          break;
          
        case 'normalized':
          content = exportNormalizedData(
            states,
            indicators,
            options?.normalizationType || 'zscore',
            options?.exportOptions
          );
          filename = `state-rankings-normalized-${Date.now()}.csv`;
          break;
          
        case 'metadata':
          content = exportIndicatorMetadata(indicators);
          filename = `indicator-metadata-${Date.now()}.csv`;
          break;
          
        default:
          throw new Error(`Unknown CSV export type: ${exportType}`);
      }
      
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      
      this.trackUsage({
        endpoint: `/export/csv/${exportType}`,
        format: 'csv',
        status: 'success',
        responseTime: performance.now() - startTime
      });
      
      return {
        success: true,
        blob,
        filename
      };
    } catch (error) {
      this.trackUsage({
        endpoint: `/export/csv/${exportType}`,
        format: 'csv',
        status: 'error',
        responseTime: performance.now() - startTime
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        filename: ''
      };
    }
  }

  /**
   * Export to JSON (for API)
   */
  exportToJSON(
    states: StateData[],
    indicators: IndicatorConfig[],
    options?: {
      pretty?: boolean;
      includeMetadata?: boolean;
    }
  ): ExportResult {
    const startTime = performance.now();
    
    try {
      const data: any = {
        states: states.map(s => ({
          ...s,
          indicators: Object.entries(s.indicators).reduce((acc, [key, value]) => {
            const ind = indicators.find(i => i.key === key);
            acc[key] = {
              value,
              label: ind?.label || key,
              unit: ind?.unit
            };
            return acc;
          }, {} as Record<string, any>)
        }))
      };
      
      if (options?.includeMetadata !== false) {
        data.metadata = {
          generatedAt: new Date().toISOString(),
          version: '1.0.0',
          totalStates: states.length,
          totalIndicators: indicators.length
        };
      }
      
      const content = JSON.stringify(data, null, options?.pretty ? 2 : undefined);
      const blob = new Blob([content], { type: 'application/json' });
      
      this.trackUsage({
        endpoint: '/export/json',
        format: 'json',
        status: 'success',
        responseTime: performance.now() - startTime
      });
      
      return {
        success: true,
        blob,
        filename: `state-data-${Date.now()}.json`
      };
    } catch (error) {
      this.trackUsage({
        endpoint: '/export/json',
        format: 'json',
        status: 'error',
        responseTime: performance.now() - startTime
      });
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        filename: ''
      };
    }
  }

  /**
   * Generate widget embed code
   */
  generateWidgetEmbed(
    widgetType: 'ranking' | 'comparison' | 'map',
    config: WidgetConfig,
    options?: {
      width?: string;
      height?: string;
      title?: string;
    }
  ): { success: boolean; embedCode?: string; error?: string } {
    try {
      const embedCode = generateEmbedCode(widgetType, config, options);
      
      this.trackUsage({
        endpoint: `/widget/${widgetType}`,
        format: 'widget',
        status: 'success',
        responseTime: 0
      });
      
      return {
        success: true,
        embedCode
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Download export result
   */
  download(result: ExportResult): void {
    if (!result.success || !result.blob) {
      console.error('Cannot download failed export');
      return;
    }
    
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = result.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

// Singleton instance
export const exportManager = new ExportManager();

/**
 * React Hook for exports
 */
export function useExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [lastResult, setLastResult] = useState<ExportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const exportPDF = useCallback(async (
    reportType: PDFReportType,
    states: StateData[],
    indicators: IndicatorConfig[],
    options?: Parameters<ExportManager['exportToPDF']>[3]
  ) => {
    setIsExporting(true);
    setError(null);
    
    const result = await exportManager.exportToPDF(reportType, states, indicators, options);
    setLastResult(result);
    
    if (!result.success) {
      setError(result.error || 'Export failed');
    }
    
    setIsExporting(false);
    return result;
  }, []);

  const exportCSV = useCallback((
    exportType: CSVExportType,
    states: StateData[],
    indicators: IndicatorConfig[],
    options?: Parameters<ExportManager['exportToCSV']>[3]
  ) => {
    setIsExporting(true);
    setError(null);
    
    const result = exportManager.exportToCSV(exportType, states, indicators, options);
    setLastResult(result);
    
    if (!result.success) {
      setError(result.error || 'Export failed');
    }
    
    setIsExporting(false);
    return result;
  }, []);

  const exportJSON = useCallback((
    states: StateData[],
    indicators: IndicatorConfig[],
    options?: Parameters<ExportManager['exportToJSON']>[2]
  ) => {
    setIsExporting(true);
    setError(null);
    
    const result = exportManager.exportToJSON(states, indicators, options);
    setLastResult(result);
    
    if (!result.success) {
      setError(result.error || 'Export failed');
    }
    
    setIsExporting(false);
    return result;
  }, []);

  const downloadLast = useCallback(() => {
    if (lastResult) {
      exportManager.download(lastResult);
    }
  }, [lastResult]);

  return {
    isExporting,
    lastResult,
    error,
    exportPDF,
    exportCSV,
    exportJSON,
    downloadLast
  };
}

/**
 * Export Button Component
 */
export interface ExportButtonProps {
  label: string;
  format: ExportFormat;
  onExport: () => Promise<ExportResult> | ExportResult;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  label,
  format,
  onExport,
  disabled = false,
  className,
  style
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async () => {
    setIsLoading(true);
    try {
      const result = await onExport();
      if (result.success) {
        exportManager.download(result);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getIcon = () => {
    switch (format) {
      case 'pdf': return '📄';
      case 'csv': return '📊';
      case 'json': return '{ }';
      case 'widget': return '</>';
      default: return '⬇️';
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled || isLoading}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '10px 16px',
        borderRadius: '6px',
        border: '1px solid #e2e8f0',
        backgroundColor: disabled ? '#f7fafc' : '#ffffff',
        color: disabled ? '#a0aec0' : '#2d3748',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: '14px',
        fontWeight: 500,
        transition: 'all 0.2s',
        ...style
      }}
    >
      <span>{getIcon()}</span>
      <span>{isLoading ? 'Exporting...' : label}</span>
    </button>
  );
};

/**
 * Export Panel Component
 */
export interface ExportPanelProps {
  states: StateData[];
  indicators: IndicatorConfig[];
  title?: string;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  states,
  indicators,
  title = 'Export Data'
}) => {
  const { isExporting, exportPDF, exportCSV, exportJSON } = useExport();

  return (
    <div style={{
      padding: '20px',
      backgroundColor: '#f7fafc',
      borderRadius: '8px',
      border: '1px solid #e2e8f0'
    }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#2d3748' }}>
        {title}
      </h3>
      
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <ExportButton
          label="PDF Comparison"
          format="pdf"
          onExport={() => exportPDF('comparison', states.slice(0, 5), indicators, {
            title: 'State Comparison Report'
          })}
          disabled={isExporting || states.length < 2}
        />
        
        <ExportButton
          label="PDF Full Rankings"
          format="pdf"
          onExport={() => exportPDF('full-ranking', states, indicators, {
            title: 'Complete State Rankings'
          })}
          disabled={isExporting}
        />
        
        <ExportButton
          label="CSV Full Dataset"
          format="csv"
          onExport={() => exportCSV('full', states, indicators)}
          disabled={isExporting}
        />
        
        <ExportButton
          label="CSV Filtered"
          format="csv"
          onExport={() => exportCSV('filtered', states, indicators, {
            filters: { maxRank: 10 }
          })}
          disabled={isExporting}
        />
        
        <ExportButton
          label="JSON API"
          format="json"
          onExport={() => exportJSON(states, indicators, { pretty: true })}
          disabled={isExporting}
        />
      </div>
    </div>
  );
};

export default {
  ExportManager,
  exportManager,
  useExport,
  ExportButton,
  ExportPanel,
  StateRankingWidget,
  StateComparisonWidget,
  MiniMapWidget,
  generateEmbedCode
};
