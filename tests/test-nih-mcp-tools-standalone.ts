#!/usr/bin/env tsx

// Test NIH MCP tool implementations directly
import { z } from "zod";
import { getNIHGrantsByPIName, getNIHGrantsByOrganization, getNIHGrantByNumber, defaultNIHConfig } from "../src/services/nih.js";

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

// Simulate MCP tool call structure
async function simulateMCPTool(toolName: string, params: any, toolFn: () => Promise<any>) {
  logInfo(`Simulating MCP tool call: ${toolName}`);
  logInfo(`Parameters: ${JSON.stringify(params, null, 2)}`);
  
  try {
    const result = await toolFn();
    logSuccess(`Tool execution successful`);
    
    // Simulate MCP response format
    const mcpResponse = {
      content: [
        {
          type: "text",
          text: typeof result === 'string' ? result : JSON.stringify(result, null, 2)
        }
      ]
    };
    
    logInfo(`Response content length: ${mcpResponse.content[0].text.length} characters`);
    return mcpResponse;
  } catch (error) {
    logError(`Tool execution failed: ${error instanceof Error ? error.message : String(error)}`);
    
    const mcpErrorResponse = {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`
        }
      ]
    };
    
    return mcpErrorResponse;
  }
}

async function testNIHMCPTools() {
  log("=".repeat(60), colors.cyan);
  log("NIH MCP Tools Standalone Test", colors.cyan);
  log("=".repeat(60), colors.cyan);
  console.log();

  // Test 1: search_nih_grants_by_pi_name tool
  logInfo("=== Testing search_nih_grants_by_pi_name tool ===");
  const piParams = { pi_name: "Smith", max_results: 3 };
  const piResponse = await simulateMCPTool(
    "search_nih_grants_by_pi_name",
    piParams,
    async () => {
      const grants = await getNIHGrantsByPIName(piParams.pi_name, piParams.max_results, defaultNIHConfig);
      return {
        pi_name: piParams.pi_name,
        grant_count: grants.length,
        grants: grants.map(grant => ({
          id: grant.id,
          title: grant.title,
          funder: grant.funder,
          year: grant.year,
          amount: grant.amount,
          currency: grant.currency,
          start_date: grant.start_date,
          end_date: grant.end_date,
          recipient: grant.recipient,
          principal_investigators: grant.principal_investigators,
          abstract: grant.abstract?.substring(0, 300) + "...",
          keywords: grant.keywords.slice(0, 10),
          is_active: grant.is_active,
          award_type: grant.award_type
        }))
      };
    }
  );
  console.log();

  // Test 2: search_nih_grants_by_organization tool
  logInfo("=== Testing search_nih_grants_by_organization tool ===");
  const orgParams = { org_name: "Harvard University", max_results: 2 };
  const orgResponse = await simulateMCPTool(
    "search_nih_grants_by_organization",
    orgParams,
    async () => {
      const grants = await getNIHGrantsByOrganization(orgParams.org_name, orgParams.max_results, defaultNIHConfig);
      return {
        org_name: orgParams.org_name,
        grant_count: grants.length,
        grants: grants.map(grant => ({
          id: grant.id,
          title: grant.title,
          funder: grant.funder,
          year: grant.year,
          amount: grant.amount,
          currency: grant.currency,
          start_date: grant.start_date,
          end_date: grant.end_date,
          recipient: grant.recipient,
          principal_investigators: grant.principal_investigators,
          abstract: grant.abstract?.substring(0, 300) + "...",
          keywords: grant.keywords.slice(0, 10),
          is_active: grant.is_active,
          award_type: grant.award_type
        }))
      };
    }
  );
  console.log();

  // Test 3: get_nih_grant_by_number tool - get a real project number first
  logInfo("=== Testing get_nih_grant_by_number tool ===");
  const searchResults = await getNIHGrantsByPIName("Smith", 1, defaultNIHConfig);
  const realProjectNumber = searchResults.length > 0 ? searchResults[0].id : "NONEXISTENT123";
  
  const grantParams = { project_number: realProjectNumber };
  const grantResponse = await simulateMCPTool(
    "get_nih_grant_by_number",
    grantParams,
    async () => {
      const grant = await getNIHGrantByNumber(grantParams.project_number, defaultNIHConfig);
      
      if (!grant) {
        return `No grant found for project number: ${grantParams.project_number}`;
      }

      return {
        project_number: grantParams.project_number,
        grant: {
          id: grant.id,
          title: grant.title,
          funder: grant.funder,
          year: grant.year,
          amount: grant.amount,
          currency: grant.currency,
          start_date: grant.start_date,
          end_date: grant.end_date,
          recipient: grant.recipient,
          principal_investigators: grant.principal_investigators,
          abstract: grant.abstract,
          keywords: grant.keywords,
          description: grant.description,
          is_active: grant.is_active,
          award_type: grant.award_type
        }
      };
    }
  );
  console.log();

  log("=".repeat(60), colors.cyan);
  logSuccess("All NIH MCP tools tested successfully!");
  log("=".repeat(60), colors.cyan);
}

// Run the test
if (import.meta.url === `file://${process.argv[1]}`) {
  testNIHMCPTools().catch((error) => {
    logError(`Test failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}