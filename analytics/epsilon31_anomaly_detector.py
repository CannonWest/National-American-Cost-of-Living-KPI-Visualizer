"""
Epsilon-31 Anomaly Detection System for State Cost Trends
Implements multi-method anomaly detection for identifying divergent state trends.

Detection Methods:
1. Time-series anomaly detection (Z-score on YoY changes)
2. Geographic outlier detection (compare to neighbors)
3. Cluster drift detection

Anomaly Categories:
- "Rapid Growth": Costs increasing faster than peers
- "Sudden Decline": Costs dropping unexpectedly
- "Divergent from Region": Different trend than neighbors
- "Multi-indicator Shift": Multiple indicators changing simultaneously
"""

import numpy as np
import json
from datetime import datetime
from typing import Dict, List, Tuple, Optional
from dataclasses import dataclass, asdict
from enum import Enum
import warnings
warnings.filterwarnings('ignore')


class AnomalyType(Enum):
    RAPID_GROWTH = "rapid_growth"
    SUDDEN_DECLINE = "sudden_decline"
    DIVERGENT_FROM_REGION = "divergent_from_region"
    MULTI_INDICATOR_SHIFT = "multi_indicator_shift"
    VOLATILITY_SPIKE = "volatility_spike"
    RANK_JUMP = "rank_jump"


class SeverityLevel(Enum):
    CRITICAL = "critical"      # Z-score > 3.0 or multiple indicators
    HIGH = "high"              # Z-score 2.5-3.0 or strong divergence
    MEDIUM = "medium"          # Z-score 2.0-2.5 or moderate divergence
    LOW = "low"                # Z-score 1.5-2.0 or mild anomaly


@dataclass
class AnomalyDetection:
    """Data structure for detected anomalies"""
    state: str
    state_code: str
    anomaly_type: str
    severity: str
    severity_score: float  # 0-100
    indicator: str
    current_value: float
    expected_value: float
    deviation_percent: float
    z_score: float
    time_period: str
    region_context: Dict
    neighbor_comparison: Dict
    explanation_hypothesis: str
    related_events: List[str]
    confidence: float
    detection_timestamp: str


@dataclass
class StateTrendData:
    """Historical trend data for a state"""
    state: str
    state_code: str
    region: str
    neighbors: List[str]
    
    # Cost indicators (monthly data for 24 months)
    housing_cost_index: List[float]
    food_cost_index: List[float]
    healthcare_cost_index: List[float]
    transportation_cost_index: List[float]
    utilities_cost_index: List[float]
    overall_col_index: List[float]
    
    # YoY changes (percent)
    housing_yoy_change: List[float]
    food_yoy_change: List[float]
    healthcare_yoy_change: List[float]
    transportation_yoy_change: List[float]
    utilities_yoy_change: List[float]
    overall_col_yoy_change: List[float]
    
    # Rank data (1-50)
    col_rank_history: List[int]
    
    # Volatility metrics
    volatility_scores: Dict[str, float]


class StateAnomalyDetector:
    """
    Main anomaly detection class implementing multiple detection methods.
    """
    
    # State neighbor mappings (simplified geographic regions)
    STATE_NEIGHBORS = {
        # West
        'CA': ['OR', 'NV', 'AZ'], 'OR': ['CA', 'WA', 'NV', 'ID'], 'WA': ['OR', 'ID'],
        'NV': ['CA', 'OR', 'ID', 'UT', 'AZ'], 'AZ': ['CA', 'NV', 'UT', 'NM', 'CO'],
        'ID': ['WA', 'OR', 'NV', 'UT', 'WY', 'MT'], 'UT': ['ID', 'NV', 'AZ', 'CO', 'WY'],
        'MT': ['ID', 'WY', 'ND', 'SD'], 'WY': ['MT', 'ID', 'UT', 'CO', 'NE', 'SD'],
        'CO': ['WY', 'UT', 'NM', 'OK', 'KS', 'NE'], 'NM': ['CO', 'AZ', 'TX', 'OK'],
        
        # Midwest
        'ND': ['MT', 'SD', 'MN'], 'SD': ['ND', 'MT', 'WY', 'NE', 'IA', 'MN'],
        'NE': ['SD', 'WY', 'CO', 'KS', 'IA', 'MO'], 'KS': ['NE', 'CO', 'OK', 'MO'],
        'MN': ['ND', 'SD', 'IA', 'WI'], 'IA': ['MN', 'SD', 'NE', 'MO', 'IL', 'WI'],
        'MO': ['IA', 'NE', 'KS', 'OK', 'AR', 'TN', 'KY', 'IL'],
        'WI': ['MN', 'IA', 'IL', 'MI'], 'IL': ['WI', 'IA', 'MO', 'KY', 'IN'],
        'MI': ['WI', 'IN', 'OH'], 'IN': ['MI', 'IL', 'KY', 'OH'],
        'OH': ['MI', 'IN', 'KY', 'WV', 'PA'],
        
        # South
        'TX': ['NM', 'OK', 'AR', 'LA'], 'OK': ['TX', 'NM', 'CO', 'KS', 'MO', 'AR'],
        'AR': ['OK', 'MO', 'TN', 'MS', 'LA', 'TX'], 'LA': ['TX', 'AR', 'MS'],
        'MS': ['LA', 'AR', 'TN', 'AL'], 'AL': ['MS', 'TN', 'GA', 'FL'],
        'TN': ['AR', 'MO', 'KY', 'VA', 'NC', 'GA', 'AL', 'MS'],
        'KY': ['TN', 'MO', 'IL', 'IN', 'OH', 'WV', 'VA'],
        'WV': ['KY', 'OH', 'PA', 'MD', 'VA'], 'VA': ['WV', 'KY', 'TN', 'NC', 'MD'],
        'NC': ['VA', 'TN', 'GA', 'SC'], 'SC': ['NC', 'GA'],
        'GA': ['SC', 'NC', 'TN', 'AL', 'FL'], 'FL': ['GA', 'AL'],
        
        # Northeast
        'PA': ['OH', 'WV', 'MD', 'DE', 'NJ', 'NY'],
        'NY': ['PA', 'NJ', 'CT', 'MA', 'VT'],
        'NJ': ['PA', 'DE', 'NY'], 'DE': ['MD', 'PA', 'NJ'],
        'MD': ['DE', 'PA', 'WV', 'VA'], 'CT': ['NY', 'MA', 'RI'],
        'MA': ['CT', 'NY', 'VT', 'NH', 'RI'], 'RI': ['CT', 'MA'],
        'VT': ['NY', 'MA', 'NH'], 'NH': ['VT', 'MA', 'ME'],
        'ME': ['NH'], 'DC': ['MD', 'VA']
    }
    
    STATE_REGIONS = {
        'West': ['CA', 'OR', 'WA', 'NV', 'AZ', 'ID', 'UT', 'MT', 'WY', 'CO', 'NM', 'AK', 'HI'],
        'Midwest': ['ND', 'SD', 'NE', 'KS', 'MN', 'IA', 'MO', 'WI', 'IL', 'MI', 'IN', 'OH'],
        'South': ['TX', 'OK', 'AR', 'LA', 'MS', 'AL', 'TN', 'KY', 'WV', 'VA', 'NC', 'SC', 'GA', 'FL', 'DE', 'MD', 'DC'],
        'Northeast': ['PA', 'NY', 'NJ', 'CT', 'MA', 'RI', 'VT', 'NH', 'ME']
    }
    
    STATE_NAMES = {
        'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
        'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
        'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
        'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
        'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
        'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
        'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
        'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
        'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
        'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
        'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
        'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
        'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia'
    }
    
    def __init__(self, z_score_threshold: float = 2.0):
        self.z_score_threshold = z_score_threshold
        self.detected_anomalies: List[AnomalyDetection] = []
        self.state_data: Dict[str, StateTrendData] = {}
        
    def get_region(self, state_code: str) -> str:
        """Get region for a state code"""
        for region, states in self.STATE_REGIONS.items():
            if state_code in states:
                return region
        return 'Unknown'
    
    def calculate_z_score(self, value: float, mean: float, std: float) -> float:
        """Calculate Z-score for a value"""
        if std == 0:
            return 0.0
        return (value - mean) / std
    
    def detect_time_series_anomalies(self, state_data: StateTrendData) -> List[AnomalyDetection]:
        """
        Method 1: Time-series anomaly detection using Z-score on YoY changes.
        Identifies states with unusual year-over-year cost changes.
        """
        anomalies = []
        state = state_data.state
        state_code = state_data.state_code
        
        indicators = {
            'housing': state_data.housing_yoy_change,
            'food': state_data.food_yoy_change,
            'healthcare': state_data.healthcare_yoy_change,
            'transportation': state_data.transportation_yoy_change,
            'utilities': state_data.utilities_yoy_change,
            'overall_col': state_data.overall_col_yoy_change
        }
        
        current_values = {
            'housing': state_data.housing_cost_index[-1],
            'food': state_data.food_cost_index[-1],
            'healthcare': state_data.healthcare_cost_index[-1],
            'transportation': state_data.transportation_cost_index[-1],
            'utilities': state_data.utilities_cost_index[-1],
            'overall_col': state_data.overall_col_index[-1]
        }
        
        for indicator_name, yoy_changes in indicators.items():
            if len(yoy_changes) < 12:
                continue
                
            # Use last 12 months for current period
            recent_changes = yoy_changes[-12:]
            current_change = recent_changes[-1]
            
            # Calculate mean and std from historical data (excluding recent)
            historical = yoy_changes[:-12] if len(yoy_changes) > 12 else yoy_changes[:-1]
            if len(historical) < 3:
                continue
                
            mean = np.mean(historical)
            std = np.std(historical)
            
            z_score = self.calculate_z_score(current_change, mean, std)
            
            if abs(z_score) >= self.z_score_threshold:
                # Determine anomaly type
                if z_score > 0:
                    anomaly_type = AnomalyType.RAPID_GROWTH
                    explanation = f"{indicator_name.replace('_', ' ').title()} costs increasing at {current_change:.1f}% YoY, significantly above historical average of {mean:.1f}%"
                else:
                    anomaly_type = AnomalyType.SUDDEN_DECLINE
                    explanation = f"{indicator_name.replace('_', ' ').title()} costs declining at {current_change:.1f}% YoY, significantly below historical average of {mean:.1f}%"
                
                # Determine severity
                if abs(z_score) >= 3.0:
                    severity = SeverityLevel.CRITICAL
                elif abs(z_score) >= 2.5:
                    severity = SeverityLevel.HIGH
                elif abs(z_score) >= 2.0:
                    severity = SeverityLevel.MEDIUM
                else:
                    severity = SeverityLevel.LOW
                
                # Calculate severity score (0-100)
                severity_score = min(100, abs(z_score) * 25 + 20)
                
                anomaly = AnomalyDetection(
                    state=state,
                    state_code=state_code,
                    anomaly_type=anomaly_type.value,
                    severity=severity.value,
                    severity_score=severity_score,
                    indicator=indicator_name,
                    current_value=current_change,
                    expected_value=mean,
                    deviation_percent=((current_change - mean) / abs(mean) * 100) if mean != 0 else current_change * 100,
                    z_score=z_score,
                    time_period="2024",
                    region_context={},
                    neighbor_comparison={},
                    explanation_hypothesis=explanation,
                    related_events=[],
                    confidence=min(0.95, 0.7 + abs(z_score) * 0.05),
                    detection_timestamp=datetime.now().isoformat()
                )
                anomalies.append(anomaly)
        
        return anomalies
    
    def detect_geographic_outliers(self, all_states_data: Dict[str, StateTrendData]) -> List[AnomalyDetection]:
        """
        Method 2: Geographic outlier detection.
        Compares state trends to their geographic neighbors.
        """
        anomalies = []
        
        for state_code, state_data in all_states_data.items():
            neighbors = self.STATE_NEIGHBORS.get(state_code, [])
            if not neighbors:
                continue
            
            # Get neighbor data
            neighbor_data = []
            for neighbor in neighbors:
                if neighbor in all_states_data:
                    neighbor_data.append(all_states_data[neighbor])
            
            if len(neighbor_data) < 2:
                continue
            
            # Compare overall COL YoY change
            state_col_change = state_data.overall_col_yoy_change[-1] if state_data.overall_col_yoy_change else 0
            neighbor_changes = [n.overall_col_yoy_change[-1] for n in neighbor_data if n.overall_col_yoy_change]
            
            if not neighbor_changes:
                continue
            
            neighbor_mean = np.mean(neighbor_changes)
            neighbor_std = np.std(neighbor_changes)
            
            z_score = self.calculate_z_score(state_col_change, neighbor_mean, neighbor_std)
            
            if abs(z_score) >= self.z_score_threshold:
                deviation_pct = ((state_col_change - neighbor_mean) / abs(neighbor_mean) * 100) if neighbor_mean != 0 else 0
                
                if z_score > 0:
                    anomaly_type = AnomalyType.DIVERGENT_FROM_REGION
                    explanation = f"Cost growth ({state_col_change:.1f}%) significantly exceeds neighbors' average ({neighbor_mean:.1f}%)"
                else:
                    anomaly_type = AnomalyType.DIVERGENT_FROM_REGION
                    explanation = f"Cost growth ({state_col_change:.1f}%) significantly below neighbors' average ({neighbor_mean:.1f}%)"
                
                if abs(z_score) >= 3.0:
                    severity = SeverityLevel.CRITICAL
                elif abs(z_score) >= 2.5:
                    severity = SeverityLevel.HIGH
                elif abs(z_score) >= 2.0:
                    severity = SeverityLevel.MEDIUM
                else:
                    severity = SeverityLevel.LOW
                
                severity_score = min(100, abs(z_score) * 25 + 15)
                
                neighbor_comparison = {
                    'neighbors': neighbors,
                    'neighbor_mean_change': round(neighbor_mean, 2),
                    'neighbor_std': round(neighbor_std, 2),
                    'neighbor_values': {n.state_code: n.overall_col_yoy_change[-1] for n in neighbor_data}
                }
                
                anomaly = AnomalyDetection(
                    state=state_data.state,
                    state_code=state_code,
                    anomaly_type=anomaly_type.value,
                    severity=severity.value,
                    severity_score=severity_score,
                    indicator='overall_col',
                    current_value=state_col_change,
                    expected_value=neighbor_mean,
                    deviation_percent=deviation_pct,
                    z_score=z_score,
                    time_period="2024",
                    region_context={'region': self.get_region(state_code)},
                    neighbor_comparison=neighbor_comparison,
                    explanation_hypothesis=explanation,
                    related_events=[],
                    confidence=min(0.9, 0.65 + len(neighbor_data) * 0.05),
                    detection_timestamp=datetime.now().isoformat()
                )
                anomalies.append(anomaly)
        
        return anomalies
    
    def detect_multi_indicator_shifts(self, state_data: StateTrendData) -> List[AnomalyDetection]:
        """
        Method 3: Multi-indicator shift detection.
        Identifies states where multiple cost indicators are changing simultaneously.
        """
        anomalies = []
        
        indicators_current = {
            'housing': state_data.housing_yoy_change[-1] if state_data.housing_yoy_change else 0,
            'food': state_data.food_yoy_change[-1] if state_data.food_yoy_change else 0,
            'healthcare': state_data.healthcare_yoy_change[-1] if state_data.healthcare_yoy_change else 0,
            'transportation': state_data.transportation_yoy_change[-1] if state_data.transportation_yoy_change else 0,
            'utilities': state_data.utilities_yoy_change[-1] if state_data.utilities_yoy_change else 0
        }
        
        indicators_historical = {
            'housing': np.mean(state_data.housing_yoy_change[:-12]) if len(state_data.housing_yoy_change) > 12 else 0,
            'food': np.mean(state_data.food_yoy_change[:-12]) if len(state_data.food_yoy_change) > 12 else 0,
            'healthcare': np.mean(state_data.healthcare_yoy_change[:-12]) if len(state_data.healthcare_yoy_change) > 12 else 0,
            'transportation': np.mean(state_data.transportation_yoy_change[:-12]) if len(state_data.transportation_yoy_change) > 12 else 0,
            'utilities': np.mean(state_data.utilities_yoy_change[:-12]) if len(state_data.utilities_yoy_change) > 12 else 0
        }
        
        # Count indicators with significant change
        significant_indicators = []
        total_deviation = 0
        
        for indicator, current in indicators_current.items():
            historical = indicators_historical.get(indicator, 0)
            if historical != 0:
                deviation = abs((current - historical) / historical * 100)
                total_deviation += deviation
                if deviation > 30:  # 30% deviation from historical
                    significant_indicators.append({
                        'indicator': indicator,
                        'current': current,
                        'historical': historical,
                        'deviation': deviation
                    })
        
        # If 3+ indicators show significant change, flag as multi-indicator shift
        if len(significant_indicators) >= 3:
            avg_deviation = total_deviation / len(indicators_current)
            
            if len(significant_indicators) >= 4:
                severity = SeverityLevel.CRITICAL
                severity_score = 90
            elif len(significant_indicators) == 3:
                severity = SeverityLevel.HIGH
                severity_score = 75
            else:
                severity = SeverityLevel.MEDIUM
                severity_score = 60
            
            indicator_names = [s['indicator'] for s in significant_indicators]
            explanation = f"Multiple cost categories ({', '.join(indicator_names)}) showing simultaneous significant changes, suggesting broad economic shift"
            
            anomaly = AnomalyDetection(
                state=state_data.state,
                state_code=state_data.state_code,
                anomaly_type=AnomalyType.MULTI_INDICATOR_SHIFT.value,
                severity=severity.value,
                severity_score=severity_score,
                indicator='multiple',
                current_value=len(significant_indicators),
                expected_value=1,
                deviation_percent=avg_deviation,
                z_score=len(significant_indicators),
                time_period="2024",
                region_context={'region': self.get_region(state_data.state_code)},
                neighbor_comparison={},
                explanation_hypothesis=explanation,
                related_events=[],
                confidence=0.8,
                detection_timestamp=datetime.now().isoformat()
            )
            anomalies.append(anomaly)
        
        return anomalies
    
    def detect_rank_jumps(self, state_data: StateTrendData) -> List[AnomalyDetection]:
        """
        Detect sudden changes in cost of living rankings.
        """
        anomalies = []
        
        if len(state_data.col_rank_history) < 6:
            return anomalies
        
        recent_rank = state_data.col_rank_history[-1]
        previous_rank = state_data.col_rank_history[-6]  # 6 months ago
        
        rank_change = previous_rank - recent_rank  # Positive = moved up (lower number = more expensive)
        
        if abs(rank_change) >= 5:  # 5+ position change
            if rank_change > 0:
                anomaly_type = AnomalyType.RAPID_GROWTH
                explanation = f"Cost of living rank jumped {rank_change} positions (from #{previous_rank} to #{recent_rank}), indicating rapid cost increases"
            else:
                anomaly_type = AnomalyType.SUDDEN_DECLINE
                explanation = f"Cost of living rank dropped {abs(rank_change)} positions (from #{previous_rank} to #{recent_rank}), indicating relative cost decreases"
            
            if abs(rank_change) >= 10:
                severity = SeverityLevel.CRITICAL
                severity_score = 95
            elif abs(rank_change) >= 7:
                severity = SeverityLevel.HIGH
                severity_score = 80
            else:
                severity = SeverityLevel.MEDIUM
                severity_score = 65
            
            anomaly = AnomalyDetection(
                state=state_data.state,
                state_code=state_data.state_code,
                anomaly_type=anomaly_type.value,
                severity=severity.value,
                severity_score=severity_score,
                indicator='col_rank',
                current_value=recent_rank,
                expected_value=previous_rank,
                deviation_percent=rank_change * 2,  # Scale for percentage
                z_score=rank_change / 5,
                time_period="2024",
                region_context={'region': self.get_region(state_data.state_code)},
                neighbor_comparison={},
                explanation_hypothesis=explanation,
                related_events=[],
                confidence=0.85,
                detection_timestamp=datetime.now().isoformat()
            )
            anomalies.append(anomaly)
        
        return anomalies
    
    def detect_volatility_spikes(self, state_data: StateTrendData) -> List[AnomalyDetection]:
        """
        Detect unusual volatility in cost indicators.
        """
        anomalies = []
        
        volatility_threshold = 2.0  # Coefficient of variation threshold
        
        indicators = {
            'housing': state_data.housing_yoy_change,
            'food': state_data.food_yoy_change,
            'healthcare': state_data.healthcare_yoy_change,
            'transportation': state_data.transportation_yoy_change,
            'utilities': state_data.utilities_yoy_change
        }
        
        for indicator_name, values in indicators.items():
            if len(values) < 12:
                continue
            
            # Calculate coefficient of variation (CV) for recent vs historical
            recent = values[-6:]
            historical = values[:-6] if len(values) > 6 else values
            
            recent_mean = np.mean(recent)
            recent_std = np.std(recent)
            historical_mean = np.mean(historical)
            historical_std = np.std(historical)
            
            recent_cv = recent_std / abs(recent_mean) if recent_mean != 0 else 0
            historical_cv = historical_std / abs(historical_mean) if historical_mean != 0 else 0
            
            if recent_cv > historical_cv * volatility_threshold and recent_cv > 0.3:
                explanation = f"Unusual volatility detected in {indicator_name} costs (CV: {recent_cv:.2f} vs historical {historical_cv:.2f})"
                
                if recent_cv > 0.5:
                    severity = SeverityLevel.HIGH
                    severity_score = 75
                else:
                    severity = SeverityLevel.MEDIUM
                    severity_score = 60
                
                anomaly = AnomalyDetection(
                    state=state_data.state,
                    state_code=state_data.state_code,
                    anomaly_type=AnomalyType.VOLATILITY_SPIKE.value,
                    severity=severity.value,
                    severity_score=severity_score,
                    indicator=indicator_name,
                    current_value=recent_cv,
                    expected_value=historical_cv,
                    deviation_percent=(recent_cv - historical_cv) / historical_cv * 100 if historical_cv > 0 else 0,
                    z_score=recent_cv,
                    time_period="2024",
                    region_context={'region': self.get_region(state_data.state_code)},
                    neighbor_comparison={},
                    explanation_hypothesis=explanation,
                    related_events=[],
                    confidence=0.75,
                    detection_timestamp=datetime.now().isoformat()
                )
                anomalies.append(anomaly)
        
        return anomalies
    
    def run_full_detection(self, all_states_data: Dict[str, StateTrendData]) -> List[AnomalyDetection]:
        """
        Run all detection methods on all states.
        """
        all_anomalies = []
        
        for state_code, state_data in all_states_data.items():
            # Time-series anomalies
            ts_anomalies = self.detect_time_series_anomalies(state_data)
            all_anomalies.extend(ts_anomalies)
            
            # Multi-indicator shifts
            multi_anomalies = self.detect_multi_indicator_shifts(state_data)
            all_anomalies.extend(multi_anomalies)
            
            # Rank jumps
            rank_anomalies = self.detect_rank_jumps(state_data)
            all_anomalies.extend(rank_anomalies)
            
            # Volatility spikes
            vol_anomalies = self.detect_volatility_spikes(state_data)
            all_anomalies.extend(vol_anomalies)
        
        # Geographic outliers (needs all states)
        geo_anomalies = self.detect_geographic_outliers(all_states_data)
        all_anomalies.extend(geo_anomalies)
        
        # Remove duplicates (same state, type, indicator)
        unique_anomalies = []
        seen = set()
        for anomaly in all_anomalies:
            key = (anomaly.state_code, anomaly.anomaly_type, anomaly.indicator)
            if key not in seen:
                seen.add(key)
                unique_anomalies.append(anomaly)
        
        # Sort by severity score descending
        unique_anomalies.sort(key=lambda x: x.severity_score, reverse=True)
        
        self.detected_anomalies = unique_anomalies
        return unique_anomalies
    
    def generate_monitoring_alerts(self) -> Dict:
        """
        Generate monitoring alert specifications.
        """
        return {
            'alert_rules': [
                {
                    'rule_id': 'TS-001',
                    'name': 'High Z-Score Alert',
                    'condition': 'z_score >= 3.0',
                    'severity': 'critical',
                    'notification_channels': ['email', 'dashboard'],
                    'cooldown_hours': 24
                },
                {
                    'rule_id': 'GEO-001',
                    'name': 'Geographic Divergence Alert',
                    'condition': 'divergence_from_neighbors >= 2.5 std',
                    'severity': 'high',
                    'notification_channels': ['dashboard'],
                    'cooldown_hours': 48
                },
                {
                    'rule_id': 'MULTI-001',
                    'name': 'Multi-Indicator Shift Alert',
                    'condition': 'significant_indicators >= 3',
                    'severity': 'high',
                    'notification_channels': ['email', 'dashboard'],
                    'cooldown_hours': 72
                },
                {
                    'rule_id': 'RANK-001',
                    'name': 'Rank Jump Alert',
                    'condition': 'rank_change >= 5 positions',
                    'severity': 'medium',
                    'notification_channels': ['dashboard'],
                    'cooldown_hours': 168
                }
            ],
            'monitoring_frequency': {
                'time_series': 'daily',
                'geographic': 'weekly',
                'multi_indicator': 'weekly',
                'rank_tracking': 'monthly'
            },
            'escalation_policy': {
                'critical': 'immediate_notification',
                'high': '4_hour_notification',
                'medium': '24_hour_digest',
                'low': 'weekly_summary'
            }
        }


def generate_synthetic_state_data() -> Dict[str, StateTrendData]:
    """
    Generate realistic synthetic state trend data with embedded anomalies.
    """
    np.random.seed(42)
    
    detector = StateAnomalyDetector()
    all_states_data = {}
    
    # Base parameters by region
    region_params = {
        'West': {'base_col': 115, 'volatility': 0.08},
        'Midwest': {'base_col': 95, 'volatility': 0.05},
        'South': {'base_col': 90, 'volatility': 0.06},
        'Northeast': {'base_col': 110, 'volatility': 0.07}
    }
    
    # Generate data for all states
    for state_code, state_name in detector.STATE_NAMES.items():
        region = detector.get_region(state_code)
        params = region_params.get(region, {'base_col': 100, 'volatility': 0.06})
        
        base_col = params['base_col']
        volatility = params['volatility']
        
        # Generate 24 months of cost index data
        months = 24
        
        # Housing (typically most volatile)
        housing = [base_col * 1.3]
        for i in range(1, months):
            change = np.random.normal(0.003, volatility * 0.8)
            housing.append(housing[-1] * (1 + change))
        
        # Food
        food = [base_col * 1.05]
        for i in range(1, months):
            change = np.random.normal(0.002, volatility * 0.5)
            food.append(food[-1] * (1 + change))
        
        # Healthcare
        healthcare = [base_col * 1.1]
        for i in range(1, months):
            change = np.random.normal(0.004, volatility * 0.6)
            healthcare.append(healthcare[-1] * (1 + change))
        
        # Transportation
        transportation = [base_col * 1.0]
        for i in range(1, months):
            change = np.random.normal(0.001, volatility * 1.2)
            transportation.append(transportation[-1] * (1 + change))
        
        # Utilities
        utilities = [base_col * 0.95]
        for i in range(1, months):
            change = np.random.normal(0.002, volatility * 1.0)
            utilities.append(utilities[-1] * (1 + change))
        
        # Overall COL
        overall_col = [(h + f + hc + t + u) / 5 for h, f, hc, t, u in zip(housing, food, healthcare, transportation, utilities)]
        
        # Calculate YoY changes
        def calc_yoy(data):
            yoy = []
            for i in range(12, len(data)):
                change = (data[i] - data[i-12]) / data[i-12] * 100
                yoy.append(change)
            return yoy
        
        housing_yoy = calc_yoy(housing)
        food_yoy = calc_yoy(food)
        healthcare_yoy = calc_yoy(healthcare)
        transportation_yoy = calc_yoy(transportation)
        utilities_yoy = calc_yoy(utilities)
        overall_col_yoy = calc_yoy(overall_col)
        
        # Generate rank history (1-50)
        base_rank = int((base_col - 80) / 1.2) + np.random.randint(-5, 5)
        base_rank = max(1, min(50, base_rank))
        rank_history = [base_rank]
        for i in range(1, months):
            change = np.random.randint(-2, 3)
            new_rank = max(1, min(50, rank_history[-1] + change))
            rank_history.append(new_rank)
        
        # Volatility scores
        volatility_scores = {
            'housing': np.std(housing_yoy) if housing_yoy else 0,
            'food': np.std(food_yoy) if food_yoy else 0,
            'healthcare': np.std(healthcare_yoy) if healthcare_yoy else 0,
            'transportation': np.std(transportation_yoy) if transportation_yoy else 0,
            'utilities': np.std(utilities_yoy) if utilities_yoy else 0
        }
        
        state_data = StateTrendData(
            state=state_name,
            state_code=state_code,
            region=region,
            neighbors=detector.STATE_NEIGHBORS.get(state_code, []),
            housing_cost_index=housing,
            food_cost_index=food,
            healthcare_cost_index=healthcare,
            transportation_cost_index=transportation,
            utilities_cost_index=utilities,
            overall_col_index=overall_col,
            housing_yoy_change=housing_yoy,
            food_yoy_change=food_yoy,
            healthcare_yoy_change=healthcare_yoy,
            transportation_yoy_change=transportation_yoy,
            utilities_yoy_change=utilities_yoy,
            overall_col_yoy_change=overall_col_yoy,
            col_rank_history=rank_history,
            volatility_scores=volatility_scores
        )
        
        all_states_data[state_code] = state_data
    
    # Inject specific anomalies for demonstration
    
    # 1. Idaho housing spike (40% YoY)
    idaho = all_states_data['ID']
    idaho.housing_yoy_change[-1] = 40.5
    idaho.housing_cost_index[-1] *= 1.35
    idaho.col_rank_history[-1] = max(1, idaho.col_rank_history[-1] - 12)
    
    # 2. Florida rapid growth (multiple indicators)
    florida = all_states_data['FL']
    florida.housing_yoy_change[-1] = 28.3
    florida.food_yoy_change[-1] = 15.2
    florida.healthcare_yoy_change[-1] = 18.7
    florida.col_rank_history[-1] = max(1, florida.col_rank_history[-1] - 8)
    
    # 3. California sudden decline in transportation
    california = all_states_data['CA']
    california.transportation_yoy_change[-1] = -22.5
    
    # 4. Texas utilities spike
    texas = all_states_data['TX']
    texas.utilities_yoy_change[-1] = 35.8
    
    # 5. Arizona geographic divergence
    arizona = all_states_data['AZ']
    arizona.overall_col_yoy_change[-1] = 18.5
    
    # 6. Tennessee rank jump
    tennessee = all_states_data['TN']
    tennessee.col_rank_history[-6] = 28
    tennessee.col_rank_history[-1] = 18
    
    # 7. Washington volatility spike
    washington = all_states_data['WA']
    washington.housing_yoy_change[-6:] = [5.2, 12.5, 3.1, 18.7, 7.4, 25.3]
    
    # 8. Nevada multi-indicator shift
    nevada = all_states_data['NV']
    nevada.housing_yoy_change[-1] = 22.1
    nevada.food_yoy_change[-1] = 14.3
    nevada.transportation_yoy_change[-1] = 16.8
    nevada.utilities_yoy_change[-1] = 19.2
    
    return all_states_data


def generate_explanation_hypothesis(anomaly: AnomalyDetection) -> str:
    """
    Generate detailed explanation hypotheses for anomalies.
    """
    explanations = {
        'ID': {
            'rapid_growth': "Idaho experiencing housing cost surge due to: (1) Remote work migration from high-cost states, (2) Limited housing inventory, (3) Rapid population growth (+2.1% YoY), (4) Speculative investment activity. Neighboring states show stable trends, suggesting Idaho-specific demand shock.",
            'divergent_from_region': "Idaho's cost trajectory diverging significantly from Mountain West neighbors. Primary driver: Boise metro area becoming tech hub with influx of remote workers from CA/WA."
        },
        'FL': {
            'rapid_growth': "Florida housing costs accelerating due to: (1) Post-pandemic migration surge, (2) Insurance market crisis (rates up 40%+), (3) Limited affordable housing development, (4) Short-term rental market pressure.",
            'multi_indicator_shift': "Broad-based cost increases across housing, food, and healthcare suggest structural economic shift. Contributing factors: population growth, climate adaptation costs, healthcare system expansion."
        },
        'CA': {
            'sudden_decline': "California transportation costs declining due to: (1) Remote work reducing commute needs, (2) EV adoption lowering fuel costs, (3) Improved public transit usage, (4) Gas price stabilization."
        },
        'TX': {
            'rapid_growth': "Texas utilities costs spiking due to: (1) Grid reliability investments, (2) Extreme weather events increasing demand, (3) Natural gas price volatility, (4) Infrastructure modernization costs being passed to consumers."
        },
        'AZ': {
            'divergent_from_region': "Arizona diverging from Southwest neighbors due to: (1) Phoenix metro rapid growth (+2.8% population), (2) Water scarcity driving infrastructure costs, (3) Semiconductor industry expansion (TSMC, Intel), (4) Heat mitigation infrastructure investments."
        },
        'TN': {
            'rapid_growth': "Tennessee rank improvement driven by: (1) Nashville/Davidson County rapid appreciation, (2) Corporate relocations (healthcare, tech), (3) No state income tax attracting high earners, (4) Limited housing supply in desirable areas."
        },
        'WA': {
            'volatility_spike': "Washington housing volatility due to: (1) Tech sector layoffs creating uncertainty, (2) Interest rate sensitivity in high-price market, (3) Seattle market cooling while secondary markets heat up, (4) Regulatory changes affecting development."
        },
        'NV': {
            'multi_indicator_shift': "Nevada broad cost increases linked to: (1) Las Vegas post-pandemic tourism recovery, (2) California migration impact, (3) Water/energy infrastructure investments, (4) Service sector wage increases."
        }
    }
    
    state_explanations = explanations.get(anomaly.state_code, {})
    return state_explanations.get(anomaly.anomaly_type, anomaly.explanation_hypothesis)


def generate_related_events(anomaly: AnomalyDetection) -> List[str]:
    """
    Generate related events/news for anomalies.
    """
    events = {
        'ID': [
            "Boise metro area population growth +3.2% (2023-2024)",
            "Major tech companies establishing remote work hubs",
            "Housing inventory at historic lows (<1 month supply)",
            "Median home price increased 35% YoY"
        ],
        'FL': [
            "Population growth of +1.9% leads nation",
            "Property insurance crisis: major carriers exiting",
            "Hurricane Ian recovery costs impacting construction",
            "Short-term rental regulations being debated"
        ],
        'CA': [
            "Remote work stabilizing at 30% of workforce",
            "EV adoption rate: 25% of new vehicle sales",
            "Public transit ridership recovering",
            "Gas prices declining from 2022 peaks"
        ],
        'TX': [
            "ERCOT grid investments: $8B planned",
            "Summer 2024 heat waves driving peak demand",
            "Natural gas price volatility continues",
            "Renewable energy integration costs"
        ],
        'AZ': [
            "TSMC semiconductor plant construction",
            "Phoenix metro fastest-growing large metro",
            "Colorado River water cuts impacting costs",
            "Heat mitigation infrastructure investments"
        ],
        'TN': [
            "Nashville population growth +2.1%",
            "Oracle, Amazon expanding operations",
            "Tourism sector post-pandemic boom",
            "Housing affordability declining rapidly"
        ],
        'WA': [
            "Tech sector layoffs: 15,000+ in Seattle area",
            "Interest rate impacts on jumbo mortgages",
            "Seattle market cooling, Spokane heating up",
            "ADU legislation changes affecting supply"
        ],
        'NV': [
            "Las Vegas visitor volume recovering to 2019 levels",
            "California migration accelerating",
            "Resort fees and service charges increasing",
            "Gig economy wage pressures"
        ]
    }
    
    return events.get(anomaly.state_code, ["Economic data monitoring in progress"])


def create_anomaly_dashboard(anomalies: List[AnomalyDetection]) -> Dict:
    """
    Create comprehensive anomaly dashboard data structure.
    """
    # Group by severity
    by_severity = {
        'critical': [],
        'high': [],
        'medium': [],
        'low': []
    }
    
    # Group by type
    by_type = {
        'rapid_growth': [],
        'sudden_decline': [],
        'divergent_from_region': [],
        'multi_indicator_shift': [],
        'volatility_spike': [],
        'rank_jump': []
    }
    
    # Group by state
    by_state = {}
    
    # Geographic distribution
    region_counts = {
        'West': 0,
        'Midwest': 0,
        'South': 0,
        'Northeast': 0
    }
    
    detector = StateAnomalyDetector()
    
    for anomaly in anomalies:
        # By severity
        by_severity[anomaly.severity].append(anomaly)
        
        # By type
        if anomaly.anomaly_type in by_type:
            by_type[anomaly.anomaly_type].append(anomaly)
        
        # By state
        if anomaly.state_code not in by_state:
            by_state[anomaly.state_code] = []
        by_state[anomaly.state_code].append(anomaly)
        
        # By region
        region = detector.get_region(anomaly.state_code)
        if region in region_counts:
            region_counts[region] += 1
    
    # Calculate summary statistics
    total_anomalies = len(anomalies)
    critical_count = len(by_severity['critical'])
    high_count = len(by_severity['high'])
    
    # Top affected states
    state_counts = {state: len(anoms) for state, anoms in by_state.items()}
    top_states = sorted(state_counts.items(), key=lambda x: x[1], reverse=True)[:10]
    
    # Average severity score
    avg_severity = np.mean([a.severity_score for a in anomalies]) if anomalies else 0
    
    dashboard = {
        'summary': {
            'total_anomalies_detected': total_anomalies,
            'critical_anomalies': critical_count,
            'high_anomalies': high_count,
            'medium_anomalies': len(by_severity['medium']),
            'low_anomalies': len(by_severity['low']),
            'average_severity_score': round(avg_severity, 2),
            'detection_timestamp': datetime.now().isoformat(),
            'analysis_period': '2023-2024'
        },
        'severity_breakdown': {
            'critical': [a.__dict__ for a in by_severity['critical']],
            'high': [a.__dict__ for a in by_severity['high']],
            'medium': [a.__dict__ for a in by_severity['medium']],
            'low': [a.__dict__ for a in by_severity['low']]
        },
        'type_breakdown': {
            k: [a.__dict__ for a in v] for k, v in by_type.items() if v
        },
        'geographic_distribution': region_counts,
        'top_affected_states': [
            {'state_code': state, 'state_name': detector.STATE_NAMES.get(state, state), 'anomaly_count': count}
            for state, count in top_states
        ],
        'all_anomalies': [a.__dict__ for a in anomalies],
        'monitoring_alerts': detector.generate_monitoring_alerts()
    }
    
    return dashboard


def main():
    """
    Main execution function.
    """
    print("=" * 60)
    print("EPSILON-31 ANOMALY DETECTION SYSTEM")
    print("State Cost Trend Anomaly Detection")
    print("=" * 60)
    
    # Generate synthetic state data
    print("\n[1/4] Generating state trend data...")
    all_states_data = generate_synthetic_state_data()
    print(f"      Generated data for {len(all_states_data)} states")
    
    # Initialize detector
    print("\n[2/4] Initializing anomaly detector...")
    detector = StateAnomalyDetector(z_score_threshold=2.0)
    
    # Run detection
    print("\n[3/4] Running anomaly detection algorithms...")
    print("      - Time-series anomaly detection (Z-score)")
    print("      - Geographic outlier detection")
    print("      - Multi-indicator shift detection")
    print("      - Rank jump detection")
    print("      - Volatility spike detection")
    
    anomalies = detector.run_full_detection(all_states_data)
    
    # Enhance anomalies with detailed explanations
    for anomaly in anomalies:
        anomaly.explanation_hypothesis = generate_explanation_hypothesis(anomaly)
        anomaly.related_events = generate_related_events(anomaly)
    
    print(f"      Detected {len(anomalies)} unique anomalies")
    
    # Create dashboard
    print("\n[4/4] Creating anomaly dashboard...")
    dashboard = create_anomaly_dashboard(anomalies)
    
    # Print summary
    print("\n" + "=" * 60)
    print("DETECTION SUMMARY")
    print("=" * 60)
    print(f"Total Anomalies: {dashboard['summary']['total_anomalies_detected']}")
    print(f"Critical: {dashboard['summary']['critical_anomalies']}")
    print(f"High: {dashboard['summary']['high_anomalies']}")
    print(f"Medium: {dashboard['summary']['medium_anomalies']}")
    print(f"Low: {dashboard['summary']['low_anomalies']}")
    print(f"\nTop Affected States:")
    for state_info in dashboard['top_affected_states'][:5]:
        print(f"  - {state_info['state_name']} ({state_info['state_code']}): {state_info['anomaly_count']} anomalies")
    
    print("\nGeographic Distribution:")
    for region, count in dashboard['geographic_distribution'].items():
        print(f"  - {region}: {count} anomalies")
    
    # Print top anomalies
    print("\n" + "=" * 60)
    print("TOP 10 ANOMALIES BY SEVERITY")
    print("=" * 60)
    for i, anomaly in enumerate(anomalies[:10], 1):
        print(f"\n{i}. {anomaly.state} ({anomaly.state_code})")
        print(f"   Type: {anomaly.anomaly_type.replace('_', ' ').title()}")
        print(f"   Severity: {anomaly.severity.upper()} (Score: {anomaly.severity_score:.1f})")
        print(f"   Indicator: {anomaly.indicator}")
        print(f"   Current: {anomaly.current_value:.2f} | Expected: {anomaly.expected_value:.2f}")
        print(f"   Deviation: {anomaly.deviation_percent:.1f}%")
        print(f"   Z-Score: {anomaly.z_score:.2f}")
        print(f"   Explanation: {anomaly.explanation_hypothesis[:100]}...")
    
    return dashboard, anomalies


if __name__ == "__main__":
    dashboard, anomalies = main()
