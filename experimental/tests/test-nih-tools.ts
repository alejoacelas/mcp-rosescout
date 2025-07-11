#!/usr/bin/env tsx

import { getNIHGrantsByPIName, getNIHGrantsByOrganization, getNIHGrantByNumber, defaultNIHConfig } from "../src/services/nih.js";

// Test configuration
const testConfig = {
  ...defaultNIHConfig,
  timeout: 30000 // 30 seconds timeout for tests
};

// Test data
const testCases = {
  piName: "Smith",
  orgName: "Harvard University", 
  projectNumber: "1R01CA123456-01" // This may not exist, but tests the format
};

// Colors for console output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m"
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message: string) {
  log(`✓ ${message}`, colors.green);
}

function logError(message: string) {
  log(`✗ ${message}`, colors.red);
}

function logWarning(message: string) {
  log(`⚠ ${message}`, colors.yellow);
}

function logInfo(message: string) {
  log(`ℹ ${message}`, colors.blue);
}

function logTest(message: string) {
  log(`🧪 ${message}`, colors.cyan);
}

// Test function wrapper
async function runTest(testName: string, testFn: () => Promise<void>) {
  logTest(`Running test: ${testName}`);
  try {
    await testFn();
    logSuccess(`Test passed: ${testName}`);
  } catch (error) {
    logError(`Test failed: ${testName}`);
    logError(`Error: ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  }
  console.log(); // Empty line for readability
}

// Test 1: Search grants by PI name
async function testSearchGrantsByPIName() {
  logInfo(`Testing search by PI name: "${testCases.piName}"`);
  
  const results = await getNIHGrantsByPIName(testCases.piName, 5, testConfig);
  
  if (!Array.isArray(results)) {
    throw new Error("Results should be an array");
  }
  
  logInfo(`Found ${results.length} grants for PI: ${testCases.piName}`);
  
  if (results.length > 0) {
    const grant = results[0];
    logInfo(`First grant: ${grant.id} - ${grant.title?.substring(0, 100)}...`);
    logInfo(`PI: ${grant.principal_investigators.map(pi => pi.credit_name).join(", ")}`);
    logInfo(`Organization: ${grant.recipient}`);
    logInfo(`Amount: ${grant.amount ? `$${grant.amount.toLocaleString()} ${grant.currency}` : 'Not specified'}`);
    logInfo(`Year: ${grant.year}`);
    
    // Validate required fields
    if (!grant.id) throw new Error("Grant ID is required");
    if (!grant.principal_investigators || grant.principal_investigators.length === 0) {
      throw new Error("Principal investigators are required");
    }
  } else {
    logWarning(`No grants found for PI: ${testCases.piName}`);
  }
}

// Test 2: Search grants by organization
async function testSearchGrantsByOrganization() {
  logInfo(`Testing search by organization: "${testCases.orgName}"`);
  
  const results = await getNIHGrantsByOrganization(testCases.orgName, 5, testConfig);
  
  if (!Array.isArray(results)) {
    throw new Error("Results should be an array");
  }
  
  logInfo(`Found ${results.length} grants for organization: ${testCases.orgName}`);
  
  if (results.length > 0) {
    const grant = results[0];
    logInfo(`First grant: ${grant.id} - ${grant.title?.substring(0, 100)}...`);
    logInfo(`PI: ${grant.principal_investigators.map(pi => pi.credit_name).join(", ")}`);
    logInfo(`Organization: ${grant.recipient}`);
    logInfo(`Amount: ${grant.amount ? `$${grant.amount.toLocaleString()} ${grant.currency}` : 'Not specified'}`);
    logInfo(`Year: ${grant.year}`);
    
    // Validate required fields
    if (!grant.id) throw new Error("Grant ID is required");
    if (!grant.recipient) throw new Error("Recipient organization is required");
  } else {
    logWarning(`No grants found for organization: ${testCases.orgName}`);
  }
}

// Test 3: Get grant by number
async function testGetGrantByNumber() {
  logInfo(`Testing get grant by number: "${testCases.projectNumber}"`);
  
  const result = await getNIHGrantByNumber(testCases.projectNumber, testConfig);
  
  if (result === null) {
    logWarning(`Grant not found for project number: ${testCases.projectNumber}`);
    logInfo("This is expected if the project number doesn't exist");
  } else {
    logInfo(`Found grant: ${result.id} - ${result.title?.substring(0, 100)}...`);
    logInfo(`PI: ${result.principal_investigators.map(pi => pi.credit_name).join(", ")}`);
    logInfo(`Organization: ${result.recipient}`);
    logInfo(`Amount: ${result.amount ? `$${result.amount.toLocaleString()} ${result.currency}` : 'Not specified'}`);
    logInfo(`Year: ${result.year}`);
    
    // Validate required fields
    if (!result.id) throw new Error("Grant ID is required");
    if (result.id !== testCases.projectNumber) {
      throw new Error(`Grant ID mismatch. Expected: ${testCases.projectNumber}, Got: ${result.id}`);
    }
  }
}

// Test 4: Test with a real project number (if we can find one)
async function testWithRealProjectNumber() {
  logInfo("Testing with a real project number from search results");
  
  // First get some grants to find a real project number
  const searchResults = await getNIHGrantsByPIName("Smith", 3, testConfig);
  
  if (searchResults.length === 0) {
    logWarning("No grants found to test with real project number");
    return;
  }
  
  const realProjectNumber = searchResults[0].id;
  logInfo(`Testing with real project number: ${realProjectNumber}`);
  
  const result = await getNIHGrantByNumber(realProjectNumber, testConfig);
  
  if (result === null) {
    throw new Error(`Failed to find grant with known project number: ${realProjectNumber}`);
  }
  
  logInfo(`Successfully found grant: ${result.id} - ${result.title?.substring(0, 100)}...`);
  
  // Validate that we got the right grant
  if (result.id !== realProjectNumber) {
    throw new Error(`Grant ID mismatch. Expected: ${realProjectNumber}, Got: ${result.id}`);
  }
}

// Test 5: Test edge cases
async function testEdgeCases() {
  logInfo("Testing edge cases");
  
  // Test empty PI name
  try {
    await getNIHGrantsByPIName("", 5, testConfig);
    logWarning("Empty PI name should probably return no results");
  } catch (error) {
    logInfo("Empty PI name correctly throws error or returns empty results");
  }
  
  // Test empty organization name
  try {
    await getNIHGrantsByOrganization("", 5, testConfig);
    logWarning("Empty organization name should probably return no results");
  } catch (error) {
    logInfo("Empty organization name correctly throws error or returns empty results");
  }
  
  // Test empty project number
  const emptyResult = await getNIHGrantByNumber("", testConfig);
  if (emptyResult !== null) {
    throw new Error("Empty project number should return null");
  }
  logInfo("Empty project number correctly returns null");
  
  // Test with non-existent project number
  const nonExistentResult = await getNIHGrantByNumber("NONEXISTENT123", testConfig);
  if (nonExistentResult !== null) {
    throw new Error("Non-existent project number should return null");
  }
  logInfo("Non-existent project number correctly returns null");
}

// Main test runner
async function runAllTests() {
  log("=".repeat(60), colors.cyan);
  log("NIH Tools Test Suite", colors.cyan);
  log("=".repeat(60), colors.cyan);
  console.log();
  
  let passedTests = 0;
  let totalTests = 0;
  
  const tests = [
    ["Search grants by PI name", testSearchGrantsByPIName],
    ["Search grants by organization", testSearchGrantsByOrganization],
    ["Get grant by number", testGetGrantByNumber],
    ["Test with real project number", testWithRealProjectNumber],
    ["Test edge cases", testEdgeCases]
  ] as const;
  
  for (const [testName, testFn] of tests) {
    totalTests++;
    try {
      await runTest(testName, testFn);
      passedTests++;
    } catch (error) {
      // Test failed, continue with next test
      console.log(); // Empty line for readability
    }
  }
  
  log("=".repeat(60), colors.cyan);
  log(`Test Results: ${passedTests}/${totalTests} tests passed`, colors.cyan);
  log("=".repeat(60), colors.cyan);
  
  if (passedTests === totalTests) {
    logSuccess("All tests passed! 🎉");
    process.exit(0);
  } else {
    logError(`${totalTests - passedTests} tests failed! 💥`);
    process.exit(1);
  }
}

// Run the tests
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests().catch((error) => {
    logError(`Test suite failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}