/**
 * PDF Generator Module - Epsilon-32 Export System
 * Generates professional PDF reports for state comparisons and rankings
 */

import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// Type definitions
export interface StateData {
  stateCode: string;
  stateName: string;
  rank: number;
  score: number;
  indicators: Record<string, number | string>;
  trend?: 'up' | 'down' | 'stable';
  change?: number;
}

export interface IndicatorConfig {
  key: string;
  label: string;
  unit?: string;
  format?: 'number' | 'percent' | 'currency' | 'decimal';
  higherIsBetter?: boolean;
}

export interface ReportConfig {
  title: string;
  subtitle?: string;
  date: string;
  logoUrl?: string;
  footerText?: string;
}

export interface ComparisonConfig {
  states: StateData[];
  indicators: IndicatorConfig[];
  highlightDifferences?: boolean;
}

// Color palette for reports
const COLORS = {
  primary: '#1a365d',
  secondary: '#2c5282',
  accent: '#3182ce',
  success: '#38a169',
  warning: '#d69e2e',
  danger: '#e53e3e',
  neutral: '#718096',
  light: '#e2e8f0',
  white: '#ffffff',
  black: '#1a202c'
};

/**
 * Format number based on type
 */
function formatValue(value: number | string, format?: string, unit?: string): string {
  if (typeof value === 'string') return value;
  
  let formatted = '';
  switch (format) {
    case 'percent':
      formatted = `${(value * 100).toFixed(1)}%`;
      break;
    case 'currency':
      formatted = `$${value.toLocaleString()}`;
      break;
    case 'decimal':
      formatted = value.toFixed(2);
      break;
    default:
      formatted = value.toLocaleString();
  }
  
  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Add header to PDF
 */
function addHeader(doc: jsPDF, config: ReportConfig): void {
  const pageWidth = doc.internal.pageSize.width;
  
  // Header background
  doc.setFillColor(COLORS.primary);
  doc.rect(0, 0, pageWidth, 35, 'F');
  
  // Title
  doc.setTextColor(COLORS.white);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(config.title, 20, 20);
  
  // Subtitle
  if (config.subtitle) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(config.subtitle, 20, 30);
  }
  
  // Date
  doc.setFontSize(10);
  doc.text(`Generated: ${config.date}`, pageWidth - 60, 20);
}

/**
 * Add footer to PDF
 */
function addFooter(doc: jsPDF, config: ReportConfig, pageNum: number, totalPages: number): void {
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  
  // Footer line
  doc.setDrawColor(COLORS.light);
  doc.line(20, pageHeight - 20, pageWidth - 20, pageHeight - 20);
  
  // Footer text
  doc.setTextColor(COLORS.neutral);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  
  const footer = config.footerText || 'State Analytics Dashboard - Data-Driven Policy Insights';
  doc.text(footer, 20, pageHeight - 12);
  
  // Page number
  doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - 40, pageHeight - 12);
}

/**
 * Generate State Comparison Report PDF
 */
export async function generateComparisonReport(
  comparisonConfig: ComparisonConfig,
  reportConfig: ReportConfig
): Promise<Blob> {
  const doc = new jsPDF();
  const { states, indicators, highlightDifferences = true } = comparisonConfig;
  
  // Header
  addHeader(doc, reportConfig);
  
  let yPos = 50;
  
  // Comparison summary
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('State Comparison Summary', 20, yPos);
  yPos += 10;
  
  // State cards
  const cardWidth = 55;
  const cardHeight = 30;
  const startX = 20;
  
  states.forEach((state, index) => {
    const x = startX + (index * (cardWidth + 10));
    
    // Card background
    doc.setFillColor(index === 0 ? COLORS.accent : COLORS.secondary);
    doc.roundedRect(x, yPos, cardWidth, cardHeight, 3, 3, 'F');
    
    // State name
    doc.setTextColor(COLORS.white);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(state.stateName, x + 5, yPos + 10);
    
    // Rank
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Rank: #${state.rank}`, x + 5, yPos + 18);
    
    // Score
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Score: ${state.score.toFixed(1)}`, x + 5, yPos + 26);
  });
  
  yPos += cardHeight + 15;
  
  // Detailed comparison table
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Indicator Comparison', 20, yPos);
  yPos += 10;
  
  // Build table data
  const tableHeaders = ['Indicator', ...states.map(s => s.stateName)];
  const tableBody = indicators.map(ind => {
    const row: (string | number)[] = [ind.label];
    states.forEach(state => {
      const value = state.indicators[ind.key];
      row.push(formatValue(value, ind.format, ind.unit));
    });
    return row;
  });
  
  // Add ranking row
  const rankingRow = ['Overall Rank', ...states.map(s => `#${s.rank}`)];
  tableBody.unshift(rankingRow);
  
  // Add score row
  const scoreRow = ['Overall Score', ...states.map(s => s.score.toFixed(2))];
  tableBody.unshift(scoreRow);
  
  // Render table
  (doc as any).autoTable({
    head: [tableHeaders],
    body: tableBody,
    startY: yPos,
    theme: 'grid',
    headStyles: {
      fillColor: COLORS.primary,
      textColor: COLORS.white,
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: '#f7fafc'
    },
    styles: {
      fontSize: 10,
      cellPadding: 5
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: '#edf2f7' }
    }
  });
  
  const finalY = (doc as any).lastAutoTable.finalY + 15;
  
  // Key insights
  if (finalY < 250) {
    doc.setTextColor(COLORS.black);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Key Insights', 20, finalY);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.neutral);
    
    const insights = generateInsights(states, indicators);
    insights.forEach((insight, i) => {
      doc.text(`• ${insight}`, 25, finalY + 10 + (i * 6));
    });
  }
  
  // Footer
  addFooter(doc, reportConfig, 1, 1);
  
  return doc.output('blob');
}

/**
 * Generate Full 50-State Ranking Report PDF
 */
export async function generateFullRankingReport(
  states: StateData[],
  indicators: IndicatorConfig[],
  reportConfig: ReportConfig
): Promise<Blob> {
  const doc = new jsPDF();
  
  // Header
  addHeader(doc, reportConfig);
  
  let yPos = 50;
  
  // Executive summary
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Executive Summary', 20, yPos);
  yPos += 10;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(COLORS.neutral);
  
  const avgScore = states.reduce((sum, s) => sum + s.score, 0) / states.length;
  const topState = states[0];
  const bottomState = states[states.length - 1];
  
  doc.text(`This report ranks all 50 states based on comprehensive policy and performance indicators.`, 25, yPos);
  doc.text(`Average Score: ${avgScore.toFixed(2)} | Top Performer: ${topState.stateName} (${topState.score.toFixed(1)})`, 25, yPos + 6);
  doc.text(`Total States Analyzed: ${states.length}`, 25, yPos + 12);
  
  yPos += 25;
  
  // Top 10 table
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Top 10 States', 20, yPos);
  yPos += 10;
  
  const top10Headers = ['Rank', 'State', 'Score', 'Trend'];
  const top10Body = states.slice(0, 10).map(s => [
    `#${s.rank}`,
    s.stateName,
    s.score.toFixed(2),
    s.trend === 'up' ? '↑ Improving' : s.trend === 'down' ? '↓ Declining' : '→ Stable'
  ]);
  
  (doc as any).autoTable({
    head: [top10Headers],
    body: top10Body,
    startY: yPos,
    theme: 'grid',
    headStyles: {
      fillColor: COLORS.success,
      textColor: COLORS.white
    },
    styles: { fontSize: 10 }
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 15;
  
  // Full ranking table (new page)
  doc.addPage();
  addHeader(doc, reportConfig);
  
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Complete State Rankings', 20, 50);
  
  const fullHeaders = ['Rank', 'State', 'Score', 'Change'];
  const fullBody = states.map(s => [
    `#${s.rank}`,
    s.stateName,
    s.score.toFixed(2),
    s.change ? (s.change > 0 ? `+${s.change}` : s.change) : '-'
  ]);
  
  (doc as any).autoTable({
    head: [fullHeaders],
    body: fullBody,
    startY: 60,
    theme: 'grid',
    headStyles: {
      fillColor: COLORS.primary,
      textColor: COLORS.white
    },
    alternateRowStyles: { fillColor: '#f7fafc' },
    styles: { fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 20 },
      2: { cellWidth: 25 },
      3: { cellWidth: 25 }
    }
  });
  
  // Add footer to all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addFooter(doc, reportConfig, i, totalPages);
  }
  
  return doc.output('blob');
}

/**
 * Generate Custom Indicator Report PDF
 */
export async function generateIndicatorReport(
  indicator: IndicatorConfig,
  states: StateData[],
  reportConfig: ReportConfig
): Promise<Blob> {
  const doc = new jsPDF();
  
  // Header
  addHeader(doc, { ...reportConfig, title: `${indicator.label} Report` });
  
  let yPos = 50;
  
  // Indicator description
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Indicator Overview', 20, yPos);
  yPos += 10;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(COLORS.neutral);
  doc.text(`Indicator: ${indicator.label}`, 25, yPos);
  doc.text(`Unit: ${indicator.unit || 'N/A'}`, 25, yPos + 6);
  doc.text(`Format: ${indicator.format || 'number'}`, 25, yPos + 12);
  doc.text(`Higher values are ${indicator.higherIsBetter !== false ? 'better' : 'worse'}`, 25, yPos + 18);
  
  yPos += 30;
  
  // Sort states by this indicator
  const sortedStates = [...states].sort((a, b) => {
    const valA = a.indicators[indicator.key] as number;
    const valB = b.indicators[indicator.key] as number;
    return indicator.higherIsBetter !== false ? valB - valA : valA - valB;
  });
  
  // Top performers
  doc.setTextColor(COLORS.black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Top Performers', 20, yPos);
  yPos += 10;
  
  const topHeaders = ['Rank', 'State', indicator.label, 'Overall Score'];
  const topBody = sortedStates.slice(0, 10).map((s, i) => [
    `#${i + 1}`,
    s.stateName,
    formatValue(s.indicators[indicator.key], indicator.format, indicator.unit),
    s.score.toFixed(2)
  ]);
  
  (doc as any).autoTable({
    head: [topHeaders],
    body: topBody,
    startY: yPos,
    theme: 'grid',
    headStyles: {
      fillColor: COLORS.success,
      textColor: COLORS.white
    },
    styles: { fontSize: 10 }
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 15;
  
  // Bottom performers
  if (yPos < 200) {
    doc.setTextColor(COLORS.black);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('States Needing Improvement', 20, yPos);
    
    const bottomBody = sortedStates.slice(-10).reverse().map((s, i) => [
      `#${sortedStates.length - 9 + i}`,
      s.stateName,
      formatValue(s.indicators[indicator.key], indicator.format, indicator.unit),
      s.score.toFixed(2)
    ]);
    
    (doc as any).autoTable({
      head: [topHeaders],
      body: bottomBody,
      startY: yPos + 10,
      theme: 'grid',
      headStyles: {
        fillColor: COLORS.danger,
        textColor: COLORS.white
      },
      styles: { fontSize: 10 }
    });
  }
  
  // Footer
  addFooter(doc, reportConfig, 1, 1);
  
  return doc.output('blob');
}

/**
 * Generate insights for comparison
 */
function generateInsights(states: StateData[], indicators: IndicatorConfig[]): string[] {
  const insights: string[] = [];
  
  // Find best performer
  const bestState = states.reduce((best, current) => 
    current.score > best.score ? current : best
  );
  insights.push(`${bestState.stateName} leads with an overall score of ${bestState.score.toFixed(1)}`);
  
  // Find biggest score difference
  const scoreDiff = Math.abs(states[0].score - states[states.length - 1].score);
  if (scoreDiff > 10) {
    insights.push(`Significant performance gap of ${scoreDiff.toFixed(1)} points between top and bottom states`);
  }
  
  // Indicator-specific insights
  indicators.forEach(ind => {
    const values = states.map(s => s.indicators[ind.key] as number);
    const maxVal = Math.max(...values);
    const minVal = Math.min(...values);
    const diff = maxVal - minVal;
    
    if (diff / maxVal > 0.5) {
      insights.push(`${ind.label} shows high variability across states`);
    }
  });
  
  return insights.slice(0, 5);
}

/**
 * Download PDF blob
 */
export function downloadPDF(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default {
  generateComparisonReport,
  generateFullRankingReport,
  generateIndicatorReport,
  downloadPDF
};
