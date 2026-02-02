#!/usr/bin/env python3
"""
Python Load Generator for Rankings Platform
Simulates high traffic and stress tests the platform

Usage:
    python load_generator.py --scenario rankings --users 10000 --duration 1800
    python load_generator.py --scenario api --rps 3000 --duration 600
    python load_generator.py --scenario database --users 2000 --duration 900
"""

import asyncio
import argparse
import json
import random
import time
import statistics
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Callable
from concurrent.futures import ThreadPoolExecutor
import threading
import queue

import aiohttp
import aiohttp.client_exceptions


@dataclass
class LoadTestMetrics:
    """Metrics collected during load testing"""
    total_requests: int = 0
    successful_requests: int = 0
    failed_requests: int = 0
    response_times: List[float] = field(default_factory=list)
    error_codes: Dict[int, int] = field(default_factory=dict)
    start_time: Optional[float] = None
    end_time: Optional[float] = None
    
    def add_response(self, status: int, response_time: float):
        self.total_requests += 1
        self.response_times.append(response_time)
        
        if 200 <= status < 300:
            self.successful_requests += 1
        else:
            self.failed_requests += 1
            self.error_codes[status] = self.error_codes.get(status, 0) + 1
    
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
        if self.start_time is None or self.end_time is None:
            return 0.0
        duration = self.end_time - self.start_time
        if duration == 0:
            return 0.0
        return self.total_requests / duration
    
    def print_summary(self):
        print("\n" + "=" * 60)
        print("LOAD TEST RESULTS")
        print("=" * 60)
        print(f"Total Requests: {self.total_requests}")
        print(f"Successful: {self.successful_requests} ({self.success_rate:.2f}%)")
        print(f"Failed: {self.failed_requests} ({self.error_rate:.2f}%)")
        print(f"\nResponse Times:")
        print(f"  Min: {self.min_response_time:.2f}ms")
        print(f"  Avg: {self.avg_response_time:.2f}ms")
        print(f"  Max: {self.max_response_time:.2f}ms")
        print(f"  P50: {self.p50_response_time:.2f}ms")
        print(f"  P95: {self.p95_response_time:.2f}ms")
        print(f"  P99: {self.p99_response_time:.2f}ms")
        print(f"\nThroughput: {self.requests_per_second:.2f} req/s")
        if self.error_codes:
            print(f"\nError Codes: {self.error_codes}")
        print("=" * 60)


class LoadGenerator:
    """Main load generator class"""
    
    BASE_URL = "https://api.rankings.example.com"
    
    UNIVERSITY_IDS = [
        'stanford', 'mit', 'harvard', 'oxford', 'cambridge',
        'caltech', 'eth-zurich', 'imperial', 'uchicago', 'ucl',
        'princeton', 'yale', 'columbia', 'berkeley', 'ucla',
    ]
    
    SUBJECTS = ['cs', 'engineering', 'business', 'medicine', 'physics']
    REGIONS = ['north-america', 'europe', 'asia', 'oceania']
    SEARCH_TERMS = ['stanford', 'mit', 'computer', 'engineering', 'research']
    
    def __init__(self, base_url: str = None):
        self.base_url = base_url or self.BASE_URL
        self.metrics = LoadTestMetrics()
        self._stop_event = threading.Event()
        
    def stop(self):
        """Stop the load generator"""
        self._stop_event.set()
    
    async def make_request(
        self,
        session: aiohttp.ClientSession,
        endpoint: str,
        method: str = 'GET',
        payload: dict = None,
        headers: dict = None
    ) -> tuple:
        """Make a single HTTP request"""
        url = f"{self.base_url}{endpoint}"
        request_headers = {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            **(headers or {})
        }
        
        start_time = time.time()
        try:
            if method.upper() == 'GET':
                async with session.get(url, headers=request_headers) as response:
                    await response.text()
                    status = response.status
            elif method.upper() == 'POST':
                async with session.post(url, json=payload, headers=request_headers) as response:
                    await response.text()
                    status = response.status
            else:
                raise ValueError(f"Unsupported method: {method}")
                
            response_time = (time.time() - start_time) * 1000  # Convert to ms
            return status, response_time
            
        except aiohttp.client_exceptions.ClientError as e:
            response_time = (time.time() - start_time) * 1000
            return 0, response_time  # 0 indicates connection error
    
    async def user_session(
        self,
        session: aiohttp.ClientSession,
        user_id: int,
        duration: int
    ):
        """Simulate a single user session"""
        end_time = time.time() + duration
        
        while time.time() < end_time and not self._stop_event.is_set():
            # Randomly select an endpoint to test
            endpoint_type = random.choice([
                'rankings_list',
                'university_detail',
                'subject_rankings',
                'regional_rankings',
                'search',
                'compare',
                'historical'
            ])
            
            if endpoint_type == 'rankings_list':
                status, response_time = await self.make_request(
                    session, '/v1/rankings?limit=50'
                )
            elif endpoint_type == 'university_detail':
                uni_id = random.choice(self.UNIVERSITY_IDS)
                status, response_time = await self.make_request(
                    session, f'/v1/rankings/university/{uni_id}'
                )
            elif endpoint_type == 'subject_rankings':
                subject = random.choice(self.SUBJECTS)
                status, response_time = await self.make_request(
                    session, f'/v1/rankings/subject/{subject}?year=2024'
                )
            elif endpoint_type == 'regional_rankings':
                region = random.choice(self.REGIONS)
                status, response_time = await self.make_request(
                    session, f'/v1/rankings/region/{region}'
                )
            elif endpoint_type == 'search':
                term = random.choice(self.SEARCH_TERMS)
                status, response_time = await self.make_request(
                    session, f'/v1/rankings/search?q={term}'
                )
            elif endpoint_type == 'compare':
                uni1, uni2 = random.sample(self.UNIVERSITY_IDS, 2)
                status, response_time = await self.make_request(
                    session, f'/v1/rankings/compare?unis={uni1},{uni2}'
                )
            else:  # historical
                uni_id = random.choice(self.UNIVERSITY_IDS)
                status, response_time = await self.make_request(
                    session, f'/v1/rankings/university/{uni_id}/history'
                )
            
            self.metrics.add_response(status, response_time)
            
            # Random think time between requests (1-3 seconds)
            await asyncio.sleep(random.uniform(1, 3))
    
    async def run_rankings_test(self, num_users: int, duration: int):
        """Run rankings page load test"""
        print(f"Starting Rankings Load Test")
        print(f"  Users: {num_users}")
        print(f"  Duration: {duration} seconds")
        print(f"  Target: {self.base_url}")
        print()
        
        self.metrics.start_time = time.time()
        
        async with aiohttp.ClientSession() as session:
            # Create user tasks
            tasks = [
                self.user_session(session, i, duration)
                for i in range(num_users)
            ]
            
            # Run all users concurrently
            await asyncio.gather(*tasks)
        
        self.metrics.end_time = time.time()
        self.metrics.print_summary()
    
    async def run_api_stress_test(self, target_rps: int, duration: int):
        """Run API stress test at target requests per second"""
        print(f"Starting API Stress Test")
        print(f"  Target RPS: {target_rps}")
        print(f"  Duration: {duration} seconds")
        print(f"  Target: {self.base_url}")
        print()
        
        self.metrics.start_time = time.time()
        end_time = time.time() + duration
        
        async with aiohttp.ClientSession() as session:
            request_interval = 1.0 / target_rps
            
            while time.time() < end_time and not self._stop_event.is_set():
                # Make multiple concurrent requests
                tasks = []
                for _ in range(min(10, target_rps)):
                    endpoint = random.choice([
                        '/v1/rankings?limit=50',
                        '/health',
                        f'/v1/rankings/university/{random.choice(self.UNIVERSITY_IDS)}',
                    ])
                    tasks.append(self.make_request(session, endpoint))
                
                results = await asyncio.gather(*tasks)
                for status, response_time in results:
                    self.metrics.add_response(status, response_time)
                
                await asyncio.sleep(request_interval)
        
        self.metrics.end_time = time.time()
        self.metrics.print_summary()
    
    async def run_database_test(self, num_users: int, duration: int):
        """Run database query performance test"""
        print(f"Starting Database Load Test")
        print(f"  Users: {num_users}")
        print(f"  Duration: {duration} seconds")
        print(f"  Target: {self.base_url}")
        print()
        
        self.metrics.start_time = time.time()
        
        async with aiohttp.ClientSession() as session:
            tasks = [
                self._database_user_session(session, i, duration)
                for i in range(num_users)
            ]
            await asyncio.gather(*tasks)
        
        self.metrics.end_time = time.time()
        self.metrics.print_summary()
    
    async def _database_user_session(
        self,
        session: aiohttp.ClientSession,
        user_id: int,
        duration: int
    ):
        """Database test user session"""
        end_time = time.time() + duration
        
        query_types = [
            '/v1/db-test/simple-select?limit=10',
            '/v1/db-test/complex-join?limit=100',
            '/v1/db-test/aggregation?groupBy=country',
            '/v1/db-test/search?q=stanford',
        ]
        
        while time.time() < end_time and not self._stop_event.is_set():
            endpoint = random.choice(query_types)
            status, response_time = await self.make_request(session, endpoint)
            self.metrics.add_response(status, response_time)
            await asyncio.sleep(random.uniform(0.1, 0.5))
    
    async def run_clustering_test(self, num_users: int, duration: int):
        """Run clustering algorithm performance test"""
        print(f"Starting Clustering Load Test")
        print(f"  Users: {num_users}")
        print(f"  Duration: {duration} seconds")
        print(f"  Target: {self.base_url}")
        print()
        
        self.metrics.start_time = time.time()
        
        async with aiohttp.ClientSession() as session:
            tasks = [
                self._clustering_user_session(session, i, duration)
                for i in range(num_users)
            ]
            await asyncio.gather(*tasks)
        
        self.metrics.end_time = time.time()
        self.metrics.print_summary()
    
    async def _clustering_user_session(
        self,
        session: aiohttp.ClientSession,
        user_id: int,
        duration: int
    ):
        """Clustering test user session"""
        end_time = time.time() + duration
        
        algorithms = [
            ('/v1/clustering/kmeans', {
                'datasetSize': 'small',
                'nClusters': 5,
                'features': ['ranking', 'research_score'],
            }),
            ('/v1/clustering/hierarchical', {
                'datasetSize': 'small',
                'linkage': 'ward',
                'features': ['all_features'],
            }),
            ('/v1/clustering/dbscan', {
                'datasetSize': 'small',
                'eps': 0.5,
                'minSamples': 5,
            }),
        ]
        
        while time.time() < end_time and not self._stop_event.is_set():
            endpoint, payload = random.choice(algorithms)
            status, response_time = await self.make_request(
                session, endpoint, 'POST', payload
            )
            self.metrics.add_response(status, response_time)
            await asyncio.sleep(random.uniform(2, 5))


def main():
    parser = argparse.ArgumentParser(
        description='Load Generator for Rankings Platform'
    )
    parser.add_argument(
        '--scenario',
        choices=['rankings', 'api', 'database', 'clustering'],
        required=True,
        help='Test scenario to run'
    )
    parser.add_argument(
        '--users',
        type=int,
        default=100,
        help='Number of concurrent users'
    )
    parser.add_argument(
        '--rps',
        type=int,
        default=1000,
        help='Target requests per second (for API test)'
    )
    parser.add_argument(
        '--duration',
        type=int,
        default=300,
        help='Test duration in seconds'
    )
    parser.add_argument(
        '--base-url',
        default='https://api.rankings.example.com',
        help='Base URL for the API'
    )
    
    args = parser.parse_args()
    
    generator = LoadGenerator(base_url=args.base_url)
    
    try:
        if args.scenario == 'rankings':
            asyncio.run(generator.run_rankings_test(args.users, args.duration))
        elif args.scenario == 'api':
            asyncio.run(generator.run_api_stress_test(args.rps, args.duration))
        elif args.scenario == 'database':
            asyncio.run(generator.run_database_test(args.users, args.duration))
        elif args.scenario == 'clustering':
            asyncio.run(generator.run_clustering_test(args.users, args.duration))
    except KeyboardInterrupt:
        print("\nStopping load generator...")
        generator.stop()


if __name__ == '__main__':
    main()
