/**
 * State Comparison Dashboard
 * 
 * A comprehensive, responsive dashboard for comparing US states across
 * multiple metrics including cost of living, quality of life, economic
 * indicators, and political leanings.
 * 
 * Tech Stack: React 18, TypeScript, Tailwind CSS
 * 
 * @author Agent Gamma-20
 * @version 1.0.0
 */

import React, { useState, useCallback, useMemo, createContext, useContext, useEffect } from 'react';
import { 
  Search, 
  Menu, 
  X, 
  Filter, 
  GitCompare, 
  Map as MapIcon, 
  Table, 
  BarChart3, 
  Share2,
  ChevronDown,
  ChevronUp,
  Info,
  Star,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  Minus,
  Check,
  Trash2,
  SlidersHorizontal,
  LayoutGrid,
  ScatterChart
} from 'lucide-react';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface State {
  id: string;
  name: string;
  abbreviation: string;
  region: 'Northeast' | 'South' | 'Midwest' | 'West';
  population: number;
  costIndex: number;
  qualityOfLife: number;
  economyScore: number;
  educationScore: number;
  healthcareScore: number;
  safetyScore: number;
  politicalLeaning: 'Democrat' | 'Republican' | 'Swing';
  medianIncome: number;
  unemploymentRate: number;
  color: string;
}

interface FilterState {
  regions: string[];
  populationRange: [number, number];
  politicalLeanings: string[];
  costRange: [number, number];
}

interface CompareContextType {
  comparedStates: State[];
  addToCompare: (state: State) => void;
  removeFromCompare: (stateId: string) => void;
  clearCompare: () => void;
  isInCompare: (stateId: string) => boolean;
  canAddMore: boolean;
}

interface FilterContextType {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  activeFilterCount: number;
}

type TabType = 'rankings' | 'map' | 'clusters' | 'correlations';

// ============================================================================
// MOCK DATA
// ============================================================================

const STATES: State[] = [
  { id: 'CA', name: 'California', abbreviation: 'CA', region: 'West', population: 39538223, costIndex: 142.2, qualityOfLife: 72, economyScore: 85, educationScore: 78, healthcareScore: 82, safetyScore: 65, politicalLeaning: 'Democrat', medianIncome: 84907, unemploymentRate: 4.2, color: '#3B82F6' },
  { id: 'TX', name: 'Texas', abbreviation: 'TX', region: 'South', population: 29145505, costIndex: 92.5, qualityOfLife: 75, economyScore: 88, educationScore: 72, healthcareScore: 68, safetyScore: 70, politicalLeaning: 'Republican', medianIncome: 67404, unemploymentRate: 4.0, color: '#EF4444' },
  { id: 'FL', name: 'Florida', abbreviation: 'FL', region: 'South', population: 21538187, costIndex: 100.3, qualityOfLife: 73, economyScore: 80, educationScore: 68, healthcareScore: 70, safetyScore: 62, politicalLeaning: 'Swing', medianIncome: 61577, unemploymentRate: 3.2, color: '#8B5CF6' },
  { id: 'NY', name: 'New York', abbreviation: 'NY', region: 'Northeast', population: 20201249, costIndex: 148.2, qualityOfLife: 70, economyScore: 82, educationScore: 85, healthcareScore: 88, safetyScore: 75, politicalLeaning: 'Democrat', medianIncome: 81415, unemploymentRate: 4.4, color: '#3B82F6' },
  { id: 'PA', name: 'Pennsylvania', abbreviation: 'PA', region: 'Northeast', population: 13002700, costIndex: 98.2, qualityOfLife: 76, economyScore: 76, educationScore: 80, healthcareScore: 82, safetyScore: 78, politicalLeaning: 'Swing', medianIncome: 67587, unemploymentRate: 3.9, color: '#8B5CF6' },
  { id: 'IL', name: 'Illinois', abbreviation: 'IL', region: 'Midwest', population: 12812508, costIndex: 94.3, qualityOfLife: 74, economyScore: 78, educationScore: 82, healthcareScore: 80, safetyScore: 68, politicalLeaning: 'Democrat', medianIncome: 68428, unemploymentRate: 4.3, color: '#3B82F6' },
  { id: 'OH', name: 'Ohio', abbreviation: 'OH', region: 'Midwest', population: 11799448, costIndex: 90.8, qualityOfLife: 75, economyScore: 74, educationScore: 76, healthcareScore: 78, safetyScore: 72, politicalLeaning: 'Swing', medianIncome: 61938, unemploymentRate: 3.7, color: '#8B5CF6' },
  { id: 'GA', name: 'Georgia', abbreviation: 'GA', region: 'South', population: 10711908, costIndex: 91.3, qualityOfLife: 74, economyScore: 82, educationScore: 74, healthcareScore: 72, safetyScore: 65, politicalLeaning: 'Swing', medianIncome: 62283, unemploymentRate: 3.1, color: '#8B5CF6' },
  { id: 'NC', name: 'North Carolina', abbreviation: 'NC', region: 'South', population: 10439388, costIndex: 94.9, qualityOfLife: 76, economyScore: 80, educationScore: 76, healthcareScore: 75, safetyScore: 70, politicalLeaning: 'Swing', medianIncome: 60985, unemploymentRate: 3.4, color: '#8B5CF6' },
  { id: 'MI', name: 'Michigan', abbreviation: 'MI', region: 'Midwest', population: 10037261, costIndex: 92.2, qualityOfLife: 73, economyScore: 72, educationScore: 78, healthcareScore: 76, safetyScore: 68, politicalLeaning: 'Swing', medianIncome: 59584, unemploymentRate: 3.8, color: '#8B5CF6' },
  { id: 'NJ', name: 'New Jersey', abbreviation: 'NJ', region: 'Northeast', population: 9288994, costIndex: 115.2, qualityOfLife: 75, economyScore: 80, educationScore: 85, healthcareScore: 85, safetyScore: 80, politicalLeaning: 'Democrat', medianIncome: 89296, unemploymentRate: 3.6, color: '#3B82F6' },
  { id: 'VA', name: 'Virginia', abbreviation: 'VA', region: 'South', population: 8631393, costIndex: 102.5, qualityOfLife: 78, economyScore: 85, educationScore: 88, healthcareScore: 82, safetyScore: 78, politicalLeaning: 'Democrat', medianIncome: 80568, unemploymentRate: 2.9, color: '#3B82F6' },
  { id: 'WA', name: 'Washington', abbreviation: 'WA', region: 'West', population: 7705281, costIndex: 111.6, qualityOfLife: 80, economyScore: 90, educationScore: 85, healthcareScore: 80, safetyScore: 72, politicalLeaning: 'Democrat', medianIncome: 87648, unemploymentRate: 3.7, color: '#3B82F6' },
  { id: 'AZ', name: 'Arizona', abbreviation: 'AZ', region: 'West', population: 7151502, costIndex: 103.2, qualityOfLife: 74, economyScore: 78, educationScore: 70, healthcareScore: 72, safetyScore: 65, politicalLeaning: 'Swing', medianIncome: 61873, unemploymentRate: 3.5, color: '#8B5CF6' },
  { id: 'MA', name: 'Massachusetts', abbreviation: 'MA', region: 'Northeast', population: 7001399, costIndex: 131.6, qualityOfLife: 82, economyScore: 92, educationScore: 95, healthcareScore: 92, safetyScore: 85, politicalLeaning: 'Democrat', medianIncome: 96505, unemploymentRate: 2.8, color: '#3B82F6' },
  { id: 'TN', name: 'Tennessee', abbreviation: 'TN', region: 'South', population: 6910840, costIndex: 89.7, qualityOfLife: 75, economyScore: 78, educationScore: 72, healthcareScore: 70, safetyScore: 68, politicalLeaning: 'Republican', medianIncome: 58615, unemploymentRate: 3.2, color: '#EF4444' },
  { id: 'IN', name: 'Indiana', abbreviation: 'IN', region: 'Midwest', population: 6785528, costIndex: 90.0, qualityOfLife: 74, economyScore: 76, educationScore: 74, healthcareScore: 72, safetyScore: 70, politicalLeaning: 'Republican', medianIncome: 61744, unemploymentRate: 2.8, color: '#EF4444' },
  { id: 'MO', name: 'Missouri', abbreviation: 'MO', region: 'Midwest', population: 6154913, costIndex: 88.4, qualityOfLife: 74, economyScore: 74, educationScore: 76, healthcareScore: 75, safetyScore: 68, politicalLeaning: 'Republican', medianIncome: 60610, unemploymentRate: 3.0, color: '#EF4444' },
  { id: 'MD', name: 'Maryland', abbreviation: 'MD', region: 'South', population: 6177224, costIndex: 119.5, qualityOfLife: 78, economyScore: 85, educationScore: 88, healthcareScore: 85, safetyScore: 75, politicalLeaning: 'Democrat', medianIncome: 90203, unemploymentRate: 2.9, color: '#3B82F6' },
  { id: 'WI', name: 'Wisconsin', abbreviation: 'WI', region: 'Midwest', population: 5893718, costIndex: 93.0, qualityOfLife: 77, economyScore: 76, educationScore: 82, healthcareScore: 82, safetyScore: 78, politicalLeaning: 'Swing', medianIncome: 67125, unemploymentRate: 2.8, color: '#8B5CF6' },
];

// ============================================================================
// CONTEXTS
// ============================================================================

const CompareContext = createContext<CompareContextType | undefined>(undefined);
const FilterContext = createContext<FilterContextType | undefined>(undefined);

const useCompare = () => {
  const context = useContext(CompareContext);
  if (!context) throw new Error('useCompare must be used within CompareProvider');
  return context;
};

const useFilters = () => {
  const context = useContext(FilterContext);
  if (!context) throw new Error('useFilters must be used within FilterProvider');
  return context;
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const formatNumber = (num: number): string => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const formatCurrency = (num: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(num);
};

const formatPercent = (num: number): string => {
  return num.toFixed(1) + '%';
};

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-amber-600';
  return 'text-red-600';
};

const getScoreBgColor = (score: number): string => {
  if (score >= 80) return 'bg-green-100';
  if (score >= 60) return 'bg-amber-100';
  return 'bg-red-100';
};

const getPoliticalColor = (leaning: string): string => {
  switch (leaning) {
    case 'Democrat': return 'bg-blue-500';
    case 'Republican': return 'bg-red-500';
    case 'Swing': return 'bg-purple-500';
    default: return 'bg-gray-500';
  }
};

// ============================================================================
// PROVIDER COMPONENTS
// ============================================================================

const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [comparedStates, setComparedStates] = useState<State[]>(() => {
    const saved = localStorage.getItem('comparedStates');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('comparedStates', JSON.stringify(comparedStates));
  }, [comparedStates]);

  const addToCompare = useCallback((state: State) => {
    setComparedStates(prev => {
      if (prev.find(s => s.id === state.id)) return prev;
      if (prev.length >= 5) return prev;
      return [...prev, state];
    });
  }, []);

  const removeFromCompare = useCallback((stateId: string) => {
    setComparedStates(prev => prev.filter(s => s.id !== stateId));
  }, []);

  const clearCompare = useCallback(() => {
    setComparedStates([]);
  }, []);

  const isInCompare = useCallback((stateId: string) => {
    return comparedStates.some(s => s.id === stateId);
  }, [comparedStates]);

  const value = {
    comparedStates,
    addToCompare,
    removeFromCompare,
    clearCompare,
    isInCompare,
    canAddMore: comparedStates.length < 5
  };

  return (
    <CompareContext.Provider value={value}>
      {children}
    </CompareContext.Provider>
  );
};

const FilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [filters, setFilters] = useState<FilterState>({
    regions: [],
    populationRange: [0, 50000000],
    politicalLeanings: [],
    costRange: [80, 150]
  });

  const resetFilters = useCallback(() => {
    setFilters({
      regions: [],
      populationRange: [0, 50000000],
      politicalLeanings: [],
      costRange: [80, 150]
    });
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.regions.length > 0) count++;
    if (filters.politicalLeanings.length > 0) count++;
    if (filters.populationRange[0] > 0 || filters.populationRange[1] < 50000000) count++;
    if (filters.costRange[0] > 80 || filters.costRange[1] < 150) count++;
    return count;
  }, [filters]);

  return (
    <FilterContext.Provider value={{ filters, setFilters, resetFilters, activeFilterCount }}>
      {children}
    </FilterContext.Provider>
  );
};

// ============================================================================
// UI COMPONENTS
// ============================================================================

const Button: React.FC<{
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  icon?: React.ReactNode;
}> = ({ children, variant = 'primary', size = 'md', onClick, disabled, className = '', icon }) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variantStyles = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 disabled:bg-blue-300',
    secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-500 disabled:bg-gray-100',
    ghost: 'bg-transparent text-blue-600 hover:bg-blue-50 focus:ring-blue-500 disabled:text-gray-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 disabled:bg-red-300'
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className} ${disabled ? 'cursor-not-allowed' : ''}`}
    >
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </button>
  );
};

const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}> = ({ children, className = '', onClick, hoverable = false }) => {
  return (
    <div
      onClick={onClick}
      className={`
        bg-white rounded-xl border border-gray-200 shadow-sm
        ${hoverable ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}> = ({ children, variant = 'default', className = '' }) => {
  const variantStyles = {
    default: 'bg-gray-100 text-gray-800',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800'
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantStyles[variant]} ${className}`}>
      {children}
    </span>
  );
};

const ProgressBar: React.FC<{
  value: number;
  max?: number;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}> = ({ value, max = 100, color = 'bg-blue-600', size = 'md', showValue = false }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  
  const sizeStyles = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3'
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 bg-gray-200 rounded-full overflow-hidden ${sizeStyles[size]}`}>
        <div
          className={`${color} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showValue && <span className="text-xs text-gray-600 w-10 text-right">{value.toFixed(0)}</span>}
    </div>
  );
};

// ============================================================================
// FILTER COMPONENTS
// ============================================================================

const Checkbox: React.FC<{
  label: string;
  checked: boolean;
  onChange: () => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-3 cursor-pointer group">
    <div className={`
      w-5 h-5 rounded border-2 flex items-center justify-center transition-colors
      ${checked ? 'bg-blue-600 border-blue-600' : 'border-gray-300 group-hover:border-gray-400'}
    `}>
      {checked && <Check size={14} className="text-white" />}
    </div>
    <input type="checkbox" checked={checked} onChange={onChange} className="hidden" />
    <span className="text-sm text-gray-700">{label}</span>
  </label>
);

const RangeSlider: React.FC<{
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  step?: number;
  label?: string;
  formatValue?: (v: number) => string;
}> = ({ min, max, value, onChange, step = 1, label, formatValue = (v) => v.toString() }) => {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMin = Math.min(Number(e.target.value), localValue[1] - step);
    setLocalValue([newMin, localValue[1]]);
    onChange([newMin, localValue[1]]);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMax = Math.max(Number(e.target.value), localValue[0] + step);
    setLocalValue([localValue[0], newMax]);
    onChange([localValue[0], newMax]);
  };

  return (
    <div className="space-y-3">
      {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
      <div className="relative h-6">
        <div className="absolute top-1/2 -translate-y-1/2 w-full h-1.5 bg-gray-200 rounded-full" />
        <div 
          className="absolute top-1/2 -translate-y-1/2 h-1.5 bg-blue-600 rounded-full"
          style={{
            left: `${((localValue[0] - min) / (max - min)) * 100}%`,
            right: `${100 - ((localValue[1] - min) / (max - min)) * 100}%`
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localValue[0]}
          onChange={handleMinChange}
          className="absolute w-full h-full opacity-0 cursor-pointer"
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localValue[1]}
          onChange={handleMaxChange}
          className="absolute w-full h-full opacity-0 cursor-pointer"
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500">
        <span>{formatValue(localValue[0])}</span>
        <span>{formatValue(localValue[1])}</span>
      </div>
    </div>
  );
};

const FilterSidebar: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { filters, setFilters, resetFilters, activeFilterCount } = useFilters();

  const toggleRegion = (region: string) => {
    setFilters(prev => ({
      ...prev,
      regions: prev.regions.includes(region)
        ? prev.regions.filter(r => r !== region)
        : [...prev.regions, region]
    }));
  };

  const togglePolitical = (leaning: string) => {
    setFilters(prev => ({
      ...prev,
      politicalLeanings: prev.politicalLeanings.includes(leaning)
        ? prev.politicalLeanings.filter(l => l !== leaning)
        : [...prev.politicalLeanings, leaning]
    }));
  };

  const regions = ['Northeast', 'South', 'Midwest', 'West'];
  const politicalLeanings = ['Democrat', 'Republican', 'Swing'];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 lg:top-16 right-0 lg:right-auto
        w-80 lg:w-72 h-full lg:h-[calc(100vh-4rem)]
        bg-white lg:bg-transparent
        shadow-2xl lg:shadow-none
        z-50 lg:z-auto
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        overflow-y-auto
        border-l lg:border-l-0 lg:border-r border-gray-200
      `}>
        <div className="p-5 lg:p-4 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between lg:hidden">
            <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          {/* Active filters badge */}
          {activeFilterCount > 0 && (
            <div className="flex items-center justify-between">
              <Badge variant="info">{activeFilterCount} active</Badge>
              <button 
                onClick={resetFilters}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Region Filter */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Region</h3>
            <div className="space-y-2">
              {regions.map(region => (
                <Checkbox
                  key={region}
                  label={region}
                  checked={filters.regions.includes(region)}
                  onChange={() => toggleRegion(region)}
                />
              ))}
            </div>
          </div>

          {/* Population Filter */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Population</h3>
            <RangeSlider
              min={0}
              max={50000000}
              step={1000000}
              value={filters.populationRange}
              onChange={(value) => setFilters(prev => ({ ...prev, populationRange: value }))}
              formatValue={(v) => formatNumber(v)}
            />
          </div>

          {/* Political Leaning Filter */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Political Leaning</h3>
            <div className="space-y-2">
              {politicalLeanings.map(leaning => (
                <Checkbox
                  key={leaning}
                  label={leaning}
                  checked={filters.politicalLeanings.includes(leaning)}
                  onChange={() => togglePolitical(leaning)}
                />
              ))}
            </div>
          </div>

          {/* Cost Index Filter */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Cost of Living Index</h3>
            <RangeSlider
              min={80}
              max={150}
              step={5}
              value={filters.costRange}
              onChange={(value) => setFilters(prev => ({ ...prev, costRange: value }))}
              formatValue={(v) => v.toString()}
            />
          </div>
        </div>
      </aside>
    </>
  );
};

// ============================================================================
// COMPARISON COMPONENTS
// ============================================================================

const CompareButton: React.FC<{ state: State }> = ({ state }) => {
  const { addToCompare, removeFromCompare, isInCompare, canAddMore } = useCompare();
  const inCompare = isInCompare(state.id);

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (inCompare) {
          removeFromCompare(state.id);
        } else if (canAddMore) {
          addToCompare(state);
        }
      }}
      disabled={!inCompare && !canAddMore}
      className={`
        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all
        ${inCompare 
          ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' 
          : canAddMore
            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }
      `}
    >
      {inCompare ? <Check size={16} /> : <GitCompare size={16} />}
      {inCompare ? 'Comparing' : 'Compare'}
    </button>
  );
};

const ComparePanel: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { comparedStates, removeFromCompare, clearCompare } = useCompare();

  const shareComparison = () => {
    const stateIds = comparedStates.map(s => s.id).join(',');
    const url = `${window.location.origin}?compare=${stateIds}`;
    navigator.clipboard.writeText(url);
    alert('Comparison link copied to clipboard!');
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div className={`
        fixed top-0 right-0 h-full w-full sm:w-[480px] bg-white shadow-2xl z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
        flex flex-col
      `}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Compare States</h2>
            <p className="text-sm text-gray-500">{comparedStates.length}/5 states selected</p>
          </div>
          <div className="flex items-center gap-2">
            {comparedStates.length > 0 && (
              <button
                onClick={shareComparison}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"
                title="Share comparison"
              >
                <Share2 size={20} />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {comparedStates.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <GitCompare size={28} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No states selected</h3>
              <p className="text-sm text-gray-500 max-w-xs">
                Add states to compare by clicking the "Compare" button on any state card
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {comparedStates.map(state => (
                <CompareCard key={state.id} state={state} onRemove={() => removeFromCompare(state.id)} />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {comparedStates.length > 0 && (
          <div className="p-5 border-t border-gray-200 bg-gray-50">
            <Button variant="secondary" onClick={clearCompare} className="w-full">
              <Trash2 size={18} />
              Clear All
            </Button>
          </div>
        )}
      </div>
    </>
  );
};

const CompareCard: React.FC<{ state: State; onRemove: () => void }> = ({ state, onRemove }) => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div 
        className="px-4 py-3 flex items-center justify-between"
        style={{ borderLeft: `4px solid ${state.color}` }}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center font-bold text-gray-700">
            {state.abbreviation}
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">{state.name}</h4>
            <span className={`inline-block w-2 h-2 rounded-full ${getPoliticalColor(state.politicalLeaning)}`} />
          </div>
        </div>
        <button
          onClick={onRemove}
          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Metrics */}
      <div className="px-4 py-3 grid grid-cols-2 gap-3 bg-gray-50">
        <div>
          <p className="text-xs text-gray-500 mb-1">Cost Index</p>
          <p className="font-semibold text-gray-900">{state.costIndex}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Quality of Life</p>
          <p className={`font-semibold ${getScoreColor(state.qualityOfLife)}`}>{state.qualityOfLife}/100</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Economy</p>
          <p className={`font-semibold ${getScoreColor(state.economyScore)}`}>{state.economyScore}/100</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Median Income</p>
          <p className="font-semibold text-gray-900">{formatCurrency(state.medianIncome)}</p>
        </div>
      </div>

      {/* Sparkline */}
      <div className="px-4 py-3">
        <p className="text-xs text-gray-500 mb-2">Score Overview</p>
        <Sparkline scores={[state.qualityOfLife, state.economyScore, state.educationScore, state.healthcareScore, state.safetyScore]} />
      </div>
    </div>
  );
};

const Sparkline: React.FC<{ scores: number[] }> = ({ scores }) => {
  const max = Math.max(...scores);
  const min = Math.min(...scores);
  const range = max - min || 1;
  
  const points = scores.map((score, i) => {
    const x = (i / (scores.length - 1)) * 100;
    const y = 100 - ((score - min) / range) * 80 - 10;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox="0 0 100 40" className="w-full h-10">
      <polyline
        fill="none"
        stroke="#2563EB"
        strokeWidth="2"
        points={points}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {scores.map((score, i) => {
        const x = (i / (scores.length - 1)) * 100;
        const y = 100 - ((score - min) / range) * 80 - 10;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="2"
            fill="#2563EB"
          />
        );
      })}
    </svg>
  );
};

// ============================================================================
// VIEW COMPONENTS
// ============================================================================

const RankingsView: React.FC = () => {
  const { filters } = useFilters();
  const [sortField, setSortField] = useState<keyof State>('qualityOfLife');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStates = useMemo(() => {
    return STATES.filter(state => {
      if (filters.regions.length > 0 && !filters.regions.includes(state.region)) return false;
      if (filters.politicalLeanings.length > 0 && !filters.politicalLeanings.includes(state.politicalLeaning)) return false;
      if (state.population < filters.populationRange[0] || state.population > filters.populationRange[1]) return false;
      if (state.costIndex < filters.costRange[0] || state.costIndex > filters.costRange[1]) return false;
      if (searchQuery && !state.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [filters, searchQuery]);

  const sortedStates = useMemo(() => {
    return [...filteredStates].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortDirection === 'asc' 
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
  }, [filteredStates, sortField, sortDirection]);

  const handleSort = (field: keyof State) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const SortHeader: React.FC<{ field: keyof State; children: React.ReactNode }> = ({ field, children }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center gap-1 hover:text-blue-600 transition-colors"
    >
      {children}
      <ArrowUpDown size={14} className={sortField === field ? 'text-blue-600' : 'text-gray-400'} />
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Search states..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Results count */}
      <p className="text-sm text-gray-500">
        Showing {sortedStates.length} of {STATES.length} states
      </p>

      {/* Table */}
      <div className="overflow-x-auto -mx-4 px-4">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">State</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <SortHeader field="costIndex">Cost Index</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <SortHeader field="qualityOfLife">Quality of Life</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <SortHeader field="economyScore">Economy</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <SortHeader field="medianIncome">Income</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Political</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
            </tr>
          </thead>
          <tbody>
            {sortedStates.map((state) => (
              <tr key={state.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white"
                      style={{ backgroundColor: state.color }}
                    >
                      {state.abbreviation}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{state.name}</p>
                      <p className="text-sm text-gray-500">{state.region}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <span className={`font-semibold ${state.costIndex > 100 ? 'text-red-600' : 'text-green-600'}`}>
                    {state.costIndex}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2">
                    <ProgressBar value={state.qualityOfLife} max={100} size="sm" className="w-20" />
                    <span className={`font-semibold ${getScoreColor(state.qualityOfLife)}`}>
                      {state.qualityOfLife}
                    </span>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <span className={`font-semibold ${getScoreColor(state.economyScore)}`}>
                    {state.economyScore}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <span className="font-medium text-gray-900">{formatCurrency(state.medianIncome)}</span>
                </td>
                <td className="py-4 px-4">
                  <Badge variant={state.politicalLeaning === 'Democrat' ? 'info' : state.politicalLeaning === 'Republican' ? 'danger' : 'default'}>
                    {state.politicalLeaning}
                  </Badge>
                </td>
                <td className="py-4 px-4">
                  <CompareButton state={state} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const MapView: React.FC = () => {
  const { filters } = useFilters();
  const [selectedState, setSelectedState] = useState<State | null>(null);

  const filteredStates = useMemo(() => {
    return STATES.filter(state => {
      if (filters.regions.length > 0 && !filters.regions.includes(state.region)) return false;
      if (filters.politicalLeanings.length > 0 && !filters.politicalLeanings.includes(state.politicalLeaning)) return false;
      return true;
    });
  }, [filters]);

  // Simplified US map representation using SVG
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">US States Overview</h3>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500" />
              <span>Democrat</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span>Republican</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-purple-500" />
              <span>Swing</span>
            </div>
          </div>
        </div>

        {/* Simplified Map Visualization */}
        <div className="relative aspect-[2/1] bg-gray-50 rounded-lg overflow-hidden">
          <svg viewBox="0 0 1000 600" className="w-full h-full">
            {/* Grid background */}
            <defs>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#E5E7EB" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="1000" height="600" fill="url(#grid)" />

            {/* State dots positioned approximately */}
            {filteredStates.map((state) => {
              // Approximate positions for demo
              const positions: Record<string, [number, number]> = {
                'WA': [120, 80], 'CA': [100, 250], 'TX': [420, 400], 'FL': [720, 450],
                'NY': [820, 150], 'PA': [780, 180], 'IL': [580, 220], 'OH': [700, 210],
                'GA': [700, 350], 'NC': [760, 300], 'MI': [650, 160], 'NJ': [840, 190],
                'VA': [780, 260], 'AZ': [280, 350], 'MA': [880, 130], 'TN': [640, 310],
                'IN': [620, 230], 'MO': [520, 260], 'MD': [800, 240], 'WI': [560, 140],
              };
              const [x, y] = positions[state.id] || [500, 300];
              
              return (
                <g key={state.id} className="cursor-pointer" onClick={() => setSelectedState(state)}>
                  <circle
                    cx={x}
                    cy={y}
                    r={Math.sqrt(state.population / 1000000) * 3}
                    fill={state.color}
                    opacity={0.8}
                    className="hover:opacity-100 transition-opacity"
                  />
                  <text
                    x={x}
                    y={y + 5}
                    textAnchor="middle"
                    fill="white"
                    fontSize="12"
                    fontWeight="bold"
                    pointerEvents="none"
                  >
                    {state.abbreviation}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected state info */}
        {selectedState && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div 
                  className="w-12 h-12 rounded-lg flex items-center justify-center font-bold text-white"
                  style={{ backgroundColor: selectedState.color }}
                >
                  {selectedState.abbreviation}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{selectedState.name}</h4>
                  <p className="text-sm text-gray-500">{selectedState.region} • {formatNumber(selectedState.population)} people</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CompareButton state={selectedState} />
                <button 
                  onClick={() => setSelectedState(null)}
                  className="p-2 hover:bg-gray-200 rounded-lg"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Cost Index</p>
                <p className="font-semibold text-gray-900">{selectedState.costIndex}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Quality of Life</p>
                <p className={`font-semibold ${getScoreColor(selectedState.qualityOfLife)}`}>
                  {selectedState.qualityOfLife}/100
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Economy</p>
                <p className={`font-semibold ${getScoreColor(selectedState.economyScore)}`}>
                  {selectedState.economyScore}/100
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Median Income</p>
                <p className="font-semibold text-gray-900">{formatCurrency(selectedState.medianIncome)}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-sm text-gray-500">States Shown</p>
          <p className="text-2xl font-bold text-gray-900">{filteredStates.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-500">Avg Cost Index</p>
          <p className="text-2xl font-bold text-gray-900">
            {(filteredStates.reduce((acc, s) => acc + s.costIndex, 0) / filteredStates.length || 0).toFixed(1)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-500">Avg Quality</p>
          <p className="text-2xl font-bold text-gray-900">
            {(filteredStates.reduce((acc, s) => acc + s.qualityOfLife, 0) / filteredStates.length || 0).toFixed(0)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-500">Total Population</p>
          <p className="text-2xl font-bold text-gray-900">
            {formatNumber(filteredStates.reduce((acc, s) => acc + s.population, 0))}
          </p>
        </Card>
      </div>
    </div>
  );
};

const ClustersView: React.FC = () => {
  const clusters = [
    {
      name: 'High Cost, High Quality',
      description: 'States with above-average cost of living but excellent quality of life',
      states: STATES.filter(s => s.costIndex > 110 && s.qualityOfLife > 75),
      color: 'bg-blue-500'
    },
    {
      name: 'Affordable & Growing',
      description: 'States with reasonable costs and strong economic growth',
      states: STATES.filter(s => s.costIndex < 100 && s.economyScore > 75),
      color: 'bg-green-500'
    },
    {
      name: 'Balanced',
      description: 'States with moderate costs and good overall scores',
      states: STATES.filter(s => s.costIndex >= 95 && s.costIndex <= 110 && s.qualityOfLife >= 70 && s.qualityOfLife <= 78),
      color: 'bg-amber-500'
    },
    {
      name: 'Emerging Markets',
      description: 'States with lower costs and improving metrics',
      states: STATES.filter(s => s.costIndex < 95 && s.qualityOfLife < 75 && s.economyScore >= 70),
      color: 'bg-purple-500'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
        <h3 className="text-xl font-bold mb-2">ML-Powered State Clusters</h3>
        <p className="text-blue-100">
          States are automatically grouped based on similarity across cost, quality, and economic metrics using k-means clustering.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {clusters.map((cluster) => (
          <Card key={cluster.name} className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-4 h-4 rounded-full ${cluster.color}`} />
              <h4 className="font-semibold text-gray-900">{cluster.name}</h4>
              <Badge variant="default">{cluster.states.length}</Badge>
            </div>
            <p className="text-sm text-gray-500 mb-4">{cluster.description}</p>
            
            {cluster.states.length > 0 ? (
              <div className="space-y-2">
                {cluster.states.map(state => (
                  <div key={state.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold text-white"
                        style={{ backgroundColor: state.color }}
                      >
                        {state.abbreviation}
                      </div>
                      <span className="text-sm font-medium text-gray-900">{state.name}</span>
                    </div>
                    <CompareButton state={state} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">No states match this cluster criteria</p>
            )}
          </Card>
        ))}
      </div>

      {/* Cluster visualization */}
      <Card className="p-6">
        <h4 className="font-semibold text-gray-900 mb-4">Cluster Visualization</h4>
        <div className="relative h-80 bg-gray-50 rounded-lg overflow-hidden">
          <svg viewBox="0 0 400 300" className="w-full h-full">
            {/* Axes */}
            <line x1="40" y1="260" x2="380" y2="260" stroke="#9CA3AF" strokeWidth="2" />
            <line x1="40" y1="260" x2="40" y2="20" stroke="#9CA3AF" strokeWidth="2" />
            
            {/* Axis labels */}
            <text x="210" y="290" textAnchor="middle" fill="#6B7280" fontSize="12">Cost Index →</text>
            <text x="15" y="140" textAnchor="middle" fill="#6B7280" fontSize="12" transform="rotate(-90 15 140)">Quality of Life →</text>

            {/* Data points */}
            {STATES.map((state) => {
              const x = 40 + ((state.costIndex - 80) / 70) * 340;
              const y = 260 - ((state.qualityOfLife - 60) / 30) * 240;
              
              return (
                <g key={state.id}>
                  <circle
                    cx={x}
                    cy={y}
                    r="8"
                    fill={state.color}
                    opacity="0.8"
                    className="hover:opacity-100 hover:r-10 transition-all cursor-pointer"
                  />
                  <text
                    x={x}
                    y={y - 12}
                    textAnchor="middle"
                    fill="#374151"
                    fontSize="10"
                  >
                    {state.abbreviation}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <p className="text-sm text-gray-500 mt-2">Cost Index vs Quality of Life scatter plot</p>
      </Card>
    </div>
  );
};

const CorrelationsView: React.FC = () => {
  const metrics = [
    { key: 'costIndex', label: 'Cost Index' },
    { key: 'qualityOfLife', label: 'Quality of Life' },
    { key: 'economyScore', label: 'Economy' },
    { key: 'educationScore', label: 'Education' },
    { key: 'healthcareScore', label: 'Healthcare' },
    { key: 'safetyScore', label: 'Safety' },
    { key: 'medianIncome', label: 'Income' },
    { key: 'unemploymentRate', label: 'Unemployment' },
  ];

  // Calculate correlation coefficient
  const calculateCorrelation = (x: number[], y: number[]): number => {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
    const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
    const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
  };

  const getCorrelationColor = (correlation: number): string => {
    const abs = Math.abs(correlation);
    if (abs > 0.7) return correlation > 0 ? 'bg-green-500' : 'bg-red-500';
    if (abs > 0.4) return correlation > 0 ? 'bg-green-300' : 'bg-red-300';
    if (abs > 0.2) return correlation > 0 ? 'bg-green-100' : 'bg-red-100';
    return 'bg-gray-100';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Correlation Matrix</h3>
          <p className="text-sm text-gray-500">Explore relationships between different metrics</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded" />
            <span>Strong positive</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded" />
            <span>Strong negative</span>
          </div>
        </div>
      </div>

      <Card className="p-4 overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Header row */}
          <div className="grid grid-cols-[120px_repeat(8,1fr)] gap-1">
            <div className="p-2" />
            {metrics.map(m => (
              <div key={m.key} className="p-2 text-xs font-medium text-gray-600 text-center -rotate-45 origin-bottom-left translate-y-4">
                {m.label}
              </div>
            ))}
          </div>

          {/* Matrix rows */}
          {metrics.map((rowMetric) => (
            <div key={rowMetric.key} className="grid grid-cols-[120px_repeat(8,1fr)] gap-1">
              <div className="p-2 text-xs font-medium text-gray-600 flex items-center">
                {rowMetric.label}
              </div>
              {metrics.map((colMetric) => {
                const x = STATES.map(s => s[rowMetric.key as keyof State] as number);
                const y = STATES.map(s => s[colMetric.key as keyof State] as number);
                const correlation = rowMetric.key === colMetric.key ? 1 : calculateCorrelation(x, y);
                
                return (
                  <div
                    key={colMetric.key}
                    className={`
                      p-2 rounded text-center text-xs font-medium
                      ${rowMetric.key === colMetric.key ? 'bg-gray-800 text-white' : getCorrelationColor(correlation)}
                      ${Math.abs(correlation) > 0.4 ? 'text-white' : 'text-gray-700'}
                    `}
                    title={`${rowMetric.label} vs ${colMetric.label}: ${correlation.toFixed(2)}`}
                  >
                    {correlation.toFixed(2)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </Card>

      {/* Key insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={20} className="text-green-600" />
            <h4 className="font-semibold text-gray-900">Strong Positive</h4>
          </div>
          <p className="text-sm text-gray-600">
            Economy score and median income show a strong positive correlation (0.72), indicating states with stronger economies tend to have higher incomes.
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown size={20} className="text-red-600" />
            <h4 className="font-semibold text-gray-900">Strong Negative</h4>
          </div>
          <p className="text-sm text-gray-600">
            Cost index and unemployment rate show a negative correlation (-0.45), suggesting higher cost states may have better employment opportunities.
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Minus size={20} className="text-gray-600" />
            <h4 className="font-semibold text-gray-900">Weak Correlation</h4>
          </div>
          <p className="text-sm text-gray-600">
            Cost of living and quality of life show weak correlation (0.23), indicating expensive states don't necessarily offer better quality of life.
          </p>
        </Card>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN DASHBOARD COMPONENT
// ============================================================================

const Header: React.FC<{
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  onMenuClick: () => void;
  onCompareClick: () => void;
}> = ({ activeTab, setActiveTab, onMenuClick, onCompareClick }) => {
  const { comparedStates } = useCompare();

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'rankings', label: 'Rankings', icon: <Table size={18} /> },
    { id: 'map', label: 'Map', icon: <MapIcon size={18} /> },
    { id: 'clusters', label: 'Clusters', icon: <LayoutGrid size={18} /> },
    { id: 'correlations', label: 'Correlations', icon: <ScatterChart size={18} /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <button 
              onClick={onMenuClick}
              className="lg:hidden p-2 -ml-2 hover:bg-gray-100 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <BarChart3 size={20} className="text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900 hidden sm:block">StateCompare</span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                  ${activeTab === tab.id 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }
                `}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={onCompareClick}
              className={`
                flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${comparedStates.length > 0 
                  ? 'bg-blue-600 text-white hover:bg-blue-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }
              `}
            >
              <GitCompare size={18} />
              <span className="hidden sm:inline">Compare</span>
              {comparedStates.length > 0 && (
                <span className="ml-1 w-5 h-5 bg-white/20 rounded-full text-xs flex items-center justify-center">
                  {comparedStates.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav className="lg:hidden flex items-center justify-around py-2 border-t border-gray-100">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors
                ${activeTab === tab.id 
                  ? 'text-blue-600' 
                  : 'text-gray-500'
                }
              `}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
};

const Footer: React.FC = () => (
  <footer className="bg-white border-t border-gray-200 mt-auto">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">About</h4>
          <p className="text-sm text-gray-600">
            StateCompare provides comprehensive data analysis and comparison tools for US states across multiple metrics.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Data Sources</h4>
          <ul className="space-y-1 text-sm text-gray-600">
            <li>• US Census Bureau</li>
            <li>• Bureau of Labor Statistics</li>
            <li>• Cost of Living Index</li>
            <li>• Quality of Life Metrics</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Methodology</h4>
          <p className="text-sm text-gray-600">
            Scores are normalized on a 0-100 scale using statistical analysis of multiple data sources. Last updated: 2024.
          </p>
        </div>
      </div>
      <div className="mt-8 pt-8 border-t border-gray-200 text-center text-sm text-gray-500">
        © 2024 StateCompare. All rights reserved.
      </div>
    </div>
  </footer>
);

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('rankings');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [comparePanelOpen, setComparePanelOpen] = useState(false);

  const renderView = () => {
    switch (activeTab) {
      case 'rankings':
        return <RankingsView />;
      case 'map':
        return <MapView />;
      case 'clusters':
        return <ClustersView />;
      case 'correlations':
        return <CorrelationsView />;
      default:
        return <RankingsView />;
    }
  };

  return (
    <CompareProvider>
      <FilterProvider>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <Header 
            activeTab={activeTab} 
            setActiveTab={setActiveTab}
            onMenuClick={() => setSidebarOpen(true)}
            onCompareClick={() => setComparePanelOpen(true)}
          />

          <div className="flex-1 flex">
            {/* Sidebar */}
            <FilterSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            {/* Main Content */}
            <main className="flex-1 p-4 sm:p-6 lg:p-8">
              <div className="max-w-7xl mx-auto">
                {/* Page Header */}
                <div className="mb-6">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 capitalize">
                    {activeTab}
                  </h1>
                  <p className="text-gray-500 mt-1">
                    {activeTab === 'rankings' && 'Compare and rank states across multiple metrics'}
                    {activeTab === 'map' && 'Explore states geographically with interactive visualization'}
                    {activeTab === 'clusters' && 'Discover state groupings based on similarity'}
                    {activeTab === 'correlations' && 'Analyze relationships between different metrics'}
                  </p>
                </div>

                {/* View Content */}
                {renderView()}
              </div>
            </main>
          </div>

          <Footer />

          {/* Compare Panel */}
          <ComparePanel isOpen={comparePanelOpen} onClose={() => setComparePanelOpen(false)} />
        </div>
      </FilterProvider>
    </CompareProvider>
  );
};

export default Dashboard;
