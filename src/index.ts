import { McpAgent } from "agents/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getEpmcPublicationsByOrcid, EpmcConfig, defaultEpmcConfig } from "./services/epmc.js";
import { getNIHGrantsByPIName, getNIHGrantsByOrganization, getNIHGrantByNumber, NIHConfig, defaultNIHConfig } from "./services/nih.js";

// Define our MCP agent with tools
export class MyMCP extends McpAgent {
	server = new McpServer({
		name: "MCP RoseScout - Background Check Tools",
		version: "1.0.0",
	});

	async init() {
		// EuropePMC search by ORCID tool
		this.server.tool(
			"search_epmc_by_orcid",
			{
				orcid_id: z.string().describe("ORCID ID to search for publications (e.g., 0000-0002-1825-0097)"),
				max_results: z.number().optional().default(20).describe("Maximum number of results to return (default: 20)"),
			},
			async ({ orcid_id, max_results }) => {
				try {
					// Use default config (environment variables would be handled by Cloudflare Workers)
					const config: EpmcConfig = defaultEpmcConfig;

					const publications = await getEpmcPublicationsByOrcid(
						orcid_id,
						max_results || 20,
						config
					);

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									orcid_id,
									publication_count: publications.length,
									publications: publications.map(pub => ({
										title: pub.title,
										abstract: pub.abstract?.substring(0, 200) + "...", // Truncate for display
										doi: pub.doi,
										pmid: pub.pmid,
										pmcid: pub.pmcid,
										journal: pub.journalName,
										publication_date: pub.publicationDate,
										authors: pub.authors.map(author => ({
											name: author.fullName,
											orcid: author.orcid,
											affiliations: author.affiliations
										})),
										citation_count: pub.citationCount,
										is_open_access: pub.isOpenAccess,
										keywords: pub.keywords,
										subjects: pub.subjects.slice(0, 5), // First 5 subjects
										grants: pub.grants,
										full_text_url: pub.fullTextUrl
									}))
								}, null, 2)
							}
						],
					};
				} catch (error) {
					return {
						content: [
							{
								type: "text",
								text: `Error searching EuropePMC: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// Get publication details tool
		this.server.tool(
			"get_publication_details",
			{
				orcid_id: z.string().describe("ORCID ID to search for publications"),
				publication_index: z.number().describe("Index of the publication to get details for (0-based)"),
			},
			async ({ orcid_id, publication_index }) => {
				try {
					const config: EpmcConfig = defaultEpmcConfig;

					const publications = await getEpmcPublicationsByOrcid(orcid_id, 100, config);
					
					if (publication_index >= publications.length || publication_index < 0) {
						return {
							content: [
								{
									type: "text",
									text: `Publication index ${publication_index} out of range. Found ${publications.length} publications.`,
								},
							],
						};
					}

					const publication = publications[publication_index];

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									title: publication.title,
									abstract: publication.abstract,
									doi: publication.doi,
									pmid: publication.pmid,
									pmcid: publication.pmcid,
									journal: publication.journalName,
									journal_issn: publication.journalIssn,
									publication_date: publication.publicationDate,
									authors: publication.authors,
									citation_count: publication.citationCount,
									is_open_access: publication.isOpenAccess,
									keywords: publication.keywords,
									subjects: publication.subjects,
									grants: publication.grants,
									full_text_url: publication.fullTextUrl,
									source: publication.source
								}, null, 2)
							}
						],
					};
				} catch (error) {
					return {
						content: [
							{
								type: "text",
								text: `Error getting publication details: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// Simple addition tool (kept for backward compatibility)
		this.server.tool(
			"add",
			{ a: z.number(), b: z.number() },
			async ({ a, b }) => ({
				content: [{ type: "text", text: String(a + b) }],
			})
		);
	}
}

// CORS headers for cross-origin requests
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type, Authorization',
	'Access-Control-Max-Age': '86400',
};

export default {
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url = new URL(request.url);

		// Handle CORS preflight requests
		if (request.method === 'OPTIONS') {
			return new Response(null, { 
				status: 200,
				headers: corsHeaders
			});
		}

		if (url.pathname === "/sse" || url.pathname === "/sse/message") {
			const response = MyMCP.serveSSE("/sse").fetch(request, env, ctx);
			// Add CORS headers to the response
			return response.then(res => {
				const newHeaders = new Headers(res.headers);
				Object.entries(corsHeaders).forEach(([key, value]) => {
					newHeaders.set(key, value);
				});
				return new Response(res.body, {
					status: res.status,
					statusText: res.statusText,
					headers: newHeaders
				});
			});
		}

		if (url.pathname === "/mcp") {
			const response = MyMCP.serve("/mcp").fetch(request, env, ctx);
			// Add CORS headers to the response
			return response.then(res => {
				const newHeaders = new Headers(res.headers);
				Object.entries(corsHeaders).forEach(([key, value]) => {
					newHeaders.set(key, value);
				});
				return new Response(res.body, {
					status: res.status,
					statusText: res.statusText,
					headers: newHeaders
				});
			});
		}

		return new Response("Not found", { 
			status: 404,
			headers: corsHeaders
		});
	},
};
