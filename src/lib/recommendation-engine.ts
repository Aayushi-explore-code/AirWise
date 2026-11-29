/**
 * AirWise - Deterministic Recommendation & Data Quality Engine
 * Milestones 1 & 2: Pure deterministic evaluation (Zero GenAI dependencies)
 */

import { AirQualityRecord, PaginationInfo } from '@/types/air-quality';
import {
  UserContext,
  DataQualityStatus,
  DataQualityEvaluation,
  ActionCard,
  PersonalModeRecommendations,
} from '@/types/recommendations';
import {
  UNVERIFIED_UNITS_DISCLAIMER,
  DATA_QUALITY_DISCLAIMER,
  ROLE_TEMPLATES,
  TRANSIT_TEMPLATES,
  INDOOR_AWARENESS_TEMPLATE,
  ENVIRONMENTAL_STEWARDSHIP_TEMPLATE,
  RESPIRATORY_PRECAUTION_TEMPLATE,
} from './recommendation-rules';

/**
 * Parses observation timestamps safely into epoch milliseconds.
 * Formats supported:
 * 1. "DD-MM-YYYY HH:mm:ss" or "DD/MM/YYYY HH:mm:ss" (CPCB IST format)
 * 2. Standard ISO 8601 strings
 */
export function parseObservationTimestampMs(
  raw: string | undefined | null,
  iso: string | undefined | null
): number | null {
  if (iso && typeof iso === 'string' && iso.trim()) {
    const t = new Date(iso).getTime();
    if (!isNaN(t)) return t;
  }

  if (!raw || typeof raw !== 'string' || !raw.trim()) {
    return null;
  }

  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (match) {
    const [, d, m, y, h, min, s] = match;
    const t = new Date(`${y}-${m}-${d}T${h}:${min}:${s}+05:30`).getTime();
    if (!isNaN(t)) return t;
  }

  const fallback = new Date(trimmed).getTime();
  return isNaN(fallback) ? null : fallback;
}

export interface EvaluateDataQualityOptions {
  referenceTimeMs?: number;
  pagination?: PaginationInfo;
}

/**
 * Evaluates the Data Quality Status of the ambient station dataset.
 * Follows strict mathematical precedence: Provisional overrides Moderate, Moderate overrides High.
 */
export function evaluateDataQuality(
  records: AirQualityRecord[],
  options?: EvaluateDataQualityOptions
): DataQualityEvaluation {
  const referenceTimeMs = options?.referenceTimeMs ?? Date.now();
  const paginationComplete = options?.pagination ? options.pagination.is_complete : true;

  // Case 0: Empty or missing records
  if (!records || records.length === 0) {
    return {
      status: 'UNAVAILABLE',
      effective_age_minutes: null,
      selected_pollutant: null,
      usable_stations_count: 0,
      relative_spread: null,
      station_divergence: false,
      is_pm10_fallback: false,
      pagination_complete: paginationComplete,
      timestamps_valid: false,
      has_future_timestamps: false,
      explanation: 'No monitoring records available to evaluate data confidence.',
      disclaimer: DATA_QUALITY_DISCLAIMER,
    };
  }

  let timestampsValid = true;
  let hasFutureTimestamps = false;

  // 1. Audit timestamps across all records and calculate worst-case age per station
  const stationTimestamps = new Map<string, number>();

  for (const record of records) {
    const stationName = record.station?.trim() || 'Unknown';
    const epochMs = parseObservationTimestampMs(record.last_update, record.last_update_iso);

    if (epochMs === null) {
      timestampsValid = false;
      continue;
    }

    // Rejection of future timestamps (allow up to 60s clock drift)
    if (epochMs > referenceTimeMs + 60000) {
      hasFutureTimestamps = true;
      timestampsValid = false;
      continue;
    }

    // Retain newest timestamp for each station
    const existing = stationTimestamps.get(stationName);
    if (existing === undefined || epochMs > existing) {
      stationTimestamps.set(stationName, epochMs);
    }
  }

  // Calculate worst-case (maximum) age across reporting stations
  // A single fresh station observation must not conceal stale stations in the network
  let effectiveAgeMinutes: number | null = null;
  if (stationTimestamps.size > 0) {
    let maxAgeMs = -Infinity;
    for (const epochMs of stationTimestamps.values()) {
      const ageMs = referenceTimeMs - epochMs;
      if (ageMs > maxAgeMs) {
        maxAgeMs = ageMs;
      }
    }
    effectiveAgeMinutes = Math.max(0, Math.round(maxAgeMs / 60000));
  } else {
    timestampsValid = false;
  }

  // 2. Pollutant selection & fallback logic
  // Priority 1: PM2.5 with >= 2 distinct stations within 240m
  // Priority 2: Fallback to PM10 with >= 2 distinct stations within 240m (Caps status at MODERATE)
  // Step 3: Neither has >= 2 stations -> High status prohibited
  const eligiblePm25Stations = new Map<string, number>();
  const eligiblePm10Stations = new Map<string, number>();

  for (const record of records) {
    const stationName = record.station?.trim();
    if (!stationName) continue;

    const epochMs = parseObservationTimestampMs(record.last_update, record.last_update_iso);
    if (epochMs === null || epochMs > referenceTimeMs + 60000) continue;

    const ageMin = (referenceTimeMs - epochMs) / 60000;
    if (ageMin > 240) continue; // Observation older than 4 hours is excluded from eligible spread

    const val = record.avg_value;
    if (val === null || val === undefined || isNaN(val) || val < 0) continue;

    const pid = record.pollutant_id?.trim().toUpperCase();
    if (pid === 'PM2.5' || pid === 'PM25') {
      eligiblePm25Stations.set(stationName, val);
    } else if (pid === 'PM10') {
      eligiblePm10Stations.set(stationName, val);
    }
  }

  let selectedPollutant: string | null = null;
  let usableStationsCount = 0;
  let isPm10Fallback = false;
  let candidateValues: number[] = [];

  if (eligiblePm25Stations.size >= 2) {
    selectedPollutant = 'PM2.5';
    usableStationsCount = eligiblePm25Stations.size;
    candidateValues = Array.from(eligiblePm25Stations.values());
    isPm10Fallback = false;
  } else if (eligiblePm10Stations.size >= 2) {
    selectedPollutant = 'PM10';
    usableStationsCount = eligiblePm10Stations.size;
    candidateValues = Array.from(eligiblePm10Stations.values());
    isPm10Fallback = true;
  } else if (eligiblePm25Stations.size === 1) {
    selectedPollutant = 'PM2.5';
    usableStationsCount = 1;
    candidateValues = Array.from(eligiblePm25Stations.values());
    isPm10Fallback = false;
  } else if (eligiblePm10Stations.size === 1) {
    selectedPollutant = 'PM10';
    usableStationsCount = 1;
    candidateValues = Array.from(eligiblePm10Stations.values());
    isPm10Fallback = true;
  } else {
    selectedPollutant = null;
    usableStationsCount = 0;
    candidateValues = [];
    isPm10Fallback = false;
  }

  // 3. Station disagreement (relative spread) calculation
  let relativeSpread: number | null = null;
  let stationDivergence = false;

  if (candidateValues.length >= 2) {
    const minVal = Math.min(...candidateValues);
    const maxVal = Math.max(...candidateValues);
    const sumVal = candidateValues.reduce((acc, v) => acc + v, 0);
    const meanVal = sumVal / candidateValues.length;

    if (meanVal === 0) {
      relativeSpread = 0;
      stationDivergence = false;
    } else {
      relativeSpread = Number(((maxVal - minVal) / meanVal).toFixed(2));
      // AirWise data-quality heuristic: relative spread > 1.0 flags divergence
      stationDivergence = relativeSpread > 1.0;
    }
  }

  // 4. Strict Precedence Hierarchy
  // Provisional overrides Moderate; Moderate overrides High
  let status: DataQualityStatus;
  let explanation = '';

  const isStale = effectiveAgeMinutes === null || effectiveAgeMinutes > 240;
  const isAging = effectiveAgeMinutes !== null && effectiveAgeMinutes > 120 && effectiveAgeMinutes <= 240;
  const isFresh = effectiveAgeMinutes !== null && effectiveAgeMinutes <= 120;
  const hasNoParticulates = eligiblePm25Stations.size === 0 && eligiblePm10Stations.size === 0;

  // Rule 1: Provisional Criteria (Overrides Moderate & High)
  if (
    isStale ||
    !timestampsValid ||
    hasFutureTimestamps ||
    !paginationComplete ||
    hasNoParticulates
  ) {
    status = 'PROVISIONAL';
    const reasons: string[] = [];
    if (isStale) {
      reasons.push(
        effectiveAgeMinutes !== null
          ? `Observations are stale (worst-case age: ${effectiveAgeMinutes} min exceeds 240 min limit)`
          : 'Observation timestamps are missing or unparseable'
      );
    }
    if (hasFutureTimestamps) {
      reasons.push('Future observation timestamps detected and rejected');
    } else if (!timestampsValid) {
      reasons.push('Invalid timestamp formatting in sensor telemetry');
    }
    if (!paginationComplete) {
      reasons.push('Telemetry feed pagination is incomplete');
    }
    if (hasNoParticulates) {
      reasons.push('No recent PM2.5 or PM10 particulate observations reported across stations');
    }
    explanation = `Data Confidence is Provisional: ${reasons.join('; ')}. Recommendations reflect conservative baseline guidelines.`;
  }
  // Rule 2: Moderate Criteria (Overrides High)
  else if (
    isAging ||
    usableStationsCount < 2 ||
    isPm10Fallback ||
    stationDivergence
  ) {
    status = 'MODERATE';
    const reasons: string[] = [];
    if (isAging) {
      reasons.push(`Telemetry is aging (${effectiveAgeMinutes} min old; exceeds 120 min freshness benchmark)`);
    }
    if (isPm10Fallback) {
      reasons.push('Fallback to PM10 used because multi-station PM2.5 telemetry is unavailable');
    } else if (usableStationsCount < 2) {
      reasons.push(`Only ${usableStationsCount} station reporting eligible ${selectedPollutant || 'particulate'} readings`);
    }
    if (stationDivergence && relativeSpread !== null) {
      reasons.push(`High spatial spread across stations (${(relativeSpread * 100).toFixed(0)}% relative difference exceeds 100% threshold)`);
    }
    explanation = `Data Confidence is Moderate Data Confidence: ${reasons.join('; ')}. Data is suitable for operational guidance but lacks optimal spatial or temporal density.`;
  }
  // Rule 3: High Criteria (Requires all High criteria met)
  else if (
    isFresh &&
    timestampsValid &&
    !hasFutureTimestamps &&
    paginationComplete &&
    selectedPollutant === 'PM2.5' &&
    usableStationsCount >= 2 &&
    !stationDivergence
  ) {
    status = 'HIGH';
    explanation = `Data Confidence is High Data Confidence: Multi-station PM2.5 telemetry is fresh (${effectiveAgeMinutes} min old across ${usableStationsCount} distinct stations) with consistent spatial agreement (${relativeSpread !== null ? (relativeSpread * 100).toFixed(0) : 0}% relative spread).`;
  }
  // Fallback safety
  else {
    status = 'MODERATE';
    explanation = 'Data Confidence is Moderate Data Confidence: Observations meet operational safety standards.';
  }

  return {
    status,
    effective_age_minutes: effectiveAgeMinutes,
    selected_pollutant: selectedPollutant,
    usable_stations_count: usableStationsCount,
    relative_spread: relativeSpread,
    station_divergence: stationDivergence,
    is_pm10_fallback: isPm10Fallback,
    pagination_complete: paginationComplete,
    timestamps_valid: timestampsValid,
    has_future_timestamps: hasFutureTimestamps,
    explanation,
    disclaimer: DATA_QUALITY_DISCLAIMER,
  };
}

/**
 * Generates Personal Mode action cards deterministically based on user context and evaluated data quality.
 * Operates 100% offline with zero GenAI dependencies or external API calls.
 */
export function generateRecommendations(
  context: UserContext,
  dataQuality: DataQualityEvaluation
): PersonalModeRecommendations {
  const roleCardConfig = ROLE_TEMPLATES[context.role] || ROLE_TEMPLATES.student;
  const transitCardConfig = TRANSIT_TEMPLATES[context.transit_mode] || TRANSIT_TEMPLATES.walking;

  const roleCard: ActionCard = {
    id: `role-${context.role}`,
    title: roleCardConfig.title,
    category: 'routine',
    guidance: roleCardConfig.guidance,
    context_label: context.role === 'student' ? 'Student Routine' : 'Professional Routine',
    is_precautionary_health: false,
    is_sustainability: false,
  };

  const transitCard: ActionCard = {
    id: `transit-${context.transit_mode}`,
    title: transitCardConfig.title,
    category: 'transit',
    guidance: transitCardConfig.guidance,
    context_label: transitCardConfig.contextLabel,
    is_precautionary_health: false,
    is_sustainability: false,
  };

  const indoorCard: ActionCard = { ...INDOOR_AWARENESS_TEMPLATE };
  const stewardshipCard: ActionCard = { ...ENVIRONMENTAL_STEWARDSHIP_TEMPLATE };

  const healthNotice: ActionCard | null =
    context.sensitivity === 'respiratory_sensitive'
      ? { ...RESPIRATORY_PRECAUTION_TEMPLATE }
      : null;

  return {
    data_quality: dataQuality,
    action_cards: [roleCard, transitCard, indoorCard],
    stewardship_card: stewardshipCard,
    health_notice: healthNotice,
    unverified_units_disclaimer: UNVERIFIED_UNITS_DISCLAIMER,
    evaluated_at: new Date().toISOString(),
  };
}
