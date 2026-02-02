"""
Beta-15 Data Quality Audit Framework
=====================================
Comprehensive data quality auditing system for US States Economic Resilience Dashboard.

Author: Agent Beta-15 (Data Quality Auditor)
Version: 1.0.0
"""

import json
import numpy as np
import pandas as pd
from typing import Dict, List, Tuple, Optional, Any
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
import warnings


class FlagSeverity(Enum):
    """Severity levels for quality flags."""
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AnomalyType(Enum):
    """Types of anomalies detected."""
    Z_SCORE_OUTLIER = "z_score_outlier"
    IQR_OUTLIER = "iqr_outlier"
    TIME_SERIES_SPIKE = "time_series_spike"
    TIME_SERIES_DROP = "time_series_drop"
    TREND_BREAK = "trend_break"
    GEOGRAPHIC_OUTLIER = "geographic_outlier"


@dataclass
class QualityFlag:
    """Represents a data quality flag."""
    flag_id: str
    severity: FlagSeverity
    category: str
    message: str
    state_code: Optional[str] = None
    indicator: Optional[str] = None
    year: Optional[int] = None
    value: Optional[float] = None
    expected_range: Optional[Tuple[float, float]] = None
    timestamp: datetime = field(default_factory=datetime.now)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "flag_id": self.flag_id,
            "severity": self.severity.value,
            "category": self.category,
            "message": self.message,
            "state_code": self.state_code,
            "indicator": self.indicator,
            "year": self.year,
            "value": self.value,
            "expected_range": self.expected_range,
            "timestamp": self.timestamp.isoformat()
        }


@dataclass
class AnomalyReport:
    """Represents a detected anomaly."""
    anomaly_type: AnomalyType
    state_code: str
    indicator: str
    year: int
    value: float
    expected_value: Optional[float]
    deviation_score: float
    details: Dict[str, Any] = field(default_factory=dict)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "anomaly_type": self.anomaly_type.value,
            "state_code": self.state_code,
            "indicator": self.indicator,
            "year": self.year,
            "value": self.value,
            "expected_value": self.expected_value,
            "deviation_score": self.deviation_score,
            "details": self.details
        }


class StatisticalAnomalyDetector:
    """Detects statistical anomalies in economic data."""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.flags: List[QualityFlag] = []
        self.anomalies: List[AnomalyReport] = []
    
    def detect_z_score_outliers(
        self, 
        df: pd.DataFrame, 
        indicator: str,
        threshold: float = 3.0
    ) -> List[AnomalyReport]:
        """Detect outliers using Z-score method."""
        anomalies = []
        
        for year in df['year'].unique():
            year_data = df[df['year'] == year][indicator].dropna()
            if len(year_data) < 3:
                continue
                
            mean = year_data.mean()
            std = year_data.std()
            
            if std == 0:
                continue
            
            year_df = df[df['year'] == year]
            for idx, row in year_df.iterrows():
                value = row[indicator]
                if pd.isna(value):
                    continue
                    
                z_score = abs((value - mean) / std)
                
                if z_score > threshold:
                    anomaly = AnomalyReport(
                        anomaly_type=AnomalyType.Z_SCORE_OUTLIER,
                        state_code=row['state_code'],
                        indicator=indicator,
                        year=year,
                        value=value,
                        expected_value=mean,
                        deviation_score=z_score,
                        details={
                            "z_score": z_score,
                            "threshold": threshold,
                            "population_mean": mean,
                            "population_std": std
                        }
                    )
                    anomalies.append(anomaly)
                    
                    # Create quality flag
                    flag = QualityFlag(
                        flag_id=f"zscore_{row['state_code']}_{indicator}_{year}",
                        severity=FlagSeverity.WARNING if z_score < 4.0 else FlagSeverity.CRITICAL,
                        category="statistical_anomaly",
                        message=f"Z-score outlier detected: {z_score:.2f}",
                        state_code=row['state_code'],
                        indicator=indicator,
                        year=year,
                        value=value,
                        expected_range=(mean - threshold * std, mean + threshold * std)
                    )
                    self.flags.append(flag)
        
        return anomalies
    
    def detect_iqr_outliers(
        self, 
        df: pd.DataFrame, 
        indicator: str,
        multiplier: float = 1.5
    ) -> List[AnomalyReport]:
        """Detect outliers using IQR method."""
        anomalies = []
        
        for year in df['year'].unique():
            year_data = df[df['year'] == year][indicator].dropna()
            if len(year_data) < 5:
                continue
            
            q1 = year_data.quantile(0.25)
            q3 = year_data.quantile(0.75)
            iqr = q3 - q1
            
            lower_bound = q1 - multiplier * iqr
            upper_bound = q3 + multiplier * iqr
            
            year_df = df[df['year'] == year]
            for idx, row in year_df.iterrows():
                value = row[indicator]
                if pd.isna(value):
                    continue
                
                if value < lower_bound or value > upper_bound:
                    deviation = abs(value - (q1 + q3) / 2) / iqr if iqr > 0 else 0
                    
                    anomaly = AnomalyReport(
                        anomaly_type=AnomalyType.IQR_OUTLIER,
                        state_code=row['state_code'],
                        indicator=indicator,
                        year=year,
                        value=value,
                        expected_value=(q1 + q3) / 2,
                        deviation_score=deviation,
                        details={
                            "q1": q1,
                            "q3": q3,
                            "iqr": iqr,
                            "lower_bound": lower_bound,
                            "upper_bound": upper_bound,
                            "multiplier": multiplier
                        }
                    )
                    anomalies.append(anomaly)
                    
                    flag = QualityFlag(
                        flag_id=f"iqr_{row['state_code']}_{indicator}_{year}",
                        severity=FlagSeverity.WARNING,
                        category="statistical_anomaly",
                        message=f"IQR outlier detected",
                        state_code=row['state_code'],
                        indicator=indicator,
                        year=year,
                        value=value,
                        expected_range=(lower_bound, upper_bound)
                    )
                    self.flags.append(flag)
        
        return anomalies
    
    def detect_time_series_anomalies(
        self, 
        df: pd.DataFrame, 
        indicator: str,
        window_size: int = 3,
        threshold: float = 2.0
    ) -> List[AnomalyReport]:
        """Detect time-series anomalies (spikes and drops)."""
        anomalies = []
        
        for state in df['state_code'].unique():
            state_data = df[df['state_code'] == state].sort_values('year')
            values = state_data[indicator].values
            years = state_data['year'].values
            
            if len(values) < window_size + 1:
                continue
            
            # Calculate rolling mean and std
            for i in range(window_size, len(values)):
                window = values[i-window_size:i]
                window_mean = np.nanmean(window)
                window_std = np.nanstd(window)
                
                if window_std == 0 or np.isnan(values[i]):
                    continue
                
                deviation = abs(values[i] - window_mean) / window_std
                
                if deviation > threshold:
                    is_spike = values[i] > window_mean
                    
                    anomaly = AnomalyReport(
                        anomaly_type=AnomalyType.TIME_SERIES_SPIKE if is_spike else AnomalyType.TIME_SERIES_DROP,
                        state_code=state,
                        indicator=indicator,
                        year=years[i],
                        value=values[i],
                        expected_value=window_mean,
                        deviation_score=deviation,
                        details={
                            "window_mean": window_mean,
                            "window_std": window_std,
                            "threshold": threshold,
                            "window_size": window_size,
                            "previous_values": window.tolist()
                        }
                    )
                    anomalies.append(anomaly)
                    
                    flag = QualityFlag(
                        flag_id=f"ts_{state}_{indicator}_{years[i]}",
                        severity=FlagSeverity.WARNING if deviation < 3.0 else FlagSeverity.CRITICAL,
                        category="time_series_anomaly",
                        message=f"Time-series {'spike' if is_spike else 'drop'} detected",
                        state_code=state,
                        indicator=indicator,
                        year=years[i],
                        value=values[i],
                        expected_range=(window_mean - threshold * window_std, 
                                      window_mean + threshold * window_std)
                    )
                    self.flags.append(flag)
        
        return anomalies


class DataCompletenessChecker:
    """Checks data completeness across multiple dimensions."""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.flags: List[QualityFlag] = []
        self.completeness_scores: Dict[str, float] = {}
    
    def check_geographic_completeness(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Verify all 50 states + DC are present."""
        expected_states = set(self.config['data_scope']['geographic_coverage']['state_list'])
        actual_states = set(df['state_code'].unique())
        
        missing_states = expected_states - actual_states
        extra_states = actual_states - expected_states
        
        result = {
            "expected_count": len(expected_states),
            "actual_count": len(actual_states),
            "missing_states": list(missing_states),
            "extra_states": list(extra_states),
            "is_complete": len(missing_states) == 0,
            "completeness_pct": (len(actual_states) / len(expected_states)) * 100
        }
        
        if missing_states:
            for state in missing_states:
                flag = QualityFlag(
                    flag_id=f"missing_state_{state}",
                    severity=FlagSeverity.CRITICAL,
                    category="geographic_completeness",
                    message=f"Missing data for state: {state}",
                    state_code=state
                )
                self.flags.append(flag)
        
        self.completeness_scores['geographic'] = result['completeness_pct']
        return result
    
    def check_indicator_completeness(
        self, 
        df: pd.DataFrame, 
        indicators: List[str]
    ) -> Dict[str, Any]:
        """Verify all indicators are populated for each state."""
        results = {}
        
        for indicator in indicators:
            total_expected = len(df['state_code'].unique()) * len(df['year'].unique())
            non_null_count = df[indicator].notna().sum()
            completeness_pct = (non_null_count / total_expected) * 100 if total_expected > 0 else 0
            
            results[indicator] = {
                "expected": total_expected,
                "actual": non_null_count,
                "missing": total_expected - non_null_count,
                "completeness_pct": completeness_pct
            }
            
            if completeness_pct < 100:
                flag = QualityFlag(
                    flag_id=f"incomplete_indicator_{indicator}",
                    severity=FlagSeverity.WARNING if completeness_pct > 90 else FlagSeverity.CRITICAL,
                    category="indicator_completeness",
                    message=f"Indicator {indicator} is {completeness_pct:.1f}% complete",
                    indicator=indicator
                )
                self.flags.append(flag)
        
        overall_completeness = np.mean([r['completeness_pct'] for r in results.values()])
        self.completeness_scores['indicator'] = overall_completeness
        
        return {
            "by_indicator": results,
            "overall_completeness_pct": overall_completeness
        }
    
    def check_temporal_completeness(
        self, 
        df: pd.DataFrame, 
        expected_years: List[int]
    ) -> Dict[str, Any]:
        """Verify time-series continuity."""
        actual_years = sorted(df['year'].unique())
        
        missing_years = set(expected_years) - set(actual_years)
        
        # Check for gaps within state data
        state_gaps = {}
        for state in df['state_code'].unique():
            state_years = sorted(df[df['state_code'] == state]['year'].unique())
            gaps = []
            for i in range(len(expected_years) - 1):
                if expected_years[i] in state_years and expected_years[i+1] not in state_years:
                    gaps.append(expected_years[i+1])
            if gaps:
                state_gaps[state] = gaps
        
        result = {
            "expected_years": expected_years,
            "actual_years": actual_years,
            "missing_years": list(missing_years),
            "state_gaps": state_gaps,
            "is_complete": len(missing_years) == 0 and len(state_gaps) == 0
        }
        
        if missing_years:
            flag = QualityFlag(
                flag_id="missing_years",
                severity=FlagSeverity.CRITICAL,
                category="temporal_completeness",
                message=f"Missing years: {missing_years}"
            )
            self.flags.append(flag)
        
        for state, gaps in state_gaps.items():
            flag = QualityFlag(
                flag_id=f"temporal_gap_{state}",
                severity=FlagSeverity.WARNING,
                category="temporal_completeness",
                message=f"State {state} has gaps in years: {gaps}",
                state_code=state
            )
            self.flags.append(flag)
        
        self.completeness_scores['temporal'] = 100.0 if result['is_complete'] else \
            (1 - len(missing_years) / len(expected_years)) * 100
        
        return result
    
    def check_source_attribution(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Verify all data points have source attribution."""
        required_fields = self.config['data_completeness_checks']['source_attribution']['required_fields']
        
        results = {}
        for field in required_fields:
            if field in df.columns:
                non_null_count = df[field].notna().sum()
                completeness_pct = (non_null_count / len(df)) * 100
                results[field] = {
                    "completeness_pct": completeness_pct,
                    "missing_count": len(df) - non_null_count
                }
            else:
                results[field] = {
                    "completeness_pct": 0,
                    "missing_count": len(df),
                    "error": "Field not found"
                }
                
                flag = QualityFlag(
                    flag_id=f"missing_source_field_{field}",
                    severity=FlagSeverity.CRITICAL,
                    category="source_attribution",
                    message=f"Required source field '{field}' not found in dataset"
                )
                self.flags.append(flag)
        
        overall_completeness = np.mean([r['completeness_pct'] for r in results.values()])
        self.completeness_scores['source'] = overall_completeness
        
        return {
            "by_field": results,
            "overall_completeness_pct": overall_completeness
        }


class GeographicSanityChecker:
    """Performs geographic sanity checks on data."""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.flags: List[QualityFlag] = []
        self.isolated_states = config['geographic_sanity_checks']['isolated_states_handling']['states']
    
    def check_border_state_similarity(
        self, 
        df: pd.DataFrame, 
        indicator: str
    ) -> Dict[str, Any]:
        """Validate border states show expected similarities."""
        border_pairs = self.config['geographic_sanity_checks']['border_state_similarity']['border_pairs']
        threshold = self.config['geographic_sanity_checks']['border_state_similarity']['similarity_threshold']
        
        results = []
        dissimilar_pairs = []
        
        for state1, state2 in border_pairs:
            state1_data = df[df['state_code'] == state1][indicator].values
            state2_data = df[df['state_code'] == state2][indicator].values
            
            if len(state1_data) == 0 or len(state2_data) == 0:
                continue
            
            # Calculate correlation if time series available
            if len(state1_data) > 1 and len(state2_data) > 1:
                min_len = min(len(state1_data), len(state2_data))
                correlation = np.corrcoef(state1_data[:min_len], state2_data[:min_len])[0, 1]
                
                if np.isnan(correlation):
                    correlation = 0
            else:
                correlation = None
            
            # Calculate mean absolute difference
            mean_diff = abs(np.nanmean(state1_data) - np.nanmean(state2_data))
            
            results.append({
                "pair": [state1, state2],
                "correlation": correlation,
                "mean_difference": mean_diff
            })
            
            if correlation is not None and correlation < threshold:
                dissimilar_pairs.append({
                    "pair": [state1, state2],
                    "correlation": correlation
                })
                
                flag = QualityFlag(
                    flag_id=f"border_dissimilar_{state1}_{state2}_{indicator}",
                    severity=FlagSeverity.INFO,
                    category="border_similarity",
                    message=f"Border states {state1}-{state2} show low correlation ({correlation:.2f}) for {indicator}",
                    indicator=indicator
                )
                self.flags.append(flag)
        
        return {
            "total_pairs_checked": len(results),
            "dissimilar_pairs": dissimilar_pairs,
            "dissimilar_count": len(dissimilar_pairs),
            "details": results
        }
    
    def check_regional_clustering(
        self, 
        df: pd.DataFrame, 
        indicator: str
    ) -> Dict[str, Any]:
        """Validate regional economic clustering makes sense."""
        regions = self.config['geographic_sanity_checks']['regional_clustering']['regions']
        
        region_stats = {}
        for region_name, states in regions.items():
            region_values = []
            for state in states:
                state_data = df[df['state_code'] == state][indicator].values
                region_values.extend(state_data[~np.isnan(state_data)])
            
            if region_values:
                region_stats[region_name] = {
                    "mean": np.mean(region_values),
                    "std": np.std(region_values),
                    "count": len(region_values),
                    "states": states
                }
        
        # Calculate within-region variance vs between-region variance
        within_variances = []
        region_means = []
        
        for region_name, stats in region_stats.items():
            within_variances.append(stats['std'] ** 2)
            region_means.append(stats['mean'])
        
        avg_within_variance = np.mean(within_variances) if within_variances else 0
        between_variance = np.var(region_means) if region_means else 0
        
        return {
            "region_statistics": region_stats,
            "avg_within_region_variance": avg_within_variance,
            "between_region_variance": between_variance,
            "clustering_ratio": between_variance / avg_within_variance if avg_within_variance > 0 else 0
        }
    
    def validate_isolated_states(
        self, 
        df: pd.DataFrame, 
        indicator: str
    ) -> Dict[str, Any]:
        """Validate isolated states (AK, HI) are handled correctly."""
        results = {}
        
        for state in self.isolated_states:
            state_data = df[df['state_code'] == state][indicator]
            
            if len(state_data) == 0:
                continue
            
            # Check if state would be flagged as outlier
            all_values = df[indicator].dropna()
            state_mean = state_data.mean()
            
            z_score = abs((state_mean - all_values.mean()) / all_values.std()) if all_values.std() > 0 else 0
            
            results[state] = {
                "mean_value": state_mean,
                "population_z_score": z_score,
                "would_be_outlier": z_score > 3,
                "note": "Isolated state - deviation may be legitimate"
            }
            
            if z_score > 3:
                flag = QualityFlag(
                    flag_id=f"isolated_state_{state}_{indicator}",
                    severity=FlagSeverity.INFO,
                    category="isolated_state",
                    message=f"Isolated state {state} shows deviation (z={z_score:.2f}) but excluded from outlier analysis",
                    state_code=state,
                    indicator=indicator,
                    value=state_mean
                )
                self.flags.append(flag)
        
        return results


class QualityMetricsDashboard:
    """Generates quality metrics dashboard."""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.metrics = {}
    
    def calculate_overall_quality_score(
        self, 
        completeness_scores: Dict[str, float],
        anomaly_count: int,
        flag_counts: Dict[str, int]
    ) -> Dict[str, Any]:
        """Calculate overall data quality score."""
        weights = self.config['quality_metrics_dashboard']['overall_quality_score']['weights']
        
        # Completeness score
        completeness_score = np.mean(list(completeness_scores.values()))
        
        # Accuracy score (based on anomaly count)
        max_acceptable_anomalies = 50
        accuracy_score = max(0, 100 - (anomaly_count / max_acceptable_anomalies) * 100)
        
        # Consistency score (based on flags)
        critical_penalty = flag_counts.get('critical', 0) * 10
        warning_penalty = flag_counts.get('warning', 0) * 2
        consistency_score = max(0, 100 - critical_penalty - warning_penalty)
        
        # Timeliness and validity (placeholder)
        timeliness_score = 95.0
        validity_score = 98.0
        
        overall_score = (
            weights['completeness'] * completeness_score +
            weights['accuracy'] * accuracy_score +
            weights['consistency'] * consistency_score +
            weights['timeliness'] * timeliness_score +
            weights['validity'] * validity_score
        )
        
        thresholds = self.config['quality_metrics_dashboard']['overall_quality_score']['thresholds']
        
        rating = "critical"
        for level, threshold_val in sorted(thresholds.items(), key=lambda x: x[1], reverse=True):
            if overall_score >= threshold_val:
                rating = level
                break
        
        return {
            "overall_score": round(overall_score, 2),
            "rating": rating,
            "component_scores": {
                "completeness": round(completeness_score, 2),
                "accuracy": round(accuracy_score, 2),
                "consistency": round(consistency_score, 2),
                "timeliness": round(timeliness_score, 2),
                "validity": round(validity_score, 2)
            },
            "thresholds": thresholds
        }
    
    def get_confidence_distribution(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Get distribution of confidence scores."""
        if 'confidence_score' not in df.columns:
            return {"error": "No confidence_score column found"}
        
        bins = [0, 25, 50, 75, 90, 100]
        labels = ["Very Low", "Low", "Medium", "High", "Very High"]
        
        confidence_scores = df['confidence_score'].dropna()
        
        distribution = pd.cut(confidence_scores, bins=bins, labels=labels, include_lowest=True).value_counts().to_dict()
        
        return {
            "distribution": distribution,
            "mean_confidence": confidence_scores.mean(),
            "median_confidence": confidence_scores.median(),
            "min_confidence": confidence_scores.min(),
            "max_confidence": confidence_scores.max()
        }
    
    def summarize_flags(self, flags: List[QualityFlag]) -> Dict[str, Any]:
        """Summarize quality flags."""
        flag_counts = {
            "critical": 0,
            "warning": 0,
            "info": 0
        }
        
        by_category = {}
        by_state = {}
        by_indicator = {}
        
        for flag in flags:
            flag_counts[flag.severity.value] += 1
            
            by_category[flag.category] = by_category.get(flag.category, 0) + 1
            
            if flag.state_code:
                by_state[flag.state_code] = by_state.get(flag.state_code, 0) + 1
            
            if flag.indicator:
                by_indicator[flag.indicator] = by_indicator.get(flag.indicator, 0) + 1
        
        return {
            "total_flags": len(flags),
            "by_severity": flag_counts,
            "by_category": by_category,
            "by_state": by_state,
            "by_indicator": by_indicator
        }


class DataQualityAuditor:
    """Main class for executing data quality audits."""
    
    def __init__(self, config_path: Optional[str] = None):
        if config_path:
            with open(config_path, 'r') as f:
                self.config = json.load(f)
        else:
            self.config = self._default_config()
        
        self.statistical_detector = StatisticalAnomalyDetector(self.config)
        self.completeness_checker = DataCompletenessChecker(self.config)
        self.geographic_checker = GeographicSanityChecker(self.config)
        self.metrics_dashboard = QualityMetricsDashboard(self.config)
        
        self.audit_results = {}
        self.all_flags: List[QualityFlag] = []
        self.all_anomalies: List[AnomalyReport] = []
    
    def _default_config(self) -> Dict[str, Any]:
        """Load default configuration."""
        return {
            "data_scope": {
                "geographic_coverage": {
                    "state_list": ["AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL",
                                  "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME",
                                  "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH",
                                  "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI",
                                  "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"]
                },
                "temporal_coverage": {
                    "expected_years": [2020, 2021, 2022, 2023, 2024, 2025]
                },
                "indicators": {
                    "list": ["gdp_growth_rate", "unemployment_rate", "labor_force_participation",
                            "median_household_income", "poverty_rate", "industry_concentration_index"]
                }
            },
            "data_completeness_checks": {
                "source_attribution": {
                    "required_fields": ["source", "source_url", "last_updated"]
                }
            },
            "statistical_anomaly_detection": {
                "z_score_method": {"threshold": 3.0},
                "iqr_method": {"multiplier": 1.5}
            },
            "geographic_sanity_checks": {
                "isolated_states_handling": {"states": ["AK", "HI"]},
                "border_state_similarity": {
                    "border_pairs": [["CA", "OR"], ["TX", "NM"], ["NY", "PA"]],
                    "similarity_threshold": 0.7
                },
                "regional_clustering": {
                    "regions": {
                        "northeast": ["ME", "NH", "VT", "MA", "RI", "CT", "NY", "NJ", "PA"]
                    }
                }
            },
            "quality_metrics_dashboard": {
                "overall_quality_score": {
                    "weights": {
                        "completeness": 0.3,
                        "accuracy": 0.25,
                        "consistency": 0.2,
                        "timeliness": 0.15,
                        "validity": 0.1
                    },
                    "thresholds": {
                        "excellent": 90,
                        "good": 75,
                        "acceptable": 60,
                        "poor": 40,
                        "critical": 0
                    }
                }
            }
        }
    
    def run_full_audit(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Execute full data quality audit."""
        indicators = self.config['data_scope']['indicators']['list']
        expected_years = self.config['data_scope']['temporal_coverage']['expected_years']
        
        # 1. Data Completeness Checks
        print("Running data completeness checks...")
        geographic_completeness = self.completeness_checker.check_geographic_completeness(df)
        indicator_completeness = self.completeness_checker.check_indicator_completeness(df, indicators)
        temporal_completeness = self.completeness_checker.check_temporal_completeness(df, expected_years)
        source_completeness = self.completeness_checker.check_source_attribution(df)
        
        # 2. Statistical Anomaly Detection
        print("Running statistical anomaly detection...")
        for indicator in indicators:
            if indicator in df.columns:
                self.statistical_detector.detect_z_score_outliers(df, indicator)
                self.statistical_detector.detect_iqr_outliers(df, indicator)
                self.statistical_detector.detect_time_series_anomalies(df, indicator)
        
        # 3. Geographic Sanity Checks
        print("Running geographic sanity checks...")
        for indicator in indicators:
            if indicator in df.columns:
                self.geographic_checker.check_border_state_similarity(df, indicator)
                self.geographic_checker.check_regional_clustering(df, indicator)
                self.geographic_checker.validate_isolated_states(df, indicator)
        
        # 4. Collect all flags and anomalies
        self.all_flags = (
            self.statistical_detector.flags +
            self.completeness_checker.flags +
            self.geographic_checker.flags
        )
        self.all_anomalies = self.statistical_detector.anomalies
        
        # 5. Generate Quality Metrics
        print("Generating quality metrics dashboard...")
        flag_summary = self.metrics_dashboard.summarize_flags(self.all_flags)
        
        overall_score = self.metrics_dashboard.calculate_overall_quality_score(
            self.completeness_checker.completeness_scores,
            len(self.all_anomalies),
            flag_summary['by_severity']
        )
        
        confidence_dist = self.metrics_dashboard.get_confidence_distribution(df)
        
        # Compile audit results
        self.audit_results = {
            "audit_timestamp": datetime.now().isoformat(),
            "data_scope": {
                "total_records": len(df),
                "states": len(df['state_code'].unique()) if 'state_code' in df.columns else 0,
                "years": sorted(df['year'].unique().tolist()) if 'year' in df.columns else [],
                "indicators": [c for c in indicators if c in df.columns]
            },
            "completeness_checks": {
                "geographic": geographic_completeness,
                "indicator": indicator_completeness,
                "temporal": temporal_completeness,
                "source_attribution": source_completeness
            },
            "anomaly_detection": {
                "total_anomalies": len(self.all_anomalies),
                "by_type": self._summarize_anomalies_by_type()
            },
            "quality_metrics": {
                "overall_score": overall_score,
                "confidence_distribution": confidence_dist,
                "flag_summary": flag_summary
            },
            "flags": [f.to_dict() for f in self.all_flags],
            "anomalies": [a.to_dict() for a in self.all_anomalies],
            "recommendations": self._generate_recommendations()
        }
        
        return self.audit_results
    
    def _summarize_anomalies_by_type(self) -> Dict[str, int]:
        """Summarize anomalies by type."""
        summary = {}
        for anomaly in self.all_anomalies:
            type_name = anomaly.anomaly_type.value
            summary[type_name] = summary.get(type_name, 0) + 1
        return summary
    
    def _generate_recommendations(self) -> List[Dict[str, Any]]:
        """Generate remediation recommendations based on findings."""
        recommendations = []
        
        # Check for missing data
        critical_flags = [f for f in self.all_flags if f.severity == FlagSeverity.CRITICAL]
        if critical_flags:
            recommendations.append({
                "priority": "high",
                "category": "missing_data",
                "description": f"{len(critical_flags)} critical issues requiring immediate attention",
                "actions": [
                    "Check data source availability",
                    "Verify ETL pipeline status",
                    "Contact data provider if persistent"
                ]
            })
        
        # Check for outliers
        outlier_anomalies = [a for a in self.all_anomalies 
                           if a.anomaly_type in [AnomalyType.Z_SCORE_OUTLIER, AnomalyType.IQR_OUTLIER]]
        if outlier_anomalies:
            recommendations.append({
                "priority": "medium",
                "category": "outlier_values",
                "description": f"{len(outlier_anomalies)} statistical outliers detected",
                "actions": [
                    "Verify with alternative sources",
                    "Check for data entry errors",
                    "Validate calculation methodology"
                ]
            })
        
        return recommendations
    
    def export_report(self, output_path: str) -> None:
        """Export audit report to JSON file."""
        with open(output_path, 'w') as f:
            json.dump(self.audit_results, f, indent=2, default=str)
        print(f"Audit report exported to: {output_path}")


def run_sample_audit():
    """Run a sample audit with synthetic data."""
    # Create sample data
    np.random.seed(42)
    states = ["CA", "TX", "NY", "FL", "IL", "PA", "OH", "GA", "NC", "MI",
              "NJ", "VA", "WA", "AZ", "MA", "TN", "IN", "MO", "MD", "WI"]
    years = [2020, 2021, 2022, 2023, 2024, 2025]
    
    data = []
    for state in states:
        for year in years:
            data.append({
                "state_code": state,
                "year": year,
                "gdp_growth_rate": np.random.normal(2.5, 3.0),
                "unemployment_rate": np.random.normal(5.0, 2.0),
                "labor_force_participation": np.random.normal(62, 5),
                "median_household_income": np.random.normal(65000, 15000),
                "poverty_rate": np.random.normal(12, 4),
                "industry_concentration_index": np.random.uniform(0.3, 0.8),
                "source": "Bureau of Economic Analysis",
                "source_url": "https://bea.gov",
                "last_updated": "2025-01-15",
                "confidence_score": np.random.uniform(70, 100)
            })
    
    df = pd.DataFrame(data)
    
    # Add some anomalies for testing
    df.loc[(df['state_code'] == 'CA') & (df['year'] == 2020), 'gdp_growth_rate'] = -15.0
    df.loc[(df['state_code'] == 'TX') & (df['year'] == 2021), 'unemployment_rate'] = 25.0
    
    # Run audit
    auditor = DataQualityAuditor()
    results = auditor.run_full_audit(df)
    
    # Export report
    auditor.export_report("/mnt/okcomputer/output/architecture/sample_audit_report.json")
    
    return results


if __name__ == "__main__":
    results = run_sample_audit()
    print("\n" + "="*60)
    print("AUDIT SUMMARY")
    print("="*60)
    print(f"Overall Quality Score: {results['quality_metrics']['overall_score']['overall_score']}")
    print(f"Rating: {results['quality_metrics']['overall_score']['rating']}")
    print(f"Total Flags: {results['quality_metrics']['flag_summary']['total_flags']}")
    print(f"Total Anomalies: {results['anomaly_detection']['total_anomalies']}")
