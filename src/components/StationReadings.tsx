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
  const [viewMode, setViewMode] = useState<'cards' | 'comparison'>('cards');
  const [comparisonPollutant, setComparisonPollutant] = useState<string>('PM2.5');
  const [expandedStations, setExpandedStations] = useState<Record<string, boolean>>({});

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

      if (record.is_stale) {
        group.staleCount++;
      } else {
        group.recentCount++;
      }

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

      if (group.latitude === null && record.latitude !== null && record.latitude !== undefined) {
        group.latitude = record.latitude;
      }
      if (group.longitude === null && record.longitude !== null && record.longitude !== undefined) {
        group.longitude = record.longitude;
      }
    }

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

  // Unique station names
  const stationNames = useMemo(() => {
    return stationGroups.map((g) => g.name);
  }, [stationGroups]);

  // Available unique pollutants across all stations for comparison mode
  const availablePollutants = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.pollutant_id) set.add(r.pollutant_id.trim());
    }
    const list = Array.from(set).sort();
    return list.length > 0 ? list : ['PM2.5', 'PM10'];
  }, [records]);

  // Derive active comparison pollutant without synchronous setState in effect
  const activeComparisonPollutant = useMemo(() => {
    if (availablePollutants.includes(comparisonPollutant)) {
      return comparisonPollutant;
    }
    if (availablePollutants.includes('PM2.5')) {
      return 'PM2.5';
    }
    return availablePollutants[0] || 'PM2.5';
  }, [availablePollutants, comparisonPollutant]);

  // Filter groups according to selected station
  const filteredGroups = useMemo(() => {
    if (selectedStation === 'all') {
      return stationGroups;
    }
    return stationGroups.filter((g) => g.name === selectedStation);
  }, [stationGroups, selectedStation]);

  const toggleStationExpand = (name: string) => {
    setExpandedStations((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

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

  // Cross-station comparison data for selected pollutant
  const comparisonData = useMemo(() => {
    const items: Array<{
      station: string;
      value: number | null;
      min: number | null;
      max: number | null;
      isMissing: boolean;
      isStale: boolean;
      lastUpdate: string;
    }> = [];

    let maxVal = 0;

    for (const group of stationGroups) {
      const rec = group.records.find(
        (r) => r.pollutant_id.toUpperCase() === activeComparisonPollutant.toUpperCase()
      );
      if (rec && typeof rec.avg_value === 'number' && !isNaN(rec.avg_value)) {
        items.push({
          station: group.name,
          value: rec.avg_value,
          min: rec.min_value ?? null,
          max: rec.max_value ?? null,
          isMissing: false,
          isStale: !!rec.is_stale,
          lastUpdate: rec.last_update || group.lastUpdate,
        });
        if (rec.avg_value > maxVal) maxVal = rec.avg_value;
      } else {
        items.push({
          station: group.name,
          value: null,
          min: null,
          max: null,
          isMissing: true,
          isStale: false,
          lastUpdate: group.lastUpdate,
        });
      }
    }

    return { items, maxVal: maxVal > 0 ? maxVal : 100 };
  }, [stationGroups, activeComparisonPollutant]);

  // Loading Skeleton State
  if (isLoading && records.length === 0) {
    return (
      <section className="mb-10" aria-label="Loading station readings">
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 w-48 bg-[#EAE3D6] rounded-md animate-pulse" />
          <div className="h-8 w-32 bg-[#EAE3D6] rounded-md animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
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
          <h3 className="text-base font-semibold text-[#1A1F26] mb-1">
            Unable to Load Monitoring Observations
          </h3>
          <p className="text-xs text-[#5D6470] mb-4 leading-relaxed">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1F4E3A] text-white text-xs font-semibold hover:bg-[#183E2E] active:scale-95 transition shadow-2xs cursor-pointer"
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

  const compPollutantInfo = getPollutantInfo(activeComparisonPollutant);

  return (
    <section className="mb-10" id="monitoring-stations" aria-label="Monitoring Stations">
      {/* Controls & Exploration Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6 pb-4 border-b border-[#E8E2D6]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold text-[#1A1F26] tracking-tight">
              Monitoring Station Telemetry
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#EAF2EC] text-[#1F4E3A] border border-[#CCE3D3]">
              {stationGroups.length} Stations
            </span>
          </div>
          <p className="text-xs text-[#5D6573]">
            Continuous Ambient Air Quality Monitoring Stations (CAAQMS) reported by Rajasthan State Pollution Control Board.
          </p>
        </div>

        {/* View Mode Toggle and Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode: Cards vs Pollutant Comparison */}
          <div className="inline-flex rounded-xl bg-[#F0EBE1] p-1 border border-[#E2DAD0] shadow-3xs">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'cards'
                  ? 'bg-[#FFFFFF] text-[#1F4E3A] shadow-xs'
                  : 'text-[#646D7D] hover:text-[#1A1F26]'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
              </svg>
              <span>Station Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('comparison')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'comparison'
                  ? 'bg-[#FFFFFF] text-[#1F4E3A] shadow-xs'
                  : 'text-[#646D7D] hover:text-[#1A1F26]'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
              </svg>
              <span>Cross-Station Comparison</span>
            </button>
          </div>

          {viewMode === 'cards' ? (
            <>
              {/* Station Filter Dropdown */}
              <div className="relative">
                <select
                  aria-label="Filter by monitoring station"
                  value={selectedStation}
                  onChange={(e) => setSelectedStation(e.target.value)}
                  className="text-xs font-semibold bg-[#FFFFFF] border border-[#DCD3C5] rounded-xl px-3 py-2 pr-8 text-[#1A1F26] hover:border-[#1F4E3A] focus:outline-none focus:ring-1 focus:ring-[#1F4E3A] transition shadow-3xs appearance-none cursor-pointer"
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

              {/* Pollutant Category Filter */}
              <div className="inline-flex rounded-xl bg-[#F0EBE1] p-1 border border-[#E2DAD0] shadow-3xs">
                <button
                  type="button"
                  onClick={() => setPollutantCategory('all')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                    pollutantCategory === 'all'
                      ? 'bg-[#FFFFFF] text-[#1F4E3A] shadow-3xs'
                      : 'text-[#646D7D] hover:text-[#1A1F26]'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setPollutantCategory('particulate')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                    pollutantCategory === 'particulate'
                      ? 'bg-[#FFFFFF] text-[#1F4E3A] shadow-3xs'
                      : 'text-[#646D7D] hover:text-[#1A1F26]'
                  }`}
                >
                  Particulates (PM)
                </button>
                <button
                  type="button"
                  onClick={() => setPollutantCategory('gas')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                    pollutantCategory === 'gas'
                      ? 'bg-[#FFFFFF] text-[#1F4E3A] shadow-3xs'
                      : 'text-[#646D7D] hover:text-[#1A1F26]'
                  }`}
                >
                  Gases
                </button>
              </div>
            </>
          ) : (
            /* Comparison Pollutant Selector */
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#6B7482] font-medium">Compare Pollutant:</span>
              <div className="relative">
                <select
                  aria-label="Select comparison pollutant"
                  value={activeComparisonPollutant}
                  onChange={(e) => setComparisonPollutant(e.target.value)}
                  className="text-xs font-bold bg-[#FFFFFF] border border-[#DCD3C5] rounded-xl px-3 py-2 pr-8 text-[#1F4E3A] hover:border-[#1F4E3A] focus:outline-none focus:ring-1 focus:ring-[#1F4E3A] transition shadow-3xs appearance-none cursor-pointer"
                >
                  {availablePollutants.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-[#6B7280]">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VIEW 1: CROSS-STATION COMPARISON MODE */}
      {viewMode === 'comparison' && (
        <div className="rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] p-5 sm:p-6 shadow-xs mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#F0EBE1] gap-2 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#1A1F26]">
                  Cross-Station Observations for {compPollutantInfo.chemicalFormula} ({compPollutantInfo.name})
                </h3>
                <span className="text-[10px] font-semibold text-[#844E18] bg-[#FAF3E8] border border-[#ECDDC5] px-2 py-0.5 rounded">
                  Raw Reported Values
                </span>
              </div>
              <p className="text-xs text-[#646D7D] mt-0.5">
                Horizontal comparison of raw reported station readings. No regulatory compliance or exceedance is evaluated.
              </p>
            </div>
          </div>

          {/* Bar Comparison Rows */}
          <div className="space-y-4">
            {comparisonData.items.map((item) => {
              const percentage =
                item.value !== null && comparisonData.maxVal > 0
                  ? Math.min(100, Math.max(8, (item.value / comparisonData.maxVal) * 100))
                  : 0;

              return (
                <div key={item.station} className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EFEAE0] hover:border-[#1F4E3A]/30 transition shadow-3xs">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#1F4E3A]" />
                      <span className="font-bold text-sm text-[#1A1F26]">
                        {item.station.replace(' - RSPCB', '')}
                      </span>
                      <span className="text-[10.5px] text-[#788190]">
                        • {item.lastUpdate} IST
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.isMissing ? (
                        <span className="text-xs font-semibold text-[#9CA3AF] bg-[#F3EFE7] px-2 py-0.5 rounded-md">
                          Sensor Inactive / No Reading
                        </span>
                      ) : (
                        <div className="text-right">
                          <span className="text-lg font-black text-[#1A1F26] tracking-tight">
                            {item.value}
                          </span>
                          <span className="text-[10px] text-[#844E18] ml-1.5 italic bg-[#FAF3E8] px-1.5 py-0.5 rounded border border-[#ECDDC5]">
                            unverified unit
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Horizontal Bar Graphic */}
                  {!item.isMissing && item.value !== null && (
                    <div
                      role="img"
                      aria-label={`${item.station.replace(' - RSPCB', '')}: ${item.value} (unit unverified) for ${compPollutantInfo.chemicalFormula}`}
                      className="w-full bg-[#EAE4D8] rounded-full h-3.5 overflow-hidden shadow-inner p-0.5"
                    >
                      <div
                        aria-hidden="true"
                        className="bg-gradient-to-r from-[#285A43] to-[#1F4E3A] h-full rounded-full transition-all duration-500 shadow-sm"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  )}

                  {/* Range footnote */}
                  {!item.isMissing && (item.min !== null || item.max !== null) && (
                    <div className="mt-2 text-[10.5px] text-[#788190] flex items-center justify-between">
                      <span>Station Range: <strong className="text-[#374151]">{item.min ?? '—'}</strong> – <strong className="text-[#374151]">{item.max ?? '—'}</strong></span>
                      {item.isStale && (
                        <span className="text-[#BA5436] font-semibold bg-[#FDF0ED] px-2 py-0.5 rounded border border-[#F4CCC4]">
                          Aging / Stale observation
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F0EBE1] text-[11px] text-[#788190] italic">
            Note: Bar lengths represent relative proportions of raw reported observations for {compPollutantInfo.chemicalFormula}. Because API units and averaging periods are unverified, bar lengths do not represent regulatory health hazard scales.
          </div>
        </div>
      )}

      {/* VIEW 2: COLLAPSIBLE & SCAN-FRIENDLY STATION CARDS */}
      {viewMode === 'cards' && (
        <div className="space-y-5">
          {filteredGroups.map((group) => {
            const visibleRecords = group.records.filter(filterPollutant);
            const isExpanded = expandedStations[group.name] !== false; // Default expanded

            return (
              <div
                key={group.name}
                className="rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] shadow-xs hover:border-[#1F4E3A]/40 transition overflow-hidden"
              >
                {/* Station Card Header / Accordion Bar */}
                <button
                  type="button"
                  onClick={() => toggleStationExpand(group.name)}
                  aria-expanded={isExpanded}
                  aria-label={`${group.name} station monitoring observations, ${isExpanded ? 'collapse' : 'expand'}`}
                  className="w-full text-left flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 sm:p-5 bg-gradient-to-r from-[#FFFFFF] to-[#FAF8F5] cursor-pointer hover:bg-[#F8F4EC] transition gap-3 border-b border-[#F0EBE1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4E3A]"
                >
                  <span className="space-y-1 block">
                    <span className="flex flex-wrap items-center gap-2">
                      <span role="heading" aria-level={3} className="text-base font-bold text-[#1A1F26] tracking-tight">
                        {group.name}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-[#EAF2EC] text-[#1F4E3A] border border-[#CCE3D3]">
                        RSPCB CAAQMS
                      </span>
                      <span className="text-xs text-[#6B7482]">
                        ({visibleRecords.length} pollutants displayed)
                      </span>
                    </span>

                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7482]">
                      {group.latitude !== null &&
                        group.latitude !== undefined &&
                        group.longitude !== null &&
                        group.longitude !== undefined && (
                          <span className="flex items-center gap-1 font-mono text-[11px]">
                            <span aria-hidden="true">📍</span>
                            <span>
                              {group.latitude.toFixed(4)}° N, {group.longitude.toFixed(4)}° E
                            </span>
                          </span>
                        )}
                      <span aria-hidden="true">•</span>
                      <span>Jaipur Urban Network</span>
                    </span>
                  </span>

                  {/* Freshness & Expand Toggle */}
                  <span className="flex items-center gap-3 self-start sm:self-auto shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        group.freshnessStatus === 'recent'
                          ? 'bg-[#EBF5EE] text-[#1F4E3A] border border-[#C5DEC9]'
                          : group.freshnessStatus === 'partially_recent'
                          ? 'bg-[#FEF6E9] text-[#9A5612] border border-[#F6E1C0]'
                          : 'bg-[#FDF0ED] text-[#BA5436] border border-[#F4CCC4]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          group.freshnessStatus === 'recent'
                            ? 'bg-[#1F4E3A]'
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
                      <span className="text-xs text-[#5D6573] hidden md:inline">
                        {group.lastUpdate} IST
                      </span>
                    )}

                    <span aria-hidden="true" className="w-7 h-7 rounded-lg bg-[#FAF7F0] border border-[#E5DECF] flex items-center justify-center text-[#555E6C]">
                      <svg
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2.2"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                      </svg>
                    </span>
                  </span>
                </button>

                {/* Pollutants Grid (Visible when expanded) */}
                {isExpanded && (
                  <div className="p-4 sm:p-5">
                    {visibleRecords.length === 0 ? (
                      <p className="text-xs text-[#6B7280] italic py-3 text-center">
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
                              className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                                avgFormatted.isMissing
                                  ? 'bg-[#FAF8F5] border-[#E8E1D5] opacity-75'
                                  : 'bg-[#FFFFFF] border-[#E5DECF] hover:border-[#1F4E3A]/40 shadow-3xs'
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-1 mb-1">
                                  <span className="text-sm font-bold text-[#1A1F26]">
                                    {info.chemicalFormula}
                                  </span>
                                  <span
                                    className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF3E8] text-[#844E18] border border-[#ECDDC5]"
                                    title="The upstream data.gov.in API feed does not declare measurement units in its schema or metadata."
                                  >
                                    Unit unverified
                                  </span>
                                </div>

                                <div className="text-[11px] text-[#646D7D] truncate mb-2" title={info.name}>
                                  {info.name}
                                </div>
                              </div>

                              <div className="my-2">
                                {avgFormatted.isMissing ? (
                                  <div className="flex flex-col">
                                    <span className="text-xl font-bold text-[#9CA3AF] tracking-tight">
                                      N/A
                                    </span>
                                    <span className="text-[10px] text-[#9CA3AF] font-medium">
                                      Sensor inactive / no reading
                                    </span>
                                  </div>
                                ) : (
                                  <div>
                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                      <span className="text-2xl font-extrabold text-[#1A1F26] tracking-tight">
                                        {avgFormatted.display}
                                      </span>
                                    </div>
                                    <div className="mt-1">
                                      <span className="text-[10px] font-medium text-[#7A5A29] bg-[#FAF3E8] border border-[#ECDDC5] px-1.5 py-0.5 rounded inline-block">
                                        Unit unverified in API metadata
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="pt-2 border-t border-[#F2ECE1] text-[10.5px] text-[#6B7280] flex items-center justify-between">
                                <span>Range:</span>
                                {minFormatted.isMissing && maxFormatted.isMissing ? (
                                  <span className="text-[#9CA3AF]">Not reported</span>
                                ) : (
                                  <span className="font-semibold text-[#2E3540]">
                                    {minFormatted.isMissing ? '—' : minFormatted.display} –{' '}
                                    {maxFormatted.isMissing ? '—' : maxFormatted.display}{' '}
                                    <span className="text-[9.5px] text-[#8A7862] italic font-normal">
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
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Standalone Statutory NAAQS (2009) Reference Table (Separated from live sensor readings) */}
      <div className="mt-8 rounded-2xl border border-[#E8E2D6] bg-[#FAF8F5] p-5 text-xs text-[#5D6573]">
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-lg bg-[#EAE2D2] text-[#1F4E3A] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
            📋
          </div>
          <div className="space-y-1.5 flex-1">
            <h4 className="font-bold text-[#1A1F26] text-sm">
              Statutory Reference: CPCB National Ambient Air Quality Standards (NAAQS 2009)
            </h4>
            <p className="leading-relaxed text-[#505763]">
              For regulatory and scientific context, official statutory Indian standards are published under CPCB NAAQS (2009). The upstream <code className="font-mono text-[#1F4E3A] bg-[#E3EDE5] px-1 py-0.5 rounded">data.gov.in</code> API does not declare measurement units or averaging periods for its live readings. Therefore, <strong className="text-[#1A1F26] font-semibold">raw readings are displayed strictly as reported and are not evaluated as statutory exceedances or compliance metrics</strong>.
            </p>
            <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E2D6]">
                <span className="font-bold text-[#1A1F26] block">PM₂.₅</span>
                <span className="text-[#6B7280]">NAAQS (24h): 60 µg/m³</span>
              </div>
              <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E2D6]">
                <span className="font-bold text-[#1A1F26] block">PM₁₀</span>
                <span className="text-[#6B7280]">NAAQS (24h): 100 µg/m³</span>
              </div>
              <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E2D6]">
                <span className="font-bold text-[#1A1F26] block">NO₂</span>
                <span className="text-[#6B7280]">NAAQS (24h): 80 µg/m³</span>
              </div>
              <div className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E2D6]">
                <span className="font-bold text-[#1A1F26] block">SO₂</span>
                <span className="text-[#6B7280]">NAAQS (24h): 80 µg/m³</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
