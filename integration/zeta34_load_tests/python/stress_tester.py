#!/usr/bin/env python3
"""
Advanced Stress Tester with Breaking Point Detection
Identifies system limits and performance degradation

Usage:
    python stress_tester.py --mode breaking-point --start-users 100 --max-users 50000
    python stress_tester.py --mode memory-leak --duration 3600
    python stress_tester.py --mode connection-pool --max-connections 1000
"""

import asyncio
import argparse
import json
import time
import sys
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Tuple
from collections import deque

import aiohttp
import psutil


@dataclass
class StressTestResult:
    """Results from stress testing"""
    test_type: str
    max_users: int
    max_rps: float
    breaking_point: Optional[int] = None
    memory_leak_detected: bool = False
    connection_pool_exhausted: bool = False
    latency_degradation: Optional[float] = None
    error_spike_threshold: Optional[int] = None
    recommendations: List[str] = field(default_factory=list)
    
    def print_report(self):
        print("\n" + "=" * 70)
        print(f"STRESS TEST REPORT: {self.test_type}")
        print("=" * 70)
        print(f"Maximum Users Tested: {self.max_users}")
        print(f"Maximum RPS Achieved: {self.max_rps:.2f}")
        
        if self.breaking_point:
            print(f"\n⚠️  BREAKING POINT DETECTED: {self.breaking_point} users")
        
        if self.memory_leak_detected:
            print(f"\n⚠️  MEMORY LEAK DETECTED")
        
        if self.connection_pool_exhausted:
            print(f"\n⚠️  CONNECTION POOL EXHAUSTED")
        
        if self.latency_degradation:
            print(f"\n⚠️  LATENCY DEGRADATION: {self.latency_degradation:.2f}x increase")
        
        if self.error_spike_threshold:
            print(f"\n⚠️  ERROR RATE SPIKE at {self.error_spike_threshold} users")
        
        if self.recommendations:
            print(f"\n📋 RECOMMENDATIONS:")
            for rec in self.recommendations:
                print(f"  • {rec}")
        
        print("=" * 70)


class StressTester:
    """Advanced stress testing with breaking point detection"""
    
    BASE_URL = "https://api.rankings.example.com"
    
    # Thresholds for breaking point detection
    ERROR_RATE_THRESHOLD = 0.05  # 5% error rate
    LATENCY_DEGRADATION_THRESHOLD = 3.0  # 3x increase
    MEMORY_GROWTH_THRESHOLD = 100  # 100MB growth
    CONNECTION_ERROR_THRESHOLD = 10  # 10 connection errors
    
    def __init__(self, base_url: str = None):
        self.base_url = base_url or self.BASE_URL
        self.results: List[Dict] = []
        self.memory_samples: deque = deque(maxlen=100)
        self._stop_event = asyncio.Event()
        
    async def measure_baseline(self, session: aiohttp.ClientSession) -> Dict:
        """Measure baseline performance"""
        print("Measuring baseline performance...")
        
        latencies = []
        for _ in range(10):
            start = time.time()
            try:
                async with session.get(f"{self.base_url}/v1/rankings?limit=10") as resp:
                    await resp.text()
                    latencies.append((time.time() - start) * 1000)
            except Exception:
                pass
            await asyncio.sleep(0.1)
        
        baseline_latency = sum(latencies) / len(latencies) if latencies else 100
        
        return {
            'latency_ms': baseline_latency,
            'memory_mb': psutil.Process().memory_info().rss / 1024 / 1024,
        }
    
    async def run_gradual_ramp(
        self,
        start_users: int = 100,
        max_users: int = 50000,
        step: int = 100,
        step_duration: int = 60
    ) -> StressTestResult:
        """Gradually ramp up users to find breaking point"""
        print(f"\nStarting Breaking Point Detection Test")
        print(f"  Start: {start_users} users")
        print(f"  Max: {max_users} users")
        print(f"  Step: {step} users every {step_duration}s")
        
        result = StressTestResult(
            test_type="Breaking Point Detection",
            max_users=0,
            max_rps=0.0
        )
        
        async with aiohttp.ClientSession() as session:
            baseline = await self.measure_baseline(session)
            print(f"  Baseline latency: {baseline['latency_ms']:.2f}ms")
            
            current_users = start_users
            max_rps = 0.0
            
            while current_users <= max_users and not self._stop_event.is_set():
                print(f"\nTesting with {current_users} concurrent users...")
                
                metrics = await self._run_load_phase(
                    session, current_users, step_duration
                )
                
                rps = metrics['total_requests'] / step_duration
                max_rps = max(max_rps, rps)
                error_rate = metrics['failed'] / max(metrics['total'], 1)
                avg_latency = sum(metrics['latencies']) / max(len(metrics['latencies']), 1)
                
                print(f"  RPS: {rps:.2f}, Error Rate: {error_rate*100:.2f}%, "
                      f"Avg Latency: {avg_latency:.2f}ms")
                
                # Check for breaking point
                if error_rate > self.ERROR_RATE_THRESHOLD:
                    result.breaking_point = current_users
                    result.recommendations.append(
                        f"System breaks at {current_users} users "
                        f"({error_rate*100:.1f}% error rate)"
                    )
                    break
                
                # Check for latency degradation
                if avg_latency > baseline['latency_ms'] * self.LATENCY_DEGRADATION_THRESHOLD:
                    result.latency_degradation = avg_latency / baseline['latency_ms']
                    if not result.breaking_point:
                        result.breaking_point = current_users
                        result.recommendations.append(
                            f"Latency degrades significantly at {current_users} users "
                            f"({result.latency_degradation:.1f}x increase)"
                        )
                
                result.max_users = current_users
                current_users += step
                
                # Store results
                self.results.append({
                    'users': current_users - step,
                    'rps': rps,
                    'error_rate': error_rate,
                    'avg_latency': avg_latency,
                })
        
        result.max_rps = max_rps
        
        if not result.breaking_point:
            result.recommendations.append(
                f"System handled maximum tested load of {max_users} users"
            )
        
        result.recommendations.append(
            f"Recommended max load: {int(result.max_users * 0.8)} users (80% of breaking point)"
        )
        
        return result
    
    async def _run_load_phase(
        self,
        session: aiohttp.ClientSession,
        num_users: int,
        duration: int
    ) -> Dict:
        """Run a single load phase"""
        metrics = {
            'total_requests': 0,
            'successful': 0,
            'failed': 0,
            'latencies': [],
        }
        
        async def user_task(user_id: int):
            end_time = time.time() + duration
            while time.time() < end_time and not self._stop_event.is_set():
                start = time.time()
                try:
                    async with session.get(
                        f"{self.base_url}/v1/rankings?limit=50",
                        timeout=aiohttp.ClientTimeout(total=30)
                    ) as resp:
                        await resp.text()
                        latency = (time.time() - start) * 1000
                        metrics['latencies'].append(latency)
                        metrics['total_requests'] += 1
                        if resp.status == 200:
                            metrics['successful'] += 1
                        else:
                            metrics['failed'] += 1
                except Exception:
                    metrics['failed'] += 1
                    metrics['total_requests'] += 1
                
                await asyncio.sleep(0.5)
        
        tasks = [user_task(i) for i in range(num_users)]
        await asyncio.gather(*tasks)
        
        return metrics
    
    async def detect_memory_leak(self, duration: int = 3600) -> StressTestResult:
        """Detect memory leaks over extended period"""
        print(f"\nStarting Memory Leak Detection Test")
        print(f"  Duration: {duration} seconds")
        
        result = StressTestResult(
            test_type="Memory Leak Detection",
            max_users=100,
            max_rps=0.0
        )
        
        process = psutil.Process()
        initial_memory = process.memory_info().rss / 1024 / 1024
        print(f"  Initial memory: {initial_memory:.2f} MB")
        
        async with aiohttp.ClientSession() as session:
            start_time = time.time()
            sample_count = 0
            
            while time.time() - start_time < duration and not self._stop_event.is_set():
                # Run load for 1 minute
                await self._run_load_phase(session, 100, 60)
                
                # Sample memory
                current_memory = process.memory_info().rss / 1024 / 1024
                self.memory_samples.append(current_memory)
                sample_count += 1
                
                if sample_count % 5 == 0:  # Every 5 minutes
                    print(f"  Memory after {sample_count} min: {current_memory:.2f} MB")
                    
                    # Check for memory growth
                    if len(self.memory_samples) >= 10:
                        recent_avg = sum(list(self.memory_samples)[-5:]) / 5
                        early_avg = sum(list(self.memory_samples)[:5]) / 5
                        growth = recent_avg - early_avg
                        
                        if growth > self.MEMORY_GROWTH_THRESHOLD:
                            result.memory_leak_detected = True
                            result.recommendations.append(
                                f"Memory leak detected: {growth:.2f} MB growth over test period"
                            )
                            result.recommendations.append(
                                "Check for unclosed connections or unreleased objects"
                            )
                            break
        
        final_memory = process.memory_info().rss / 1024 / 1024
        total_growth = final_memory - initial_memory
        
        if not result.memory_leak_detected:
            result.recommendations.append(
                f"No memory leak detected. Total growth: {total_growth:.2f} MB"
            )
        
        return result
    
    async def test_connection_pool(
        self,
        max_connections: int = 1000,
        duration: int = 300
    ) -> StressTestResult:
        """Test connection pool exhaustion"""
        print(f"\nStarting Connection Pool Test")
        print(f"  Max connections: {max_connections}")
        print(f"  Duration: {duration} seconds")
        
        result = StressTestResult(
            test_type="Connection Pool Exhaustion",
            max_users=max_connections,
            max_rps=0.0
        )
        
        # Create connector with limited pool
        connector = aiohttp.TCPConnector(
            limit=max_connections,
            limit_per_host=max_connections // 2,
        )
        
        async with aiohttp.ClientSession(connector=connector) as session:
            connection_errors = 0
            start_time = time.time()
            
            async def aggressive_user(user_id: int):
                nonlocal connection_errors
                while time.time() - start_time < duration and not self._stop_event.is_set():
                    try:
                        async with session.get(
                            f"{self.base_url}/v1/rankings",
                            timeout=aiohttp.ClientTimeout(total=5)
                        ) as resp:
                            await resp.text()
                    except aiohttp.ClientConnectorError:
                        connection_errors += 1
                    except asyncio.TimeoutError:
                        connection_errors += 1
                    
                    await asyncio.sleep(0.01)  # Minimal delay
            
            # Start with 2x the connection limit
            tasks = [aggressive_user(i) for i in range(max_connections * 2)]
            await asyncio.gather(*tasks)
            
            if connection_errors > self.CONNECTION_ERROR_THRESHOLD:
                result.connection_pool_exhausted = True
                result.recommendations.append(
                    f"Connection pool exhausted: {connection_errors} connection errors"
                )
                result.recommendations.append(
                    f"Increase pool size or implement connection retry logic"
                )
            else:
                result.recommendations.append(
                    f"Connection pool handled load with {connection_errors} errors"
                )
        
        return result
    
    async def run_cache_performance_test(
        self,
        duration: int = 300,
        cache_warmup: bool = True
    ) -> StressTestResult:
        """Test cache performance under load"""
        print(f"\nStarting Cache Performance Test")
        print(f"  Duration: {duration} seconds")
        
        result = StressTestResult(
            test_type="Cache Performance",
            max_users=500,
            max_rps=0.0
        )
        
        async with aiohttp.ClientSession() as session:
            # Warm up cache if requested
            if cache_warmup:
                print("  Warming up cache...")
                for i in range(100):
                    try:
                        await session.get(f"{self.base_url}/v1/rankings?cache_key={i}")
                    except Exception:
                        pass
            
            # Test cache hit rate
            cache_hits = 0
            cache_misses = 0
            
            start_time = time.time()
            while time.time() - start_time < duration and not self._stop_event.is_set():
                # 80% of requests for cached data, 20% new
                if random.random() < 0.8:
                    key = random.randint(0, 99)  # Cached keys
                else:
                    key = random.randint(100, 199)  # New keys
                
                try:
                    async with session.get(
                        f"{self.base_url}/v1/cache-test?key={key}"
                    ) as resp:
                        data = await resp.json()
                        if data.get('cacheHit'):
                            cache_hits += 1
                        else:
                            cache_misses += 1
                except Exception:
                    pass
                
                await asyncio.sleep(0.01)
            
            total = cache_hits + cache_misses
            hit_rate = cache_hits / total if total > 0 else 0
            
            print(f"  Cache hit rate: {hit_rate*100:.2f}%")
            
            if hit_rate < 0.8:
                result.recommendations.append(
                    f"Cache hit rate below target: {hit_rate*100:.1f}% (target: 80%)"
                )
                result.recommendations.append(
                    "Consider increasing cache size or TTL"
                )
            else:
                result.recommendations.append(
                    f"Cache performing well: {hit_rate*100:.1f}% hit rate"
                )
        
        return result


def main():
    parser = argparse.ArgumentParser(
        description='Advanced Stress Tester'
    )
    parser.add_argument(
        '--mode',
        choices=['breaking-point', 'memory-leak', 'connection-pool', 'cache'],
        required=True,
        help='Stress test mode'
    )
    parser.add_argument(
        '--start-users',
        type=int,
        default=100,
        help='Starting number of users (breaking-point mode)'
    )
    parser.add_argument(
        '--max-users',
        type=int,
        default=50000,
        help='Maximum number of users (breaking-point mode)'
    )
    parser.add_argument(
        '--step',
        type=int,
        default=100,
        help='User increment step (breaking-point mode)'
    )
    parser.add_argument(
        '--step-duration',
        type=int,
        default=60,
        help='Duration of each step in seconds (breaking-point mode)'
    )
    parser.add_argument(
        '--duration',
        type=int,
        default=3600,
        help='Test duration in seconds (memory-leak mode)'
    )
    parser.add_argument(
        '--max-connections',
        type=int,
        default=1000,
        help='Maximum connections (connection-pool mode)'
    )
    parser.add_argument(
        '--base-url',
        default='https://api.rankings.example.com',
        help='Base URL for the API'
    )
    
    args = parser.parse_args()
    
    tester = StressTester(base_url=args.base_url)
    
    try:
        if args.mode == 'breaking-point':
            result = asyncio.run(tester.run_gradual_ramp(
                start_users=args.start_users,
                max_users=args.max_users,
                step=args.step,
                step_duration=args.step_duration
            ))
        elif args.mode == 'memory-leak':
            result = asyncio.run(tester.detect_memory_leak(duration=args.duration))
        elif args.mode == 'connection-pool':
            result = asyncio.run(tester.test_connection_pool(
                max_connections=args.max_connections,
                duration=args.duration
            ))
        elif args.mode == 'cache':
            result = asyncio.run(tester.run_cache_performance_test(duration=args.duration))
        
        result.print_report()
        
    except KeyboardInterrupt:
        print("\nStopping stress test...")
        tester._stop_event.set()


if __name__ == '__main__':
    main()
