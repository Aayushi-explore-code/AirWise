/**
 * Unit Tests for AirWise Deterministic Recommendation Engine
 * Executed via Node.js native test runner: node --experimental-strip-types --test
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AirQualityRecord, PaginationInfo } from '../src/types/air-quality';
import { UserContext } from '../src/types/recommendations';
import {
  evaluateDataQuality,
  generateRecommendations,
  parseObservationTimestampMs,
} from '../src/lib/recommendation-engine';
import { sanitizeDiagnosticString, extractSafeNetworkErrorDetails } from '../src/lib/cpcb-client';

// Helper to mock an AirQualityRecord
function createMockRecord(overrides: Partial<AirQualityRecord>): AirQualityRecord {
  return {
    city: 'Jaipur',
    station: 'Adarsh Nagar, Jaipur - RSPCB',
    pollutant_id: 'PM2.5',
    min_value: 30,
    max_value: 90,
    avg_value: 60,
    last_update: '29-11-2026 12:00:00',
    last_update_iso: '2026-11-29T12:00:00+05:30',
    is_stale: false,
    latitude: 26.903,
    longitude: 75.825,
    source_name: 'data.gov.in',
    source_resource_id: '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69',
    retrieval_timestamp: '2026-11-29T12:05:00+05:30',
    ...overrides,
  };
}

// Fixed reference time for deterministic testing: 2026-11-29T13:00:00+05:30 (epoch ms)
const REF_TIME_MS = new Date('2026-11-29T13:00:00+05:30').getTime();

describe('Timestamp Parsing and Validation', () => {
  it('correctly parses DD-MM-YYYY HH:mm:ss format in IST', () => {
    const epochMs = parseObservationTimestampMs('29-11-2026 12:00:00', null);
    assert.ok(epochMs !== null);
    const date = new Date(epochMs);
    // In UTC, 12:00 IST is 06:30 UTC
    assert.strictEqual(date.getUTCHours(), 6);
    assert.strictEqual(date.getUTCMinutes(), 30);
  });

  it('rejects invalid or unparseable timestamps', () => {
    const epochMs = parseObservationTimestampMs('invalid-date', null);
    assert.strictEqual(epochMs, null);
  });
});

describe('Data Quality Status - Observation Freshness & Mixed Stations', () => {
  it('assigns High status candidate when all stations are fresh (<= 120 min)', () => {
    // Both stations observed at 12:00 (60 minutes old relative to 13:00)
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50, last_update: '29-11-2026 12:00:00', last_update_iso: '2026-11-29T12:00:00+05:30' }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 60, last_update: '29-11-2026 12:00:00', last_update_iso: '2026-11-29T12:00:00+05:30' }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.effective_age_minutes, 60);
    assert.strictEqual(result.status, 'HIGH');
    assert.strictEqual(result.usable_stations_count, 2);
  });

  it('assigns Moderate status when observations are aging (120 < age <= 240 min)', () => {
    // Both stations observed at 10:00 (180 minutes old relative to 13:00)
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50, last_update: '29-11-2026 10:00:00', last_update_iso: '2026-11-29T10:00:00+05:30' }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 60, last_update: '29-11-2026 10:00:00', last_update_iso: '2026-11-29T10:00:00+05:30' }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.effective_age_minutes, 180);
    assert.strictEqual(result.status, 'MODERATE');
  });

  it('assigns Provisional status when worst-case observation age exceeds 240 min', () => {
    // Station observed at 08:00 (300 minutes old relative to 13:00)
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50, last_update: '29-11-2026 08:00:00', last_update_iso: '2026-11-29T08:00:00+05:30' }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.status, 'PROVISIONAL');
  });

  it('ensures a single fresh station observation CANNOT conceal stale stations in network', () => {
    // Station A is fresh (30 min old at 12:30), but Station B is stale (270 min old at 08:30)
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50, last_update: '29-11-2026 12:30:00', last_update_iso: '2026-11-29T12:30:00+05:30' }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 60, last_update: '29-11-2026 08:30:00', last_update_iso: '2026-11-29T08:30:00+05:30' }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    // Worst-case age is 270 minutes
    assert.strictEqual(result.effective_age_minutes, 270);
    assert.strictEqual(result.status, 'PROVISIONAL');
  });

  it('rejects future timestamps and triggers Provisional status', () => {
    // Timestamp in the future relative to REF_TIME_MS (14:00 relative to 13:00)
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50, last_update: '29-11-2026 14:00:00', last_update_iso: '2026-11-29T14:00:00+05:30' }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.has_future_timestamps, true);
    assert.strictEqual(result.timestamps_valid, false);
    assert.strictEqual(result.status, 'PROVISIONAL');
  });

  it('triggers Provisional status on incomplete pagination', () => {
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50, last_update: '29-11-2026 12:00:00', last_update_iso: '2026-11-29T12:00:00+05:30' }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 60, last_update: '29-11-2026 12:00:00', last_update_iso: '2026-11-29T12:00:00+05:30' }),
    ];
    const pagination: PaginationInfo = { is_complete: false, total_available: 100, total_fetched: 2, pages_fetched: 1 };

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS, pagination });
    assert.strictEqual(result.pagination_complete, false);
    assert.strictEqual(result.status, 'PROVISIONAL');
  });
});

describe('Pollutant Selection & Fallback Logic', () => {
  it('selects PM2.5 as primary when >= 2 distinct stations report valid readings', () => {
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 40 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 60 }),
      createMockRecord({ station: 'Station A', pollutant_id: 'PM10', avg_value: 80 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM10', avg_value: 110 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.selected_pollutant, 'PM2.5');
    assert.strictEqual(result.usable_stations_count, 2);
    assert.strictEqual(result.is_pm10_fallback, false);
  });

  it('falls back to PM10 when PM2.5 has < 2 stations and PM10 has >= 2 stations (Capping at Moderate)', () => {
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 40 }), // Only 1 PM2.5 station
      createMockRecord({ station: 'Station A', pollutant_id: 'PM10', avg_value: 80 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM10', avg_value: 110 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.selected_pollutant, 'PM10');
    assert.strictEqual(result.usable_stations_count, 2);
    assert.strictEqual(result.is_pm10_fallback, true);
    // Crucial check: PM10 fallback must NOT be assigned High status
    assert.strictEqual(result.status, 'MODERATE');
  });

  it('strictly prohibits High status when neither PM2.5 nor PM10 has >= 2 stations', () => {
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 40 }),
      createMockRecord({ station: 'Station A', pollutant_id: 'PM10', avg_value: 80 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.usable_stations_count, 1);
    assert.notStrictEqual(result.status, 'HIGH');
    assert.strictEqual(result.status, 'MODERATE');
  });

  it('does NOT count stations reporting unrelated pollutants toward selected pollutant station count', () => {
    // Only 1 station has PM2.5; other stations report only CO and NO2
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 40 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'CO', avg_value: 1.2 }),
      createMockRecord({ station: 'Station C', pollutant_id: 'NO2', avg_value: 35 }),
      createMockRecord({ station: 'Station D', pollutant_id: 'SO2', avg_value: 12 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.selected_pollutant, 'PM2.5');
    // Must strictly be 1, NOT 4!
    assert.strictEqual(result.usable_stations_count, 1);
    assert.notStrictEqual(result.status, 'HIGH');
  });

  it('triggers Provisional when no particulate readings (PM2.5 or PM10) exist', () => {
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'CO', avg_value: 1.2 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'NO2', avg_value: 35 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.selected_pollutant, null);
    assert.strictEqual(result.usable_stations_count, 0);
    assert.strictEqual(result.status, 'PROVISIONAL');
  });
});

describe('Same-Pollutant Spread & Zero-Mean Handling', () => {
  it('correctly handles zero-mean spread without dividing by zero', () => {
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 0 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 0 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.relative_spread, 0);
    assert.strictEqual(result.station_divergence, false);
    assert.strictEqual(result.status, 'HIGH');
  });

  it('flags station divergence when relative spread > 1.0 (downgrading to Moderate)', () => {
    // Station A = 30, Station B = 120 -> mean = 75, diff = 90 -> spread = 90 / 75 = 1.20 > 1.0
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 30 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 120 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.relative_spread, 1.2);
    assert.strictEqual(result.station_divergence, true);
    assert.strictEqual(result.status, 'MODERATE');
  });

  it('keeps High status when relative spread <= 1.0', () => {
    // Station A = 50, Station B = 90 -> mean = 70, diff = 40 -> spread = 40 / 70 = 0.57 <= 1.0
    const records = [
      createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50 }),
      createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 90 }),
    ];

    const result = evaluateDataQuality(records, { referenceTimeMs: REF_TIME_MS });
    assert.strictEqual(result.relative_spread, 0.57);
    assert.strictEqual(result.station_divergence, false);
    assert.strictEqual(result.status, 'HIGH');
  });
});

describe('Deterministic Precautionary Templates & Boundary Checks', () => {
  const mockQuality = evaluateDataQuality([
    createMockRecord({ station: 'Station A', pollutant_id: 'PM2.5', avg_value: 50 }),
    createMockRecord({ station: 'Station B', pollutant_id: 'PM2.5', avg_value: 60 }),
  ], { referenceTimeMs: REF_TIME_MS });

  it('generates role and transit action cards without sensitive health notice for normal sensitivity', () => {
    const context: UserContext = {
      role: 'student',
      transit_mode: 'cycling',
      sensitivity: 'normal',
    };

    const recs = generateRecommendations(context, mockQuality);
    assert.strictEqual(recs.health_notice, null);
    assert.strictEqual(recs.action_cards.length, 3);
    assert.ok(recs.action_cards.some((c) => c.id === 'role-student'));
    assert.ok(recs.action_cards.some((c) => c.id === 'transit-cycling'));
    assert.ok(recs.action_cards.some((c) => c.id === 'indoor-awareness'));
    assert.ok(recs.stewardship_card.is_sustainability);
  });

  it('attaches conservative non-pharmacological notice when respiratory sensitivity is selected', () => {
    const context: UserContext = {
      role: 'professional',
      transit_mode: 'public_transit',
      sensitivity: 'respiratory_sensitive',
    };

    const recs = generateRecommendations(context, mockQuality);
    assert.ok(recs.health_notice !== null);
    assert.strictEqual(recs.health_notice.id, 'respiratory-precautionary-notice');
    // Ensure no medication dosage instructions exist in guidance
    assert.doesNotMatch(recs.health_notice.guidance, /dosage|mg|inhaler puffs|increase medication/i);
    assert.match(recs.health_notice.guidance, /physician/i);
  });

  it('guarantees indoor awareness template contains NO instruction to ventilate based on sensor readings', () => {
    const context: UserContext = {
      role: 'student',
      transit_mode: 'walking',
      sensitivity: 'normal',
    };

    const recs = generateRecommendations(context, mockQuality);
    const indoorCard = recs.action_cards.find((c) => c.id === 'indoor-awareness')!;
    assert.doesNotMatch(indoorCard.guidance, /open windows|close windows|ventilate now|current sensor/i);
  });

  it('ensures transit cards do NOT claim any sensor-derived exposure or safety advantage', () => {
    for (const mode of ['walking', 'cycling', 'public_transit', 'private_vehicle'] as const) {
      const context: UserContext = { role: 'professional', transit_mode: mode, sensitivity: 'normal' };
      const recs = generateRecommendations(context, mockQuality);
      const transitCard = recs.action_cards.find((c) => c.id.startsWith('transit-'))!;
      assert.doesNotMatch(transitCard.guidance, /safer than|lowest exposure|best air quality|healthier commute/i);
    }
  });

  it('includes mandatory unverified units disclaimer', () => {
    const context: UserContext = { role: 'student', transit_mode: 'walking', sensitivity: 'normal' };
    const recs = generateRecommendations(context, mockQuality);
    assert.match(recs.unverified_units_disclaimer, /without declared measurement units/i);
  });
});

describe('Diagnostic String Sanitization & Credential Redaction', () => {
  it('redacts api-key=SECRET pattern in query strings and JSON', () => {
    const input = 'Request failed for https://api.data.gov.in/resource?api-key=mySecretKey123&format=json';
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, /mySecretKey123/);
    assert.match(sanitized, /api-key=\[REDACTED\]/);
  });

  it('redacts api_key=SECRET pattern', () => {
    const input = '{"error": "Unauthorized", "api_key": "supersecretkey999"}';
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, /supersecretkey999/);
    assert.match(sanitized, /api_key": "\[REDACTED\]/);
  });

  it('redacts key=SECRET pattern', () => {
    const input = 'Error at endpoint with key=sensitiveValueToken';
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, /sensitiveValueToken/);
    assert.match(sanitized, /key=\[REDACTED\]/);
  });

  it('redacts token=SECRET pattern', () => {
    const input = 'Authentication failed with token=bearer_sample_token_xyz';
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, /bearer_sample_token_xyz/);
    assert.match(sanitized, /token=\[REDACTED\]/);
  });

  it('redacts Authorization Bearer tokens', () => {
    const input = 'Headers included Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xyz';
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9/);
    assert.match(sanitized, /\[REDACTED\]/);
  });

  it('redacts 32 or more consecutive hexadecimal characters (API key hashes)', () => {
    const hex32 = '579b464db66428f5b80a0001a1b2c3d4';
    const input = `Upstream error response containing key hash ${hex32} inside response body`;
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, new RegExp(hex32));
    assert.match(sanitized, /\[REDACTED_TOKEN\]/);
  });

  it('redacts 32 or more contiguous alphanumeric characters containing letters outside a-f', () => {
    const alphaToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9xyz1234567890';
    const input = `Diagnostic message with non-hex token ${alphaToken}`;
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, new RegExp(alphaToken));
    assert.match(sanitized, /\[REDACTED_TOKEN\]/);
  });

  it('does NOT treat ordinary words like monkey=value as credentials due to word boundary', () => {
    const input = 'Diagnostic context with monkey=banana and turkey=thanksgiving';
    const sanitized = sanitizeDiagnosticString(input);
    assert.strictEqual(sanitized, 'Diagnostic context with monkey=banana and turkey=thanksgiving');
  });

  it('removes multiline and control characters', () => {
    const input = "First line\r\nSecond line\twith\x00null\x1Fcontrol";
    const sanitized = sanitizeDiagnosticString(input);
    assert.doesNotMatch(sanitized, /[\r\n\t\x00-\x1F]/);
    assert.strictEqual(sanitized, 'First line Second line with null control');
  });

  it('preserves ordinary readable diagnostic messages', () => {
    const input = 'Upstream data.gov.in responded with HTTP status 502.';
    const sanitized = sanitizeDiagnosticString(input);
    assert.strictEqual(sanitized, 'Upstream data.gov.in responded with HTTP status 502.');
  });

  it('truncates only after applying all redactions', () => {
    const longSafePrefix = 'PrefixMessage '.repeat(10);
    const hex32 = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const input = `${longSafePrefix} api-key=${hex32} LongTailSection`.repeat(5);
    const sanitized = sanitizeDiagnosticString(input, 60);
    assert.ok(sanitized.length <= 63);
    assert.doesNotMatch(sanitized, new RegExp(hex32));
    assert.ok(sanitized.endsWith('...'));
  });
});

describe('Network Error Safe Metadata Extraction', () => {
  it('extracts outer error name and message without leaking credentials', () => {
    const err = new TypeError('fetch failed for https://api.data.gov.in/resource?api-key=secretToken12345');
    const details = extractSafeNetworkErrorDetails(err);

    assert.strictEqual(details.errorName, 'TypeError');
    assert.doesNotMatch(details.errorMessage, /secretToken12345/);
    assert.match(details.errorMessage, /api-key=\[REDACTED\]/);
  });

  it('extracts direct cause metadata (name, message, code, syscall, hostname)', () => {
    const cause = Object.assign(new Error('getaddrinfo ENOTFOUND api.data.gov.in'), {
      code: 'ENOTFOUND',
      syscall: 'getaddrinfo',
      hostname: 'api.data.gov.in',
    });
    const err = new TypeError('fetch failed', { cause });
    const details = extractSafeNetworkErrorDetails(err);

    assert.strictEqual(details.errorName, 'TypeError');
    assert.strictEqual(details.errorMessage, 'fetch failed');
    assert.strictEqual(details.causeName, 'Error');
    assert.strictEqual(details.causeMessage, 'getaddrinfo ENOTFOUND api.data.gov.in');
    assert.strictEqual(details.code, 'ENOTFOUND');
    assert.strictEqual(details.syscall, 'getaddrinfo');
    assert.strictEqual(details.hostname, 'api.data.gov.in');
  });

  it('extracts nested cause chain up to depth limit safely', () => {
    const level2 = Object.assign(new Error('connect ECONNREFUSED 10.0.0.1:443'), {
      code: 'ECONNREFUSED',
    });
    const level1 = new Error('Socket closed', { cause: level2 });
    const outer = new TypeError('fetch failed', { cause: level1 });

    const details = extractSafeNetworkErrorDetails(outer);

    assert.strictEqual(details.errorName, 'TypeError');
    assert.strictEqual(details.causeName, 'Error');
    assert.strictEqual(details.causeMessage, 'Socket closed');
    assert.ok(Array.isArray(details.nestedCauses));
    assert.strictEqual(details.nestedCauses.length, 1);
    assert.strictEqual(details.nestedCauses[0].name, 'Error');
    assert.strictEqual(details.nestedCauses[0].code, 'ECONNREFUSED');
    assert.strictEqual(details.nestedCauses[0].message, 'connect ECONNREFUSED 10.0.0.1:443');
  });

  it('handles non-error objects or primitives gracefully', () => {
    const details = extractSafeNetworkErrorDetails('String failure reason');
    assert.strictEqual(details.errorName, 'UnknownError');
    assert.strictEqual(details.errorMessage, 'String failure reason');
    assert.strictEqual(details.causeName, undefined);
  });

  it('safely handles objects with throwing property getters without throwing', () => {
    const hostileErr = {
      get name(): string {
        throw new Error('Explosion in name getter');
      },
      get message(): string {
        throw new Error('Explosion in message getter');
      },
      get cause() {
        return {
          get code(): string {
            throw new Error('Explosion in code getter');
          },
          syscall: 'connect',
          get hostname(): string {
            throw new Error('Explosion in hostname getter');
          },
        };
      },
    };

    assert.doesNotThrow(() => {
      const details = extractSafeNetworkErrorDetails(hostileErr);
      assert.strictEqual(details.errorName, 'UnknownError');
      assert.ok(typeof details.errorMessage === 'string');
      assert.strictEqual(details.syscall, 'connect');
      assert.strictEqual(details.code, undefined);
      assert.strictEqual(details.hostname, undefined);
    });
  });
});
