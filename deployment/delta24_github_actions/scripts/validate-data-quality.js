#!/usr/bin/env node
/**
 * Data Quality Validation Script
 * 
 * This script validates the quality of BLS data in the database,
 * checking for anomalies, missing values, and data consistency.
 * 
 * Usage:
 *   node validate-data-quality.js --cpi=cpi-result.json --employment=employment-result.json --output=quality-report.json
 */

const { PrismaClient } = require('@prisma/client');
const { program } = require('commander');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

// Quality thresholds
const QUALITY_THRESHOLDS = {
  maxMissingPercentage: 5,      // Max 5% missing values allowed
  maxOutlierPercentage: 10,     // Max 10% outliers allowed
  minDataPoints: 12,            // Minimum 12 data points required
  maxVariance: 100              // Maximum allowed variance
};

/**
 * Validate CPI data quality
 */
async function validateCPIQuality() {
  const issues = [];
  const checks = [];

  try {
    // Check 1: Data completeness
    const totalRecords = await prisma.cPIData.count();
    const recordsWithNulls = await prisma.cPIData.count({
      where: {
        OR: [
          { value: null },
          { periodDate: null },
          { seriesId: null }
        ]
      }
    });
    
    const missingPercentage = (recordsWithNulls / totalRecords) * 100;
    const completenessCheck = {
      name: 'Data Completeness',
      passed: missingPercentage <= QUALITY_THRESHOLDS.maxMissingPercentage,
      value: `${missingPercentage.toFixed(2)}% missing`,
      threshold: `${QUALITY_THRESHOLDS.maxMissingPercentage}% max`
    };
    checks.push(completenessCheck);
    
    if (!completenessCheck.passed) {
      issues.push(`High percentage of missing values: ${missingPercentage.toFixed(2)}%`);
    }

    // Check 2: Data range validation
    const extremeValues = await prisma.cPIData.count({
      where: {
        OR: [
          { value: { lt: 0 } },
          { value: { gt: 1000 } }
        ]
      }
    });
    
    const outlierPercentage = (extremeValues / totalRecords) * 100;
    const rangeCheck = {
      name: 'Value Range',
      passed: outlierPercentage <= QUALITY_THRESHOLDS.maxOutlierPercentage,
      value: `${outlierPercentage.toFixed(2)}% outliers`,
      threshold: `${QUALITY_THRESHOLDS.maxOutlierPercentage}% max`
    };
    checks.push(rangeCheck);
    
    if (!rangeCheck.passed) {
      issues.push(`High percentage of outlier values: ${outlierPercentage.toFixed(2)}%`);
    }

    // Check 3: Data volume
    const volumeCheck = {
      name: 'Data Volume',
      passed: totalRecords >= QUALITY_THRESHOLDS.minDataPoints,
      value: `${totalRecords} records`,
      threshold: `${QUALITY_THRESHOLDS.minDataPoints} min`
    };
    checks.push(volumeCheck);
    
    if (!volumeCheck.passed) {
      issues.push(`Insufficient data points: ${totalRecords} (min: ${QUALITY_THRESHOLDS.minDataPoints})`);
    }

    // Check 4: Temporal continuity
    const dateRange = await prisma.cPIData.aggregate({
      _min: { periodDate: true },
      _max: { periodDate: true }
    });
    
    const monthsDiff = dateRange._max.periodDate && dateRange._min.periodDate
      ? (dateRange._max.periodDate.getFullYear() - dateRange._min.periodDate.getFullYear()) * 12 +
        (dateRange._max.periodDate.getMonth() - dateRange._min.periodDate.getMonth())
      : 0;
    
    const continuityCheck = {
      name: 'Temporal Continuity',
      passed: monthsDiff > 0,
      value: `${monthsDiff} months span`,
      threshold: '> 0 months'
    };
    checks.push(continuityCheck);

    return {
      source: 'cpi',
      passed: issues.length === 0,
      issues,
      checks,
      totalRecords
    };

  } catch (error) {
    return {
      source: 'cpi',
      passed: false,
      issues: [`Validation error: ${error.message}`],
      checks: [],
      totalRecords: 0
    };
  }
}

/**
 * Validate Employment data quality
 */
async function validateEmploymentQuality() {
  const issues = [];
  const checks = [];

  try {
    // Check 1: Data completeness
    const totalRecords = await prisma.employmentData.count();
    const recordsWithNulls = await prisma.employmentData.count({
      where: {
        OR: [
          { value: null },
          { periodDate: null },
          { seriesId: null }
        ]
      }
    });
    
    const missingPercentage = (recordsWithNulls / totalRecords) * 100;
    checks.push({
      name: 'Data Completeness',
      passed: missingPercentage <= QUALITY_THRESHOLDS.maxMissingPercentage,
      value: `${missingPercentage.toFixed(2)}% missing`,
      threshold: `${QUALITY_THRESHOLDS.maxMissingPercentage}% max`
    });

    if (missingPercentage > QUALITY_THRESHOLDS.maxMissingPercentage) {
      issues.push(`High percentage of missing values: ${missingPercentage.toFixed(2)}%`);
    }

    // Check 2: Negative value check (employment should not be negative)
    const negativeValues = await prisma.employmentData.count({
      where: { value: { lt: 0 } }
    });
    
    checks.push({
      name: 'Negative Values',
      passed: negativeValues === 0,
      value: `${negativeValues} negative values`,
      threshold: '0 max'
    });

    if (negativeValues > 0) {
      issues.push(`Found ${negativeValues} negative employment values`);
    }

    // Check 3: Data volume
    checks.push({
      name: 'Data Volume',
      passed: totalRecords >= QUALITY_THRESHOLDS.minDataPoints,
      value: `${totalRecords} records`,
      threshold: `${QUALITY_THRESHOLDS.minDataPoints} min`
    });

    if (totalRecords < QUALITY_THRESHOLDS.minDataPoints) {
      issues.push(`Insufficient data points: ${totalRecords}`);
    }

    return {
      source: 'employment',
      passed: issues.length === 0,
      issues,
      checks,
      totalRecords
    };

  } catch (error) {
    return {
      source: 'employment',
      passed: false,
      issues: [`Validation error: ${error.message}`],
      checks: [],
      totalRecords: 0
    };
  }
}

/**
 * Validate Wage data quality
 */
async function validateWageQuality() {
  const issues = [];
  const checks = [];

  try {
    // Check 1: Data completeness
    const totalRecords = await prisma.wageData.count();
    const recordsWithNulls = await prisma.wageData.count({
      where: {
        OR: [
          { value: null },
          { periodDate: null },
          { seriesId: null }
        ]
      }
    });
    
    const missingPercentage = (recordsWithNulls / totalRecords) * 100;
    checks.push({
      name: 'Data Completeness',
      passed: missingPercentage <= QUALITY_THRESHOLDS.maxMissingPercentage,
      value: `${missingPercentage.toFixed(2)}% missing`,
      threshold: `${QUALITY_THRESHOLDS.maxMissingPercentage}% max`
    });

    if (missingPercentage > QUALITY_THRESHOLDS.maxMissingPercentage) {
      issues.push(`High percentage of missing values: ${missingPercentage.toFixed(2)}%`);
    }

    // Check 2: Reasonable wage range check
    const unreasonableWages = await prisma.wageData.count({
      where: {
        OR: [
          { value: { lt: 1 } },    // Less than $1/hour
          { value: { gt: 1000 } }  // More than $1000/hour
        ]
      }
    });
    
    checks.push({
      name: 'Reasonable Range',
      passed: unreasonableWages === 0,
      value: `${unreasonableWages} unreasonable values`,
      threshold: '0 max'
    });

    if (unreasonableWages > 0) {
      issues.push(`Found ${unreasonableWages} unreasonable wage values`);
    }

    return {
      source: 'wages',
      passed: issues.length === 0,
      issues,
      checks,
      totalRecords
    };

  } catch (error) {
    return {
      source: 'wages',
      passed: false,
      issues: [`Validation error: ${error.message}`],
      checks: [],
      totalRecords: 0
    };
  }
}

/**
 * Load freshness results from file
 */
function loadFreshnessResults(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return null;
    }
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.warn(`Warning: Could not load freshness results from ${filePath}: ${error.message}`);
    return null;
  }
}

/**
 * Main function
 */
async function main() {
  program
    .option('--cpi <path>', 'Path to CPI freshness results JSON')
    .option('--employment <path>', 'Path to employment freshness results JSON')
    .option('--wages <path>', 'Path to wage freshness results JSON')
    .option('-o, --output <path>', 'Output file path', 'quality-report.json')
    .parse();

  const options = program.opts();

  try {
    // Load freshness results
    const cpiFreshness = loadFreshnessResults(options.cpi);
    const employmentFreshness = loadFreshnessResults(options.employment);
    const wagesFreshness = loadFreshnessResults(options.wages);

    // Run quality validations
    const [cpiQuality, employmentQuality, wageQuality] = await Promise.all([
      validateCPIQuality(),
      validateEmploymentQuality(),
      validateWageQuality()
    ]);

    // Compile report
    const report = {
      timestamp: new Date().toISOString(),
      overallStatus: 'passed',
      thresholds: QUALITY_THRESHOLDS,
      results: {
        cpi: {
          ...cpiQuality,
          freshness: cpiFreshness
        },
        employment: {
          ...employmentQuality,
          freshness: employmentFreshness
        },
        wages: {
          ...wageQuality,
          freshness: wagesFreshness
        }
      },
      summary: {
        totalSources: 3,
        passedSources: 0,
        failedSources: 0,
        totalIssues: 0
      }
    };

    // Calculate summary
    ['cpi', 'employment', 'wages'].forEach(source => {
      const result = report.results[source];
      if (result.passed) {
        report.summary.passedSources++;
      } else {
        report.summary.failedSources++;
        report.overallStatus = 'failed';
      }
      report.summary.totalIssues += result.issues.length;
    });

    // Write report
    fs.writeFileSync(options.output, JSON.stringify(report, null, 2));
    console.log(`Quality report written to: ${options.output}`);

    // Console output
    console.log('\n========================================');
    console.log('Data Quality Validation Results');
    console.log('========================================\n');
    console.log(`Overall Status: ${report.overallStatus.toUpperCase()}`);
    console.log(`Passed Sources: ${report.summary.passedSources}/${report.summary.totalSources}`);
    console.log(`Total Issues: ${report.summary.totalIssues}\n`);

    ['cpi', 'employment', 'wages'].forEach(source => {
      const result = report.results[source];
      const statusEmoji = result.passed ? '✅' : '❌';
      console.log(`${statusEmoji} ${source.toUpperCase()}`);
      console.log(`   Records: ${result.totalRecords}`);
      console.log(`   Issues: ${result.issues.length}`);
      
      if (result.issues.length > 0) {
        result.issues.forEach(issue => {
          console.log(`   - ${issue}`);
        });
      }
      
      console.log('');
    });

    // Exit with error if validation failed
    if (report.overallStatus === 'failed') {
      process.exit(1);
    }

  } catch (error) {
    console.error('Error validating data quality:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
