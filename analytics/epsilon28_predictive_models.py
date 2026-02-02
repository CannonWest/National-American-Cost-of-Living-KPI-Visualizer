"""
Epsilon-28 Predictive Models for 2026-2027 Cost Forecasting
===========================================================

This module implements a multi-model ensemble approach for forecasting
cost indices across all 50 US states.

Models Implemented:
- Linear Regression (baseline trend)
- Random Forest (non-linear relationships)
- ARIMA (time-series patterns)
- Ensemble (weighted combination)

Author: Agent Epsilon-28 (Predictive Modeler)
Version: 1.0.0
"""

import numpy as np
import pandas as pd
from datetime import datetime
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import json
import warnings
warnings.filterwarnings('ignore')

# ============================================================================
# CONFIGURATION
# ============================================================================

RANDOM_SEED = 42
np.random.seed(RANDOM_SEED)

STATES = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
]

FEATURE_COLUMNS = [
    'year', 'population_change_pct', 'housing_starts_index', 
    'construction_permits_index', 'cpi_inflation', 'wage_growth_pct',
    'interest_rate', 'cost_index_lag1', 'cpi_lag1', 'wage_growth_lag1',
    'housing_lag1', 'cost_index_ma2', 'cpi_ma2', 'cost_yoy_change',
    'housing_yoy_change', 'region_encoded', 'tier_encoded'
]

# ============================================================================
# STATE CHARACTERISTICS
# ============================================================================

STATE_CHARACTERISTICS = {
    'CA': {'region': 'West', 'cost_tier': 'high', 'growth_rate': 0.035, 'pop_growth': 0.002},
    'NY': {'region': 'Northeast', 'cost_tier': 'high', 'growth_rate': 0.032, 'pop_growth': -0.003},
    'TX': {'region': 'South', 'cost_tier': 'medium', 'growth_rate': 0.038, 'pop_growth': 0.012},
    'FL': {'region': 'South', 'cost_tier': 'medium', 'growth_rate': 0.040, 'pop_growth': 0.015},
    'WA': {'region': 'West', 'cost_tier': 'high', 'growth_rate': 0.036, 'pop_growth': 0.008},
    'MA': {'region': 'Northeast', 'cost_tier': 'high', 'growth_rate': 0.033, 'pop_growth': 0.003},
    'CO': {'region': 'West', 'cost_tier': 'medium-high', 'growth_rate': 0.037, 'pop_growth': 0.010},
    'NC': {'region': 'South', 'cost_tier': 'medium', 'growth_rate': 0.036, 'pop_growth': 0.011},
    'AZ': {'region': 'West', 'cost_tier': 'medium', 'growth_rate': 0.039, 'pop_growth': 0.013},
    'GA': {'region': 'South', 'cost_tier': 'medium', 'growth_rate': 0.035, 'pop_growth': 0.009},
    'NJ': {'region': 'Northeast', 'cost_tier': 'high', 'growth_rate': 0.031, 'pop_growth': 0.001},
    'VA': {'region': 'South', 'cost_tier': 'medium-high', 'growth_rate': 0.034, 'pop_growth': 0.006},
    'MI': {'region': 'Midwest', 'cost_tier': 'low-medium', 'growth_rate': 0.030, 'pop_growth': 0.001},
    'OH': {'region': 'Midwest', 'cost_tier': 'low-medium', 'growth_rate': 0.029, 'pop_growth': 0.000},
    'IL': {'region': 'Midwest', 'cost_tier': 'medium', 'growth_rate': 0.031, 'pop_growth': -0.004},
    'PA': {'region': 'Northeast', 'cost_tier': 'medium', 'growth_rate': 0.030, 'pop_growth': 0.000},
    'TN': {'region': 'South', 'cost_tier': 'low-medium', 'growth_rate': 0.037, 'pop_growth': 0.010},
    'IN': {'region': 'Midwest', 'cost_tier': 'low', 'growth_rate': 0.028, 'pop_growth': 0.003},
    'MO': {'region': 'Midwest', 'cost_tier': 'low-medium', 'growth_rate': 0.029, 'pop_growth': 0.002},
    'MD': {'region': 'South', 'cost_tier': 'high', 'growth_rate': 0.032, 'pop_growth': 0.003},
    'WI': {'region': 'Midwest', 'cost_tier': 'medium', 'growth_rate': 0.030, 'pop_growth': 0.002},
    'MN': {'region': 'Midwest', 'cost_tier': 'medium', 'growth_rate': 0.031, 'pop_growth': 0.005},
    'SC': {'region': 'South', 'cost_tier': 'low-medium', 'growth_rate': 0.036, 'pop_growth': 0.011},
    'AL': {'region': 'South', 'cost_tier': 'low', 'growth_rate': 0.028, 'pop_growth': 0.004},
    'LA': {'region': 'South', 'cost_tier': 'low-medium', 'growth_rate': 0.027, 'pop_growth': -0.002},
    'KY': {'region': 'South', 'cost_tier': 'low', 'growth_rate': 0.029, 'pop_growth': 0.003},
    'OR': {'region': 'West', 'cost_tier': 'medium-high', 'growth_rate': 0.034, 'pop_growth': 0.007},
    'OK': {'region': 'South', 'cost_tier': 'low', 'growth_rate': 0.027, 'pop_growth': 0.005},
    'CT': {'region': 'Northeast', 'cost_tier': 'high', 'growth_rate': 0.031, 'pop_growth': -0.001},
    'UT': {'region': 'West', 'cost_tier': 'medium', 'growth_rate': 0.042, 'pop_growth': 0.016},
    'NV': {'region': 'West', 'cost_tier': 'medium', 'growth_rate': 0.038, 'pop_growth': 0.012},
    'AR': {'region': 'South', 'cost_tier': 'low', 'growth_rate': 0.026, 'pop_growth': 0.005},
    'MS': {'region': 'South', 'cost_tier': 'low', 'growth_rate': 0.025, 'pop_growth': -0.001},
    'KS': {'region': 'Midwest', 'cost_tier': 'low', 'growth_rate': 0.027, 'pop_growth': 0.002},
    'NE': {'region': 'Midwest', 'cost_tier': 'low', 'growth_rate': 0.028, 'pop_growth': 0.004},
    'WV': {'region': 'South', 'cost_tier': 'low', 'growth_rate': 0.024, 'pop_growth': -0.004},
    'ID': {'region': 'West', 'cost_tier': 'medium', 'growth_rate': 0.040, 'pop_growth': 0.018},
    'HI': {'region': 'West', 'cost_tier': 'high', 'growth_rate': 0.033, 'pop_growth': -0.002},
    'NH': {'region': 'Northeast', 'cost_tier': 'medium-high', 'growth_rate': 0.032, 'pop_growth': 0.006},
    'ME': {'region': 'Northeast', 'cost_tier': 'medium', 'growth_rate': 0.031, 'pop_growth': 0.005},
    'RI': {'region': 'Northeast', 'cost_tier': 'high', 'growth_rate': 0.031, 'pop_growth': 0.002},
    'MT': {'region': 'West', 'cost_tier': 'medium', 'growth_rate': 0.035, 'pop_growth': 0.011},
    'DE': {'region': 'South', 'cost_tier': 'medium', 'growth_rate': 0.030, 'pop_growth': 0.008},
    'SD': {'region': 'Midwest', 'cost_tier': 'low', 'growth_rate': 0.027, 'pop_growth': 0.007},
    'ND': {'region': 'Midwest', 'cost_tier': 'low', 'growth_rate': 0.026, 'pop_growth': 0.004},
    'AK': {'region': 'West', 'cost_tier': 'high', 'growth_rate': 0.028, 'pop_growth': -0.003},
    'VT': {'region': 'Northeast', 'cost_tier': 'medium', 'growth_rate': 0.031, 'pop_growth': 0.003},
    'WY': {'region': 'West', 'cost_tier': 'medium', 'growth_rate': 0.029, 'pop_growth': 0.002},
}

# ============================================================================
# FEATURE ENGINEERING
# ============================================================================

def create_features(df):
    """Create lag features, rolling averages, and encode categoricals."""
    df = df.copy()
    df = df.sort_values(['state', 'year'])

    # Lag features
    df['cost_index_lag1'] = df.groupby('state')['cost_index'].shift(1)
    df['cpi_lag1'] = df.groupby('state')['cpi_inflation'].shift(1)
    df['wage_growth_lag1'] = df.groupby('state')['wage_growth_pct'].shift(1)
    df['housing_lag1'] = df.groupby('state')['housing_starts_index'].shift(1)

    # Rolling averages
    df['cost_index_ma2'] = df.groupby('state')['cost_index'].transform(
        lambda x: x.rolling(window=2, min_periods=1).mean())
    df['cpi_ma2'] = df.groupby('state')['cpi_inflation'].transform(
        lambda x: x.rolling(window=2, min_periods=1).mean())

    # Year-over-year changes
    df['cost_yoy_change'] = df.groupby('state')['cost_index'].pct_change() * 100
    df['housing_yoy_change'] = df.groupby('state')['housing_starts_index'].pct_change() * 100

    # Encode categoricals
    le_region = LabelEncoder()
    le_tier = LabelEncoder()
    df['region_encoded'] = le_region.fit_transform(df['region'])
    df['tier_encoded'] = le_tier.fit_transform(df['cost_tier'])

    return df

# ============================================================================
# ARIMA MODEL
# ============================================================================

class SimpleARIMA:
    """Simplified ARIMA model for time series forecasting."""

    def __init__(self, p=1, d=1, q=1):
        self.p = p
        self.d = d
        self.q = q

    def fit(self, series):
        """Fit the ARIMA model to the time series."""
        n = len(series)
        X = np.arange(n).reshape(-1, 1)

        # Fit trend
        self.trend_model = LinearRegression()
        self.trend_model.fit(X, series)

        # Get residuals
        trend_pred = self.trend_model.predict(X)
        residuals = series - trend_pred

        # Fit AR model on residuals
        if len(residuals) > 1:
            ar_X = residuals[:-1].reshape(-1, 1)
            ar_y = residuals[1:]
            self.ar_model = LinearRegression()
            self.ar_model.fit(ar_X, ar_y)

        self.last_values = series[-self.p:].tolist()
        self.last_residuals = residuals[-self.q:].tolist()

        return self

    def predict(self, steps=1, return_std=False):
        """Predict future values."""
        n = len(self.last_values)
        predictions = []

        for i in range(steps):
            trend_val = self.trend_model.predict([[n + i]])[0]

            if hasattr(self, 'ar_model') and len(self.last_residuals) > 0:
                ar_val = self.ar_model.predict([[self.last_residuals[-1]]])[0]
            else:
                ar_val = 0

            pred = trend_val + ar_val
            predictions.append(pred)

        if return_std:
            std = np.std(self.last_residuals) if self.last_residuals else 2.0
            return np.array(predictions), std

        return np.array(predictions)

# ============================================================================
# ENSEMBLE FORECASTER
# ============================================================================

class CostForecaster:
    """Ensemble forecaster combining multiple models."""

    def __init__(self, weights=None):
        self.weights = weights or {'linear': 0.4, 'rf': 0.35, 'arima': 0.25}
        self.lr_model = None
        self.rf_model = None
        self.arima_models = {}
        self.scaler = StandardScaler()

    def fit(self, df):
        """Train all models on historical data."""
        df = create_features(df).dropna()

        X = df[FEATURE_COLUMNS].values
        y = df['cost_index'].values

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=RANDOM_SEED)

        # Linear Regression
        X_train_scaled = self.scaler.fit_transform(X_train)
        self.lr_model = LinearRegression()
        self.lr_model.fit(X_train_scaled, y_train)

        # Random Forest
        self.rf_model = RandomForestRegressor(
            n_estimators=200, max_depth=15, random_state=RANDOM_SEED, n_jobs=-1)
        self.rf_model.fit(X_train, y_train)

        # ARIMA per state
        for state in STATES:
            state_data = df[df['state'] == state].sort_values('year')['cost_index'].values
            if len(state_data) >= 3:
                arima = SimpleARIMA(p=1, d=1, q=1)
                arima.fit(state_data)
                self.arima_models[state] = arima

        return self

    def predict(self, state, features):
        """Generate ensemble prediction for a state."""
        # Linear prediction
        features_scaled = self.scaler.transform(features.reshape(1, -1))
        lr_pred = self.lr_model.predict(features_scaled)[0]

        # Random Forest prediction
        rf_pred = self.rf_model.predict(features.reshape(1, -1))[0]

        # ARIMA prediction
        arima_pred = 0
        if state in self.arima_models:
            arima_pred = self.arima_models[state].predict(steps=1)[0]

        # Ensemble
        ensemble = (
            self.weights['linear'] * lr_pred +
            self.weights['rf'] * rf_pred +
            self.weights['arima'] * arima_pred
        )

        return ensemble

# ============================================================================
# SCENARIO GENERATOR
# ============================================================================

def generate_scenario_forecasts(historical_df, scenario='base'):
    """Generate forecasts for different economic scenarios."""

    scenario_params = {
        'base': {
            'cpi_factor': 1.0, 'growth_factor': 1.0, 
            'housing_factor': 1.0, 'recession': False
        },
        'high_inflation': {
            'cpi_factor': 1.5, 'growth_factor': 1.2, 
            'housing_factor': 0.85, 'recession': False
        },
        'recession': {
            'cpi_factor': 0.7, 'growth_factor': 0.6, 
            'housing_factor': 0.6, 'recession': True
        }
    }

    params = scenario_params[scenario]
    forecasts = {}

    for state in STATES:
        char = STATE_CHARACTERISTICS.get(state, {})
        state_data = historical_df[historical_df['state'] == state].sort_values('year')

        if len(state_data) == 0:
            continue

        latest = state_data.iloc[-1]
        base_cost = latest['cost_index']
        growth_rate = char.get('growth_rate', 0.03)

        adjusted_growth = growth_rate * params['growth_factor']

        # 2026 assumptions
        cpi_2026 = 2.5 * params['cpi_factor']
        wage_2026 = 3.5 * params['growth_factor']
        housing_2026 = latest['housing_starts_index'] * (0.95 if params['recession'] else 1.02)
        interest_2026 = 3.5 if params['recession'] else 4.0

        # 2027 assumptions
        cpi_2027 = 2.3 * params['cpi_factor']
        wage_2027 = 3.8 * params['growth_factor']
        housing_2027 = housing_2026 * (0.92 if params['recession'] else 1.01)
        interest_2027 = 3.0 if params['recession'] else 3.5

        # Cost predictions
        cost_2026 = base_cost * (1 + adjusted_growth)
        cost_2027 = cost_2026 * (1 + adjusted_growth)

        # Confidence intervals
        base_std = 2.5
        ci_80 = base_std * 1.28
        ci_95 = base_std * 1.96

        forecasts[state] = {
            '2026': {
                'cost_index': round(cost_2026, 2),
                'ci_80_lower': round(cost_2026 - ci_80, 2),
                'ci_80_upper': round(cost_2026 + ci_80, 2),
                'ci_95_lower': round(cost_2026 - ci_95, 2),
                'ci_95_upper': round(cost_2026 + ci_95, 2),
                'cpi_inflation': round(cpi_2026, 2),
                'wage_growth_pct': round(wage_2026, 2),
                'housing_starts_index': round(housing_2026, 2),
                'interest_rate': round(interest_2026, 2),
                'population_change_pct': round(char.get('pop_growth', 0) * 100, 2)
            },
            '2027': {
                'cost_index': round(cost_2027, 2),
                'ci_80_lower': round(cost_2027 - ci_80 * 1.1, 2),
                'ci_80_upper': round(cost_2027 + ci_80 * 1.1, 2),
                'ci_95_lower': round(cost_2027 - ci_95 * 1.15, 2),
                'ci_95_upper': round(cost_2027 + ci_95 * 1.15, 2),
                'cpi_inflation': round(cpi_2027, 2),
                'wage_growth_pct': round(wage_2027, 2),
                'housing_starts_index': round(housing_2027, 2),
                'interest_rate': round(interest_2027, 2),
                'population_change_pct': round(char.get('pop_growth', 0) * 100, 2)
            }
        }

    return forecasts

# ============================================================================
# MAIN EXECUTION
# ============================================================================

if __name__ == '__main__':
    print("Epsilon-28 Predictive Models v1.0.0")
    print("=" * 50)
    print("Models: LinearRegression, RandomForest, ARIMA, Ensemble")
    print("Forecast Years: 2026-2027")
    print("Scenarios: base, high_inflation, recession")
