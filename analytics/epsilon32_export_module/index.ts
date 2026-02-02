/**
 * Epsilon-32 Export Module - Main Entry Point
 * Comprehensive export system for state analytics dashboard
 */

// PDF Generator exports
export {
  generateComparisonReport,
  generateFullRankingReport,
  generateIndicatorReport,
  downloadPDF,
  StateData,
  IndicatorConfig,
  ReportConfig,
  ComparisonConfig
} from './pdf_generator';

// CSV Exporter exports
export {
  exportFullDataset,
  exportFilteredDataset,
  exportTimeSeriesData,
  exportNormalizedData,
  exportIndicatorMetadata,
  downloadCSV,
  parseCSV,
  generateCSVPreview,
  getExportStats,
  FilterOptions,
  ExportOptions,
  TimeSeriesData
} from './csv_exporter';

// Widget Component exports
export {
  StateRankingWidget,
  StateComparisonWidget,
  MiniMapWidget,
  generateEmbedCode,
  EmbeddableWidget,
  WidgetConfig,
  RankingWidgetProps,
  ComparisonWidgetProps,
  MapWidgetProps
} from './widget_components';

// Main Export Module exports
export {
  ExportManager,
  exportManager,
  useExport,
  ExportButton,
  ExportPanel,
  ExportRequest,
  ExportResult,
  ExportFormat,
  PDFReportType,
  CSVExportType
} from './export_module';

// API Endpoints exports
export {
  APIEndpoints,
  createAPIMiddleware,
  apiTracker,
  generateCORSHeaders,
  validateAPIKey,
  createResponse,
  API_DOCUMENTATION,
  DEFAULT_CORS_CONFIG,
  DEFAULT_RATE_LIMIT,
  APIResponse,
  oEmbedResponse,
  CORSConfig,
  RateLimitConfig
} from './api_endpoints';

// Version info
export const VERSION = '1.0.0';
export const MODULE_NAME = 'Epsilon-32 Export Module';

// Re-export all types for convenience
export type {
  StateData,
  IndicatorConfig,
  ReportConfig,
  ComparisonConfig,
  FilterOptions,
  ExportOptions,
  TimeSeriesData,
  WidgetConfig,
  RankingWidgetProps,
  ComparisonWidgetProps,
  MapWidgetProps,
  ExportRequest,
  ExportResult,
  ExportFormat,
  PDFReportType,
  CSVExportType,
  APIResponse,
  oEmbedResponse,
  CORSConfig,
  RateLimitConfig
};

// Default export
export default {
  VERSION,
  MODULE_NAME
};
