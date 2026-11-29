/**
 * AirWise - Air Quality Type Definitions
 * Milestones: Server-side integration with CPCB / data.gov.in
 */

/**
 * Raw record format returned by the data.gov.in CPCB API endpoint:
 * Resource ID: 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
 */
export interface RawCpcbRecord {
  country?: string;
  state?: string;
  city?: string;
  station?: string;
  last_update?: string;
  latitude?: string | number | null;
  longitude?: string | number | null;
  pollutant_id?: string;
  min_value?: string | number | null;
  max_value?: string | number | null;
  avg_value?: string | number | null;
  [key: string]: unknown;
}

/**
 * Raw envelope response structure from data.gov.in
 */
export interface RawCpcbApiResponse {
  status?: string;
  total?: number | string;
  count?: number | string;
  limit?: number | string;
  offset?: number | string;
  records?: RawCpcbRecord[];
  message?: string;
  [key: string]: unknown;
}

/**
 * Validated and normalized air quality record for consumer consumption.
 * Note: Individual pollutant metrics are not composite AQI scores.
 */
export interface AirQualityRecord {
  city: string;
  station: string;
  pollutant_id: string;
  min_value: number | null;
  max_value: number | null;
  avg_value: number | null;
  last_update: string;
  last_update_iso: string | null;
  is_stale: boolean;
  latitude: number | null;
  longitude: number | null;
  source_name: string;
  source_resource_id: string;
  retrieval_timestamp: string;
}

/**
 * Classification of overall dataset freshness.
 */
export type FreshnessClassification = 'all_recent' | 'partially_recent' | 'all_stale';

/**
 * Freshness status information for the API response.
 */
export interface DataFreshnessInfo {
  latest_update_raw: string | null;
  latest_update_iso: string | null;
  is_stale: boolean;
  freshness_status: FreshnessClassification;
  recent_count: number;
  stale_count: number;
  status_label: string;
  description: string;
}

/**
 * Pagination completeness indicators.
 */
export interface PaginationInfo {
  is_complete: boolean;
  total_available: number;
  total_fetched: number;
  pages_fetched: number;
}

/**
 * Structured API response returned by /api/air-quality
 */
export interface AirQualityApiResponse {
  success: true;
  meta: {
    source_name: string;
    source_resource_id: string;
    provider: string;
    retrieval_timestamp: string;
    filter: {
      state: string;
      city: string;
    };
    total_records: number;
    stations_count: number;
    pollutants_present: string[];
    pagination: PaginationInfo;
    data_freshness: DataFreshnessInfo;
    disclaimer: string;
  };
  records: AirQualityRecord[];
}

/**
 * Standard error response structure
 */
export interface AirQualityApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: string;
  };
}
