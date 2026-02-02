/**
 * Accessibility-Enhanced Component Library
 * Agent Gamma-22 - WCAG 2.1 Level AA Compliant Components
 * 
 * Features:
 * - Full keyboard navigation
 * - ARIA labels and roles
 * - Screen reader support
 * - Color contrast compliance
 * - Focus management
 * - Reduced motion support
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  createContext,
  useContext,
  type ReactNode,
  type KeyboardEvent,
  type MouseEvent,
  type FocusEvent,
  type RefObject,
} from 'react';

// ============================================================================
// UTILITY HOOKS
// ============================================================================

/**
 * Hook to detect user's reduced motion preference
 */
export const useReducedMotion = (): boolean => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return prefersReducedMotion;
};

/**
 * Hook to manage focus within a container (focus trap)
 */
export const useFocusTrap = <T extends HTMLElement>(isActive: boolean): RefObject<T> => {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const container = containerRef.current;
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTabKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    };

    container.addEventListener('keydown', handleTabKey);
    firstElement.focus();

    return () => {
      container.removeEventListener('keydown', handleTabKey);
    };
  }, [isActive]);

  return containerRef;
};

/**
 * Hook to announce messages to screen readers
 */
export const useAnnouncer = () => {
  const [announcement, setAnnouncement] = useState('');
  const [politeAnnouncement, setPoliteAnnouncement] = useState('');

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (priority === 'assertive') {
      setAnnouncement(message);
    } else {
      setPoliteAnnouncement(message);
    }
  }, []);

  const announceAssertive = useCallback((message: string) => {
    announce(message, 'assertive');
  }, [announce]);

  const announcePolite = useCallback((message: string) => {
    announce(message, 'polite');
  }, [announce]);

  return {
    announcement,
    politeAnnouncement,
    announceAssertive,
    announcePolite,
    AnnouncerComponents: () => (
      <>
        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          className="sr-only"
        >
          {announcement}
        </div>
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {politeAnnouncement}
        </div>
      </>
    ),
  };
};

/**
 * Hook for keyboard navigation in lists/grids
 */
interface UseKeyboardNavigationOptions {
  itemCount: number;
  onSelect?: (index: number) => void;
  onActivate?: (index: number) => void;
  orientation?: 'horizontal' | 'vertical' | 'both';
  loop?: boolean;
}

export const useKeyboardNavigation = (options: UseKeyboardNavigationOptions) => {
  const { itemCount, onSelect, onActivate, orientation = 'vertical', loop = true } = options;
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    const { key, ctrlKey } = event;

    switch (key) {
      case 'ArrowDown':
        if (orientation === 'vertical' || orientation === 'both') {
          event.preventDefault();
          setFocusedIndex(prev => {
            const next = prev + 1;
            if (next >= itemCount) return loop ? 0 : prev;
            return next;
          });
        }
        break;

      case 'ArrowUp':
        if (orientation === 'vertical' || orientation === 'both') {
          event.preventDefault();
          setFocusedIndex(prev => {
            const next = prev - 1;
            if (next < 0) return loop ? itemCount - 1 : prev;
            return next;
          });
        }
        break;

      case 'ArrowRight':
        if (orientation === 'horizontal' || orientation === 'both') {
          event.preventDefault();
          setFocusedIndex(prev => {
            const next = prev + 1;
            if (next >= itemCount) return loop ? 0 : prev;
            return next;
          });
        }
        break;

      case 'ArrowLeft':
        if (orientation === 'horizontal' || orientation === 'both') {
          event.preventDefault();
          setFocusedIndex(prev => {
            const next = prev - 1;
            if (next < 0) return loop ? itemCount - 1 : prev;
            return next;
          });
        }
        break;

      case 'Home':
        event.preventDefault();
        if (ctrlKey) {
          setFocusedIndex(0);
        } else {
          setFocusedIndex(0);
        }
        break;

      case 'End':
        event.preventDefault();
        if (ctrlKey) {
          setFocusedIndex(itemCount - 1);
        } else {
          setFocusedIndex(itemCount - 1);
        }
        break;

      case 'Enter':
      case ' ':
        event.preventDefault();
        if (focusedIndex >= 0) {
          onActivate?.(focusedIndex);
        }
        break;

      case 'Escape':
        event.preventDefault();
        setFocusedIndex(-1);
        break;
    }

    if (focusedIndex >= 0) {
      onSelect?.(focusedIndex);
    }
  }, [focusedIndex, itemCount, loop, onActivate, onSelect, orientation]);

  return {
    focusedIndex,
    setFocusedIndex,
    handleKeyDown,
  };
};

// ============================================================================
// SKIP LINK COMPONENT
// ============================================================================

interface SkipLinkProps {
  targetId: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Skip link for keyboard users to bypass navigation
 */
export const SkipLink: React.FC<SkipLinkProps> = ({
  targetId,
  children = 'Skip to main content',
  className = '',
}) => {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (target) {
      target.focus();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className={`
        sr-only focus:not-sr-only
        focus:absolute focus:top-4 focus:left-4
        focus:z-50 focus:bg-white focus:text-gray-900
        focus:px-4 focus:py-2 focus:rounded
        focus:shadow-lg focus:ring-2 focus:ring-blue-500
        focus:outline-none
        ${className}
      `}
    >
      {children}
    </a>
  );
};

// ============================================================================
// VISUALLY HIDDEN COMPONENT
// ============================================================================

interface VisuallyHiddenProps {
  children: ReactNode;
}

/**
 * Content hidden visually but available to screen readers
 */
export const VisuallyHidden: React.FC<VisuallyHiddenProps> = ({ children }) => (
  <span className="sr-only">{children}</span>
);

// ============================================================================
// ACCESSIBLE DATA TABLE COMPONENT
// ============================================================================

export type SortDirection = 'asc' | 'desc' | null;

export interface Column<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  render?: (row: T, index: number) => ReactNode;
  ariaLabel?: (row: T) => string;
}

export interface DataTableProps<T = any> {
  data: T[];
  columns: Column<T>[];
  caption?: string;
  ariaLabel?: string;
  sortable?: boolean;
  selectable?: boolean;
  onRowSelect?: (selectedRows: T[]) => void;
  onSort?: (column: string, direction: SortDirection) => void;
  rowKey?: (row: T) => string;
  emptyMessage?: string;
  className?: string;
  striped?: boolean;
  bordered?: boolean;
  hoverable?: boolean;
}

/**
 * Accessible Data Table with full keyboard navigation and ARIA support
 */
export function AccessibleDataTable<T extends Record<string, any>>({
  data,
  columns,
  caption,
  ariaLabel = 'Data table',
  sortable = true,
  selectable = false,
  onRowSelect,
  onSort,
  rowKey = (row, index) => index.toString(),
  emptyMessage = 'No data available',
  className = '',
  striped = true,
  bordered = true,
  hoverable = true,
}: DataTableProps<T>) {
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [focusedCell, setFocusedCell] = useState<{ row: number; col: number } | null>(null);
  
  const tableRef = useRef<HTMLTableElement>(null);
  const { announcePolite, AnnouncerComponents } = useAnnouncer();

  // Handle sort
  const handleSort = useCallback((columnKey: string) => {
    if (!sortable) return;

    let newDirection: SortDirection;
    if (sortColumn === columnKey) {
      newDirection = sortDirection === 'asc' ? 'desc' : sortDirection === 'desc' ? null : 'asc';
    } else {
      newDirection = 'asc';
    }

    setSortColumn(newDirection ? columnKey : null);
    setSortDirection(newDirection);

    // Announce to screen readers
    const column = columns.find(c => c.key === columnKey);
    if (column && newDirection) {
      announcePolite(`${column.header} sorted ${newDirection === 'asc' ? 'ascending' : 'descending'}`);
    } else if (column) {
      announcePolite(`Sorting cleared for ${column.header}`);
    }

    onSort?.(columnKey, newDirection);
  }, [sortColumn, sortDirection, sortable, columns, onSort, announcePolite]);

  // Handle row selection
  const handleRowSelect = useCallback((row: T, index: number) => {
    if (!selectable) return;

    const key = rowKey(row, index);
    const newSelected = new Set(selectedRows);
    
    if (newSelected.has(key)) {
      newSelected.delete(key);
      announcePolite(`Row ${index + 1} deselected`);
    } else {
      newSelected.add(key);
      announcePolite(`Row ${index + 1} selected`);
    }

    setSelectedRows(newSelected);
    onRowSelect?.(data.filter((r, i) => newSelected.has(rowKey(r, i))));
  }, [selectable, selectedRows, data, rowKey, onRowSelect, announcePolite]);

  // Keyboard navigation
  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLTableElement>) => {
    if (!focusedCell) return;

    const { row, col } = focusedCell;
    const maxRow = data.length - 1;
    const maxCol = columns.length - 1;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (row < maxRow) {
          setFocusedCell({ row: row + 1, col });
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (row > 0) {
          setFocusedCell({ row: row - 1, col });
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (col > 0) {
          setFocusedCell({ row, col: col - 1 });
        }
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (col < maxCol) {
          setFocusedCell({ row, col: col + 1 });
        }
        break;
      case 'Home':
        event.preventDefault();
        if (event.ctrlKey) {
          setFocusedCell({ row: 0, col: 0 });
        } else {
          setFocusedCell({ row, col: 0 });
        }
        break;
      case 'End':
        event.preventDefault();
        if (event.ctrlKey) {
          setFocusedCell({ row: maxRow, col: maxCol });
        } else {
          setFocusedCell({ row, col: maxCol });
        }
        break;
      case ' ':
        event.preventDefault();
        if (selectable && row >= 0) {
          handleRowSelect(data[row], row);
        }
        break;
      case 'Escape':
        event.preventDefault();
        setFocusedCell(null);
        break;
    }
  }, [focusedCell, data, columns.length, selectable, handleRowSelect]);

  // Get sort indicator
  const getSortIndicator = (column: Column<T>) => {
    if (!sortable || !column.sortable) return null;
    
    const isSorted = sortColumn === column.key;
    const direction = isSorted ? sortDirection : null;
    
    return (
      <span
        className="ml-2 inline-block"
        aria-hidden="true"
      >
        {direction === 'asc' && '▲'}
        {direction === 'desc' && '▼'}
        {!direction && '◆'}
      </span>
    );
  };

  // Get ARIA sort value
  const getAriaSort = (column: Column<T>): 'ascending' | 'descending' | 'none' | undefined => {
    if (!sortable || !column.sortable) return undefined;
    if (sortColumn !== column.key) return 'none';
    return sortDirection === 'asc' ? 'ascending' : 'descending';
  };

  return (
    <div className="w-full overflow-x-auto">
      <AnnouncerComponents />
      
      <table
        ref={tableRef}
        role="grid"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className={`
          w-full border-collapse
          ${bordered ? 'border border-gray-300' : ''}
          ${className}
        `}
      >
        {caption && (
          <caption className="text-left text-gray-700 font-medium mb-2">
            {caption}
          </caption>
        )}
        
        <thead className="bg-gray-100">
          <tr role="row">
            {selectable && (
              <th
                role="columnheader"
                scope="col"
                className="p-3 text-left"
              >
                <VisuallyHidden>Select row</VisuallyHidden>
              </th>
            )}
            {columns.map((column, index) => (
              <th
                key={column.key}
                role="columnheader"
                scope="col"
                aria-sort={getAriaSort(column)}
                tabIndex={sortable && column.sortable ? 0 : -1}
                onClick={() => handleSort(column.key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSort(column.key);
                  }
                }}
                className={`
                  p-3 text-left font-semibold text-gray-900
                  ${sortable && column.sortable ? 'cursor-pointer hover:bg-gray-200' : ''}
                  focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500
                  ${bordered ? 'border border-gray-300' : ''}
                `}
                style={{ width: column.width }}
              >
                <span className="flex items-center">
                  {column.header}
                  {getSortIndicator(column)}
                </span>
                {sortable && column.sortable && (
                  <VisuallyHidden>
                    , sortable
                  </VisuallyHidden>
                )}
              </th>
            ))}
          </tr>
        </thead>
        
        <tbody>
          {data.length === 0 ? (
            <tr role="row">
              <td
                role="gridcell"
                colSpan={columns.length + (selectable ? 1 : 0)}
                className="p-4 text-center text-gray-500"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => {
              const isSelected = selectedRows.has(rowKey(row, rowIndex));
              
              return (
                <tr
                  key={rowKey(row, rowIndex)}
                  role="row"
                  aria-selected={selectable ? isSelected : undefined}
                  className={`
                    ${striped && rowIndex % 2 === 1 ? 'bg-gray-50' : 'bg-white'}
                    ${hoverable ? 'hover:bg-blue-50' : ''}
                    ${isSelected ? 'bg-blue-100' : ''}
                    ${bordered ? 'border-b border-gray-200' : ''}
                    transition-colors
                  `}
                >
                  {selectable && (
                    <td role="gridcell" className="p-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleRowSelect(row, rowIndex)}
                        aria-label={`Select row ${rowIndex + 1}`}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                  )}
                  {columns.map((column, colIndex) => (
                    <td
                      key={`${rowKey(row, rowIndex)}-${column.key}`}
                      role="gridcell"
                      tabIndex={focusedCell?.row === rowIndex && focusedCell?.col === colIndex ? 0 : -1}
                      onFocus={() => setFocusedCell({ row: rowIndex, col: colIndex })}
                      className={`
                        p-3 text-gray-700
                        ${bordered ? 'border border-gray-200' : ''}
                        focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500
                      `}
                      aria-label={column.ariaLabel?.(row)}
                    >
                      {column.render
                        ? column.render(row, rowIndex)
                        : row[column.key]
                      }
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
      
      {/* Table summary for screen readers */}
      <div className="sr-only" role="status" aria-live="polite">
        Table with {data.length} rows and {columns.length} columns
        {sortColumn && `, sorted by ${columns.find(c => c.key === sortColumn)?.header} ${sortDirection}`}
        {selectable && `, ${selectedRows.size} rows selected`}
      </div>
    </div>
  );
}

// ============================================================================
// ACCESSIBLE CHART COMPONENT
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

export type ChartType = 'bar' | 'line' | 'pie' | 'donut';

export interface AccessibleChartProps {
  type: ChartType;
  data: ChartDataSeries[];
  title: string;
  description?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  showDataTable?: boolean;
  showValues?: boolean;
  height?: number;
  className?: string;
  onDataPointClick?: (series: string, point: ChartDataPoint) => void;
}

/**
 * Accessible Chart with data table alternative for screen readers
 */
export const AccessibleChart: React.FC<AccessibleChartProps> = ({
  type,
  data,
  title,
  description,
  xAxisLabel,
  yAxisLabel,
  showDataTable = true,
  showValues = true,
  height = 300,
  className = '',
  onDataPointClick,
}) => {
  const [focusedPoint, setFocusedPoint] = useState<{ series: number; point: number } | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; content: string } | null>(null);
  const { announcePolite, AnnouncerComponents } = useAnnouncer();
  const prefersReducedMotion = useReducedMotion();

  // Generate chart description
  const chartDescription = useMemo(() => {
    let desc = `${type} chart showing ${title}. `;
    
    data.forEach(series => {
      desc += `${series.name}: `;
      const values = series.data.map(d => `${d.label} is ${d.value}`).join(', ');
      desc += `${values}. `;
    });
    
    return desc;
  }, [type, title, data]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: KeyboardEvent<SVGElement>, seriesIndex: number, pointIndex: number) => {
    const series = data[seriesIndex];
    const maxPoint = series.data.length - 1;
    const maxSeries = data.length - 1;

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        if (pointIndex < maxPoint) {
          setFocusedPoint({ series: seriesIndex, point: pointIndex + 1 });
          announcePolite(`${series.data[pointIndex + 1].label}: ${series.data[pointIndex + 1].value}`);
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        if (pointIndex > 0) {
          setFocusedPoint({ series: seriesIndex, point: pointIndex - 1 });
          announcePolite(`${series.data[pointIndex - 1].label}: ${series.data[pointIndex - 1].value}`);
        }
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (seriesIndex < maxSeries) {
          setFocusedPoint({ series: seriesIndex + 1, point: pointIndex });
          const nextSeries = data[seriesIndex + 1];
          announcePolite(`${nextSeries.name}, ${nextSeries.data[pointIndex].label}: ${nextSeries.data[pointIndex].value}`);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (seriesIndex > 0) {
          setFocusedPoint({ series: seriesIndex - 1, point: pointIndex });
          const prevSeries = data[seriesIndex - 1];
          announcePolite(`${prevSeries.name}, ${prevSeries.data[pointIndex].label}: ${prevSeries.data[pointIndex].value}`);
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        onDataPointClick?.(series.name, series.data[pointIndex]);
        break;
      case 'Escape':
        event.preventDefault();
        setFocusedPoint(null);
        setTooltip(null);
        break;
    }
  }, [data, onDataPointClick, announcePolite]);

  // Render bar chart
  const renderBarChart = () => {
    const maxValue = Math.max(...data.flatMap(s => s.data.map(d => d.value)));
    const barWidth = 40;
    const gap = 20;
    const chartWidth = data[0].data.length * (barWidth + gap) * data.length + gap;
    const chartHeight = height - 60;

    return (
      <svg
        role="img"
        aria-label={chartDescription}
        width={chartWidth}
        height={height}
        viewBox={`0 0 ${chartWidth} ${height}`}
        className="overflow-visible"
      >
        {/* Y-axis label */}
        {yAxisLabel && (
          <text
            x={-chartHeight / 2}
            y={15}
            transform={`rotate(-90, 15, ${chartHeight / 2})`}
            textAnchor="middle"
            className="text-sm fill-gray-600"
          >
            {yAxisLabel}
          </text>
        )}

        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick, i) => (
          <line
            key={i}
            x1={50}
            y1={chartHeight - tick * chartHeight + 30}
            x2={chartWidth}
            y2={chartHeight - tick * chartHeight + 30}
            stroke="#e5e7eb"
            strokeDasharray="4"
          />
        ))}

        {/* Y-axis ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick, i) => (
          <text
            key={i}
            x={45}
            y={chartHeight - tick * chartHeight + 35}
            textAnchor="end"
            className="text-xs fill-gray-500"
          >
            {Math.round(tick * maxValue)}
          </text>
        ))}

        {/* Bars */}
        {data.map((series, seriesIndex) =>
          series.data.map((point, pointIndex) => {
            const barHeight = (point.value / maxValue) * chartHeight;
            const x = 50 + pointIndex * (barWidth + gap) * data.length + seriesIndex * (barWidth + 5);
            const y = chartHeight - barHeight + 30;
            const isFocused = focusedPoint?.series === seriesIndex && focusedPoint?.point === pointIndex;

            return (
              <g key={`${seriesIndex}-${pointIndex}`}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill={point.color || series.color || `hsl(${seriesIndex * 60}, 70%, 50%)`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${series.name}, ${point.label}: ${point.value}`}
                  onFocus={() => setFocusedPoint({ series: seriesIndex, point: pointIndex })}
                  onKeyDown={(e) => handleKeyDown(e, seriesIndex, pointIndex)}
                  onClick={() => onDataPointClick?.(series.name, point)}
                  onMouseEnter={(e) => {
                    setTooltip({
                      x: e.clientX,
                      y: e.clientY - 40,
                      content: `${point.label}: ${point.value}`,
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                  className={`
                    cursor-pointer
                    ${isFocused ? 'stroke-blue-500 stroke-2' : ''}
                    ${!prefersReducedMotion ? 'transition-all duration-200' : ''}
                  `}
                  style={{
                    outline: isFocused ? '2px solid #3b82f6' : 'none',
                    outlineOffset: '2px',
                  }}
                />
                {showValues && (
                  <text
                    x={x + barWidth / 2}
                    y={y - 5}
                    textAnchor="middle"
                    className="text-xs fill-gray-600"
                  >
                    {point.value}
                  </text>
                )}
              </g>
            );
          })
        )}

        {/* X-axis labels */}
        {data[0].data.map((point, i) => (
          <text
            key={i}
            x={50 + i * (barWidth + gap) * data.length + (data.length * barWidth) / 2}
            y={height - 10}
            textAnchor="middle"
            className="text-xs fill-gray-600"
          >
            {point.label}
          </text>
        ))}

        {/* X-axis label */}
        {xAxisLabel && (
          <text
            x={chartWidth / 2 + 25}
            y={height - 35}
            textAnchor="middle"
            className="text-sm fill-gray-600"
          >
            {xAxisLabel}
          </text>
        )}
      </svg>
    );
  };

  // Render pie chart
  const renderPieChart = () => {
    const total = data[0].data.reduce((sum, d) => sum + d.value, 0);
    const radius = Math.min(height, 200) / 2 - 20;
    const centerX = radius + 20;
    const centerY = height / 2;

    let currentAngle = -Math.PI / 2;

    return (
      <svg
        role="img"
        aria-label={chartDescription}
        width={radius * 2 + 150}
        height={height}
        className="overflow-visible"
      >
        {data[0].data.map((point, i) => {
          const angle = (point.value / total) * 2 * Math.PI;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          currentAngle = endAngle;

          const x1 = centerX + radius * Math.cos(startAngle);
          const y1 = centerY + radius * Math.sin(startAngle);
          const x2 = centerX + radius * Math.cos(endAngle);
          const y2 = centerY + radius * Math.sin(endAngle);

          const largeArc = angle > Math.PI ? 1 : 0;
          const pathData = `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

          const isFocused = focusedPoint?.series === 0 && focusedPoint?.point === i;
          const percentage = ((point.value / total) * 100).toFixed(1);

          return (
            <path
              key={i}
              d={pathData}
              fill={point.color || `hsl(${i * 60}, 70%, 50%)`}
              stroke="white"
              strokeWidth={2}
              role="button"
              tabIndex={0}
              aria-label={`${point.label}: ${point.value} (${percentage}%)`}
              onFocus={() => setFocusedPoint({ series: 0, point: i })}
              onKeyDown={(e) => handleKeyDown(e, 0, i)}
              onClick={() => onDataPointClick?.(data[0].name, point)}
              onMouseEnter={(e) => {
                setTooltip({
                  x: e.clientX,
                  y: e.clientY - 40,
                  content: `${point.label}: ${point.value} (${percentage}%)`,
                });
              }}
              onMouseLeave={() => setTooltip(null)}
              className={`
                cursor-pointer
                ${isFocused ? 'opacity-80' : ''}
                ${!prefersReducedMotion ? 'transition-opacity duration-200' : ''}
              `}
              style={{
                outline: isFocused ? '2px solid #3b82f6' : 'none',
                outlineOffset: '2px',
              }}
            />
          );
        })}

        {/* Legend */}
        <g transform={`translate(${radius * 2 + 40}, 30)`}>
          {data[0].data.map((point, i) => (
            <g key={i} transform={`translate(0, ${i * 25})`}>
              <rect
                width={15}
                height={15}
                fill={point.color || `hsl(${i * 60}, 70%, 50%)`}
              />
              <text x={20} y={12} className="text-sm fill-gray-700">
                {point.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
    );
  };

  return (
    <figure className={`w-full ${className}`}>
      <AnnouncerComponents />
      
      {/* Title */}
      <figcaption className="text-lg font-semibold text-gray-900 mb-2">
        {title}
        {description && (
          <span className="block text-sm font-normal text-gray-600 mt-1">
            {description}
          </span>
        )}
      </figcaption>

      {/* Chart */}
      <div
        className="relative overflow-auto"
        role="region"
        aria-label={`${title} chart region`}
      >
        {type === 'bar' && renderBarChart()}
        {(type === 'pie' || type === 'donut') && renderPieChart()}

        {/* Tooltip */}
        {tooltip && (
          <div
            className="fixed z-50 px-3 py-2 bg-gray-900 text-white text-sm rounded shadow-lg pointer-events-none"
            style={{ left: tooltip.x, top: tooltip.y }}
            role="tooltip"
          >
            {tooltip.content}
          </div>
        )}
      </div>

      {/* Data table for screen readers */}
      {showDataTable && (
        <div className="sr-only">
          <table>
            <caption>Data table for {title}</caption>
            <thead>
              <tr>
                <th scope="col">Category</th>
                {data.map(series => (
                  <th key={series.name} scope="col">{series.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data[0].data.map((point, i) => (
                <tr key={i}>
                  <th scope="row">{point.label}</th>
                  {data.map(series => (
                    <td key={series.name}>{series.data[i]?.value ?? 0}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Visible data table */}
      {showDataTable && (
        <details className="mt-4">
          <summary className="cursor-pointer text-blue-600 hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-2 py-1">
            View data table
          </summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th scope="col" className="p-2 text-left border border-gray-300">Category</th>
                  {data.map(series => (
                    <th key={series.name} scope="col" className="p-2 text-left border border-gray-300">
                      {series.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data[0].data.map((point, i) => (
                  <tr key={i} className={i % 2 === 1 ? 'bg-gray-50' : ''}>
                    <th scope="row" className="p-2 text-left border border-gray-300 font-medium">
                      {point.label}
                    </th>
                    {data.map(series => (
                      <td key={series.name} className="p-2 border border-gray-300">
                        {series.data[i]?.value ?? 0}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
};

// ============================================================================
// ACCESSIBLE MAP COMPONENT
// ============================================================================

export interface MapState {
  id: string;
  name: string;
  value?: number;
  color?: string;
  path?: string;
  electoralVotes?: number;
}

export interface AccessibleMapProps {
  states: MapState[];
  title: string;
  description?: string;
  onStateSelect?: (state: MapState) => void;
  selectedStates?: string[];
  showListView?: boolean;
  height?: number;
  className?: string;
  getStateColor?: (state: MapState) => string;
  getStateLabel?: (state: MapState) => string;
}

// Simplified US state paths (rectangular approximation for demo)
const US_STATE_PATHS: Record<string, string> = {
  CA: 'M50,200 L150,200 L150,280 L50,280 Z',
  TX: 'M200,220 L320,220 L320,320 L200,320 Z',
  FL: 'M420,280 L480,280 L480,340 L420,340 Z',
  NY: 'M480,80 L530,80 L530,130 L480,130 Z',
  PA: 'M450,120 L510,120 L510,170 L450,170 Z',
  IL: 'M320,130 L380,130 L380,190 L320,190 Z',
  OH: 'M410,140 L460,140 L460,190 L410,190 Z',
  GA: 'M400,230 L460,230 L460,280 L400,280 Z',
  NC: 'M450,200 L510,200 L510,250 L450,250 Z',
  MI: 'M360,70 L420,70 L420,120 L360,120 Z',
};

/**
 * Accessible Map with keyboard navigation and screen reader support
 */
export const AccessibleMap: React.FC<AccessibleMapProps> = ({
  states,
  title,
  description,
  onStateSelect,
  selectedStates = [],
  showListView = true,
  height = 400,
  className = '',
  getStateColor,
  getStateLabel,
}) => {
  const [focusedState, setFocusedState] = useState<string | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const { announcePolite, announceAssertive, AnnouncerComponents } = useAnnouncer();
  const prefersReducedMotion = useReducedMotion();

  // Handle state selection
  const handleStateSelect = useCallback((state: MapState) => {
    const isSelected = selectedStates.includes(state.id);
    
    if (isSelected) {
      announcePolite(`${state.name} deselected`);
    } else {
      announcePolite(`${state.name} selected. ${state.electoralVotes ? `${state.electoralVotes} electoral votes` : ''}`);
    }
    
    onStateSelect?.(state);
  }, [selectedStates, onStateSelect, announcePolite]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: KeyboardEvent<SVGElement | HTMLButtonElement>, state: MapState, index: number) => {
    const maxIndex = states.length - 1;

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        handleStateSelect(state);
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (index < maxIndex) {
          const nextState = states[index + 1];
          setFocusedState(nextState.id);
          announcePolite(nextState.name);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (index > 0) {
          const prevState = states[index - 1];
          setFocusedState(prevState.id);
          announcePolite(prevState.name);
        }
        break;
      case 'Home':
        event.preventDefault();
        setFocusedState(states[0].id);
        announcePolite(states[0].name);
        break;
      case 'End':
        event.preventDefault();
        setFocusedState(states[maxIndex].id);
        announcePolite(states[maxIndex].name);
        break;
      case 'Escape':
        event.preventDefault();
        setFocusedState(null);
        break;
    }
  }, [states, handleStateSelect, announcePolite]);

  // Get state color
  const getColor = (state: MapState): string => {
    if (getStateColor) return getStateColor(state);
    if (selectedStates.includes(state.id)) return '#3b82f6'; // blue-500
    if (state.color) return state.color;
    if (state.value !== undefined) {
      // Gradient based on value
      const intensity = Math.min(state.value / 100, 1);
      return `hsl(220, 70%, ${30 + intensity * 40}%)`;
    }
    return '#9ca3af'; // gray-400
  };

  // Get state label
  const getLabel = (state: MapState): string => {
    if (getStateLabel) return getStateLabel(state);
    let label = state.name;
    if (state.value !== undefined) label += `, value ${state.value}`;
    if (state.electoralVotes) label += `, ${state.electoralVotes} electoral votes`;
    if (selectedStates.includes(state.id)) label += ', selected';
    return label;
  };

  return (
    <div className={`w-full ${className}`}>
      <AnnouncerComponents />
      
      {/* Title */}
      <h2 className="text-xl font-semibold text-gray-900 mb-2">
        {title}
        {description && (
          <span className="block text-sm font-normal text-gray-600 mt-1">
            {description}
          </span>
        )}
      </h2>

      {/* Instructions for screen readers */}
      <p className="sr-only" id="map-instructions">
        Use Tab to navigate between states. Press Enter or Space to select a state.
        Use arrow keys to navigate geographically. Press Escape to deselect.
      </p>

      {/* Map */}
      <div
        role="application"
        aria-label={title}
        aria-describedby="map-instructions"
        className="relative overflow-auto border border-gray-300 rounded-lg p-4"
      >
        <svg
          width="600"
          height={height}
          viewBox="0 0 600 400"
          className="mx-auto"
        >
          {/* Background */}
          <rect width="600" height={height} fill="#f3f4f6" />

          {/* States */}
          {states.map((state, index) => {
            const path = state.path || US_STATE_PATHS[state.id];
            if (!path) return null;

            const isFocused = focusedState === state.id;
            const isSelected = selectedStates.includes(state.id);
            const isHovered = hoveredState === state.id;

            return (
              <g key={state.id}>
                <path
                  d={path}
                  fill={getColor(state)}
                  stroke="white"
                  strokeWidth={2}
                  role="button"
                  tabIndex={0}
                  aria-label={getLabel(state)}
                  aria-pressed={isSelected}
                  onFocus={() => setFocusedState(state.id)}
                  onBlur={() => setFocusedState(null)}
                  onKeyDown={(e) => handleKeyDown(e, state, index)}
                  onClick={() => handleStateSelect(state)}
                  onMouseEnter={() => setHoveredState(state.id)}
                  onMouseLeave={() => setHoveredState(null)}
                  className={`
                    cursor-pointer
                    ${!prefersReducedMotion ? 'transition-all duration-200' : ''}
                  `}
                  style={{
                    outline: isFocused ? '3px solid #2563eb' : 'none',
                    outlineOffset: '2px',
                    filter: isHovered ? 'brightness(1.1)' : 'none',
                  }}
                />
                
                {/* State label */}
                <text
                  x={path.match(/M(\d+)/)?.[1] || 0}
                  y={parseInt(path.match(/,(\d+)/)?.[1] || '0') + 30}
                  className="text-xs font-semibold fill-white pointer-events-none"
                  style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}
                >
                  {state.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Selection indicator */}
        {selectedStates.length > 0 && (
          <div
            className="absolute top-4 right-4 bg-blue-600 text-white px-3 py-2 rounded-lg shadow-lg"
            role="status"
            aria-live="polite"
          >
            {selectedStates.length} state{selectedStates.length !== 1 ? 's' : ''} selected
          </div>
        )}
      </div>

      {/* Alternative list view */}
      {showListView && (
        <div className="mt-4">
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            State List
          </h3>
          <ul
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2"
            role="list"
            aria-label="List of states"
          >
            {states.map((state, index) => {
              const isSelected = selectedStates.includes(state.id);
              
              return (
                <li key={state.id}>
                  <button
                    onClick={() => handleStateSelect(state)}
                    onKeyDown={(e) => handleKeyDown(e, state, index)}
                    className={`
                      w-full text-left px-3 py-2 rounded
                      border-2 transition-colors
                      focus:outline-none focus:ring-2 focus:ring-blue-500
                      ${isSelected
                        ? 'bg-blue-100 border-blue-500 text-blue-900'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                      }
                    `}
                    aria-pressed={isSelected}
                  >
                    <span className="font-medium">{state.name}</span>
                    {state.electoralVotes && (
                      <span className="ml-2 text-sm text-gray-500">
                        ({state.electoralVotes})
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Summary for screen readers */}
      <div className="sr-only" role="status" aria-live="polite">
        Map showing {states.length} states.
        {selectedStates.length > 0 && ` ${selectedStates.length} states selected.`}
      </div>
    </div>
  );
};

// ============================================================================
// ACCESSIBLE TOOLTIP COMPONENT
// ============================================================================

interface TooltipProps {
  content: string;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const AccessibleTooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-gray-900',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-gray-900',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-gray-900',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-gray-900',
  };

  return (
    <span className="relative inline-block" ref={triggerRef}>
      <span
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onFocus={() => setIsVisible(true)}
        onBlur={() => setIsVisible(false)}
        tabIndex={0}
        aria-describedby={isVisible ? `tooltip-${content}` : undefined}
        className="focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
      >
        {children}
      </span>
      
      {isVisible && (
        <div
          id={`tooltip-${content}`}
          role="tooltip"
          className={`
            absolute z-50 px-3 py-2
            bg-gray-900 text-white text-sm
            rounded shadow-lg whitespace-nowrap
            ${positionClasses[position]}
          `}
        >
          {content}
          <span
            className={`
              absolute w-0 h-0
              border-4 border-transparent
              ${arrowClasses[position]}
            `}
          />
        </div>
      )}
    </span>
  );
};

// ============================================================================
// ACCESSIBLE MODAL COMPONENT
// ============================================================================

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AccessibleModal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}) => {
  const modalRef = useFocusTrap<HTMLDivElement>(isOpen);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Size classes
  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  // Close on escape
  useEffect(() => {
    const handleEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Focus close button on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => closeButtonRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={modalRef}
          className={`
            relative w-full ${sizeClasses[size]}
            bg-white rounded-lg shadow-xl
            ${!prefersReducedMotion ? 'transform transition-all' : ''}
          `}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2
              id="modal-title"
              className="text-lg font-semibold text-gray-900"
            >
              {title}
            </h2>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              className="
                text-gray-400 hover:text-gray-600
                focus:outline-none focus:ring-2 focus:ring-blue-500 rounded
              "
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-4">
            {children}
          </div>

          {/* Footer */}
          {footer && (
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// ACCESSIBLE TABS COMPONENT
// ============================================================================

interface Tab {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}

interface TabsProps {
  tabs: Tab[];
  defaultTab?: string;
  onChange?: (tabId: string) => void;
  className?: string;
}

export const AccessibleTabs: React.FC<TabsProps> = ({
  tabs,
  defaultTab,
  onChange,
  className = '',
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const { announcePolite, AnnouncerComponents } = useAnnouncer();

  const handleTabChange = useCallback((tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (tab?.disabled) return;

    setActiveTab(tabId);
    announcePolite(`${tab?.label} tab selected`);
    onChange?.(tabId);
  }, [tabs, onChange, announcePolite]);

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const enabledTabs = tabs.filter(t => !t.disabled);
    const currentEnabledIndex = enabledTabs.findIndex(t => t.id === tabs[currentIndex].id);

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        const nextIndex = (currentEnabledIndex + 1) % enabledTabs.length;
        const nextTab = enabledTabs[nextIndex];
        handleTabChange(nextTab.id);
        tabRefs.current.get(nextTab.id)?.focus();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        const prevIndex = (currentEnabledIndex - 1 + enabledTabs.length) % enabledTabs.length;
        const prevTab = enabledTabs[prevIndex];
        handleTabChange(prevTab.id);
        tabRefs.current.get(prevTab.id)?.focus();
        break;
      case 'Home':
        event.preventDefault();
        const firstTab = enabledTabs[0];
        handleTabChange(firstTab.id);
        tabRefs.current.get(firstTab.id)?.focus();
        break;
      case 'End':
        event.preventDefault();
        const lastTab = enabledTabs[enabledTabs.length - 1];
        handleTabChange(lastTab.id);
        tabRefs.current.get(lastTab.id)?.focus();
        break;
    }
  }, [tabs, handleTabChange]);

  const activeTabData = tabs.find(t => t.id === activeTab);

  return (
    <div className={`w-full ${className}`}>
      <AnnouncerComponents />
      
      {/* Tab List */}
      <div
        role="tablist"
        aria-label="Tab navigation"
        className="flex border-b border-gray-200"
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              ref={el => {
                if (el) tabRefs.current.set(tab.id, el);
              }}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              aria-disabled={tab.disabled}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleTabChange(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              disabled={tab.disabled}
              className={`
                px-4 py-2 font-medium text-sm
                border-b-2 -mb-px
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset
                transition-colors
                ${isActive
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
                ${tab.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panel */}
      <div
        id={`tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="p-4"
      >
        {activeTabData?.content}
      </div>
    </div>
  );
};

// ============================================================================
// ACCESSIBILITY CONTEXT PROVIDER
// ============================================================================

interface AccessibilityContextType {
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
  largeText: boolean;
  setLargeText: (value: boolean) => void;
  reducedMotion: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextType>({
  highContrast: false,
  setHighContrast: () => {},
  largeText: false,
  setLargeText: () => {},
  reducedMotion: false,
});

export const useAccessibility = () => useContext(AccessibilityContext);

interface AccessibilityProviderProps {
  children: ReactNode;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children }) => {
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const reducedMotion = useReducedMotion();

  // Persist preferences
  useEffect(() => {
    const savedHighContrast = localStorage.getItem('a11y-high-contrast');
    const savedLargeText = localStorage.getItem('a11y-large-text');
    
    if (savedHighContrast) setHighContrast(savedHighContrast === 'true');
    if (savedLargeText) setLargeText(savedLargeText === 'true');
  }, []);

  useEffect(() => {
    localStorage.setItem('a11y-high-contrast', highContrast.toString());
    localStorage.setItem('a11y-large-text', largeText.toString());
    
    // Apply classes to document
    document.documentElement.classList.toggle('high-contrast', highContrast);
    document.documentElement.classList.toggle('large-text', largeText);
  }, [highContrast, largeText]);

  return (
    <AccessibilityContext.Provider
      value={{
        highContrast,
        setHighContrast,
        largeText,
        setLargeText,
        reducedMotion,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

// ============================================================================
// ACCESSIBILITY SETTINGS PANEL
// ============================================================================

export const AccessibilitySettings: React.FC = () => {
  const { highContrast, setHighContrast, largeText, setLargeText, reducedMotion } = useAccessibility();

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        Accessibility Settings
      </h2>
      
      <div className="space-y-4">
        {/* High Contrast */}
        <div className="flex items-center justify-between">
          <div>
            <label
              htmlFor="high-contrast"
              className="font-medium text-gray-700"
            >
              High Contrast Mode
            </label>
            <p className="text-sm text-gray-500">
              Increases color contrast for better visibility
            </p>
          </div>
          <button
            id="high-contrast"
            role="switch"
            aria-checked={highContrast}
            onClick={() => setHighContrast(!highContrast)}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full
              transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500
              ${highContrast ? 'bg-blue-600' : 'bg-gray-200'}
            `}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white
                transition-transform
                ${highContrast ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        </div>

        {/* Large Text */}
        <div className="flex items-center justify-between">
          <div>
            <label
              htmlFor="large-text"
              className="font-medium text-gray-700"
            >
              Large Text
            </label>
            <p className="text-sm text-gray-500">
              Increases text size for better readability
            </p>
          </div>
          <button
            id="large-text"
            role="switch"
            aria-checked={largeText}
            onClick={() => setLargeText(!largeText)}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full
              transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500
              ${largeText ? 'bg-blue-600' : 'bg-gray-200'}
            `}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white
                transition-transform
                ${largeText ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        </div>

        {/* Reduced Motion (read-only) */}
        <div className="flex items-center justify-between opacity-50">
          <div>
            <span className="font-medium text-gray-700">
              Reduced Motion
            </span>
            <p className="text-sm text-gray-500">
              Respects system preference for reduced motion
            </p>
          </div>
          <span
            className={`
              px-3 py-1 rounded text-sm font-medium
              ${reducedMotion ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}
            `}
          >
            {reducedMotion ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CSS STYLES (to be included in your global CSS)
// ============================================================================

export const accessibilityStyles = `
  /* Screen reader only content */
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .sr-only:focus {
    position: static;
    width: auto;
    height: auto;
    padding: inherit;
    margin: inherit;
    overflow: visible;
    clip: auto;
    white-space: normal;
  }

  /* Focus visible styles */
  :focus-visible {
    outline: 2px solid #3b82f6;
    outline-offset: 2px;
  }

  /* High contrast mode */
  .high-contrast {
    --text-primary: #000000;
    --text-secondary: #333333;
    --bg-primary: #ffffff;
    --bg-secondary: #f0f0f0;
    --border-color: #000000;
    --focus-color: #0000ff;
  }

  .high-contrast * {
    border-color: var(--border-color) !important;
  }

  .high-contrast button,
  .high-contrast a {
    text-decoration: underline;
  }

  /* Large text mode */
  .large-text {
    font-size: 120%;
  }

  .large-text h1 { font-size: 2.4em; }
  .large-text h2 { font-size: 2em; }
  .large-text h3 { font-size: 1.6em; }
  .large-text h4 { font-size: 1.4em; }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }

  /* Skip link styles */
  .skip-link {
    position: absolute;
    top: -40px;
    left: 0;
    background: #000;
    color: #fff;
    padding: 8px;
    text-decoration: none;
    z-index: 100;
  }

  .skip-link:focus {
    top: 0;
  }

  /* Print styles for accessibility */
  @media print {
    .no-print {
      display: none !important;
    }
    
    a[href]::after {
      content: " (" attr(href) ")";
    }
    
    abbr[title]::after {
      content: " (" attr(title) ")";
    }
  }
`;

// ============================================================================
// EXPORTS
// ============================================================================

export {
  // Hooks
  useFocusTrap,
  useAnnouncer,
  useKeyboardNavigation,
  
  // Components
  SkipLink,
  VisuallyHidden,
  AccessibleTooltip,
  AccessibleModal,
  AccessibleTabs,
  AccessibilityProvider,
  AccessibilitySettings,
};

// Default export
export default {
  useReducedMotion,
  useFocusTrap,
  useAnnouncer,
  useKeyboardNavigation,
  useAccessibility,
  SkipLink,
  VisuallyHidden,
  AccessibleDataTable,
  AccessibleChart,
  AccessibleMap,
  AccessibleTooltip,
  AccessibleModal,
  AccessibleTabs,
  AccessibilityProvider,
  AccessibilitySettings,
  accessibilityStyles,
};
