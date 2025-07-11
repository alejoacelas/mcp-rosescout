#!/usr/bin/env tsx

/**
 * Test script for Consolidated Screening List API service
 */

import { ScreeningListService } from "../src/services/screening.js";
import { readFileSync } from "fs";

async function testScreeningService() {
  console.log("🔍 Testing Screening List Service...\n");
  
  const apiKey = process.env.CONSOLIDATED_SCREENING_LIST_API_KEY;
  if (!apiKey) {
    console.error("❌ CONSOLIDATED_SCREENING_LIST_API_KEY environment variable is required");
    console.log("Please set it in your .dev.vars file or environment");
    process.exit(1);
  }
  
  const screeningService = new ScreeningListService(apiKey);
  
  // Test 1: Search for a known entity
  console.log("Test 1: Search for 'Huawei'");
  try {
    const results = await screeningService.search({ name: "Huawei" });
    console.log("✅ Success:", JSON.stringify({
      total_returned: results.total,
      sample_results: results.results.slice(0, 2).map(entity => ({
        name: entity.name,
        source: entity.source,
        addresses: entity.addresses
      }))
    }, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  console.log("\n" + "=".repeat(50) + "\n");
  
  // Test 2: Search by country
  console.log("Test 2: Search by country 'CN' (China)");
  try {
    const results = await screeningService.search({ countries: "CN" });
    console.log("✅ Success:", JSON.stringify({
      total_returned: results.total,
      sample_results: results.results.slice(0, 3).map(entity => ({
        name: entity.name,
        source: entity.source,
        addresses: entity.addresses
      }))
    }, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  console.log("\n" + "=".repeat(50) + "\n");
  
  // Test 3: Search with no results
  console.log("Test 3: Search for non-existent entity");
  try {
    const results = await screeningService.search({ name: "NonExistentCompany12345" });
    console.log("✅ Success:", JSON.stringify({
      total_returned: results.total,
      results: results.results
    }, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  console.log("\n" + "=".repeat(50) + "\n");
  
  // Test 4: Test organizations from the restricted list file
  console.log("Test 4: Test organizations from restricted_orgs.txt");
  try {
    const restrictedOrgs = readFileSync("tests/restricted_orgs.txt", "utf-8")
      .split("\n")
      .filter(line => line.trim() && !line.startsWith("#"))
      .slice(0, 3); // Test first 3 organizations
    
    for (const org of restrictedOrgs) {
      console.log(`\n  Testing: ${org}`);
      try {
        const results = await screeningService.search({ name: org.trim() });
        console.log(`  ✅ ${org}: Found ${results.total} results`);
        if (results.results.length > 0) {
          console.log(`    Sample: ${results.results[0].name} (${results.results[0].source})`);
        }
      } catch (error) {
        console.error(`  ❌ ${org}: Error - ${error.message}`);
      }
    }
  } catch (error) {
    console.error("❌ Error reading restricted_orgs.txt:", error);
  }
  
  console.log("\n🎉 Screening service testing complete!");
}

// Run the test
testScreeningService().catch(console.error);