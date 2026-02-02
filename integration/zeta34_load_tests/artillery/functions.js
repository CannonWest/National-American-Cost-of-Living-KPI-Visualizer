/**
 * Artillery Processor Functions
 * Helper functions for generating dynamic test data
 */

const crypto = require('crypto');

// University IDs for testing
const UNIVERSITY_IDS = [
  'stanford', 'mit', 'harvard', 'oxford', 'cambridge',
  'caltech', 'eth-zurich', 'imperial', 'uchicago', 'ucl',
  'princeton', 'yale', 'columbia', 'berkeley', 'ucla',
  'toronto', 'mcgill', 'tsinghua', 'peking', 'tokyo',
  'nus', 'ntu', 'melbourne', 'sydney', 'anu'
];

// Subject IDs for testing
const SUBJECT_IDS = [
  'computer-science', 'engineering', 'business', 'medicine',
  'physics', 'chemistry', 'mathematics', 'economics',
  'psychology', 'biology', 'law', 'education'
];

// Countries for filtering
const COUNTRIES = [
  'USA', 'UK', 'Canada', 'Australia', 'Germany',
  'France', 'Japan', 'China', 'Singapore', 'Netherlands'
];

// Search terms
const SEARCH_TERMS = [
  'stanford', 'mit', 'harvard', 'computer', 'engineering',
  'business', 'research', 'technology', 'science', 'university'
];

// Linkage methods for hierarchical clustering
const LINKAGE_METHODS = ['ward', 'complete', 'average', 'single'];

// Metrics for write operations
const METRICS = [
  'research_output', 'citation_impact', 'teaching_score',
  'international_outlook', 'industry_income'
];

/**
 * Generate a random search term
 */
function generateSearchTerm(context, events, done) {
  context.vars.searchTerm = SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
  return done();
}

/**
 * Get a random university ID
 */
function getRandomUniversity(context, events, done) {
  context.vars.university_id = UNIVERSITY_IDS[Math.floor(Math.random() * UNIVERSITY_IDS.length)];
  return done();
}

/**
 * Get a random university ID (alias for compatibility)
 */
function getRandomUniversityId(context, events, done) {
  return getRandomUniversity(context, events, done);
}

/**
 * Get a random subject ID
 */
function getRandomSubject(context, events, done) {
  context.vars.subject_id = SUBJECT_IDS[Math.floor(Math.random() * SUBJECT_IDS.length)];
  return done();
}

/**
 * Generate a pair of universities for comparison
 */
function generateComparisonPair(context, events, done) {
  const idx1 = Math.floor(Math.random() * UNIVERSITY_IDS.length);
  let idx2 = Math.floor(Math.random() * UNIVERSITY_IDS.length);
  while (idx2 === idx1) {
    idx2 = Math.floor(Math.random() * UNIVERSITY_IDS.length);
  }
  context.vars.uni1 = UNIVERSITY_IDS[idx1];
  context.vars.uni2 = UNIVERSITY_IDS[idx2];
  return done();
}

/**
 * Generate filter parameters
 */
function generateFilterParams(context, events, done) {
  context.vars.country = COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
  context.vars.year = [2024, 2023, 2022][Math.floor(Math.random() * 3)];
  context.vars.sort = ['ranking', 'name', 'score'][Math.floor(Math.random() * 3)];
  return done();
}

/**
 * Get random linkage method for hierarchical clustering
 */
function getRandomLinkage(context, events, done) {
  context.vars.linkage = LINKAGE_METHODS[Math.floor(Math.random() * LINKAGE_METHODS.length)];
  return done();
}

/**
 * Get random DBSCAN parameters
 */
function getRandomDbscanParams(context, events, done) {
  context.vars.eps = (0.3 + Math.random() * 0.4).toFixed(2); // 0.3-0.7
  context.vars.min_samples = Math.floor(Math.random() * 8) + 3; // 3-10
  return done();
}

/**
 * Get random GMM parameters
 */
function getRandomGmmParams(context, events, done) {
  context.vars.n_components = Math.floor(Math.random() * 5) + 3; // 3-7
  return done();
}

/**
 * Get random job ID
 */
function getRandomJobId(context, events, done) {
  context.vars.job_id = `cluster_${Math.floor(Math.random() * 100000)}`;
  return done();
}

/**
 * Get random cache key
 */
function getRandomCacheKey(context, events, done) {
  context.vars.cache_key = `ranking_${Math.floor(Math.random() * 10000)}`;
  return done();
}

/**
 * Generate write payload
 */
function generateWritePayload(context, events, done) {
  context.vars.university_id = `uni_${Math.floor(Math.random() * 1000)}`;
  context.vars.metric = METRICS[Math.floor(Math.random() * METRICS.length)];
  context.vars.value = (Math.random() * 100).toFixed(2);
  return done();
}

/**
 * Generate UUID
 */
function generateUUID() {
  return crypto.randomUUID();
}

/**
 * Generate timestamp
 */
function generateTimestamp() {
  return Date.now();
}

/**
 * Calculate percentile from array of numbers
 */
function calculatePercentile(arr, percentile) {
  const sorted = arr.sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[index];
}

module.exports = {
  generateSearchTerm,
  getRandomUniversity,
  getRandomUniversityId,
  getRandomSubject,
  generateComparisonPair,
  generateFilterParams,
  getRandomLinkage,
  getRandomDbscanParams,
  getRandomGmmParams,
  getRandomJobId,
  getRandomCacheKey,
  generateWritePayload,
  generateUUID,
  generateTimestamp,
  calculatePercentile,
};
