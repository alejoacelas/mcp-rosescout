import { McpAgent } from "agents/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getEpmcPublicationsByOrcid, EpmcConfig, defaultEpmcConfig } from "./services/epmc";
import { getNIHGrantsByPIName, getNIHGrantsByOrganization, getNIHGrantByNumber, NIHConfig, defaultNIHConfig } from "./services/nih";
import { getOrcidProfile, OrcidConfig, defaultOrcidConfig } from "./services/orcid";
import { GoogleMapsService } from "./services/maps";
import { ScreeningListService } from "./services/screening";
import { z } from "zod";

// Define our MCP agent with tools
export class MyMCP extends McpAgent<Env> {
	server = new McpServer({
		name: "Authless Calculator",
		version: "1.0.0",
	});

	async init() {
		// EuropePMC search by ORCID tool
		this.server.tool(
			"search_epmc_by_orcid",
			`Search EuropePMC publications by ORCID.
			
			Notes:
			* Not all papers by an author are indexed by their ORCID.
			`,
			{
				orcid_id: z.string().describe("ORCID ID to search for publications (e.g., 0000-0002-1825-0097)"),
				max_results: z.number().optional().default(100).describe("Maximum number of results to return (default: 100)"),
			},
			async ({ orcid_id, max_results }) => {
				try {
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
			`Get details of a publication obtained from the search_epmc_by_orcid tool.`,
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

		// NIH Reporter search by PI name tool
		this.server.tool(
			"search_nih_grants_by_pi_name",
			`Search NIH grants from the NIH Reporter API by Principal Investigator name.

			Notes:
			* The tool is under development. It may not return all grants.
			`,
			{
				pi_name: z.string().describe("Principal Investigator name to search for (e.g., 'John Smith')"),
				max_results: z.number().optional().default(20).describe("Maximum number of results to return (default: 20)"),
			},
			async ({ pi_name, max_results }) => {
				try {
					const config: NIHConfig = defaultNIHConfig;
					
					const grants = await getNIHGrantsByPIName(
						pi_name,
						max_results || 20,
						config
					);

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									pi_name,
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
										abstract: grant.abstract?.substring(0, 300) + "...", // Truncate for display
										keywords: grant.keywords.slice(0, 10), // First 10 keywords
										is_active: grant.is_active,
										award_type: grant.award_type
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
								text: `Error searching NIH grants by PI name: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// NIH Reporter search by organization tool
		this.server.tool(
			"search_nih_grants_by_organization",
			`Search NIH grants from the NIH Reporter API by organization name.
			
			Notes:
			* The tool is under development. It may not return all grants.
			`,
			{
				org_name: z.string().describe("Organization name to search for (e.g., 'Harvard University')"),
				max_results: z.number().optional().default(20).describe("Maximum number of results to return (default: 20)"),
			},
			async ({ org_name, max_results }) => {
				try {
					const config: NIHConfig = defaultNIHConfig;
					
					const grants = await getNIHGrantsByOrganization(
						org_name,
						max_results || 20,
						config
					);

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									org_name,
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
										abstract: grant.abstract?.substring(0, 300) + "...", // Truncate for display
										keywords: grant.keywords.slice(0, 10), // First 10 keywords
										is_active: grant.is_active,
										award_type: grant.award_type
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
								text: `Error searching NIH grants by organization: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// NIH Reporter get grant by number tool
		this.server.tool(
			"get_nih_grant_by_number",
			`Get details of a NIH grant from the NIH Reporter API by project number.
			
			Notes:
			* The tool is under development. It may not return all grants.
			`,
			{
				project_number: z.string().describe("NIH project number to search for (e.g., '1R01CA123456-01')"),
			},
			async ({ project_number }) => {
				try {
					const config: NIHConfig = defaultNIHConfig;
					
					const grant = await getNIHGrantByNumber(
						project_number,
						config
					);

					if (!grant) {
						return {
							content: [
								{
									type: "text",
									text: `No grant found for project number: ${project_number}`,
								},
							],
						};
					}

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									project_number,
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
								}, null, 2)
							}
						],
					};
				} catch (error) {
					return {
						content: [
							{
								type: "text",
								text: `Error getting NIH grant by number: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// ORCID profile tool
		this.server.tool(
			"get_orcid_profile",
			`Get profile of an ORCID from the ORCID API.`,
			{
				orcid_id: z.string().describe("ORCID ID to get profile for (e.g., '0000-0002-1825-0097')"),
			},
			async ({ orcid_id }) => {
				try {
					const config: OrcidConfig = defaultOrcidConfig;
					
					const profile = await getOrcidProfile(orcid_id, config);

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									orcid_id,
									profile: {
										researcher_id: profile.researcherId,
										description: profile.description,
										external_references: profile.externalReferences,
										educations: profile.educations.map(edu => ({
											organization: edu.organization.name,
											department: edu.departmentName,
											role: edu.roleTitle,
											start_date: edu.startDate,
											end_date: edu.endDate,
											location: edu.organization.address ? {
												city: edu.organization.address.city,
												region: edu.organization.address.region,
												country: edu.organization.address.country
											} : undefined
										})),
										employments: profile.employments.map(emp => ({
											organization: emp.organization.name,
											department: emp.departmentName,
											role: emp.roleTitle,
											start_date: emp.startDate,
											end_date: emp.endDate,
											location: emp.organization.address ? {
												city: emp.organization.address.city,
												region: emp.organization.address.region,
												country: emp.organization.address.country
											} : undefined
										})),
										publications: profile.publications.map(pub => ({
											title: pub.title,
											journal: pub.journalName,
											publication_date: pub.publicationDate,
											doi: pub.doi,
											source: pub.source
										})),
										publication_count: profile.publications.length,
										education_count: profile.educations.length,
										employment_count: profile.employments.length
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
								text: `Error getting ORCID profile: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// Google Maps - Get coordinates tool
		this.server.tool(
			"get_coordinates",
			`Get coordinates of an address from the Google Maps API.
			
			You may use this tool to confirm the address of a customer.
			`,
			{
				address: z.string().describe("Address to geocode (e.g., '1600 Amphitheatre Parkway, Mountain View, CA')"),
			},
			async ({ address }) => {
				try {
					const env = this.env as Env;
					console.log('🔍 Debug - GOOGLE_MAPS_API_KEY for coordinates:', JSON.stringify(env.GOOGLE_MAPS_API_KEY));
					
					const apiKey = env.GOOGLE_MAPS_API_KEY;
					if (!apiKey) {
						throw new Error("GOOGLE_MAPS_API_KEY environment variable is required but not set");
					}
					
					const mapsService = new GoogleMapsService(apiKey);
					const coordinates = await mapsService.getCoordinates(address);

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									address,
									coordinates: {
										latitude: coordinates.latitude,
										longitude: coordinates.longitude,
										formatted_address: coordinates.formatted_address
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
								text: `Error getting coordinates: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
			}
		);

		// Google Maps - Calculate distance tool
		this.server.tool(
			"calculate_distance",
			`Calculate distance between two addresses from the Google Maps API.
			
			You may use this tool to verify the shipping address submitted by the customer corresponds to the address of their institution.
			`,
			{
				origin_address: z.string().describe("Starting address"),
				destination_address: z.string().describe("Destination address"),
			},
			async ({ origin_address, destination_address }) => {
				try {
					const env = this.env as Env;
					console.log('🔍 Debug - GOOGLE_MAPS_API_KEY for distance calculation:', JSON.stringify(env.GOOGLE_MAPS_API_KEY));
					
					const apiKey = env.GOOGLE_MAPS_API_KEY;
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

		// Screening List - Search tool
		this.server.tool(
			"search_screening_list",
			`Search the Consolidated Screening List (CSL) by company name, person name, or entity name.
			
			Notes:
			* The tool uses exact substring matching, so it works best with single-word searches using the most recognizable name substring.
			`,
			{
				name: z.string().optional().describe("Company name, person name, or entity name to search for"),
				countries: z.string().optional().describe("ISO alpha-2 country code(s) to filter results (e.g., 'CN', 'RU', 'IR')"),
				city: z.string().optional().describe("City name to filter results"),
				state: z.string().optional().describe("State/province name to filter results"),
			},
			async ({ name, countries, city, state }) => {
				try {
					const env = this.env as Env;
					console.log('🔍 Debug - CONSOLIDATED_SCREENING_LIST_API_KEY for screening:', JSON.stringify(env.CONSOLIDATED_SCREENING_LIST_API_KEY));
					
					const apiKey = env.CONSOLIDATED_SCREENING_LIST_API_KEY;
					if (!apiKey) {
						throw new Error("CONSOLIDATED_SCREENING_LIST_API_KEY environment variable is required but not set");
					}
					
					const screeningService = new ScreeningListService(apiKey);
					const results = await screeningService.search({
						name,
						countries,
						city,
						state
					});

					return {
						content: [
							{
								type: "text",
								text: JSON.stringify({
									search_parameters: {
										name,
										countries,
										city,
										state
									},
									total_returned: results.total,
									results: results.results.map(entity => ({
										name: entity.name,
										alt_names: entity.alt_names,
										source: entity.source,
										addresses: entity.addresses,
										programs: entity.programs,
										remarks: entity.remarks,
										source_list_url: entity.source_list_url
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
								text: `Error searching screening list: ${error instanceof Error ? error.message : String(error)}`,
							},
						],
					};
				}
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
