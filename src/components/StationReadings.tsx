'use client';

import React, { useMemo, useState } from 'react';
import { AirQualityRecord } from '@/types/air-quality';
import { getPollutantInfo, formatReading } from '@/lib/pollutant-meta';

interface StationReadingsProps {
  records: AirQualityRecord[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export type StationFreshnessStatus = 'recent' | 'partially_recent' | 'stale';

interface StationGroup {
  name: string;
  latitude: number | null;
  longitude: number | null;
  lastUpdate: string;
  lastUpdateIso: string | null;
  latestTimeMs: number | null;
  freshnessStatus: StationFreshnessStatus;
  recentCount: number;
  staleCount: number;
  records: AirQualityRecord[];
}

/**
 * Safely parse observation timestamps to epoch milliseconds for accurate comparison.
 */
function parseTimestampMs(raw: string | undefined, iso: string | null | undefined): number | null {
  if (iso) {
    const t = new Date(iso).getTime();
    if (!isNaN(t)) return t;
  }
  if (!raw) return null;
  const match = raw.trim().match(/^(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (match) {
    const [, d, m, y, h, min, s] = match;
    const t = new Date(`${y}-${m}-${d}T${h}:${min}:${s}+05:30`).getTime();
    if (!isNaN(t)) return t;
  }
  const fallback = new Date(raw).getTime();
  return isNaN(fallback) ? null : fallback;
}

export function StationReadings({
  records,
  isLoading,
  error,
  onRetry,
}: StationReadingsProps) {
  const [selectedStation, setSelectedStation] = useState<string>('all');
  const [pollutantCategory, setPollutantCategory] = useState<'all' | 'particulate' | 'gas'>('all');

  // Group records by station
  const stationGroups = useMemo<StationGroup[]>(() => {
    const map = new Map<string, StationGroup>();

    for (const record of records) {
      const stationName = record.station || 'Unspecified Station';
      if (!map.has(stationName)) {
        map.set(stationName, {
          name: stationName,
          latitude: null,
          longitude: null,
          lastUpdate: '',
          lastUpdateIso: null,
          latestTimeMs: null,
          freshnessStatus: 'stale',
          recentCount: 0,
          staleCount: 0,
          records: [],
        });
      }

      const group = map.get(stationName)!;
      group.records.push(record);

      // 1. Station freshness aggregation: track recent and stale counts
      if (record.is_stale) {
        group.staleCount++;
      } else {
        group.recentCount++;
      }

      // 2. Latest observation timestamp: compare valid timestamps and retain newest
      const recordTimeMs = parseTimestampMs(record.last_update, record.last_update_iso);
      if (recordTimeMs !== null) {
        if (group.latestTimeMs === null || recordTimeMs > group.latestTimeMs) {
          group.latestTimeMs = recordTimeMs;
          group.lastUpdate = record.last_update || '';
          group.lastUpdateIso = record.last_update_iso || null;
        }
      } else if (!group.lastUpdate && record.last_update) {
        group.lastUpdate = record.last_update;
      }

      // 3. Coordinates: explicit null and undefined checks to preserve valid 0 coordinates
      if (group.latitude === null && record.latitude !== null && record.latitude !== undefined) {
        group.latitude = record.latitude;
      }
      if (group.longitude === null && record.longitude !== null && record.longitude !== undefined) {
        group.longitude = record.longitude;
      }
    }

    // Classify station freshness:
    // Recent: all readings are recent
    // Partially Recent: both recent and stale readings exist
    // Stale: all readings are stale (or no records)
    for (const group of map.values()) {
      if (group.records.length === 0 || group.recentCount === 0) {
        group.freshnessStatus = 'stale';
      } else if (group.staleCount === 0) {
        group.freshnessStatus = 'recent';
      } else {
        group.freshnessStatus = 'partially_recent';
      }
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [records]);

  // Unique station names for selector
  const stationNames = useMemo(() => {
    return stationGroups.map((g) => g.name);
  }, [stationGroups]);

  // Filter groups according to selected station
  const filteredGroups = useMemo(() => {
    if (selectedStation === 'all') {
      return stationGroups;
    }
    return stationGroups.filter((g) => g.name === selectedStation);
  }, [stationGroups, selectedStation]);

  // Filter helper for pollutant category
  const filterPollutant = (record: AirQualityRecord): boolean => {
    const pid = record.pollutant_id.toUpperCase();
    if (pollutantCategory === 'particulate') {
      return pid.includes('PM2.5') || pid.includes('PM10') || pid.includes('PM');
    }
    if (pollutantCategory === 'gas') {
      return (
        pid.includes('NO2') ||
        pid.includes('SO2') ||
        pid.includes('CO') ||
        pid.includes('OZONE') ||
        pid.includes('O3') ||
        pid.includes('NH3')
      );
    }
    return true;
  };

  // Loading Skeleton State
  if (isLoading && records.length === 0) {
    return (
      <section className="mb-10" aria-label="Loading station readings">
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 w-48 bg-[#EAE3D6] rounded-md animate-pulse" />
          <div className="h-8 w-32 bg-[#EAE3D6] rounded-md animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border border-[#EAE3D6] bg-[#FFFFFF] shadow-2xs space-y-4"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1.5 w-3/4">
                  <div className="h-4 bg-[#EAE3D6] rounded w-5/6 animate-pulse" />
                  <div className="h-3 bg-[#F0EBE0] rounded w-1/2 animate-pulse" />
                </div>
                <div className="h-5 w-14 bg-[#EAE3D6] rounded-full animate-pulse" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="h-20 bg-[#FAF7F0] rounded-xl border border-[#EFEAE0] p-2.5 animate-pulse" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Error State
  if (error && records.length === 0) {
    return (
      <section className="mb-10">
        <div className="rounded-2xl border border-[#F4CCC4] bg-[#FDF2F0] p-6 text-center max-w-xl mx-auto shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FCE6E2] text-[#BA5436] mx-auto flex items-center justify-center mb-3">
            <svg
              className="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-[#1D232A] mb-1">
            Unable to Load Monitoring Observations
          </h3>
          <p className="text-xs text-[#5D6470] mb-4 leading-relaxed">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#285A43] text-white text-xs font-medium hover:bg-[#1E4533] active:scale-95 transition shadow-2xs"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
            Retry Fetching Data
          </button>
        </div>
      </section>
    );
  }

  // Empty State
  if (records.length === 0) {
    return (
      <section className="mb-10 text-center py-12 border border-[#EAE3D6] rounded-2xl bg-[#FFFFFF]">
        <p className="text-sm text-[#6B7280]">
          No air quality monitoring records available for Jaipur at this time.
        </p>
      </section>
    );
  }

  return (
    <section className="mb-10">
      {/* Controls & Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-[#1D232A] tracking-tight">
            Continuous Ambient Stations ({stationGroups.length})
          </h2>
          <p className="text-xs text-[#6B7280]">
            Validated sensor observations reported by Rajasthan State Pollution Control Board (RSPCB).
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Station Dropdown */}
          <div className="relative">
            <select
              aria-label="Filter by monitoring station"
              value={selectedStation}
              onChange={(e) => setSelectedStation(e.target.value)}
              className="text-xs font-medium bg-[#FFFFFF] border border-[#E0D8CB] rounded-xl px-3 py-2 pr-8 text-[#1D232A] hover:border-[#285A43] focus:outline-none focus:ring-1 focus:ring-[#285A43] transition shadow-2xs appearance-none cursor-pointer"
            >
              <option value="all">All Stations ({stationGroups.length})</option>
              {stationNames.map((name) => (
                <option key={name} value={name}>
                  {name.replace(' - RSPCB', '')}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-[#6B7280]">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Pollutant Category Pills */}
          <div className="inline-flex rounded-xl bg-[#F0EBE1] p-1 border border-[#E6E0D3]">
            <button
              type="button"
              onClick={() => setPollutantCategory('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition ${
                pollutantCategory === 'all'
                  ? 'bg-[#FFFFFF] text-[#285A43] shadow-2xs'
                  : 'text-[#6B7280] hover:text-[#1D232A]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setPollutantCategory('particulate')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition ${
                pollutantCategory === 'particulate'
                  ? 'bg-[#FFFFFF] text-[#285A43] shadow-2xs'
                  : 'text-[#6B7280] hover:text-[#1D232A]'
              }`}
            >
              PM
            </button>
            <button
              type="button"
              onClick={() => setPollutantCategory('gas')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition ${
                pollutantCategory === 'gas'
                  ? 'bg-[#FFFFFF] text-[#285A43] shadow-2xs'
                  : 'text-[#6B7280] hover:text-[#1D232A]'
              }`}
            >
              Gases
            </button>
          </div>
        </div>
      </div>

      {/* Stations List */}
      <div className="space-y-6">
        {filteredGroups.map((group) => {
          const visibleRecords = group.records.filter(filterPollutant);

          return (
            <div
              key={group.name}
              className="rounded-2xl border border-[#EAE3D6] bg-[#FFFFFF] p-5 sm:p-6 shadow-2xs hover:border-[#D8CFBF] transition"
            >
              {/* Station Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#F0EBE1] gap-2 mb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#1D232A] tracking-tight">
                      {group.name}
                    </h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#F3EFE7] text-[#555C66] border border-[#E5DECF]">
                      RSPCB Station
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280] mt-1">
                    {group.latitude !== null &&
                      group.latitude !== undefined &&
                      group.longitude !== null &&
                      group.longitude !== undefined && (
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <span>📍</span>
                          <span>
                            {group.latitude.toFixed(4)}° N, {group.longitude.toFixed(4)}° E
                          </span>
                        </span>
                      )}
                    <span>•</span>
                    <span>City: Jaipur</span>
                  </div>
                </div>

                {/* Timestamp & Freshness Indicator */}
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                      group.freshnessStatus === 'recent'
                        ? 'bg-[#EBF5EE] text-[#285A43] border border-[#CCE7D4]'
                        : group.freshnessStatus === 'partially_recent'
                        ? 'bg-[#FEF6E9] text-[#9A5612] border border-[#F6E1C0]'
                        : 'bg-[#FDF0ED] text-[#BA5436] border border-[#F4CCC4]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        group.freshnessStatus === 'recent'
                          ? 'bg-[#285A43]'
                          : group.freshnessStatus === 'partially_recent'
                          ? 'bg-[#D97706]'
                          : 'bg-[#BA5436]'
                      }`}
                    />
                    {group.freshnessStatus === 'recent'
                      ? 'Recent'
                      : group.freshnessStatus === 'partially_recent'
                      ? 'Partially Recent'
                      : 'Stale (> 4h old)'}
                  </span>

                  {group.lastUpdate && (
                    <span className="text-xs text-[#6B7280]">
                      Observed: <strong className="text-[#1D232A]">{group.lastUpdate} IST</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Pollutants Grid for this Station */}
              {visibleRecords.length === 0 ? (
                <p className="text-xs text-[#6B7280] italic py-2">
                  No records match the current pollutant filter for this station.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {visibleRecords.map((rec) => {
                    const info = getPollutantInfo(rec.pollutant_id);
                    const avgFormatted = formatReading(rec.avg_value, info.statutoryBenchmarkUnit);
                    const minFormatted = formatReading(rec.min_value, info.statutoryBenchmarkUnit);
                    const maxFormatted = formatReading(rec.max_value, info.statutoryBenchmarkUnit);

                    return (
                      <div
                        key={rec.pollutant_id}
                        className={`p-3.5 rounded-xl border transition flex flex-col justify-between ${
                          avgFormatted.isMissing
                            ? 'bg-[#FAF8F5] border-[#E8E1D5] opacity-80'
                            : 'bg-[#FFFFFF] border-[#E5DECF] hover:border-[#285A43]/40 shadow-3xs'
                        }`}
                      >
                        {/* Header: Name and Explicit Unverified Unit Notice */}
                        <div>
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <span className="text-sm font-bold text-[#1D232A]">
                              {info.chemicalFormula}
                            </span>
                            <span
                              className="text-[9.5px] font-medium px-1.5 py-0.5 rounded bg-[#FEF6E9] text-[#8C4F10] border border-[#F6E1C0]"
                              title="The upstream data.gov.in API feed does not declare measurement units in its schema or metadata."
                            >
                              Unit unverified
                            </span>
                          </div>

                          <div className="text-[11px] text-[#6B7280] line-clamp-1 mb-2" title={info.name}>
                            {info.name}
                          </div>
                        </div>

                        {/* Main Numeric Reading Display with Explicit Label */}
                        <div className="my-1.5">
                          {avgFormatted.isMissing ? (
                            <div className="flex flex-col">
                              <span className="text-xl font-semibold text-[#9CA3AF] tracking-tight">
                                N/A
                              </span>
                              <span className="text-[10px] text-[#A0A7B1] font-medium">
                                Sensor inactive / no data
                              </span>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-2xl font-extrabold text-[#1D232A] tracking-tight">
                                  {avgFormatted.display}
                                </span>
                              </div>
                              <div className="mt-1">
                                <span className="text-[10px] font-medium text-[#7A5A29] bg-[#FAF3E8] border border-[#ECDDC5] px-1.5 py-0.5 rounded inline-block">
                                  Unit unverified in API metadata
                                </span>
                                <span className="block text-[10px] text-[#717A88] mt-0.5">
                                  NAAQS reference benchmark: {info.statutoryBenchmarkUnit}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Min / Max Range Footnote */}
                        <div className="pt-2 border-t border-[#F2ECE1] text-[11px] text-[#6B7280] flex items-center justify-between">
                          <span>Range:</span>
                          {minFormatted.isMissing && maxFormatted.isMissing ? (
                            <span className="text-[#9CA3AF]">Not reported</span>
                          ) : (
                            <span className="font-medium text-[#2E3540]">
                              {minFormatted.isMissing ? '—' : minFormatted.display} –{' '}
                              {maxFormatted.isMissing ? '—' : maxFormatted.display}{' '}
                              <span className="text-[10px] text-[#8A7862] italic font-normal">
                                (unit unverified)
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
