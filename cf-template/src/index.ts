import { McpAgent } from "agents/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// Define our MCP agent with tools
export class MyMCP extends McpAgent {
	server = new McpServer({
		name: "Authless Calculator",
		version: "1.0.0",
	});

	async init() {

				// Google Maps - Calculate distance tool
				this.server.tool(
					"calculate_distance",
					{
						origin_address: z.string().describe("Starting address"),
						destination_address: z.string().describe("Destination address"),
					},
					async ({ origin_address, destination_address }) => {
						try {
							// Debug environment variables
							console.log('🔍 Debug - GOOGLE_MAPS_API_KEY for distance calculation:', JSON.stringify(MyMCP.workerEnv?.GOOGLE_MAPS_API_KEY));
							
							const apiKey = MyMCP.workerEnv?.GOOGLE_MAPS_API_KEY;
							if (!apiKey) {
								throw new Error("GOOGLE_MAPS_API_KEY environment variable is required but not set");
							}
							
							const mapsService = new GoogleMapsService(apiKey);
							const distance = await mapsService.calculateDistance(origin_address, destination_address);
		
							return {
								content: [
									{
										type: "text",
										text: JSON.stringify({
											origin_address: distance.origin_address,
											destination_address: distance.destination_address,
											distance: {
												kilometers: distance.distance_km,
												text: distance.distance_text,
												duration: distance.duration,
												duration_seconds: distance.duration_seconds
											}
										}, null, 2)
									}
								],
							};
						} catch (error) {
							return {
								content: [
									{
										type: "text",
										text: `Error calculating distance: ${error instanceof Error ? error.message : String(error)}`,
									},
								],
							};
						}
					}
				);
		// Simple addition tool
		this.server.tool(
			"add",
			{ a: z.number(), b: z.number() },
			async ({ a, b }) => ({
				content: [{ type: "text", text: String(a + b) }],
			})
		);

		// Calculator tool with multiple operations
		this.server.tool(
			"calculate",
			{
				operation: z.enum(["add", "subtract", "multiply", "divide"]),
				a: z.number(),
				b: z.number(),
			},
			async ({ operation, a, b }) => {
				let result: number;
				switch (operation) {
					case "add":
						result = a + b;
						break;
					case "subtract":
						result = a - b;
						break;
					case "multiply":
						result = a * b;
						break;
					case "divide":
						if (b === 0)
							return {
								content: [
									{
										type: "text",
										text: "Error: Cannot divide by zero",
									},
								],
							};
						result = a / b;
						break;
				}
				return { content: [{ type: "text", text: String(result) }] };
			}
		);
	}
}

export default {
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url = new URL(request.url);

		if (url.pathname === "/sse" || url.pathname === "/sse/message") {
			return MyMCP.serveSSE("/sse").fetch(request, env, ctx);
		}

		if (url.pathname === "/mcp") {
			return MyMCP.serve("/mcp").fetch(request, env, ctx);
		}

		return new Response("Not found", { status: 404 });
	},
};
