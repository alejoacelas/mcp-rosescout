#!/usr/bin/env tsx

/**
 * Test script for Google Maps API service
 */

import { GoogleMapsService } from "../src/services/maps.js";

async function testMapsService() {
  console.log("🗺️  Testing Google Maps Service...\n");
  
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.error("❌ GOOGLE_MAPS_API_KEY environment variable is required");
    console.log("Please set it in your .dev.vars file or environment");
    process.exit(1);
  }
  
  const mapsService = new GoogleMapsService(apiKey);
  
  // Test 1: Get coordinates for a well-known address
  console.log("Test 1: Get coordinates for Google headquarters");
  try {
    const coordinates = await mapsService.getCoordinates("1600 Amphitheatre Parkway, Mountain View, CA");
    console.log("✅ Success:", JSON.stringify(coordinates, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  console.log("\n" + "=".repeat(50) + "\n");
  
  // Test 2: Get coordinates for a university
  console.log("Test 2: Get coordinates for Stanford University");
  try {
    const coordinates = await mapsService.getCoordinates("Stanford University, Stanford, CA");
    console.log("✅ Success:", JSON.stringify(coordinates, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  console.log("\n" + "=".repeat(50) + "\n");
  
  // Test 3: Calculate distance between two addresses
  console.log("Test 3: Calculate distance between Google and Stanford");
  try {
    const distance = await mapsService.calculateDistance(
      "1600 Amphitheatre Parkway, Mountain View, CA",
      "Stanford University, Stanford, CA"
    );
    console.log("✅ Success:", JSON.stringify(distance, null, 2));
  } catch (error) {
    console.error("❌ Error:", error);
  }
  
  console.log("\n" + "=".repeat(50) + "\n");
  
  // Test 4: Test with invalid address
  console.log("Test 4: Test with invalid address");
  try {
    const coordinates = await mapsService.getCoordinates("This is not a real address 123456789");
    console.log("✅ Success:", JSON.stringify(coordinates, null, 2));
  } catch (error) {
    console.error("❌ Expected error:", error.message);
  }
  
  console.log("\n🎉 Maps service testing complete!");
}

// Run the test
testMapsService().catch(console.error);