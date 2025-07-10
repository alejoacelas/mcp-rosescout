#!/usr/bin/env tsx

/**
 * Debug script for Consolidated Screening List API service
 */

import { ScreeningListService } from "../src/services/screening.js";

async function debugScreeningService() {
  console.log("🔍 Debugging Screening List Service...\n");
  
  const apiKey = process.env.CONSOLIDATED_SCREENING_LIST_API_KEY || "611be0afb6114604b6211da521dd6d5f";
  const screeningService = new ScreeningListService(apiKey);
  
  // Test with a simple search to see the full response structure
  console.log("Debug: Full response structure for 'Huawei' search");
  try {
    const results = await screeningService.search({ name: "Huawei" });
    console.log("Raw response:", JSON.stringify(results, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

// Run the debug
debugScreeningService().catch(console.error);