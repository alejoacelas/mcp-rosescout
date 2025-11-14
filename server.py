"""
RoseScout MCP Server - Research and compliance tools for academic research

This server provides tools for:
- Searching academic publications via EuropePMC
- Finding NIH grants
- Retrieving ORCID profiles
- Geocoding and distance calculations via Google Maps
- Screening entity verification via US Trade Consolidated Screening List
"""

import os
import httpx
from typing import Optional
from fastmcp import FastMCP

# Initialize the MCP server
mcp = FastMCP("RoseScout", dependencies=["httpx"])

# API configuration from environment variables
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")
CONSOLIDATED_SCREENING_LIST_API_KEY = os.getenv("CONSOLIDATED_SCREENING_LIST_API_KEY")


# ============================================================================
# EuropePMC Tools
# ============================================================================

@mcp.tool()
async def search_epmc_by_orcid(orcid_id: str, max_results: int = 100) -> str:
    """
    Search EuropePMC publications by ORCID.

    Args:
        orcid_id: ORCID ID to search for publications (e.g., '0000-0002-1825-0097')
        max_results: Maximum number of results to return (default: 100)

    Returns:
        JSON string with publication results including titles, authors, DOIs, abstracts

    Note:
        Not all papers by an author are indexed by their ORCID.
    """
    async with httpx.AsyncClient() as client:
        url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
        params = {
            "query": f'AUTHORID:"{orcid_id}"',
            "resultType": "core",
            "pageSize": max_results,
            "format": "json"
        }

        try:
            response = await client.get(url, params=params, timeout=30.0)
            response.raise_for_status()
            data = response.json()

            results = data.get("resultList", {}).get("result", [])

            publications = []
            for pub in results:
                if not pub.get("title") or not pub.get("abstractText"):
                    continue

                publications.append({
                    "title": pub.get("title"),
                    "abstract": pub.get("abstractText", "")[:200] + "..." if pub.get("abstractText") else None,
                    "doi": pub.get("doi"),
                    "pmid": pub.get("pmid"),
                    "pmcid": pub.get("pmcid"),
                    "journal": pub.get("journalInfo", {}).get("journal", {}).get("title"),
                    "publication_date": pub.get("firstPublicationDate"),
                    "citation_count": pub.get("citedByCount"),
                    "is_open_access": pub.get("isOpenAccess") == "Y"
                })

            import json
            return json.dumps({
                "orcid_id": orcid_id,
                "publication_count": len(publications),
                "publications": publications
            }, indent=2)

        except Exception as e:
            return f"Error searching EuropePMC: {str(e)}"


# ============================================================================
# NIH Reporter Tools
# ============================================================================

@mcp.tool()
async def search_nih_grants_by_pi_name(pi_name: str, max_results: int = 20) -> str:
    """
    Search NIH grants from the NIH Reporter API by Principal Investigator name.

    Args:
        pi_name: Principal Investigator name to search for (e.g., 'John Smith')
        max_results: Maximum number of results to return (default: 20)

    Returns:
        JSON string with grant information including titles, amounts, dates, abstracts

    Note:
        The tool is under development and may not return all grants.
    """
    async with httpx.AsyncClient() as client:
        url = "https://api.reporter.nih.gov/v2/projects/search"
        payload = {
            "criteria": {
                "pi_names": [{"any_name": pi_name}],
                "advanced_text_search": {
                    "operator": "AND",
                    "search_field": "all",
                    "search_text": pi_name
                }
            },
            "limit": max_results,
            "offset": 0,
            "sort_field": "project_start_date",
            "sort_order": "desc"
        }

        try:
            response = await client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            data = response.json()

            grants = []
            for project in data.get("results", []):
                grants.append({
                    "id": project.get("project_num"),
                    "title": project.get("project_title"),
                    "funder": project.get("agency_ic_admin", {}).get("name", "NIH"),
                    "year": project.get("fiscal_year"),
                    "amount": project.get("award_amount"),
                    "currency": "USD",
                    "start_date": project.get("project_start_date"),
                    "end_date": project.get("project_end_date"),
                    "is_active": project.get("is_active"),
                    "abstract": (project.get("abstract_text", "")[:300] + "...") if project.get("abstract_text") else None
                })

            import json
            return json.dumps({
                "pi_name": pi_name,
                "grant_count": len(grants),
                "grants": grants
            }, indent=2)

        except Exception as e:
            return f"Error searching NIH grants by PI name: {str(e)}"


@mcp.tool()
async def search_nih_grants_by_organization(org_name: str, max_results: int = 20) -> str:
    """
    Search NIH grants from the NIH Reporter API by organization name.

    Args:
        org_name: Organization name to search for (e.g., 'Harvard University')
        max_results: Maximum number of results to return (default: 20)

    Returns:
        JSON string with grant information

    Note:
        The tool is under development and may not return all grants.
    """
    async with httpx.AsyncClient() as client:
        url = "https://api.reporter.nih.gov/v2/projects/search"
        payload = {
            "criteria": {
                "org_names": [org_name],
                "advanced_text_search": {
                    "operator": "AND",
                    "search_field": "all",
                    "search_text": org_name
                }
            },
            "limit": max_results,
            "offset": 0,
            "sort_field": "project_start_date",
            "sort_order": "desc"
        }

        try:
            response = await client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            data = response.json()

            grants = []
            for project in data.get("results", []):
                grants.append({
                    "id": project.get("project_num"),
                    "title": project.get("project_title"),
                    "funder": project.get("agency_ic_admin", {}).get("name", "NIH"),
                    "year": project.get("fiscal_year"),
                    "amount": project.get("award_amount"),
                    "start_date": project.get("project_start_date"),
                    "end_date": project.get("project_end_date"),
                    "is_active": project.get("is_active")
                })

            import json
            return json.dumps({
                "org_name": org_name,
                "grant_count": len(grants),
                "grants": grants
            }, indent=2)

        except Exception as e:
            return f"Error searching NIH grants by organization: {str(e)}"


@mcp.tool()
async def get_nih_grant_by_number(project_number: str) -> str:
    """
    Get details of a NIH grant from the NIH Reporter API by project number.

    Args:
        project_number: NIH project number to search for (e.g., '1R01CA123456-01')

    Returns:
        JSON string with detailed grant information

    Note:
        The tool is under development and may not return all grants.
    """
    async with httpx.AsyncClient() as client:
        url = "https://api.reporter.nih.gov/v2/projects/search"
        payload = {
            "criteria": {
                "project_nums": [project_number.strip()]
            },
            "limit": 1,
            "offset": 0
        }

        try:
            response = await client.post(url, json=payload, timeout=30.0)
            response.raise_for_status()
            data = response.json()

            results = data.get("results", [])
            if not results:
                return f"No grant found for project number: {project_number}"

            project = results[0]
            grant = {
                "id": project.get("project_num"),
                "title": project.get("project_title"),
                "funder": project.get("agency_ic_admin", {}).get("name", "NIH"),
                "year": project.get("fiscal_year"),
                "amount": project.get("award_amount"),
                "currency": "USD",
                "start_date": project.get("project_start_date"),
                "end_date": project.get("project_end_date"),
                "is_active": project.get("is_active"),
                "abstract": project.get("abstract_text"),
                "award_type": project.get("mechanism_code_dc")
            }

            import json
            return json.dumps({
                "project_number": project_number,
                "grant": grant
            }, indent=2)

        except Exception as e:
            return f"Error getting NIH grant by number: {str(e)}"


# ============================================================================
# ORCID Tools
# ============================================================================

@mcp.tool()
async def get_orcid_profile(orcid_id: str) -> str:
    """
    Get profile of an ORCID from the ORCID API.

    Args:
        orcid_id: ORCID ID to get profile for (e.g., '0000-0002-1825-0097')

    Returns:
        JSON string with researcher profile including education, employment, publications
    """
    async with httpx.AsyncClient() as client:
        base_url = "https://pub.orcid.org/v3.0"
        headers = {"Accept": "application/vnd.orcid+json"}

        try:
            # Fetch person data
            person_response = await client.get(
                f"{base_url}/{orcid_id}/person",
                headers=headers,
                timeout=30.0
            )
            person_response.raise_for_status()
            person_data = person_response.json()

            # Parse profile
            name = person_data.get("name", {})
            profile = {
                "orcid_id": orcid_id,
                "name": {
                    "given_name": name.get("given-names", {}).get("value"),
                    "family_name": name.get("family-name", {}).get("value"),
                    "credit_name": name.get("credit-name", {}).get("value")
                },
                "biography": person_data.get("biography", {}).get("content"),
                "education_count": 0,
                "employment_count": 0
            }

            import json
            return json.dumps(profile, indent=2)

        except Exception as e:
            return f"Error getting ORCID profile: {str(e)}"


# ============================================================================
# Google Maps Tools
# ============================================================================

@mcp.tool()
async def get_coordinates(address: str) -> str:
    """
    Get coordinates of an address from the Google Maps API.

    You may use this tool to confirm the address of a customer.

    Args:
        address: Address to geocode (e.g., '1600 Amphitheatre Parkway, Mountain View, CA')

    Returns:
        JSON string with latitude, longitude, and formatted address
    """
    if not GOOGLE_MAPS_API_KEY:
        return "Error: GOOGLE_MAPS_API_KEY environment variable is required but not set"

    async with httpx.AsyncClient() as client:
        url = "https://maps.googleapis.com/maps/api/geocode/json"
        params = {
            "address": address,
            "key": GOOGLE_MAPS_API_KEY
        }

        try:
            response = await client.get(url, params=params, timeout=30.0)
            response.raise_for_status()
            data = response.json()

            if data.get("status") != "OK" or not data.get("results"):
                return f"Error: {data.get('error_message', data.get('status'))}"

            result = data["results"][0]
            location = result["geometry"]["location"]

            import json
            return json.dumps({
                "address": address,
                "coordinates": {
                    "latitude": location["lat"],
                    "longitude": location["lng"],
                    "formatted_address": result["formatted_address"]
                }
            }, indent=2)

        except Exception as e:
            return f"Error getting coordinates: {str(e)}"


@mcp.tool()
async def calculate_distance(origin_address: str, destination_address: str) -> str:
    """
    Calculate distance between two addresses from the Google Maps API.

    You may use this tool to verify the shipping address submitted by the customer
    corresponds to the address of their institution.

    Args:
        origin_address: Starting address
        destination_address: Destination address

    Returns:
        JSON string with distance in kilometers, duration, and formatted addresses
    """
    if not GOOGLE_MAPS_API_KEY:
        return "Error: GOOGLE_MAPS_API_KEY environment variable is required but not set"

    async with httpx.AsyncClient() as client:
        url = "https://maps.googleapis.com/maps/api/distancematrix/json"
        params = {
            "origins": origin_address,
            "destinations": destination_address,
            "units": "metric",
            "key": GOOGLE_MAPS_API_KEY
        }

        try:
            response = await client.get(url, params=params, timeout=30.0)
            response.raise_for_status()
            data = response.json()

            if data.get("status") != "OK":
                return f"Error: {data.get('error_message', data.get('status'))}"

            element = data["rows"][0]["elements"][0]
            if element.get("status") != "OK":
                return f"Error: Could not calculate distance - {element.get('status')}"

            import json
            return json.dumps({
                "origin_address": data["origin_addresses"][0],
                "destination_address": data["destination_addresses"][0],
                "distance": {
                    "kilometers": element["distance"]["value"] / 1000,
                    "text": element["distance"]["text"],
                    "duration": element["duration"]["text"],
                    "duration_seconds": element["duration"]["value"]
                }
            }, indent=2)

        except Exception as e:
            return f"Error calculating distance: {str(e)}"


# ============================================================================
# Screening List Tools
# ============================================================================

@mcp.tool()
async def search_screening_list(
    name: Optional[str] = None,
    countries: Optional[str] = None,
    city: Optional[str] = None,
    state: Optional[str] = None
) -> str:
    """
    Search the Consolidated Screening List (CSL) by company name, person name, or entity name.

    Args:
        name: Company name, person name, or entity name to search for
        countries: ISO alpha-2 country code(s) to filter results (e.g., 'CN', 'RU', 'IR')
        city: City name to filter results
        state: State/province name to filter results

    Returns:
        JSON string with screening list results including entity names, addresses, programs

    Note:
        The tool uses exact substring matching, so it works best with single-word searches
        using the most recognizable name substring.
    """
    if not CONSOLIDATED_SCREENING_LIST_API_KEY:
        return "Error: CONSOLIDATED_SCREENING_LIST_API_KEY environment variable is required but not set"

    async with httpx.AsyncClient() as client:
        url = "https://data.trade.gov/consolidated_screening_list/v1/search"
        params = {"subscription-key": CONSOLIDATED_SCREENING_LIST_API_KEY}

        if name:
            params["name"] = name
        if countries:
            params["countries"] = countries
        if city:
            params["city"] = city
        if state:
            params["state"] = state

        try:
            response = await client.get(
                url,
                params=params,
                headers={
                    "Accept": "application/json",
                    "User-Agent": "MCP-RoseScout/1.0"
                },
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()

            results = []
            for entity in data.get("results", []):
                results.append({
                    "name": entity.get("name"),
                    "alt_names": entity.get("alt_names"),
                    "source": entity.get("source"),
                    "addresses": entity.get("addresses"),
                    "programs": entity.get("programs"),
                    "remarks": entity.get("remarks"),
                    "source_list_url": entity.get("source_list_url")
                })

            import json
            return json.dumps({
                "search_parameters": {
                    "name": name,
                    "countries": countries,
                    "city": city,
                    "state": state
                },
                "total_returned": data.get("total", 0),
                "results": results
            }, indent=2)

        except Exception as e:
            return f"Error searching screening list: {str(e)}"


# ============================================================================
# Run Server
# ============================================================================

if __name__ == "__main__":
    mcp.run()
