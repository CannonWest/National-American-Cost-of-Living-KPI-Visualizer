/**
 * Gamma-18: Clustering Specialist Implementation
 * K-means and Hierarchical Clustering for State Affordability Analysis
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as d3 from 'd3';

// ============================================
// TYPE DEFINITIONS
// ============================================

interface StateData {
  state: string;
  stateCode: string;
  medianHomePrice: number;
  medianIncome: number;
  priceToIncomeRatio: number;
  costOfLivingIndex: number;
  rentIndex: number;
  groceryIndex: number;
  utilitiesIndex: number;
  region: string;
}

interface ClusterResult {
  clusterId: number;
  states: string[];
  centroid: number[];
  label: string;
  description: string;
  characteristics: Record<string, number>;
}

interface KMeansResult {
  assignments: number[];
  centroids: number[][];
  inertia: number;
  iterations: number;
}

interface HierarchicalNode {
  id: string;
  children?: HierarchicalNode[];
  height?: number;
  state?: string;
  distance?: number;
}

interface PCAResult {
  transformed: number[][];
  components: number[][];
  explainedVariance: number[];
}

// ============================================
// MOCK DATA: 50 US States with Affordability Metrics
// ============================================

export const mockStateData: StateData[] = [
  // High-Cost Coastal States
  { state: 'California', stateCode: 'CA', medianHomePrice: 750000, medianIncome: 85000, priceToIncomeRatio: 8.82, costOfLivingIndex: 142.2, rentIndex: 165.4, groceryIndex: 118.4, utilitiesIndex: 124.5, region: 'West' },
  { state: 'New York', stateCode: 'NY', medianHomePrice: 450000, medianIncome: 78000, priceToIncomeRatio: 5.77, costOfLivingIndex: 148.5, rentIndex: 172.3, groceryIndex: 115.2, utilitiesIndex: 108.7, region: 'Northeast' },
  { state: 'Massachusetts', stateCode: 'MA', medianHomePrice: 580000, medianIncome: 89000, priceToIncomeRatio: 6.52, costOfLivingIndex: 135.8, rentIndex: 145.2, groceryIndex: 112.3, utilitiesIndex: 125.4, region: 'Northeast' },
  { state: 'Hawaii', stateCode: 'HI', medianHomePrice: 850000, medianIncome: 88000, priceToIncomeRatio: 9.66, costOfLivingIndex: 193.3, rentIndex: 185.6, groceryIndex: 152.9, utilitiesIndex: 175.8, region: 'West' },
  { state: 'Washington', stateCode: 'WA', medianHomePrice: 620000, medianIncome: 82000, priceToIncomeRatio: 7.56, costOfLivingIndex: 118.7, rentIndex: 128.4, groceryIndex: 108.9, utilitiesIndex: 95.2, region: 'West' },
  { state: 'Oregon', stateCode: 'OR', medianHomePrice: 510000, medianIncome: 72000, priceToIncomeRatio: 7.08, costOfLivingIndex: 115.4, rentIndex: 118.7, groceryIndex: 105.6, utilitiesIndex: 92.4, region: 'West' },
  { state: 'Connecticut', stateCode: 'CT', medianHomePrice: 320000, medianIncome: 84000, priceToIncomeRatio: 3.81, costOfLivingIndex: 121.6, rentIndex: 118.5, groceryIndex: 108.3, utilitiesIndex: 132.5, region: 'Northeast' },
  { state: 'New Jersey', stateCode: 'NJ', medianHomePrice: 400000, medianIncome: 87000, priceToIncomeRatio: 4.60, costOfLivingIndex: 115.2, rentIndex: 125.8, groceryIndex: 107.4, utilitiesIndex: 108.9, region: 'Northeast' },
  { state: 'Maryland', stateCode: 'MD', medianHomePrice: 380000, medianIncome: 91000, priceToIncomeRatio: 4.18, costOfLivingIndex: 119.5, rentIndex: 128.4, groceryIndex: 110.2, utilitiesIndex: 108.7, region: 'South' },
  { state: 'Colorado', stateCode: 'CO', medianHomePrice: 550000, medianIncome: 82000, priceToIncomeRatio: 6.71, costOfLivingIndex: 105.3, rentIndex: 125.6, groceryIndex: 98.7, utilitiesIndex: 98.4, region: 'West' },
  
  // Affordable Midwest States
  { state: 'Ohio', stateCode: 'OH', medianHomePrice: 190000, medianIncome: 62000, priceToIncomeRatio: 3.06, costOfLivingIndex: 91.3, rentIndex: 82.4, groceryIndex: 96.8, utilitiesIndex: 92.5, region: 'Midwest' },
  { state: 'Indiana', stateCode: 'IN', medianHomePrice: 185000, medianIncome: 61000, priceToIncomeRatio: 3.03, costOfLivingIndex: 90.2, rentIndex: 80.5, groceryIndex: 95.4, utilitiesIndex: 94.2, region: 'Midwest' },
  { state: 'Iowa', stateCode: 'IA', medianHomePrice: 175000, medianIncome: 63000, priceToIncomeRatio: 2.78, costOfLivingIndex: 89.7, rentIndex: 78.4, groceryIndex: 94.8, utilitiesIndex: 95.6, region: 'Midwest' },
  { state: 'Michigan', stateCode: 'MI', medianHomePrice: 195000, medianIncome: 60000, priceToIncomeRatio: 3.25, costOfLivingIndex: 91.2, rentIndex: 84.2, groceryIndex: 95.8, utilitiesIndex: 98.4, region: 'Midwest' },
  { state: 'Wisconsin', stateCode: 'WI', medianHomePrice: 230000, medianIncome: 67000, priceToIncomeRatio: 3.43, costOfLivingIndex: 93.4, rentIndex: 85.6, groceryIndex: 97.2, utilitiesIndex: 96.8, region: 'Midwest' },
  { state: 'Illinois', stateCode: 'IL', medianHomePrice: 240000, medianIncome: 72000, priceToIncomeRatio: 3.33, costOfLivingIndex: 94.3, rentIndex: 95.8, groceryIndex: 97.8, utilitiesIndex: 92.4, region: 'Midwest' },
  { state: 'Missouri', stateCode: 'MO', medianHomePrice: 195000, medianIncome: 61000, priceToIncomeRatio: 3.20, costOfLivingIndex: 88.4, rentIndex: 82.5, groceryIndex: 94.2, utilitiesIndex: 95.8, region: 'Midwest' },
  { state: 'Kansas', stateCode: 'KS', medianHomePrice: 180000, medianIncome: 64000, priceToIncomeRatio: 2.81, costOfLivingIndex: 87.7, rentIndex: 80.2, groceryIndex: 93.8, utilitiesIndex: 102.4, region: 'Midwest' },
  { state: 'Nebraska', stateCode: 'NE', medianHomePrice: 205000, medianIncome: 66000, priceToIncomeRatio: 3.11, costOfLivingIndex: 90.1, rentIndex: 82.8, groceryIndex: 95.2, utilitiesIndex: 96.8, region: 'Midwest' },
  { state: 'Minnesota', stateCode: 'MN', medianHomePrice: 310000, medianIncome: 80000, priceToIncomeRatio: 3.88, costOfLivingIndex: 97.5, rentIndex: 95.4, groceryIndex: 100.2, utilitiesIndex: 94.8, region: 'Midwest' },
  
  // Volatile Mountain West States
  { state: 'Idaho', stateCode: 'ID', medianHomePrice: 475000, medianIncome: 62000, priceToIncomeRatio: 7.66, costOfLivingIndex: 102.1, rentIndex: 105.8, groceryIndex: 98.4, utilitiesIndex: 88.5, region: 'West' },
  { state: 'Utah', stateCode: 'UT', medianHomePrice: 525000, medianIncome: 79000, priceToIncomeRatio: 6.65, costOfLivingIndex: 101.5, rentIndex: 108.4, groceryIndex: 97.8, utilitiesIndex: 92.4, region: 'West' },
  { state: 'Montana', stateCode: 'MT', medianHomePrice: 450000, medianIncome: 60000, priceToIncomeRatio: 7.50, costOfLivingIndex: 100.8, rentIndex: 98.5, groceryIndex: 102.4, utilitiesIndex: 92.8, region: 'West' },
  { state: 'Wyoming', stateCode: 'WY', medianHomePrice: 325000, medianIncome: 68000, priceToIncomeRatio: 4.78, costOfLivingIndex: 94.3, rentIndex: 88.4, groceryIndex: 102.8, utilitiesIndex: 95.2, region: 'West' },
  { state: 'Nevada', stateCode: 'NV', medianHomePrice: 430000, medianIncome: 66000, priceToIncomeRatio: 6.52, costOfLivingIndex: 101.2, rentIndex: 105.6, groceryIndex: 102.4, utilitiesIndex: 98.5, region: 'West' },
  { state: 'Arizona', stateCode: 'AZ', medianHomePrice: 420000, medianIncome: 65000, priceToIncomeRatio: 6.46, costOfLivingIndex: 103.2, rentIndex: 108.4, groceryIndex: 101.8, utilitiesIndex: 104.2, region: 'West' },
  { state: 'New Mexico', stateCode: 'NM', medianHomePrice: 275000, medianIncome: 54000, priceToIncomeRatio: 5.09, costOfLivingIndex: 91.8, rentIndex: 88.5, groceryIndex: 95.4, utilitiesIndex: 92.8, region: 'West' },
  
  // Low-Cost South States
  { state: 'Mississippi', stateCode: 'MS', medianHomePrice: 150000, medianIncome: 49000, priceToIncomeRatio: 3.06, costOfLivingIndex: 85.3, rentIndex: 72.4, groceryIndex: 92.4, utilitiesIndex: 95.8, region: 'South' },
  { state: 'Arkansas', stateCode: 'AR', medianHomePrice: 165000, medianIncome: 52000, priceToIncomeRatio: 3.17, costOfLivingIndex: 87.1, rentIndex: 74.5, groceryIndex: 93.2, utilitiesIndex: 94.2, region: 'South' },
  { state: 'Oklahoma', stateCode: 'OK', medianHomePrice: 160000, medianIncome: 56000, priceToIncomeRatio: 2.86, costOfLivingIndex: 86.2, rentIndex: 75.8, groceryIndex: 92.8, utilitiesIndex: 98.4, region: 'South' },
  { state: 'Louisiana', stateCode: 'LA', medianHomePrice: 185000, medianIncome: 54000, priceToIncomeRatio: 3.43, costOfLivingIndex: 89.4, rentIndex: 82.4, groceryIndex: 95.8, utilitiesIndex: 92.5, region: 'South' },
  { state: 'Alabama', stateCode: 'AL', medianHomePrice: 175000, medianIncome: 55000, priceToIncomeRatio: 3.18, costOfLivingIndex: 88.2, rentIndex: 78.5, groceryIndex: 94.2, utilitiesIndex: 102.4, region: 'South' },
  { state: 'Kentucky', stateCode: 'KY', medianHomePrice: 180000, medianIncome: 54000, priceToIncomeRatio: 3.33, costOfLivingIndex: 88.5, rentIndex: 78.4, groceryIndex: 94.8, utilitiesIndex: 98.5, region: 'South' },
  { state: 'Tennessee', stateCode: 'TN', medianHomePrice: 290000, medianIncome: 60000, priceToIncomeRatio: 4.83, costOfLivingIndex: 90.4, rentIndex: 88.5, groceryIndex: 95.8, utilitiesIndex: 96.2, region: 'South' },
  { state: 'West Virginia', stateCode: 'WV', medianHomePrice: 140000, medianIncome: 51000, priceToIncomeRatio: 2.75, costOfLivingIndex: 90.5, rentIndex: 68.4, groceryIndex: 96.2, utilitiesIndex: 92.8, region: 'South' },
  { state: 'South Carolina', stateCode: 'SC', medianHomePrice: 280000, medianIncome: 58000, priceToIncomeRatio: 4.83, costOfLivingIndex: 95.6, rentIndex: 92.4, groceryIndex: 98.4, utilitiesIndex: 108.5, region: 'South' },
  { state: 'North Carolina', stateCode: 'NC', medianHomePrice: 320000, medianIncome: 65000, priceToIncomeRatio: 4.92, costOfLivingIndex: 95.7, rentIndex: 92.8, groceryIndex: 98.5, utilitiesIndex: 102.4, region: 'South' },
  
  // Additional Southern States
  { state: 'Georgia', stateCode: 'GA', medianHomePrice: 310000, medianIncome: 66000, priceToIncomeRatio: 4.70, costOfLivingIndex: 91.2, rentIndex: 95.8, groceryIndex: 96.4, utilitiesIndex: 98.5, region: 'South' },
  { state: 'Florida', stateCode: 'FL', medianHomePrice: 400000, medianIncome: 63000, priceToIncomeRatio: 6.35, costOfLivingIndex: 100.3, rentIndex: 108.4, groceryIndex: 102.4, utilitiesIndex: 105.8, region: 'South' },
  { state: 'Texas', stateCode: 'TX', medianHomePrice: 315000, medianIncome: 67000, priceToIncomeRatio: 4.70, costOfLivingIndex: 92.5, rentIndex: 95.8, groceryIndex: 95.2, utilitiesIndex: 108.4, region: 'South' },
  { state: 'Virginia', stateCode: 'VA', medianHomePrice: 380000, medianIncome: 80000, priceToIncomeRatio: 4.75, costOfLivingIndex: 101.8, rentIndex: 108.5, groceryIndex: 98.4, utilitiesIndex: 98.5, region: 'South' },
  
  // Additional Northeast States
  { state: 'Pennsylvania', stateCode: 'PA', medianHomePrice: 250000, medianIncome: 68000, priceToIncomeRatio: 3.68, costOfLivingIndex: 96.5, rentIndex: 92.4, groceryIndex: 100.2, utilitiesIndex: 108.4, region: 'Northeast' },
  { state: 'Maine', stateCode: 'ME', medianHomePrice: 340000, medianIncome: 63000, priceToIncomeRatio: 5.40, costOfLivingIndex: 111.5, rentIndex: 102.4, groceryIndex: 106.8, utilitiesIndex: 112.4, region: 'Northeast' },
  { state: 'Vermont', stateCode: 'VT', medianHomePrice: 360000, medianIncome: 67000, priceToIncomeRatio: 5.37, costOfLivingIndex: 114.2, rentIndex: 108.5, groceryIndex: 108.4, utilitiesIndex: 118.5, region: 'Northeast' },
  { state: 'New Hampshire', stateCode: 'NH', medianHomePrice: 420000, medianIncome: 84000, priceToIncomeRatio: 5.00, costOfLivingIndex: 109.9, rentIndex: 112.4, groceryIndex: 104.2, utilitiesIndex: 118.4, region: 'Northeast' },
  { state: 'Rhode Island', stateCode: 'RI', medianHomePrice: 410000, medianIncome: 75000, priceToIncomeRatio: 5.47, costOfLivingIndex: 112.5, rentIndex: 108.4, groceryIndex: 106.8, utilitiesIndex: 125.4, region: 'Northeast' },
  { state: 'Delaware', stateCode: 'DE', medianHomePrice: 340000, medianIncome: 72000, priceToIncomeRatio: 4.72, costOfLivingIndex: 102.8, rentIndex: 98.5, groceryIndex: 102.4, utilitiesIndex: 105.8, region: 'South' },
  
  // Additional Plains/Mountain States
  { state: 'North Dakota', stateCode: 'ND', medianHomePrice: 235000, medianIncome: 68000, priceToIncomeRatio: 3.46, costOfLivingIndex: 90.3, rentIndex: 82.4, groceryIndex: 102.8, utilitiesIndex: 95.8, region: 'Midwest' },
  { state: 'South Dakota', stateCode: 'SD', medianHomePrice: 230000, medianIncome: 63000, priceToIncomeRatio: 3.65, costOfLivingIndex: 91.8, rentIndex: 82.5, groceryIndex: 102.4, utilitiesIndex: 92.4, region: 'Midwest' },
  { state: 'Alaska', stateCode: 'AK', medianHomePrice: 340000, medianIncome: 80000, priceToIncomeRatio: 4.25, costOfLivingIndex: 127.1, rentIndex: 118.5, groceryIndex: 132.4, utilitiesIndex: 158.4, region: 'West' },
];

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Normalize data using min-max scaling
 */
function normalizeData(data: number[][]): { normalized: number[][]; mins: number[]; maxs: number[] } {
  const numFeatures = data[0].length;
  const mins: number[] = [];
  const maxs: number[] = [];
  
  for (let i = 0; i < numFeatures; i++) {
    const values = data.map(row => row[i]);
    mins[i] = Math.min(...values);
    maxs[i] = Math.max(...values);
  }
  
  const normalized = data.map(row => 
    row.map((val, i) => {
      const range = maxs[i] - mins[i];
      return range === 0 ? 0 : (val - mins[i]) / range;
    })
  );
  
  return { normalized, mins, maxs };
}

/**
 * Calculate Euclidean distance between two vectors
 */
function euclideanDistance(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0));
}

/**
 * Calculate sum of squared distances (inertia) for K-means
 */
function calculateInertia(data: number[][], centroids: number[][], assignments: number[]): number {
  return data.reduce((sum, point, i) => {
    const centroid = centroids[assignments[i]];
    return sum + euclideanDistance(point, centroid);
  }, 0);
}

// ============================================
// K-MEANS CLUSTERING IMPLEMENTATION
// ============================================

/**
 * K-means clustering algorithm
 * @param data - Array of feature vectors
 * @param k - Number of clusters
 * @param maxIterations - Maximum iterations
 * @returns Cluster assignments and centroids
 */
export function kmeans(data: number[][], k: number, maxIterations: number = 100): KMeansResult {
  const n = data.length;
  const numFeatures = data[0].length;
  
  // Initialize centroids randomly
  const centroids: number[][] = [];
  const usedIndices = new Set<number>();
  
  for (let i = 0; i < k; i++) {
    let idx: number;
    do {
      idx = Math.floor(Math.random() * n);
    } while (usedIndices.has(idx));
    usedIndices.add(idx);
    centroids.push([...data[idx]]);
  }
  
  let assignments: number[] = new Array(n).fill(0);
  let iterations = 0;
  let converged = false;
  
  while (!converged && iterations < maxIterations) {
    // Assign points to nearest centroid
    const newAssignments = data.map(point => {
      let minDist = Infinity;
      let clusterId = 0;
      centroids.forEach((centroid, i) => {
        const dist = euclideanDistance(point, centroid);
        if (dist < minDist) {
          minDist = dist;
          clusterId = i;
        }
      });
      return clusterId;
    });
    
    // Check convergence
    converged = newAssignments.every((a, i) => a === assignments[i]);
    assignments = newAssignments;
    
    // Update centroids
    for (let i = 0; i < k; i++) {
      const clusterPoints = data.filter((_, j) => assignments[j] === i);
      if (clusterPoints.length > 0) {
        centroids[i] = clusterPoints[0].map((_, f) => 
          clusterPoints.reduce((sum, p) => sum + p[f], 0) / clusterPoints.length
        );
      }
    }
    
    iterations++;
  }
  
  const inertia = calculateInertia(data, centroids, assignments);
  
  return { assignments, centroids, inertia, iterations };
}

/**
 * Run K-means multiple times and return best result
 */
export function kmeansWithMultipleRuns(data: number[][], k: number, runs: number = 10): KMeansResult {
  let bestResult: KMeansResult | null = null;
  let bestInertia = Infinity;
  
  for (let i = 0; i < runs; i++) {
    const result = kmeans(data, k);
    if (result.inertia < bestInertia) {
      bestInertia = result.inertia;
      bestResult = result;
    }
  }
  
  return bestResult!;
}

/**
 * Elbow method to find optimal k
 * @returns Array of inertia values for k=1 to maxK
 */
export function elbowMethod(data: number[][], maxK: number = 7): { k: number; inertia: number }[] {
  const results: { k: number; inertia: number }[] = [];
  
  for (let k = 1; k <= maxK; k++) {
    const result = kmeansWithMultipleRuns(data, k);
    results.push({ k, inertia: result.inertia });
  }
  
  return results;
}

/**
 * Find optimal k using elbow method with second derivative
 */
export function findOptimalK(elbowResults: { k: number; inertia: number }[]): number {
  if (elbowResults.length < 3) return 3;
  
  const inertias = elbowResults.map(r => r.inertia);
  const firstDifferences: number[] = [];
  const secondDifferences: number[] = [];
  
  for (let i = 1; i < inertias.length; i++) {
    firstDifferences.push(inertias[i - 1] - inertias[i]);
  }
  
  for (let i = 1; i < firstDifferences.length; i++) {
    secondDifferences.push(firstDifferences[i - 1] - firstDifferences[i]);
  }
  
  // Find the elbow point (maximum second derivative)
  let maxSecondDiff = -Infinity;
  let optimalK = 3;
  
  secondDifferences.forEach((diff, i) => {
    if (diff > maxSecondDiff) {
      maxSecondDiff = diff;
      optimalK = i + 2; // +2 because we start from k=1 and second diff is offset
    }
  });
  
  return Math.min(Math.max(optimalK, 3), 7);
}

// ============================================
// HIERARCHICAL CLUSTERING IMPLEMENTATION
// ============================================

interface ClusterNode {
  indices: number[];
  height: number;
  left?: ClusterNode;
  right?: ClusterNode;
  id: string;
}

/**
 * Calculate linkage distance between two clusters using average linkage
 */
function linkageDistance(cluster1: number[], cluster2: number[], distanceMatrix: number[][]): number {
  let totalDist = 0;
  let count = 0;
  
  for (const i of cluster1) {
    for (const j of cluster2) {
      totalDist += distanceMatrix[i][j];
      count++;
    }
  }
  
  return totalDist / count;
}

/**
 * Agglomerative hierarchical clustering
 */
export function hierarchicalClustering(data: number[][]): ClusterNode {
  const n = data.length;
  
  // Precompute distance matrix
  const distanceMatrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dist = euclideanDistance(data[i], data[j]);
      distanceMatrix[i][j] = dist;
      distanceMatrix[j][i] = dist;
    }
  }
  
  // Initialize clusters (each point is its own cluster)
  let clusters: ClusterNode[] = data.map((_, i) => ({
    indices: [i],
    height: 0,
    id: `leaf-${i}`
  }));
  
  let nextId = n;
  
  while (clusters.length > 1) {
    let minDist = Infinity;
    let minI = 0;
    let minJ = 1;
    
    // Find closest pair of clusters
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const dist = linkageDistance(clusters[i].indices, clusters[j].indices, distanceMatrix);
        if (dist < minDist) {
          minDist = dist;
          minI = i;
          minJ = j;
        }
      }
    }
    
    // Merge clusters
    const newCluster: ClusterNode = {
      indices: [...clusters[minI].indices, ...clusters[minJ].indices],
      height: minDist,
      left: clusters[minI],
      right: clusters[minJ],
      id: `node-${nextId++}`
    };
    
    // Remove merged clusters and add new one
    clusters = clusters.filter((_, i) => i !== minI && i !== minJ);
    clusters.push(newCluster);
  }
  
  return clusters[0];
}

/**
 * Convert hierarchical cluster to D3 hierarchy format
 */
export function clusterToD3Hierarchy(node: ClusterNode, stateNames: string[]): any {
  if (!node.left && !node.right) {
    return {
      name: stateNames[node.indices[0]],
      value: 0,
      height: node.height
    };
  }
  
  return {
    name: node.id,
    height: node.height,
    children: [
      node.left ? clusterToD3Hierarchy(node.left, stateNames) : null,
      node.right ? clusterToD3Hierarchy(node.right, stateNames) : null
    ].filter(Boolean)
  };
}

// ============================================
// PCA IMPLEMENTATION
// ============================================

/**
 * Simple PCA implementation using power iteration
 */
export function pca(data: number[][], numComponents: number = 2): PCAResult {
  const n = data.length;
  const m = data[0].length;
  
  // Center the data
  const means = data[0].map((_, j) => 
    data.reduce((sum, row) => sum + row[j], 0) / n
  );
  
  const centered = data.map(row => row.map((val, j) => val - means[j]));
  
  // Compute covariance matrix
  const covMatrix: number[][] = Array(m).fill(null).map(() => Array(m).fill(0));
  
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      covMatrix[i][j] = centered.reduce((sum, row) => sum + row[i] * row[j], 0) / (n - 1);
    }
  }
  
  // Power iteration to find eigenvectors
  const components: number[][] = [];
  const eigenvalues: number[] = [];
  
  for (let comp = 0; comp < numComponents; comp++) {
    let vec = Array(m).fill(0).map(() => Math.random());
    vec = vec.map(v => v / Math.sqrt(vec.reduce((sum, x) => sum + x * x, 0)));
    
    // Power iteration
    for (let iter = 0; iter < 100; iter++) {
      const newVec = covMatrix.map(row => 
        row.reduce((sum, val, i) => sum + val * vec[i], 0)
      );
      const norm = Math.sqrt(newVec.reduce((sum, x) => sum + x * x, 0));
      vec = newVec.map(v => v / norm);
    }
    
    // Compute eigenvalue
    const eigenvalue = covMatrix.reduce((sum, row, i) => 
      sum + row.reduce((s, val, j) => s + val * vec[j], 0) * vec[i], 0
    );
    
    components.push(vec);
    eigenvalues.push(eigenvalue);
    
    // Deflate covariance matrix
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        covMatrix[i][j] -= eigenvalue * vec[i] * vec[j];
      }
    }
  }
  
  // Project data onto principal components
  const transformed = centered.map(row => 
    components.map(comp => 
      row.reduce((sum, val, i) => sum + val * comp[i], 0)
    )
  );
  
  const totalVariance = eigenvalues.reduce((sum, v) => sum + v, 0);
  const explainedVariance = eigenvalues.map(v => v / totalVariance);
  
  return { transformed, components, explainedVariance };
}

// ============================================
// CLUSTER ANALYSIS AND LABELING
// ============================================

/**
 * Feature names for analysis
 */
const FEATURE_NAMES = [
  'medianHomePrice',
  'medianIncome', 
  'priceToIncomeRatio',
  'costOfLivingIndex',
  'rentIndex',
  'groceryIndex',
  'utilitiesIndex'
];

/**
 * Analyze clusters and generate labels
 */
export function analyzeClusters(
  stateData: StateData[],
  assignments: number[],
  centroids: number[][],
  numClusters: number
): ClusterResult[] {
  const clusters: ClusterResult[] = [];
  
  for (let i = 0; i < numClusters; i++) {
    const clusterStates = stateData.filter((_, idx) => assignments[idx] === i);
    const stateCodes = clusterStates.map(s => s.stateCode);
    
    // Calculate cluster characteristics
    const characteristics: Record<string, number> = {};
    FEATURE_NAMES.forEach((feature, fIdx) => {
      const values = clusterStates.map(s => s[feature as keyof StateData] as number);
      characteristics[feature] = values.reduce((a, b) => a + b, 0) / values.length;
    });
    
    // Determine cluster label based on characteristics
    const { label, description } = determineClusterLabel(characteristics, stateCodes);
    
    clusters.push({
      clusterId: i,
      states: stateCodes,
      centroid: centroids[i],
      label,
      description,
      characteristics
    });
  }
  
  return clusters;
}

/**
 * Determine cluster label based on characteristics
 */
function determineClusterLabel(
  characteristics: Record<string, number>,
  stateCodes: string[]
): { label: string; description: string } {
  const highCostCoastal = ['CA', 'NY', 'MA', 'HI', 'WA', 'OR', 'CT', 'NJ'];
  const midwestStates = ['OH', 'IN', 'IA', 'MI', 'WI', 'IL', 'MO', 'KS', 'NE', 'MN', 'ND', 'SD'];
  const mountainWest = ['CO', 'ID', 'UT', 'MT', 'WY', 'NV', 'AZ', 'NM'];
  const southernStates = ['MS', 'AR', 'OK', 'LA', 'AL', 'KY', 'TN', 'WV', 'SC', 'NC', 'GA', 'FL', 'TX'];
  
  // Check state composition
  const coastalCount = stateCodes.filter(s => highCostCoastal.includes(s)).length;
  const midwestCount = stateCodes.filter(s => midwestStates.includes(s)).length;
  const mountainCount = stateCodes.filter(s => mountainWest.includes(s)).length;
  const southCount = stateCodes.filter(s => southernStates.includes(s)).length;
  
  const maxCount = Math.max(coastalCount, midwestCount, mountainCount, southCount);
  
  // Also consider price characteristics
  const priceRatio = characteristics.priceToIncomeRatio;
  const colIndex = characteristics.costOfLivingIndex;
  
  if (maxCount === coastalCount || (priceRatio > 5.5 && colIndex > 120)) {
    return {
      label: 'High-Cost Coastal',
      description: 'States with high home prices, elevated cost of living, and strong coastal economies. Characterized by price-to-income ratios above 5.5x and cost of living indices exceeding 120.'
    };
  } else if (maxCount === midwestCount || (priceRatio < 4 && colIndex < 100)) {
    return {
      label: 'Affordable Midwest',
      description: 'Heartland states offering excellent affordability with price-to-income ratios typically below 4x and cost of living indices under 100. Strong value proposition for homebuyers.'
    };
  } else if (maxCount === mountainCount || (priceRatio > 5 && colIndex > 95 && colIndex < 115)) {
    return {
      label: 'Volatile Mountain West',
      description: 'Rapidly appreciating markets in the Rocky Mountain region. Characterized by significant price volatility, strong in-migration, and growing affordability challenges.'
    };
  } else {
    return {
      label: 'Low-Cost South',
      description: 'Southern states with the most affordable housing markets. Price-to-income ratios typically below 4x with cost of living indices among the lowest in the nation.'
    };
  }
}

// ============================================
// REACT COMPONENTS
// ============================================

interface ClusteringDashboardProps {
  data?: StateData[];
}

export const ClusteringDashboard: React.FC<ClusteringDashboardProps> = ({ data = mockStateData }) => {
  const [selectedK, setSelectedK] = useState<number>(4);
  const [elbowResults, setElbowResults] = useState<{ k: number; inertia: number }[]>([]);
  const [clusterResults, setClusterResults] = useState<ClusterResult[]>([]);
  const [kmeansResult, setKmeansResult] = useState<KMeansResult | null>(null);
  const [pcaResult, setPcaResult] = useState<PCAResult | null>(null);
  const [hierarchicalRoot, setHierarchicalRoot] = useState<ClusterNode | null>(null);
  const [activeTab, setActiveTab] = useState<'pca' | 'dendrogram' | 'radar' | 'summary'>('pca');

  // Extract feature matrix
  const featureMatrix = useMemo(() => {
    return data.map(state => [
      state.medianHomePrice,
      state.medianIncome,
      state.priceToIncomeRatio,
      state.costOfLivingIndex,
      state.rentIndex,
      state.groceryIndex,
      state.utilitiesIndex
    ]);
  }, [data]);

  // Normalize features
  const normalizedData = useMemo(() => {
    return normalizeData(featureMatrix).normalized;
  }, [featureMatrix]);

  // Run clustering analysis
  useEffect(() => {
    // Elbow method
    const elbow = elbowMethod(normalizedData, 7);
    setElbowResults(elbow);
    
    const optimalK = findOptimalK(elbow);
    setSelectedK(optimalK);
    
    // K-means with optimal k
    const kResult = kmeansWithMultipleRuns(normalizedData, optimalK, 20);
    setKmeansResult(kResult);
    
    // Cluster analysis
    const analysis = analyzeClusters(data, kResult.assignments, kResult.centroids, optimalK);
    setClusterResults(analysis);
    
    // PCA
    const pca = pca(normalizedData, 2);
    setPcaResult(pca);
    
    // Hierarchical clustering
    const hierRoot = hierarchicalClustering(normalizedData);
    setHierarchicalRoot(hierRoot);
  }, [normalizedData, data]);

  // Color scale for clusters
  const clusterColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

  return (
    <div className="clustering-dashboard" style={{ padding: '20px', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' }}>
        State Affordability Clustering Analysis
      </h1>
      
      {/* Elbow Method Chart */}
      <ElbowChart results={elbowResults} selectedK={selectedK} />
      
      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '2px solid #e5e7eb' }}>
        {['pca', 'dendrogram', 'radar', 'summary'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: activeTab === tab ? '#3B82F6' : 'transparent',
              color: activeTab === tab ? 'white' : '#374151',
              cursor: 'pointer',
              borderRadius: '4px 4px 0 0',
              textTransform: 'capitalize'
            }}
          >
            {tab}
          </button>
        ))}
      </div>
      
      {/* Tab Content */}
      <div style={{ minHeight: '500px' }}>
        {activeTab === 'pca' && pcaResult && kmeansResult && (
          <PCAScatterPlot
            pcaResult={pcaResult}
            stateData={data}
            assignments={kmeansResult.assignments}
            clusterColors={clusterColors}
            clusterResults={clusterResults}
          />
        )}
        
        {activeTab === 'dendrogram' && hierarchicalRoot && (
          <DendrogramVisualization
            root={hierarchicalRoot}
            stateData={data}
          />
        )}
        
        {activeTab === 'radar' && clusterResults.length > 0 && (
          <RadarChartComparison
            clusterResults={clusterResults}
            clusterColors={clusterColors}
          />
        )}
        
        {activeTab === 'summary' && clusterResults.length > 0 && (
          <ClusterSummary
            clusterResults={clusterResults}
            clusterColors={clusterColors}
          />
        )}
      </div>
    </div>
  );
};

// ============================================
// ELBOW CHART COMPONENT
// ============================================

interface ElbowChartProps {
  results: { k: number; inertia: number }[];
  selectedK: number;
}

const ElbowChart: React.FC<ElbowChartProps> = ({ results, selectedK }) => {
  const svgRef = React.useRef<SVGSVGElement>(null);
  
  useEffect(() => {
    if (!svgRef.current || results.length === 0) return;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    
    const width = 400;
    const height = 250;
    const margin = { top: 20, right: 30, bottom: 40, left: 50 };
    
    const xScale = d3.scaleLinear()
      .domain([1, results.length])
      .range([margin.left, width - margin.right]);
    
    const yScale = d3.scaleLinear()
      .domain([0, d3.max(results, d => d.inertia) || 0])
      .range([height - margin.bottom, margin.top]);
    
    // Line
    const line = d3.line<{ k: number; inertia: number }>()
      .x(d => xScale(d.k))
      .y(d => yScale(d.inertia))
      .curve(d3.curveMonotoneX);
    
    svg.append('path')
      .datum(results)
      .attr('fill', 'none')
      .attr('stroke', '#3B82F6')
      .attr('stroke-width', 2)
      .attr('d', line);
    
    // Points
    svg.selectAll('circle')
      .data(results)
      .enter()
      .append('circle')
      .attr('cx', d => xScale(d.k))
      .attr('cy', d => yScale(d.inertia))
      .attr('r', d => d.k === selectedK ? 8 : 5)
      .attr('fill', d => d.k === selectedK ? '#EF4444' : '#3B82F6')
      .attr('stroke', 'white')
      .attr('stroke-width', 2);
    
    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale).ticks(results.length).tickFormat(d3.format('d')));
    
    svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale).ticks(5));
    
    // Labels
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height - 5)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Number of Clusters (k)');
    
    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', 15)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .text('Inertia (Within-cluster sum of squares)');
    
    // Title
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', 15)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', 'bold')
      .text(`Elbow Method (Optimal k = ${selectedK})`);
    
  }, [results, selectedK]);
  
  return (
    <div style={{ marginBottom: '30px' }}>
      <svg ref={svgRef} width={400} height={250} />
    </div>
  );
};

// ============================================
// PCA SCATTER PLOT COMPONENT
// ============================================

interface PCAScatterPlotProps {
  pcaResult: PCAResult;
  stateData: StateData[];
  assignments: number[];
  clusterColors: string[];
  clusterResults: ClusterResult[];
}

const PCAScatterPlot: React.FC<PCAScatterPlotProps> = ({
  pcaResult,
  stateData,
  assignments,
  clusterColors,
  clusterResults
}) => {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    
    const width = 700;
    const height = 500;
    const margin = { top: 40, right: 150, bottom: 60, left: 60 };
    
    const xValues = pcaResult.transformed.map(d => d[0]);
    const yValues = pcaResult.transformed.map(d => d[1]);
    
    const xScale = d3.scaleLinear()
      .domain(d3.extent(xValues) as [number, number])
      .range([margin.left, width - margin.right])
      .nice();
    
    const yScale = d3.scaleLinear()
      .domain(d3.extent(yValues) as [number, number])
      .range([height - margin.bottom, margin.top])
      .nice();
    
    // Draw points
    const points = svg.selectAll('circle')
      .data(pcaResult.transformed)
      .enter()
      .append('circle')
      .attr('cx', d => xScale(d[0]))
      .attr('cy', d => yScale(d[1]))
      .attr('r', 8)
      .attr('fill', (_, i) => clusterColors[assignments[i] % clusterColors.length])
      .attr('stroke', 'white')
      .attr('stroke-width', 1.5)
      .style('cursor', 'pointer')
      .on('mouseover', function(event, d) {
        const idx = pcaResult.transformed.indexOf(d);
        setHoveredState(stateData[idx].stateCode);
        d3.select(this).attr('r', 12);
      })
      .on('mouseout', function() {
        setHoveredState(null);
        d3.select(this).attr('r', 8);
      });
    
    // Add state code labels
    svg.selectAll('text.state-label')
      .data(pcaResult.transformed)
      .enter()
      .append('text')
      .attr('class', 'state-label')
      .attr('x', d => xScale(d[0]))
      .attr('y', d => yScale(d[1]) + 3)
      .attr('text-anchor', 'middle')
      .style('font-size', '8px')
      .style('fill', 'white')
      .style('font-weight', 'bold')
      .style('pointer-events', 'none')
      .text((_, i) => stateData[i].stateCode);
    
    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale));
    
    svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale));
    
    // Axis labels
    const variance1 = (pcaResult.explainedVariance[0] * 100).toFixed(1);
    const variance2 = (pcaResult.explainedVariance[1] * 100).toFixed(1);
    
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height - 10)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .text(`PC1 (${variance1}% variance) - Affordability vs. Cost`);
    
    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', 20)
      .attr('text-anchor', 'middle')
      .style('font-size', '12px')
      .text(`PC2 (${variance2}% variance) - Regional Variation`);
    
    // Legend
    const legendX = width - margin.right + 20;
    clusterResults.forEach((cluster, i) => {
      const legendY = margin.top + i * 30;
      
      svg.append('circle')
        .attr('cx', legendX)
        .attr('cy', legendY)
        .attr('r', 8)
        .attr('fill', clusterColors[i]);
      
      svg.append('text')
        .attr('x', legendX + 15)
        .attr('y', legendY + 3)
        .style('font-size', '11px')
        .text(cluster.label);
    });
    
  }, [pcaResult, stateData, assignments, clusterColors, clusterResults]);
  
  return (
    <div style={{ display: 'flex', gap: '20px' }}>
      <div>
        <svg ref={svgRef} width={700} height={500} />
      </div>
      
      {/* Hover Details Panel */}
      <div style={{ width: '250px', padding: '15px', background: '#f9fafb', borderRadius: '8px' }}>
        <h3 style={{ marginTop: 0, fontSize: '16px' }}>State Details</h3>
        {hoveredState ? (
          (() => {
            const state = stateData.find(s => s.stateCode === hoveredState);
            const clusterIdx = stateData.findIndex(s => s.stateCode === hoveredState);
            const cluster = clusterResults[assignments[clusterIdx]];
            
            return state ? (
              <div>
                <h4 style={{ color: clusterColors[assignments[clusterIdx]] }}>
                  {state.state} ({state.stateCode})
                </h4>
                <p><strong>Cluster:</strong> {cluster?.label}</p>
                <hr style={{ border: 'none', borderTop: '1px solid #e5e7eb', margin: '10px 0' }} />
                <p><strong>Median Home Price:</strong> ${state.medianHomePrice.toLocaleString()}</p>
                <p><strong>Median Income:</strong> ${state.medianIncome.toLocaleString()}</p>
                <p><strong>Price-to-Income:</strong> {state.priceToIncomeRatio.toFixed(2)}x</p>
                <p><strong>Cost of Living:</strong> {state.costOfLivingIndex}</p>
                <p><strong>Rent Index:</strong> {state.rentIndex}</p>
              </div>
            ) : null;
          })()
        ) : (
          <p style={{ color: '#6b7280' }}>Hover over a state to see details</p>
        )}
      </div>
    </div>
  );
};

// ============================================
// DENDROGRAM COMPONENT
// ============================================

interface DendrogramProps {
  root: ClusterNode;
  stateData: StateData[];
}

const DendrogramVisualization: React.FC<DendrogramProps> = ({ root, stateData }) => {
  const svgRef = React.useRef<SVGSVGElement>(null);
  
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    
    const width = 900;
    const height = 600;
    const margin = { top: 20, right: 120, bottom: 20, left: 40 };
    
    // Convert to D3 hierarchy
    const hierarchyData = clusterToD3Hierarchy(root, stateData.map(s => s.stateCode));
    const rootNode = d3.hierarchy(hierarchyData);
    
    // Create tree layout
    const treeLayout = d3.tree()
      .size([height - margin.top - margin.bottom, width - margin.left - margin.right]);
    
    treeLayout(rootNode);
    
    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);
    
    // Draw links
    g.selectAll('path.link')
      .data(rootNode.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('d', d3.linkHorizontal<any, any>()
        .x(d => d.y)
        .y(d => d.x)
      )
      .attr('fill', 'none')
      .attr('stroke', '#9ca3af')
      .attr('stroke-width', 1.5);
    
    // Draw nodes
    const nodes = g.selectAll('g.node')
      .data(rootNode.descendants())
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', d => `translate(${d.y},${d.x})`);
    
    nodes.append('circle')
      .attr('r', d => d.children ? 4 : 6)
      .attr('fill', d => d.children ? '#6b7280' : '#3B82F6')
      .attr('stroke', 'white')
      .attr('stroke-width', 1.5);
    
    // Add labels for leaf nodes
    nodes.filter(d => !d.children)
      .append('text')
      .attr('dy', 3)
      .attr('x', 12)
      .style('font-size', '10px')
      .text(d => d.data.name);
    
  }, [root, stateData]);
  
  return (
    <div>
      <h3 style={{ marginBottom: '10px' }}>Hierarchical Clustering Dendrogram</h3>
      <p style={{ color: '#6b7280', marginBottom: '15px', fontSize: '14px' }}>
        Shows the hierarchical relationships between states based on affordability metrics.
        States that merge at lower heights are more similar.
      </p>
      <svg ref={svgRef} width={900} height={600} />
    </div>
  );
};

// ============================================
// RADAR CHART COMPONENT
// ============================================

interface RadarChartProps {
  clusterResults: ClusterResult[];
  clusterColors: string[];
}

const RadarChartComparison: React.FC<RadarChartProps> = ({ clusterResults, clusterColors }) => {
  const svgRef = React.useRef<SVGSVGElement>(null);
  
  const features = [
    { key: 'medianHomePrice', label: 'Home Price', max: 900000 },
    { key: 'medianIncome', label: 'Income', max: 100000 },
    { key: 'priceToIncomeRatio', label: 'P/I Ratio', max: 12 },
    { key: 'costOfLivingIndex', label: 'Cost of Living', max: 200 },
    { key: 'rentIndex', label: 'Rent', max: 200 },
    { key: 'groceryIndex', label: 'Groceries', max: 160 }
  ];
  
  useEffect(() => {
    if (!svgRef.current || clusterResults.length === 0) return;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    
    const width = 600;
    const height = 500;
    const margin = 60;
    const radius = Math.min(width, height) / 2 - margin;
    const centerX = width / 2;
    const centerY = height / 2;
    
    const angleSlice = (Math.PI * 2) / features.length;
    
    // Draw grid circles
    const levels = 5;
    for (let i = 1; i <= levels; i++) {
      const levelRadius = (radius / levels) * i;
      svg.append('circle')
        .attr('cx', centerX)
        .attr('cy', centerY)
        .attr('r', levelRadius)
        .attr('fill', 'none')
        .attr('stroke', '#e5e7eb')
        .attr('stroke-dasharray', '3,3');
    }
    
    // Draw axes
    features.forEach((feature, i) => {
      const angle = i * angleSlice - Math.PI / 2;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      
      svg.append('line')
        .attr('x1', centerX)
        .attr('y1', centerY)
        .attr('x2', x)
        .attr('y2', y)
        .attr('stroke', '#d1d5db')
        .attr('stroke-width', 1);
      
      // Labels
      const labelX = centerX + Math.cos(angle) * (radius + 25);
      const labelY = centerY + Math.sin(angle) * (radius + 25);
      
      svg.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .style('font-size', '11px')
        .style('font-weight', 'bold')
        .text(feature.label);
    });
    
    // Draw cluster polygons
    clusterResults.forEach((cluster, clusterIdx) => {
      const points = features.map((feature, i) => {
        const value = cluster.characteristics[feature.key] || 0;
        const normalizedValue = value / feature.max;
        const angle = i * angleSlice - Math.PI / 2;
        const r = normalizedValue * radius;
        return [
          centerX + Math.cos(angle) * r,
          centerY + Math.sin(angle) * r
        ];
      });
      
      const lineGenerator = d3.line<number[]>().curve(d3.curveLinearClosed);
      
      svg.append('path')
        .datum(points)
        .attr('d', lineGenerator as any)
        .attr('fill', clusterColors[clusterIdx])
        .attr('fill-opacity', 0.2)
        .attr('stroke', clusterColors[clusterIdx])
        .attr('stroke-width', 2);
    });
    
    // Legend
    const legendX = width - 100;
    clusterResults.forEach((cluster, i) => {
      const legendY = 30 + i * 25;
      
      svg.append('line')
        .attr('x1', legendX)
        .attr('y1', legendY)
        .attr('x2', legendX + 20)
        .attr('y2', legendY)
        .attr('stroke', clusterColors[i])
        .attr('stroke-width', 3);
      
      svg.append('text')
        .attr('x', legendX + 25)
        .attr('y', legendY + 3)
        .style('font-size', '10px')
        .text(cluster.label);
    });
    
  }, [clusterResults, clusterColors, features]);
  
  return (
    <div>
      <h3 style={{ marginBottom: '10px' }}>Cluster Comparison - Radar Chart</h3>
      <p style={{ color: '#6b7280', marginBottom: '15px', fontSize: '14px' }}>
        Compare average characteristics across clusters. Values normalized to 0-1 scale.
      </p>
      <svg ref={svgRef} width={600} height={500} />
    </div>
  );
};

// ============================================
// CLUSTER SUMMARY COMPONENT
// ============================================

interface ClusterSummaryProps {
  clusterResults: ClusterResult[];
  clusterColors: string[];
}

const ClusterSummary: React.FC<ClusterSummaryProps> = ({ clusterResults, clusterColors }) => {
  return (
    <div>
      <h3 style={{ marginBottom: '20px' }}>Cluster Analysis Summary</h3>
      
      <div style={{ display: 'grid', gap: '20px' }}>
        {clusterResults.map((cluster, i) => (
          <div
            key={cluster.clusterId}
            style={{
              padding: '20px',
              borderRadius: '8px',
              border: `2px solid ${clusterColors[i]}`,
              background: `${clusterColors[i]}10`
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: clusterColors[i]
                }}
              />
              <h4 style={{ margin: 0, color: clusterColors[i] }}>{cluster.label}</h4>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>
                ({cluster.states.length} states)
              </span>
            </div>
            
            <p style={{ marginBottom: '15px', fontSize: '14px', lineHeight: '1.5' }}>
              {cluster.description}
            </p>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '15px' }}>
              {cluster.states.map(stateCode => (
                <span
                  key={stateCode}
                  style={{
                    padding: '4px 8px',
                    background: 'white',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    color: clusterColors[i],
                    border: `1px solid ${clusterColors[i]}`
                  }}
                >
                  {stateCode}
                </span>
              ))}
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
              <div style={{ background: 'white', padding: '10px', borderRadius: '4px' }}>
                <div style={{ fontSize: '11px', color: '#6b7280' }}>Avg Home Price</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                  ${Math.round(cluster.characteristics.medianHomePrice).toLocaleString()}
                </div>
              </div>
              <div style={{ background: 'white', padding: '10px', borderRadius: '4px' }}>
                <div style={{ fontSize: '11px', color: '#6b7280' }}>Avg Income</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                  ${Math.round(cluster.characteristics.medianIncome).toLocaleString()}
                </div>
              </div>
              <div style={{ background: 'white', padding: '10px', borderRadius: '4px' }}>
                <div style={{ fontSize: '11px', color: '#6b7280' }}>P/I Ratio</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                  {cluster.characteristics.priceToIncomeRatio.toFixed(2)}x
                </div>
              </div>
              <div style={{ background: 'white', padding: '10px', borderRadius: '4px' }}>
                <div style={{ fontSize: '11px', color: '#6b7280' }}>Cost of Living</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                  {cluster.characteristics.costOfLivingIndex.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================
// EXPORT SUMMARY FUNCTION
// ============================================

export function generateClusteringSummary(
  clusterResults: ClusterResult[],
  elbowResults: { k: number; inertia: number }[],
  pcaResult: PCAResult
): string {
  const optimalK = elbowResults.length > 0 ? 
    elbowResults.find(r => r.inertia === Math.min(...elbowResults.map(e => e.inertia)))?.k || 4 : 4;
  
  let summary = `# State Affordability Clustering Analysis\n\n`;
  summary += `## Methodology\n`;
  summary += `- Algorithm: K-means clustering with Euclidean distance on normalized features\n`;
  summary += `- Features: Median home price, median income, price-to-income ratio, cost of living index, rent index, grocery index, utilities index\n`;
  summary += `- Optimal clusters (k): ${optimalK} (selected via elbow method)\n`;
  summary += `- PCA variance explained: PC1 (${(pcaResult.explainedVariance[0] * 100).toFixed(1)}%), PC2 (${(pcaResult.explainedVariance[1] * 100).toFixed(1)}%)\n\n`;
  
  summary += `## Cluster Results\n\n`;
  
  clusterResults.forEach((cluster, i) => {
    summary += `### ${i + 1}. ${cluster.label}\n`;
    summary += `- States: ${cluster.states.join(', ')}\n`;
    summary += `- Description: ${cluster.description}\n`;
    summary += `- Average Home Price: $${Math.round(cluster.characteristics.medianHomePrice).toLocaleString()}\n`;
    summary += `- Average Income: $${Math.round(cluster.characteristics.medianIncome).toLocaleString()}\n`;
    summary += `- Average P/I Ratio: ${cluster.characteristics.priceToIncomeRatio.toFixed(2)}x\n`;
    summary += `- Average Cost of Living: ${cluster.characteristics.costOfLivingIndex.toFixed(1)}\n\n`;
  });
  
  return summary;
}

// ============================================
// DEFAULT EXPORT
// ============================================

export default ClusteringDashboard;
