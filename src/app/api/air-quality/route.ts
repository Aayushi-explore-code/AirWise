import { NextRequest, NextResponse } from 'next/server';
import { getAirQualityData, sanitizeDiagnosticString } from '@/lib/cpcb-client';
import { AirQualityApiErrorResponse } from '@/types/air-quality';

export const dynamic = 'force-dynamic';

const DEFAULT_STATE = 'Rajasthan';
const SUPPORTED_CITY = 'Jaipur';

/**
 * Helper to construct standardized error responses with sanitized messages.
 * Never leaks raw upstream messages, secrets, or internal stacks.
 */
function createErrorResponse(
  code: string,
  message: string,
  status: number,
  details?: string
): NextResponse<AirQualityApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}

/**
 * GET /api/air-quality
 *
 * Query parameters:
 * - city: string (optional, defaults to "Jaipur")
 *
 * Milestone restriction: Only "Jaipur" is supported.
 * Rejects "Delhi" with specific state explanation.
 * Rejects any other unsupported cities with 400 Bad Request.
 */
export async function GET(request: NextRequest) {
  // 1. Verify server-side API key configuration
  const apiKey = process.env.DATA_GOV_IN_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return createErrorResponse(
      'MISSING_SERVER_CREDENTIALS',
      'API credentials for data.gov.in are not configured on the server.',
      500,
      'Ensure DATA_GOV_IN_API_KEY is securely configured in your server environment (.env.local).'
    );
  }

  // 2. Parse and validate city query parameter
  const { searchParams } = new URL(request.url);
  const cityParam = searchParams.get('city');

  if (cityParam !== null && cityParam.trim() !== '') {
    const normalizedCity = cityParam.trim().toLowerCase();

    // Preserve specific Delhi rejection behavior
    if (normalizedCity === 'delhi') {
      return createErrorResponse(
        'INVALID_CITY_FOR_STATE',
        'Delhi cannot be retrieved from Rajasthan CPCB records.',
        400,
        'Delhi is a separate National Capital Territory (NCT) and has its own CPCB state feed. The current data feed is filtered for the state of Rajasthan (primary demo city: Jaipur).'
      );
    }

    // Restrict this milestone to Jaipur only
    if (normalizedCity !== SUPPORTED_CITY.toLowerCase()) {
      return createErrorResponse(
        'UNSUPPORTED_CITY',
        `The city '${cityParam.trim()}' is not supported. This milestone is restricted to Jaipur only.`,
        400,
        'AirWise currently only supports Jaipur, Rajasthan for this backend milestone.'
      );
    }
  }

  // 3. Fetch, paginate, and normalize records from CPCB / data.gov.in
  try {
    const data = await getAirQualityData(DEFAULT_STATE, SUPPORTED_CITY, apiKey);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, max-age=0, must-revalidate',
        'Content-Type': 'application/json',
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '';

    // Structured server-side logging (redacted, no API key or internal secrets leaked)
    console.error(
      JSON.stringify({
        event: 'AIR_QUALITY_API_ROUTE_ERROR',
        city: sanitizeDiagnosticString(cityParam?.trim() || SUPPORTED_CITY, 50),
        errorName: error instanceof Error ? error.name : 'UnknownError',
        errorMessage: sanitizeDiagnosticString(errorMessage, 150),
      })
    );

    // Upstream timeout -> 504 with sanitized message
    if (errorMessage.includes('timed out')) {
      return createErrorResponse(
        'UPSTREAM_TIMEOUT',
        'Upstream service (data.gov.in) timed out while fetching air quality records.',
        504,
        'The external CPCB API did not respond in time. Please retry shortly.'
      );
    }

    // Upstream service failure -> 502 with sanitized message (no raw upstream error payload)
    if (
      errorMessage.includes('Upstream') ||
      errorMessage.includes('data.gov.in') ||
      errorMessage.includes('Authentication failure')
    ) {
      return createErrorResponse(
        'BAD_GATEWAY',
        'Failed to retrieve air quality records from upstream provider (data.gov.in).',
        502,
        'The upstream data service encountered an issue. Please try again later.'
      );
    }

    // Generic internal error -> 500
    return createErrorResponse(
      'INTERNAL_SERVER_ERROR',
      'An unexpected server error occurred while processing air quality records.',
      500
    );
  }
}
