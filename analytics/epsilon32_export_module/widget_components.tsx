/**
 * Widget Components - Epsilon-32 Export System
 * Embeddable widgets for state rankings, comparisons, and maps
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';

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

export interface WidgetConfig {
  apiEndpoint: string;
  apiKey?: string;
  theme?: 'light' | 'dark';
  primaryColor?: string;
  maxItems?: number;
  showTrends?: boolean;
  allowSorting?: boolean;
  allowFiltering?: boolean;
}

export interface RankingWidgetProps {
  config: WidgetConfig;
  title?: string;
  height?: string;
}

export interface ComparisonWidgetProps {
  config: WidgetConfig;
  stateCodes: string[];
  indicators?: string[];
  title?: string;
}

export interface MapWidgetProps {
  config: WidgetConfig;
  indicator?: string;
  colorScale?: string[];
  title?: string;
}

// Styles
const WIDGET_STYLES = {
  container: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    backgroundColor: '#ffffff'
  },
  header: {
    padding: '16px 20px',
    backgroundColor: '#1a365d',
    color: '#ffffff',
    fontSize: '16px',
    fontWeight: 600
  },
  content: {
    padding: '16px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: '14px'
  },
  tableHeader: {
    backgroundColor: '#f7fafc',
    color: '#4a5568',
    fontWeight: 600,
    textAlign: 'left' as const,
    padding: '12px',
    borderBottom: '2px solid #e2e8f0'
  },
  tableCell: {
    padding: '12px',
    borderBottom: '1px solid #e2e8f0'
  },
  rank: {
    fontWeight: 700,
    color: '#2c5282',
    width: '50px'
  },
  score: {
    fontWeight: 600,
    color: '#38a169'
  },
  trendUp: {
    color: '#38a169'
  },
  trendDown: {
    color: '#e53e3e'
  },
  trendStable: {
    color: '#718096'
  },
  footer: {
    padding: '12px 16px',
    backgroundColor: '#f7fafc',
    fontSize: '12px',
    color: '#718096',
    textAlign: 'center' as const
  },
  loading: {
    padding: '40px',
    textAlign: 'center' as const,
    color: '#718096'
  },
  error: {
    padding: '20px',
    textAlign: 'center' as const,
    color: '#e53e3e'
  }
};

/**
 * State Ranking Widget
 * Embeddable iframe widget showing state rankings
 */
export const StateRankingWidget: React.FC<RankingWidgetProps> = ({
  config,
  title = 'State Rankings',
  height = '500px'
}) => {
  const [states, setStates] = useState<StateData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<'rank' | 'score' | 'name'>('rank');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchData();
  }, [config.apiEndpoint]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers: Record<string, string> = {};
      if (config.apiKey) {
        headers['X-API-Key'] = config.apiKey;
      }
      
      const response = await fetch(`${config.apiEndpoint}/rankings`, { headers });
      if (!response.ok) throw new Error('Failed to fetch rankings');
      
      const data = await response.json();
      setStates(data.states.slice(0, config.maxItems || 50));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: 'rank' | 'score' | 'name') => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const sortedStates = [...states].sort((a, b) => {
    let comparison = 0;
    switch (sortKey) {
      case 'rank':
        comparison = a.rank - b.rank;
        break;
      case 'score':
        comparison = b.score - a.score;
        break;
      case 'name':
        comparison = a.stateName.localeCompare(b.stateName);
        break;
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case 'up': return '↑';
      case 'down': return '↓';
      default: return '→';
    }
  };

  const getTrendStyle = (trend?: string) => {
    switch (trend) {
      case 'up': return WIDGET_STYLES.trendUp;
      case 'down': return WIDGET_STYLES.trendDown;
      default: return WIDGET_STYLES.trendStable;
    }
  };

  return (
    <div style={{ ...WIDGET_STYLES.container, height }}>
      <div style={WIDGET_STYLES.header}>
        {title}
      </div>
      
      <div style={WIDGET_STYLES.content}>
        {loading && (
          <div style={WIDGET_STYLES.loading}>
            Loading rankings...
          </div>
        )}
        
        {error && (
          <div style={WIDGET_STYLES.error}>
            Error: {error}
          </div>
        )}
        
        {!loading && !error && (
          <table style={WIDGET_STYLES.table}>
            <thead>
              <tr>
                <th 
                  style={{ ...WIDGET_STYLES.tableHeader, cursor: config.allowSorting ? 'pointer' : 'default' }}
                  onClick={() => config.allowSorting && handleSort('rank')}
                >
                  Rank {sortKey === 'rank' && (sortOrder === 'asc' ? '▲' : '▼')}
                </th>
                <th 
                  style={{ ...WIDGET_STYLES.tableHeader, cursor: config.allowSorting ? 'pointer' : 'default' }}
                  onClick={() => config.allowSorting && handleSort('name')}
                >
                  State {sortKey === 'name' && (sortOrder === 'asc' ? '▲' : '▼')}
                </th>
                <th 
                  style={{ ...WIDGET_STYLES.tableHeader, cursor: config.allowSorting ? 'pointer' : 'default' }}
                  onClick={() => config.allowSorting && handleSort('score')}
                >
                  Score {sortKey === 'score' && (sortOrder === 'asc' ? '▲' : '▼')}
                </th>
                {config.showTrends && (
                  <th style={WIDGET_STYLES.tableHeader}>Trend</th>
                )}
              </tr>
            </thead>
            <tbody>
              {sortedStates.map((state) => (
                <tr key={state.stateCode}>
                  <td style={{ ...WIDGET_STYLES.tableCell, ...WIDGET_STYLES.rank }}>
                    #{state.rank}
                  </td>
                  <td style={WIDGET_STYLES.tableCell}>
                    {state.stateName}
                  </td>
                  <td style={{ ...WIDGET_STYLES.tableCell, ...WIDGET_STYLES.score }}>
                    {state.score.toFixed(1)}
                  </td>
                  {config.showTrends && (
                    <td style={{ ...WIDGET_STYLES.tableCell, ...getTrendStyle(state.trend) }}>
                      {getTrendIcon(state.trend)} {state.change !== undefined && `${state.change > 0 ? '+' : ''}${state.change}`}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      <div style={WIDGET_STYLES.footer}>
        Data from State Analytics Dashboard • {new Date().toLocaleDateString()}
      </div>
    </div>
  );
};

/**
 * State Comparison Widget
 * Embeddable widget for comparing specific states
 */
export const StateComparisonWidget: React.FC<ComparisonWidgetProps> = ({
  config,
  stateCodes,
  indicators = [],
  title = 'State Comparison'
}) => {
  const [comparisonData, setComparisonData] = useState<StateData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchComparisonData();
  }, [stateCodes.join(','), config.apiEndpoint]);

  const fetchComparisonData = async () => {
    try {
      setLoading(true);
      const headers: Record<string, string> = {};
      if (config.apiKey) {
        headers['X-API-Key'] = config.apiKey;
      }
      
      const response = await fetch(
        `${config.apiEndpoint}/compare?states=${stateCodes.join(',')}`,
        { headers }
      );
      if (!response.ok) throw new Error('Failed to fetch comparison data');
      
      const data = await response.json();
      setComparisonData(data.states);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const indicatorKeys = indicators.length > 0 
    ? indicators 
    : Object.keys(comparisonData[0]?.indicators || {});

  return (
    <div style={WIDGET_STYLES.container}>
      <div style={WIDGET_STYLES.header}>
        {title}
      </div>
      
      <div style={WIDGET_STYLES.content}>
        {loading && (
          <div style={WIDGET_STYLES.loading}>
            Loading comparison...
          </div>
        )}
        
        {error && (
          <div style={WIDGET_STYLES.error}>
            Error: {error}
          </div>
        )}
        
        {!loading && !error && (
          <table style={WIDGET_STYLES.table}>
            <thead>
              <tr>
                <th style={WIDGET_STYLES.tableHeader}>Metric</th>
                {comparisonData.map(state => (
                  <th key={state.stateCode} style={WIDGET_STYLES.tableHeader}>
                    {state.stateName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ ...WIDGET_STYLES.tableCell, fontWeight: 600 }}>Overall Rank</td>
                {comparisonData.map(state => (
                  <td key={state.stateCode} style={WIDGET_STYLES.tableCell}>
                    #{state.rank}
                  </td>
                ))}
              </tr>
              <tr>
                <td style={{ ...WIDGET_STYLES.tableCell, fontWeight: 600 }}>Overall Score</td>
                {comparisonData.map(state => (
                  <td key={state.stateCode} style={{ ...WIDGET_STYLES.tableCell, ...WIDGET_STYLES.score }}>
                    {state.score.toFixed(1)}
                  </td>
                ))}
              </tr>
              {indicatorKeys.map(key => (
                <tr key={key}>
                  <td style={{ ...WIDGET_STYLES.tableCell, fontWeight: 600 }}>
                    {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </td>
                  {comparisonData.map(state => (
                    <td key={state.stateCode} style={WIDGET_STYLES.tableCell}>
                      {state.indicators[key] !== undefined 
                        ? typeof state.indicators[key] === 'number' 
                          ? (state.indicators[key] as number).toFixed(2)
                          : state.indicators[key]
                        : 'N/A'
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      <div style={WIDGET_STYLES.footer}>
        Data from State Analytics Dashboard • {new Date().toLocaleDateString()}
      </div>
    </div>
  );
};

/**
 * Mini Map Widget
 * Embeddable choropleth map widget
 */
export const MiniMapWidget: React.FC<MapWidgetProps> = ({
  config,
  indicator = 'overall_score',
  colorScale = ['#e2e8f0', '#90cdf4', '#4299e1', '#2b6cb0', '#1a365d'],
  title = 'State Performance Map'
}) => {
  const [mapData, setMapData] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Simplified US state paths (approximate)
  const statePaths: Record<string, string> = {
    AL: 'M420,280 L440,280 L445,310 L425,315 Z',
    AK: 'M100,320 L180,320 L180,360 L100,360 Z',
    AZ: 'M150,220 L200,220 L200,280 L150,280 Z',
    AR: 'M350,260 L380,260 L380,290 L350,290 Z',
    CA: 'M50,150 L120,150 L120,250 L50,250 Z',
    CO: 'M200,180 L250,180 L250,230 L200,230 Z',
    CT: 'M520,140 L540,140 L540,160 L520,160 Z',
    DE: 'M500,180 L520,180 L520,200 L500,200 Z',
    FL: 'M420,320 L480,320 L470,360 L430,360 Z',
    GA: 'M440,260 L470,260 L470,290 L440,290 Z',
    HI: 'M200,380 L260,380 L260,400 L200,400 Z',
    ID: 'M120,80 L160,80 L160,150 L120,150 Z',
    IL: 'M380,180 L410,180 L410,230 L380,230 Z',
    IN: 'M410,180 L440,180 L440,220 L410,220 Z',
    IA: 'M330,150 L380,150 L380,180 L330,180 Z',
    KS: 'M280,200 L330,200 L330,240 L280,240 Z',
    KY: 'M400,230 L450,230 L450,260 L400,260 Z',
    LA: 'M340,300 L390,300 L390,330 L340,330 Z',
    ME: 'M540,80 L560,80 L560,130 L540,130 Z',
    MD: 'M480,180 L510,180 L510,200 L480,200 Z',
    MA: 'M520,120 L550,120 L550,140 L520,140 Z',
    MI: 'M400,120 L440,120 L440,180 L400,180 Z',
    MN: 'M330,80 L380,80 L380,150 L330,150 Z',
    MS: 'M360,280 L390,280 L390,310 L360,310 Z',
    MO: 'M330,200 L380,200 L380,260 L330,260 Z',
    MT: 'M180,50 L280,50 L280,100 L180,100 Z',
    NE: 'M280,160 L330,160 L330,200 L280,200 Z',
    NV: 'M80,150 L150,150 L150,220 L80,220 Z',
    NH: 'M530,100 L550,100 L550,130 L530,130 Z',
    NJ: 'M500,160 L520,160 L520,180 L500,180 Z',
    NM: 'M180,250 L230,250 L230,300 L180,300 Z',
    NY: 'M480,120 L530,120 L530,160 L480,160 Z',
    NC: 'M460,240 L500,240 L500,270 L460,270 Z',
    ND: 'M280,50 L330,50 L330,100 L280,100 Z',
    OH: 'M430,180 L470,180 L470,220 L430,220 Z',
    OK: 'M280,260 L340,260 L340,300 L280,300 Z',
    OR: 'M80,100 L150,100 L150,150 L80,150 Z',
    PA: 'M460,160 L500,160 L500,200 L460,200 Z',
    RI: 'M540,140 L555,140 L555,155 L540,155 Z',
    SC: 'M470,270 L500,270 L500,300 L470,300 Z',
    SD: 'M280,100 L330,100 L330,160 L280,160 Z',
    TN: 'M390,250 L450,250 L450,280 L390,280 Z',
    TX: 'M250,280 L350,280 L350,360 L250,360 Z',
    UT: 'M150,180 L200,180 L200,250 L150,250 Z',
    VT: 'M520,100 L540,100 L540,130 L520,130 Z',
    VA: 'M460,210 L500,210 L500,250 L460,250 Z',
    WA: 'M80,50 L150,50 L150,100 L80,100 Z',
    WV: 'M440,200 L470,200 L470,230 L440,230 Z',
    WI: 'M360,100 L400,100 L400,150 L360,150 Z',
    WY: 'M200,130 L250,130 L250,180 L200,180 Z',
    DC: 'M490,200 L500,200 L500,210 L490,210 Z'
  };

  useEffect(() => {
    fetchMapData();
  }, [config.apiEndpoint, indicator]);

  const fetchMapData = async () => {
    try {
      setLoading(true);
      const headers: Record<string, string> = {};
      if (config.apiKey) {
        headers['X-API-Key'] = config.apiKey;
      }
      
      const response = await fetch(
        `${config.apiEndpoint}/map?indicator=${indicator}`,
        { headers }
      );
      if (!response.ok) throw new Error('Failed to fetch map data');
      
      const data = await response.json();
      setMapData(data.values);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const getColor = (value: number): string => {
    const values = Object.values(mapData);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min;
    
    if (range === 0) return colorScale[0];
    
    const normalized = (value - min) / range;
    const index = Math.min(
      Math.floor(normalized * colorScale.length),
      colorScale.length - 1
    );
    return colorScale[index];
  };

  return (
    <div style={WIDGET_STYLES.container}>
      <div style={WIDGET_STYLES.header}>
        {title}
      </div>
      
      <div style={WIDGET_STYLES.content}>
        {loading && (
          <div style={WIDGET_STYLES.loading}>
            Loading map...
          </div>
        )}
        
        {error && (
          <div style={WIDGET_STYLES.error}>
            Error: {error}
          </div>
        )}
        
        {!loading && !error && (
          <div style={{ position: 'relative' }}>
            <svg 
              ref={svgRef}
              viewBox="0 0 600 450" 
              style={{ width: '100%', height: 'auto' }}
            >
              {Object.entries(statePaths).map(([code, path]) => {
                const value = mapData[code];
                const color = value !== undefined ? getColor(value) : '#e2e8f0';
                
                return (
                  <path
                    key={code}
                    d={path}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth="1"
                    style={{
                      cursor: 'pointer',
                      transition: 'fill 0.2s',
                      opacity: hoveredState === code ? 0.8 : 1
                    }}
                    onMouseEnter={() => setHoveredState(code)}
                    onMouseLeave={() => setHoveredState(null)}
                  />
                );
              })}
            </svg>
            
            {hoveredState && (
              <div
                style={{
                  position: 'absolute',
                  backgroundColor: 'rgba(0,0,0,0.8)',
                  color: 'white',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  pointerEvents: 'none',
                  zIndex: 1000
                }}
              >
                <strong>{hoveredState}</strong>
                <br />
                {mapData[hoveredState]?.toFixed(2) || 'N/A'}
              </div>
            )}
            
            {/* Legend */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              marginTop: '16px',
              gap: '8px'
            }}>
              <span style={{ fontSize: '12px', color: '#718096' }}>Low</span>
              {colorScale.map((color, i) => (
                <div
                  key={i}
                  style={{
                    width: '30px',
                    height: '15px',
                    backgroundColor: color
                  }}
                />
              ))}
              <span style={{ fontSize: '12px', color: '#718096' }}>High</span>
            </div>
          </div>
        )}
      </div>
      
      <div style={WIDGET_STYLES.footer}>
        Data from State Analytics Dashboard • {new Date().toLocaleDateString()}
      </div>
    </div>
  );
};

/**
 * Generate embed code for widget
 */
export function generateEmbedCode(
  widgetType: 'ranking' | 'comparison' | 'map',
  config: WidgetConfig,
  options: {
    width?: string;
    height?: string;
    title?: string;
  } = {}
): string {
  const { width = '100%', height = '500px', title } = options;
  
  const params = new URLSearchParams({
    type: widgetType,
    endpoint: config.apiEndpoint,
    theme: config.theme || 'light',
    maxItems: String(config.maxItems || 50),
    showTrends: String(config.showTrends || false),
    ...(title && { title })
  });
  
  if (config.apiKey) {
    params.append('key', config.apiKey);
  }
  
  return `<iframe
  src="https://analytics.example.com/embed?${params.toString()}"
  width="${width}"
  height="${height}"
  frameborder="0"
  style="border: none; border-radius: 8px;"
  title="${title || 'State Analytics Widget'}"
></iframe>`;
}

/**
 * Widget container for iframe embedding
 */
export const EmbeddableWidget: React.FC<{
  type: 'ranking' | 'comparison' | 'map';
  config: WidgetConfig;
}> = ({ type, config }) => {
  switch (type) {
    case 'ranking':
      return <StateRankingWidget config={config} />;
    case 'comparison':
      return <StateComparisonWidget config={config} stateCodes={[]} />;
    case 'map':
      return <MiniMapWidget config={config} />;
    default:
      return <div>Unknown widget type</div>;
  }
};

export default {
  StateRankingWidget,
  StateComparisonWidget,
  MiniMapWidget,
  generateEmbedCode,
  EmbeddableWidget
};
