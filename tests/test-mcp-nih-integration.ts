#!/usr/bin/env tsx

// Simple integration test to verify MCP tools are properly integrated
import { MyMCP } from "../src/index.js";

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

function logInfo(message: string) {
  log(`ℹ ${message}`, colors.blue);
}

async function testMCPIntegration() {
  log("=".repeat(60), colors.cyan);
  log("MCP NIH Tools Integration Test", colors.cyan);
  log("=".repeat(60), colors.cyan);
  console.log();

  try {
    // Create MCP instance
    const mcp = new MyMCP();
    await mcp.init();

    logInfo("MCP server initialized successfully");

    // Check if NIH tools are registered
    const tools = mcp.server.listTools();
    const nihToolNames = [
      "search_nih_grants_by_pi_name",
      "search_nih_grants_by_organization", 
      "get_nih_grant_by_number"
    ];

    logInfo(`Found ${tools.tools.length} total MCP tools`);

    for (const toolName of nihToolNames) {
      const tool = tools.tools.find(t => t.name === toolName);
      if (tool) {
        logSuccess(`NIH tool registered: ${toolName}`);
        logInfo(`  Description: ${tool.description || 'No description'}`);
        logInfo(`  Parameters: ${Object.keys(tool.inputSchema?.properties || {}).join(', ')}`);
      } else {
        logError(`NIH tool missing: ${toolName}`);
      }
    }

    console.log();
    logSuccess("MCP NIH tools integration test completed successfully!");
    
  } catch (error) {
    logError(`MCP integration test failed: ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  }
}

// Run the test
if (import.meta.url === `file://${process.argv[1]}`) {
  testMCPIntegration().catch((error) => {
    logError(`Test failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}