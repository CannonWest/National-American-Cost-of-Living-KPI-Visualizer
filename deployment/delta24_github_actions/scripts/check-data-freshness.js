#!/usr/bin/env node
/**
 * Data Freshness Check Script
 * 
 * This script checks the freshness of BLS data in the database
 * and reports the status for each data source.
 * 
 * Usage:
 *   node check-data-freshness.js --source=cpi --output=json
 *   node check-data-freshness.js --source=all --output=console
 */

const { PrismaClient } = require('@prisma/client');
const { program } = require('commander');

const prisma = new PrismaClient();

// Configuration for data freshness thresholds
const THRESHOLDS = {
  FRESH: 7,    // days
  WARNING: 14, // days
  STALE: 30    // days
};

// Data source configurations
const DATA_SOURCES = {
  cpi: {
    table: 'CPI_Data',
    dateField: 'periodDate',
    name: 'Consumer Price Index'
  },
  employment: {
    table: 'Employment_Data',
    dateField: 'periodDate',
    name: 'Employment Statistics'
  },
  wages: {
    table: 'Wage_Data',
    dateField: 'periodDate',
    name: 'Wage Data'
  }
};

/**
 * Calculate days since last update
 */
function getDaysSinceUpdate(lastUpdateDate) {
  const now = new Date();
  const lastUpdate = new Date(lastUpdateDate);
  const diffTime = Math.abs(now - lastUpdate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Determine status based on days since update
 */
function getStatus(daysSinceUpdate) {
  if (daysSinceUpdate <= THRESHOLDS.FRESH) {
    return 'fresh';
  } else if (daysSinceUpdate <= THRESHOLDS.WARNING) {
    return 'warning';
  } else {
    return 'stale';
  }
}

/**
 * Check CPI data freshness
 */
async function checkCPIData() {
  try {
    const lastRecord = await prisma.cPIData.findFirst({
      orderBy: { periodDate: 'desc' },
      select: { periodDate: true }
    });

    if (!lastRecord) {
      return {
        source: 'cpi',
        name: DATA_SOURCES.cpi.name,
        lastUpdate: null,
        daysSinceUpdate: null,
        status: 'error',
        message: 'No CPI data found in database'
      };
    }

    const daysSinceUpdate = getDaysSinceUpdate(lastRecord.periodDate);
    const status = getStatus(daysSinceUpdate);

    return {
      source: 'cpi',
      name: DATA_SOURCES.cpi.name,
      lastUpdate: lastRecord.periodDate.toISOString(),
      daysSinceUpdate,
      status,
      thresholds: THRESHOLDS
    };
  } catch (error) {
    return {
      source: 'cpi',
      name: DATA_SOURCES.cpi.name,
      lastUpdate: null,
      daysSinceUpdate: null,
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Check Employment data freshness
 */
async function checkEmploymentData() {
  try {
    const lastRecord = await prisma.employmentData.findFirst({
      orderBy: { periodDate: 'desc' },
      select: { periodDate: true }
    });

    if (!lastRecord) {
      return {
        source: 'employment',
        name: DATA_SOURCES.employment.name,
        lastUpdate: null,
        daysSinceUpdate: null,
        status: 'error',
        message: 'No employment data found in database'
      };
    }

    const daysSinceUpdate = getDaysSinceUpdate(lastRecord.periodDate);
    const status = getStatus(daysSinceUpdate);

    return {
      source: 'employment',
      name: DATA_SOURCES.employment.name,
      lastUpdate: lastRecord.periodDate.toISOString(),
      daysSinceUpdate,
      status,
      thresholds: THRESHOLDS
    };
  } catch (error) {
    return {
      source: 'employment',
      name: DATA_SOURCES.employment.name,
      lastUpdate: null,
      daysSinceUpdate: null,
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Check Wage data freshness
 */
async function checkWageData() {
  try {
    const lastRecord = await prisma.wageData.findFirst({
      orderBy: { periodDate: 'desc' },
      select: { periodDate: true }
    });

    if (!lastRecord) {
      return {
        source: 'wages',
        name: DATA_SOURCES.wages.name,
        lastUpdate: null,
        daysSinceUpdate: null,
        status: 'error',
        message: 'No wage data found in database'
      };
    }

    const daysSinceUpdate = getDaysSinceUpdate(lastRecord.periodDate);
    const status = getStatus(daysSinceUpdate);

    return {
      source: 'wages',
      name: DATA_SOURCES.wages.name,
      lastUpdate: lastRecord.periodDate.toISOString(),
      daysSinceUpdate,
      status,
      thresholds: THRESHOLDS
    };
  } catch (error) {
    return {
      source: 'wages',
      name: DATA_SOURCES.wages.name,
      lastUpdate: null,
      daysSinceUpdate: null,
      status: 'error',
      message: error.message
    };
  }
}

/**
 * Output results to console
 */
function outputConsole(results) {
  console.log('\n========================================');
  console.log('Data Freshness Check Results');
  console.log('========================================\n');

  const resultsArray = Array.isArray(results) ? results : [results];

  resultsArray.forEach(result => {
    console.log(`Source: ${result.name} (${result.source})`);
    console.log(`Last Update: ${result.lastUpdate || 'N/A'}`);
    console.log(`Days Since Update: ${result.daysSinceUpdate !== null ? result.daysSinceUpdate : 'N/A'}`);
    
    const statusEmoji = {
      fresh: '✅',
      warning: '⚠️',
      stale: '🚨',
      error: '❌'
    };
    
    console.log(`Status: ${statusEmoji[result.status] || '❓'} ${result.status.toUpperCase()}`);
    
    if (result.message) {
      console.log(`Message: ${result.message}`);
    }
    
    console.log('----------------------------------------\n');
  });

  console.log('Thresholds:');
  console.log(`  Fresh: ≤ ${THRESHOLDS.FRESH} days`);
  console.log(`  Warning: ${THRESHOLDS.FRESH + 1}-${THRESHOLDS.WARNING} days`);
  console.log(`  Stale: > ${THRESHOLDS.WARNING} days`);
  console.log('\n========================================\n');
}

/**
 * Output results as JSON
 */
function outputJSON(results) {
  const output = {
    timestamp: new Date().toISOString(),
    thresholds: THRESHOLDS,
    results: Array.isArray(results) ? results : [results]
  };
  console.log(JSON.stringify(output, null, 2));
}

/**
 * Main function
 */
async function main() {
  program
    .option('-s, --source <source>', 'Data source to check (cpi, employment, wages, all)', 'all')
    .option('-o, --output <format>', 'Output format (console, json)', 'console')
    .parse();

  const options = program.opts();
  const source = options.source.toLowerCase();
  const output = options.output.toLowerCase();

  let results = [];

  try {
    if (source === 'all') {
      results = await Promise.all([
        checkCPIData(),
        checkEmploymentData(),
        checkWageData()
      ]);
    } else if (source === 'cpi') {
      results = await checkCPIData();
    } else if (source === 'employment') {
      results = await checkEmploymentData();
    } else if (source === 'wages') {
      results = await checkWageData();
    } else {
      console.error(`Unknown source: ${source}`);
      console.error('Valid sources: cpi, employment, wages, all');
      process.exit(1);
    }

    if (output === 'json') {
      outputJSON(results);
    } else {
      outputConsole(results);
    }

    // Exit with error if any check failed or returned stale
    const resultsArray = Array.isArray(results) ? results : [results];
    const hasErrors = resultsArray.some(r => r.status === 'error' || r.status === 'stale');
    
    if (hasErrors) {
      process.exit(1);
    }

  } catch (error) {
    console.error('Error checking data freshness:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
