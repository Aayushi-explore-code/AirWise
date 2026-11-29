import {
  RawCpcbRecord,
  RawCpcbApiResponse,
  AirQualityRecord,
  DataFreshnessInfo,
  FreshnessClassification,
  PaginationInfo,
  AirQualityApiResponse,
} from '@/types/air-quality';

export const CPCB_BASE_URL = 'https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
export const CPCB_RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
export const CPCB_SOURCE_NAME = 'Central Pollution Control Board (CPCB)';
export const CPCB_PROVIDER = 'data.gov.in';

/**
 * Page size for paginating through the data.gov.in API.
 * The API rejects unreasonably large limits, so 100 is chosen as a safe and efficient batch size.
 */
export const DEFAULT_PAGE_SIZE = 100;

/**
 * Maximum pages to fetch per request cycle to prevent runaway loops.
 */
export const MAX_PAGES_LIMIT = 10;

/**
 * Staleness threshold in hours. If an observation timestamp is older than this,
 * it is marked as stale rather than live/current.
 */
export const STALENESS_THRESHOLD_HOURS = 4;

/**
 * Sanitizes untrusted diagnostic strings before emitting to server logs.
 * - Redacts long hex/alphanumeric tokens (32+ chars).
 * - Redacts api-key=..., api_key=..., key=..., token=..., and authorization patterns.
 * - Removes control characters.
 * - Truncates only after redactions have been applied.
 */
export function sanitizeDiagnosticString(input: unknown, maxLength: number = 200): string {
  if (typeof input !== 'string') {
    return '';
  }

  let sanitized = input
    // 1. Remove control characters & normalize whitespace
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, ' ')
    // 2. Redact key/token query parameters and JSON fields with word boundary
    // Ensures key= matches standalone but not words like monkey=value
    .replace(/\b(api[_-]?key|key|token|access[_-]?token|auth|authorization)(["']?\s*[:=]\s*["']?)(Bearer\s+|Basic\s+)?[^"'\s&,;]+/gi, '$1$2[REDACTED]')
    // 3. Redact standalone Bearer / Basic tokens
    .replace(/\b(Bearer|Basic)\s+[^\s,;]+/gi, '$1 [REDACTED]')
    // 4. Redact 32+ contiguous alphanumeric characters (API keys, hashes, tokens)
    .replace(/\b[0-9a-zA-Z]{32,}\b/g, '[REDACTED_TOKEN]')
    .trim();

  // Truncate only after redactions
  if (sanitized.length > maxLength) {
    sanitized = sanitized.slice(0, maxLength).trimEnd() + '...';
  }

  return sanitized;
}

export interface SafeNetworkErrorMetadata {
  errorName: string;
  errorMessage: string;
  causeName?: string;
  causeMessage?: string;
  code?: string;
  syscall?: string;
  hostname?: string;
  nestedCauses?: Array<{ name: string; message: string; code?: string }>;
}

/**
 * Safely accesses an object property without throwing if property accessors/getters fail.
 */
function safeGetProperty(target: unknown, prop: string): unknown {
  if (target === null || (typeof target !== 'object' && typeof target !== 'function')) {
    return undefined;
  }
  try {
    return (target as Record<string, unknown>)[prop];
  } catch {
    return undefined;
  }
}

/**
 * Extracts safe diagnostic metadata from fetch network exceptions, inspecting
 * Node/Undici error.cause without leaking request URLs, credentials, or full objects.
 * Defensive against throwing property getters or proxy inspection failures.
 */
export function extractSafeNetworkErrorDetails(err: unknown, maxDepth: number = 3): SafeNetworkErrorMetadata {
  try {
    const boundedDepth = Math.max(1, Math.min(typeof maxDepth === 'number' && Number.isFinite(maxDepth) ? maxDepth : 3, 10));

    const rawName = safeGetProperty(err, 'name');
    const errorName = typeof rawName === 'string'
      ? sanitizeDiagnosticString(rawName, 50)
      : 'UnknownError';

    let rawErrMsg: string;
    const propMsg = safeGetProperty(err, 'message');
    if (typeof propMsg === 'string') {
      rawErrMsg = propMsg;
    } else {
      try {
        rawErrMsg = String(err);
      } catch {
        rawErrMsg = 'UnreadableError';
      }
    }
    const errorMessage = sanitizeDiagnosticString(rawErrMsg, 120);

    const meta: SafeNetworkErrorMetadata = {
      errorName,
      errorMessage,
    };

    // Inspect cause chain safely
    let current: unknown = safeGetProperty(err, 'cause');
    let depth = 0;
    const nested: Array<{ name: string; message: string; code?: string }> = [];

    while (
      current !== null &&
      (typeof current === 'object' || typeof current === 'function') &&
      depth < boundedDepth
    ) {
      const rawCName = safeGetProperty(current, 'name');
      const cName = typeof rawCName === 'string' ? sanitizeDiagnosticString(rawCName, 50) : 'Error';

      let rawCMsg = '';
      const propCMsg = safeGetProperty(current, 'message');
      if (typeof propCMsg === 'string') {
        rawCMsg = propCMsg;
      } else {
        try {
          rawCMsg = String(current);
        } catch {
          rawCMsg = '';
        }
      }
      const cMsg = sanitizeDiagnosticString(rawCMsg, 120);

      const rawCCode = safeGetProperty(current, 'code');
      const cCode = typeof rawCCode === 'string' ? sanitizeDiagnosticString(rawCCode, 30) : undefined;

      const rawCSyscall = safeGetProperty(current, 'syscall');
      const cSyscall = typeof rawCSyscall === 'string' ? sanitizeDiagnosticString(rawCSyscall, 30) : undefined;

      const rawCHostname = safeGetProperty(current, 'hostname');
      const cHostname = typeof rawCHostname === 'string' ? sanitizeDiagnosticString(rawCHostname, 50) : undefined;

      if (depth === 0) {
        meta.causeName = cName;
        meta.causeMessage = cMsg;
        if (cCode) meta.code = cCode;
        if (cSyscall) meta.syscall = cSyscall;
        if (cHostname) meta.hostname = cHostname;
      } else {
        nested.push({
          name: cName,
          message: cMsg,
          ...(cCode ? { code: cCode } : {}),
        });
      }

      current = safeGetProperty(current, 'cause');
      depth++;
    }

    if (nested.length > 0) {
      meta.nestedCauses = nested;
    }

    return meta;
  } catch {
    return {
      errorName: 'DiagnosticExtractionError',
      errorMessage: 'Failed to extract error details safely',
    };
  }
}

/**
 * Safely parse numeric readings from CPCB strings.
 * Handles 'NA', 'N/A', empty strings, whitespace, null, undefined, or NaN without throwing.
 */
export function parseNumericValue(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (
      !trimmed ||
      trimmed.toUpperCase() === 'NA' ||
      trimmed.toUpperCase() === 'N/A' ||
      trimmed.toUpperCase() === 'NULL' ||
      trimmed.toUpperCase() === 'NONE'
    ) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export interface ParsedTimestamp {
  raw: string;
  iso: string | null;
  isStale: boolean;
  ageHours: number | null;
}

/**
 * Parse CPCB timestamp format: "DD-MM-YYYY HH:mm:ss" in Indian Standard Time (IST, UTC+05:30).
 * Clearly evaluates whether the timestamp is stale based on the retrieval reference time.
 */
export function parseCpcbTimestamp(
  rawTimestamp: unknown,
  referenceTimeMs: number = Date.now()
): ParsedTimestamp {
  if (typeof rawTimestamp !== 'string' || !rawTimestamp.trim()) {
    return {
      raw: typeof rawTimestamp === 'string' ? rawTimestamp : '',
      iso: null,
      isStale: true,
      ageHours: null,
    };
  }

  const trimmed = rawTimestamp.trim();
  // CPCB timestamp pattern: DD-MM-YYYY HH:mm:ss or DD/MM/YYYY HH:mm:ss
  const match = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);

  if (!match) {
    // Fallback parser attempt
    const fallbackDate = new Date(trimmed);
    if (!isNaN(fallbackDate.getTime())) {
      const ageHours = (referenceTimeMs - fallbackDate.getTime()) / (1000 * 60 * 60);
      return {
        raw: trimmed,
        iso: fallbackDate.toISOString(),
        isStale: ageHours > STALENESS_THRESHOLD_HOURS || ageHours < -1,
        ageHours: Math.round(ageHours * 10) / 10,
      };
    }
    return {
      raw: trimmed,
      iso: null,
      isStale: true,
      ageHours: null,
    };
  }

  const [, day, month, year, hour, minute, second] = match;
  // CPCB monitoring stations report in Indian Standard Time (UTC+05:30)
  const isoFormattedStr = `${year}-${month}-${day}T${hour}:${minute}:${second}+05:30`;
  const dateObj = new Date(isoFormattedStr);

  if (isNaN(dateObj.getTime())) {
    return {
      raw: trimmed,
      iso: null,
      isStale: true,
      ageHours: null,
    };
  }

  const ageMs = referenceTimeMs - dateObj.getTime();
  const ageHours = Math.round((ageMs / (1000 * 60 * 60)) * 10) / 10;
  // Marked stale if older than threshold or invalid clock skew
  const isStale = ageHours > STALENESS_THRESHOLD_HOURS || ageHours < -1;

  return {
    raw: trimmed,
    iso: dateObj.toISOString(),
    isStale,
    ageHours,
  };
}

/**
 * Normalizes a single raw CPCB record into a typed, verified AirQualityRecord.
 * Preserves the individual record's is_stale status and timestamps.
 */
export function normalizeCpcbRecord(
  raw: RawCpcbRecord,
  retrievalTimestamp: string,
  referenceTimeMs: number
): AirQualityRecord {
  const parsedTime = parseCpcbTimestamp(raw.last_update, referenceTimeMs);

  return {
    city: typeof raw.city === 'string' ? raw.city.trim() : '',
    station: typeof raw.station === 'string' ? raw.station.trim() : '',
    pollutant_id: typeof raw.pollutant_id === 'string' ? raw.pollutant_id.trim() : '',
    min_value: parseNumericValue(raw.min_value),
    max_value: parseNumericValue(raw.max_value),
    avg_value: parseNumericValue(raw.avg_value),
    last_update: parsedTime.raw,
    last_update_iso: parsedTime.iso,
    is_stale: parsedTime.isStale,
    latitude: parseNumericValue(raw.latitude),
    longitude: parseNumericValue(raw.longitude),
    source_name: CPCB_SOURCE_NAME,
    source_resource_id: CPCB_RESOURCE_ID,
    retrieval_timestamp: retrievalTimestamp,
  };
}

export interface FetchCpcbOptions {
  state: string;
  apiKey: string;
  pageSize?: number;
  maxPages?: number;
  timeoutMs?: number;
}

export interface FetchCpcbResult {
  records: RawCpcbRecord[];
  isComplete: boolean;
  totalAvailable: number;
  totalFetched: number;
  pagesFetched: number;
}

/**
 * Fetches all records for a given state from the CPCB data.gov.in API with safe pagination.
 *
 * Upstream response validation:
 * - Requires status === "ok" AND Array.isArray(records). Fails with OR condition if either is not satisfied.
 *
 * Pagination completeness:
 * - Detects if MAX_PAGES_LIMIT is reached while additional records remain in upstream feed.
 * - Explicitly tracks and returns completion status.
 */
export async function fetchCpcbRecordsByState(options: FetchCpcbOptions): Promise<FetchCpcbResult> {
  const {
    state,
    apiKey,
    pageSize = DEFAULT_PAGE_SIZE,
    maxPages = MAX_PAGES_LIMIT,
    timeoutMs = 15000,
  } = options;

  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('CPCB API key is not configured on the server.');
  }

  const allRecords: RawCpcbRecord[] = [];
  let offset = 0;
  let totalRecords = Infinity;
  let pagesFetched = 0;

  while (offset < totalRecords && pagesFetched < maxPages) {
    // Construct safe URL with URLSearchParams
    const url = new URL(CPCB_BASE_URL);
    url.searchParams.set('api-key', apiKey);
    url.searchParams.set('format', 'json');
    url.searchParams.set('filters[state]', state);
    url.searchParams.set('limit', pageSize.toString());
    url.searchParams.set('offset', offset.toString());

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'AirWise-Backend/0.1.0',
        },
        signal: AbortSignal.timeout(timeoutMs),
        cache: 'no-store',
      });
    } catch (fetchErr: unknown) {
      const errName = safeGetProperty(fetchErr, 'name');
      const isTimeout =
        fetchErr instanceof Error &&
        (errName === 'TimeoutError' || errName === 'AbortError');
      if (isTimeout) {
        const errorDetails = extractSafeNetworkErrorDetails(fetchErr);
        console.error(
          JSON.stringify({
            event: 'CPCB_UPSTREAM_NETWORK_ERROR',
            category: 'TIMEOUT',
            message: `Upstream request timed out after ${timeoutMs}ms.`,
            offset,
            ...errorDetails,
          })
        );
        throw new Error(`Upstream request to data.gov.in timed out after ${timeoutMs}ms.`);
      }

      const errorDetails = extractSafeNetworkErrorDetails(fetchErr);
      console.error(
        JSON.stringify({
          event: 'CPCB_UPSTREAM_NETWORK_ERROR',
          category: 'CONNECTION_FAILURE',
          message: 'Failed to connect to data.gov.in upstream service.',
          offset,
          ...errorDetails,
        })
      );
      throw new Error('Failed to connect to data.gov.in upstream service.');
    }

    if (!response.ok) {
      const rawContentType = response.headers.get('content-type') || 'unknown';
      const contentType = sanitizeDiagnosticString(rawContentType, 50);
      const statusText = sanitizeDiagnosticString(response.statusText, 50);
      let excerpt = '';
      try {
        const text = await response.text();
        excerpt = sanitizeDiagnosticString(text, 150);
      } catch {
        excerpt = 'Could not read response body';
      }

      console.error(
        JSON.stringify({
          event: 'CPCB_UPSTREAM_HTTP_ERROR',
          category: response.status === 401 || response.status === 403 ? 'AUTHENTICATION_ERROR' : 'HTTP_ERROR',
          status: response.status,
          statusText,
          contentType,
          offset,
          bodyExcerpt: excerpt,
        })
      );

      if (response.status === 401 || response.status === 403) {
        throw new Error('Authentication failure communicating with data.gov.in. Please verify API key.');
      }
      throw new Error(`Upstream data.gov.in responded with HTTP status ${response.status}.`);
    }

    let payload: RawCpcbApiResponse;
    try {
      payload = (await response.json()) as RawCpcbApiResponse;
    } catch (jsonErr: unknown) {
      const jsonErrMsg = jsonErr instanceof Error ? jsonErr.message : String(jsonErr);
      const rawContentType = response.headers.get('content-type') || 'unknown';
      console.error(
        JSON.stringify({
          event: 'CPCB_UPSTREAM_PARSE_ERROR',
          category: 'INVALID_JSON',
          status: response.status,
          contentType: sanitizeDiagnosticString(rawContentType, 50),
          message: 'Upstream returned non-JSON response body',
          details: sanitizeDiagnosticString(jsonErrMsg, 100),
          offset,
        })
      );
      throw new Error('Upstream data.gov.in returned invalid JSON response.');
    }

    // Upstream response validation: must have status "ok" AND a valid records array
    if (payload.status !== 'ok' || !Array.isArray(payload.records)) {
      const apiMessage = typeof payload.message === 'string' ? payload.message : 'Invalid response structure from upstream';
      console.error(
        JSON.stringify({
          event: 'CPCB_UPSTREAM_APPLICATION_ERROR',
          category: 'API_ERROR_PAYLOAD',
          status: response.status,
          apiStatus: sanitizeDiagnosticString(payload.status, 30),
          apiMessage: sanitizeDiagnosticString(apiMessage, 150),
          offset,
        })
      );
      throw new Error(`Upstream data.gov.in returned error: ${apiMessage}`);
    }

    const records = payload.records;
    allRecords.push(...records);
    pagesFetched++;

    // Calculate total from API response
    if (typeof payload.total === 'number') {
      totalRecords = payload.total;
    } else if (typeof payload.total === 'string') {
      const parsed = parseInt(payload.total, 10);
      totalRecords = isNaN(parsed) ? allRecords.length : parsed;
    } else {
      totalRecords = allRecords.length;
    }

    offset += records.length;

    // Break when page has fewer records than requested or 0 records
    if (records.length === 0 || records.length < pageSize) {
      break;
    }
  }

  const isComplete = offset >= totalRecords || allRecords.length >= totalRecords;
  const reportedTotal = Number.isFinite(totalRecords) ? totalRecords : allRecords.length;

  return {
    records: allRecords,
    isComplete,
    totalAvailable: reportedTotal,
    totalFetched: allRecords.length,
    pagesFetched,
  };
}

/**
 * Retrieves, normalizes, and filters air quality data for a specific city within Rajasthan.
 */
export async function getAirQualityData(
  state: string,
  targetCity: string,
  apiKey: string
): Promise<AirQualityApiResponse> {
  const retrievalDate = new Date();
  const retrievalTimestamp = retrievalDate.toISOString();
  const referenceTimeMs = retrievalDate.getTime();

  // 1. Fetch raw records for state (Rajasthan) with completeness detection
  const fetchResult = await fetchCpcbRecordsByState({
    state,
    apiKey,
  });

  // 2. Filter records by target city (case-insensitive) on the server
  const normalizedTargetCity = targetCity.trim().toLowerCase();
  const cityRecords = fetchResult.records.filter((record) => {
    if (!record.city || typeof record.city !== 'string') return false;
    return record.city.trim().toLowerCase() === normalizedTargetCity;
  });

  // 3. Normalize filtered records while preserving individual is_stale flags
  const normalizedRecords: AirQualityRecord[] = cityRecords.map((record) =>
    normalizeCpcbRecord(record, retrievalTimestamp, referenceTimeMs)
  );

  // 4. Compute freshness metadata distinguishing:
  //    - all observations recent
  //    - some observations recent (mixed)
  //    - all observations stale
  let latestUpdateIso: string | null = null;
  let latestUpdateRaw: string | null = null;
  let recentCount = 0;
  let staleCount = 0;

  for (const rec of normalizedRecords) {
    if (rec.last_update && !latestUpdateRaw) {
      latestUpdateRaw = rec.last_update;
    }
    if (rec.last_update_iso) {
      if (!latestUpdateIso || rec.last_update_iso > latestUpdateIso) {
        latestUpdateIso = rec.last_update_iso;
        latestUpdateRaw = rec.last_update;
      }
    }

    if (rec.is_stale) {
      staleCount++;
    } else {
      recentCount++;
    }
  }

  const totalCityRecords = normalizedRecords.length;
  let freshnessStatus: FreshnessClassification;
  let isStaleOverall: boolean;
  let statusLabel: string;
  let description: string;

  if (totalCityRecords === 0) {
    freshnessStatus = 'all_stale';
    isStaleOverall = true;
    statusLabel = 'No Observations Available';
    description = 'No station records were found for the requested city.';
  } else if (staleCount === 0) {
    // All observations recent
    freshnessStatus = 'all_recent';
    isStaleOverall = false;
    statusLabel = 'All Observations Recent';
    description = `All ${totalCityRecords} station readings are recent (observed within the last ${STALENESS_THRESHOLD_HOURS} hours, latest: ${latestUpdateRaw || 'recent'}).`;
  } else if (recentCount > 0) {
    // Some observations recent, some stale
    freshnessStatus = 'partially_recent';
    isStaleOverall = false;
    statusLabel = 'Partially Recent Observations';
    description = `${recentCount} of ${totalCityRecords} station readings are recent, but ${staleCount} reading(s) are older than ${STALENESS_THRESHOLD_HOURS} hours. Check individual station records for observation times.`;
  } else {
    // All observations stale
    freshnessStatus = 'all_stale';
    isStaleOverall = true;
    statusLabel = 'All Observations Stale';
    description = `All ${totalCityRecords} station readings are stale (exceeding the ${STALENESS_THRESHOLD_HOURS}-hour freshness threshold, latest: ${latestUpdateRaw || 'unknown'}). Data should not be considered live.`;
  }

  const freshnessInfo: DataFreshnessInfo = {
    latest_update_raw: latestUpdateRaw,
    latest_update_iso: latestUpdateIso,
    is_stale: isStaleOverall,
    freshness_status: freshnessStatus,
    recent_count: recentCount,
    stale_count: staleCount,
    status_label: statusLabel,
    description,
  };

  const paginationInfo: PaginationInfo = {
    is_complete: fetchResult.isComplete,
    total_available: fetchResult.totalAvailable,
    total_fetched: fetchResult.totalFetched,
    pages_fetched: fetchResult.pagesFetched,
  };

  // Distinct stations and pollutants
  const stationsSet = new Set<string>();
  const pollutantsSet = new Set<string>();
  for (const rec of normalizedRecords) {
    if (rec.station) stationsSet.add(rec.station);
    if (rec.pollutant_id) pollutantsSet.add(rec.pollutant_id);
  }

  return {
    success: true,
    meta: {
      source_name: CPCB_SOURCE_NAME,
      source_resource_id: CPCB_RESOURCE_ID,
      provider: CPCB_PROVIDER,
      retrieval_timestamp: retrievalTimestamp,
      filter: {
        state,
        city: targetCity,
      },
      total_records: normalizedRecords.length,
      stations_count: stationsSet.size,
      pollutants_present: Array.from(pollutantsSet).sort(),
      pagination: paginationInfo,
      data_freshness: freshnessInfo,
      disclaimer:
        'These values represent individual pollutant concentrations (e.g. µg/m³ or mg/m³) as published by CPCB monitoring stations. They are NOT a calculated or composite Air Quality Index (AQI). AirWise does not invent or extrapolate AQI from raw pollutant averages.',
    },
    records: normalizedRecords,
  };
}
