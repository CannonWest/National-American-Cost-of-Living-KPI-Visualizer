#!/usr/bin/env python3
"""
Metrics Collector for Load Testing
Collects and analyzes performance metrics during tests

Usage:
    python metrics_collector.py --output results.json
    python metrics_collector.py --real-time --interval 5
"""

import json
import time
import statistics
import argparse
from dataclasses import dataclass, field, asdict
from typing import List, Dict, Optional
from collections import deque
from datetime import datetime
import threading


@dataclass
class RequestMetrics:
    """Metrics for a single request"""
    timestamp: float
    endpoint: str
    method: str
    status_code: int
    response_time_ms: float
    user_id: int
    error: Optional[str] = None


@dataclass
class AggregatedMetrics:
    """Aggregated metrics for a time window"""
    window_start: float
    window_end: float
    total_requests: int = 0
    successful_requests: int = 0
    failed_requests: int = 0
    response_times: List[float] = field(default_factory=list)
    endpoint_counts: Dict[str, int] = field(default_factory=dict)
    status_code_counts: Dict[int, int] = field(default_factory=dict)
    error_counts: Dict[str, int] = field(default_factory=dict)
    
    @property
    def success_rate(self) -> float:
        if self.total_requests == 0:
            return 0.0
        return (self.successful_requests / self.total_requests) * 100
    
    @property
    def error_rate(self) -> float:
        if self.total_requests == 0:
            return 0.0
        return (self.failed_requests / self.total_requests) * 100
    
    @property
    def avg_response_time(self) -> float:
        if not self.response_times:
            return 0.0
        return statistics.mean(self.response_times)
    
    @property
    def min_response_time(self) -> float:
        if not self.response_times:
            return 0.0
        return min(self.response_times)
    
    @property
    def max_response_time(self) -> float:
        if not self.response_times:
            return 0.0
        return max(self.response_times)
    
    @property
    def p50_response_time(self) -> float:
        if not self.response_times:
            return 0.0
        return statistics.median(self.response_times)
    
    @property
    def p95_response_time(self) -> float:
        if not self.response_times:
            return 0.0
        sorted_times = sorted(self.response_times)
        index = int(len(sorted_times) * 0.95)
        return sorted_times[min(index, len(sorted_times) - 1)]
    
    @property
    def p99_response_time(self) -> float:
        if not self.response_times:
            return 0.0
        sorted_times = sorted(self.response_times)
        index = int(len(sorted_times) * 0.99)
        return sorted_times[min(index, len(sorted_times) - 1)]
    
    @property
    def requests_per_second(self) -> float:
        duration = self.window_end - self.window_start
        if duration == 0:
            return 0.0
        return self.total_requests / duration
    
    def to_dict(self) -> Dict:
        return {
            'window_start': datetime.fromtimestamp(self.window_start).isoformat(),
            'window_end': datetime.fromtimestamp(self.window_end).isoformat(),
            'total_requests': self.total_requests,
            'successful_requests': self.successful_requests,
            'failed_requests': self.failed_requests,
            'success_rate': self.success_rate,
            'error_rate': self.error_rate,
            'avg_response_time_ms': self.avg_response_time,
            'min_response_time_ms': self.min_response_time,
            'max_response_time_ms': self.max_response_time,
            'p50_response_time_ms': self.p50_response_time,
            'p95_response_time_ms': self.p95_response_time,
            'p99_response_time_ms': self.p99_response_time,
            'requests_per_second': self.requests_per_second,
            'endpoint_counts': self.endpoint_counts,
            'status_code_counts': self.status_code_counts,
            'error_counts': self.error_counts,
        }


class MetricsCollector:
    """Collects and aggregates performance metrics"""
    
    def __init__(self, window_size: int = 60):
        self.window_size = window_size
        self.request_metrics: deque = deque(maxlen=100000)
        self.aggregated_windows: List[AggregatedMetrics] = []
        self._lock = threading.Lock()
        self._running = False
        self._collection_thread: Optional[threading.Thread] = None
        
    def start_collection(self):
        """Start background metrics collection"""
        self._running = True
        self._collection_thread = threading.Thread(target=self._collect_loop)
        self._collection_thread.start()
        
    def stop_collection(self):
        """Stop background metrics collection"""
        self._running = False
        if self._collection_thread:
            self._collection_thread.join()
    
    def _collect_loop(self):
        """Background collection loop"""
        while self._running:
            self.aggregate_window()
            time.sleep(self.window_size)
    
    def record_request(
        self,
        endpoint: str,
        method: str,
        status_code: int,
        response_time_ms: float,
        user_id: int = 0,
        error: Optional[str] = None
    ):
        """Record a single request metric"""
        metric = RequestMetrics(
            timestamp=time.time(),
            endpoint=endpoint,
            method=method,
            status_code=status_code,
            response_time_ms=response_time_ms,
            user_id=user_id,
            error=error
        )
        
        with self._lock:
            self.request_metrics.append(metric)
    
    def aggregate_window(self) -> AggregatedMetrics:
        """Aggregate metrics for the current window"""
        window_end = time.time()
        window_start = window_end - self.window_size
        
        with self._lock:
            # Filter metrics in current window
            window_metrics = [
                m for m in self.request_metrics
                if window_start <= m.timestamp <= window_end
            ]
            
            if not window_metrics:
                return AggregatedMetrics(window_start=window_start, window_end=window_end)
            
            aggregated = AggregatedMetrics(
                window_start=window_start,
                window_end=window_end
            )
            
            for metric in window_metrics:
                aggregated.total_requests += 1
                
                if 200 <= metric.status_code < 300:
                    aggregated.successful_requests += 1
                else:
                    aggregated.failed_requests += 1
                
                aggregated.response_times.append(metric.response_time_ms)
                
                # Count by endpoint
                aggregated.endpoint_counts[metric.endpoint] = \
                    aggregated.endpoint_counts.get(metric.endpoint, 0) + 1
                
                # Count by status code
                aggregated.status_code_counts[metric.status_code] = \
                    aggregated.status_code_counts.get(metric.status_code, 0) + 1
                
                # Count errors
                if metric.error:
                    aggregated.error_counts[metric.error] = \
                        aggregated.error_counts.get(metric.error, 0) + 1
            
            self.aggregated_windows.append(aggregated)
            
            return aggregated
    
    def get_summary(self) -> Dict:
        """Get overall test summary"""
        if not self.request_metrics:
            return {}
        
        all_response_times = [m.response_time_ms for m in self.request_metrics]
        all_status_codes = [m.status_code for m in self.request_metrics]
        
        successful = sum(1 for s in all_status_codes if 200 <= s < 300)
        failed = len(all_status_codes) - successful
        
        return {
            'total_requests': len(self.request_metrics),
            'successful_requests': successful,
            'failed_requests': failed,
            'success_rate': (successful / len(all_status_codes)) * 100 if all_status_codes else 0,
            'error_rate': (failed / len(all_status_codes)) * 100 if all_status_codes else 0,
            'avg_response_time_ms': statistics.mean(all_response_times) if all_response_times else 0,
            'min_response_time_ms': min(all_response_times) if all_response_times else 0,
            'max_response_time_ms': max(all_response_times) if all_response_times else 0,
            'p50_response_time_ms': statistics.median(all_response_times) if all_response_times else 0,
            'p95_response_time_ms': self._percentile(all_response_times, 95) if all_response_times else 0,
            'p99_response_time_ms': self._percentile(all_response_times, 99) if all_response_times else 0,
        }
    
    def _percentile(self, data: List[float], percentile: int) -> float:
        """Calculate percentile"""
        sorted_data = sorted(data)
        index = int(len(sorted_data) * (percentile / 100))
        return sorted_data[min(index, len(sorted_data) - 1)]
    
    def get_endpoint_breakdown(self) -> Dict[str, Dict]:
        """Get metrics breakdown by endpoint"""
        endpoint_metrics: Dict[str, List[RequestMetrics]] = {}
        
        for metric in self.request_metrics:
            if metric.endpoint not in endpoint_metrics:
                endpoint_metrics[metric.endpoint] = []
            endpoint_metrics[metric.endpoint].append(metric)
        
        breakdown = {}
        for endpoint, metrics in endpoint_metrics.items():
            response_times = [m.response_time_ms for m in metrics]
            successful = sum(1 for m in metrics if 200 <= m.status_code < 300)
            
            breakdown[endpoint] = {
                'total_requests': len(metrics),
                'successful_requests': successful,
                'failed_requests': len(metrics) - successful,
                'success_rate': (successful / len(metrics)) * 100 if metrics else 0,
                'avg_response_time_ms': statistics.mean(response_times) if response_times else 0,
                'p95_response_time_ms': self._percentile(response_times, 95) if response_times else 0,
                'p99_response_time_ms': self._percentile(response_times, 99) if response_times else 0,
            }
        
        return breakdown
    
    def export_to_json(self, filename: str):
        """Export all metrics to JSON file"""
        data = {
            'summary': self.get_summary(),
            'endpoint_breakdown': self.get_endpoint_breakdown(),
            'time_series': [w.to_dict() for w in self.aggregated_windows],
        }
        
        with open(filename, 'w') as f:
            json.dump(data, f, indent=2)
        
        print(f"Metrics exported to {filename}")
    
    def print_real_time_report(self):
        """Print real-time metrics report"""
        summary = self.get_summary()
        
        print("\n" + "=" * 70)
        print(f"REAL-TIME METRICS - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 70)
        
        if summary:
            print(f"Total Requests: {summary['total_requests']}")
            print(f"Success Rate: {summary['success_rate']:.2f}%")
            print(f"Error Rate: {summary['error_rate']:.2f}%")
            print(f"Avg Response Time: {summary['avg_response_time_ms']:.2f}ms")
            print(f"P95 Response Time: {summary['p95_response_time_ms']:.2f}ms")
            print(f"P99 Response Time: {summary['p99_response_time_ms']:.2f}ms")
        else:
            print("No metrics collected yet...")
        
        print("=" * 70)


def main():
    parser = argparse.ArgumentParser(
        description='Metrics Collector for Load Testing'
    )
    parser.add_argument(
        '--output',
        default='metrics.json',
        help='Output file for metrics export'
    )
    parser.add_argument(
        '--real-time',
        action='store_true',
        help='Print real-time metrics report'
    )
    parser.add_argument(
        '--interval',
        type=int,
        default=10,
        help='Real-time report interval in seconds'
    )
    parser.add_argument(
        '--window-size',
        type=int,
        default=60,
        help='Aggregation window size in seconds'
    )
    
    args = parser.parse_args()
    
    collector = MetricsCollector(window_size=args.window_size)
    
    if args.real_time:
        print(f"Starting real-time metrics collection...")
        print(f"Report interval: {args.interval} seconds")
        
        try:
            while True:
                time.sleep(args.interval)
                collector.print_real_time_report()
        except KeyboardInterrupt:
            print("\nStopping metrics collection...")
    
    # Export final metrics
    collector.export_to_json(args.output)


if __name__ == '__main__':
    main()
