'use client';

import React, { useMemo, useState } from 'react';
import { AirQualityApiResponse } from '@/types/air-quality';

interface AirQualityOverviewProps {
  data: AirQualityApiResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function AirQualityOverview({
  data,
  isLoading,
  error,
}: AirQualityOverviewProps) {
  const [isDisclaimerExpanded, setIsDisclaimerExpanded] = useState(false);
  const meta = data?.meta;
  const records = useMemo(() => data?.records ?? [], [data?.records]);

  // Unique stations derived directly from returned records
  const uniqueStations = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.station && r.station.trim()) {
        set.add(r.station.trim());
      }
    }
    return set;
  }, [records]);

  // Unique pollutants derived directly from returned records
  const uniquePollutants = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.pollutant_id && r.pollutant_id.trim()) {
        set.add(r.pollutant_id.trim());
      }
    }
    return Array.from(set).sort();
  }, [records]);

  const freshness = meta?.data_freshness;
  const pagination = meta?.pagination;

  const isDataAvailable = data !== null && !isLoading;
  const isInitialLoading = isLoading && data === null;
  const hasErrorNoData = !!error && data === null;

  return (
    <section className="mb-10" aria-label="Dashboard Overview">
      {/* City Hero & Atmospheric Intelligence Banner */}
      <div className="rounded-3xl border border-[#E4DDD0] bg-gradient-to-br from-[#FFFFFF] via-[#FAF7F2] to-[#F3EDE3] p-6 sm:p-8 mb-6 shadow-sm relative overflow-hidden">
        {/* Subtle decorative atmospheric-flow SVG contour lines */}
        <div className="absolute right-0 top-0 w-80 h-80 sm:w-96 sm:h-96 pointer-events-none opacity-40 translate-x-12 -translate-y-8" aria-hidden="true">
          <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-[#1F4E3A]">
            <path d="M50 200C100 120 180 80 280 100C380 120 420 220 380 300C340 380 220 400 140 360C60 320 0 280 50 200Z" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
            <path d="M80 180C120 110 200 70 300 90C400 110 430 200 400 280C370 360 250 380 170 340C90 300 40 250 80 180Z" stroke="currentColor" strokeWidth="1" opacity="0.2" />
            <path d="M120 160C150 100 220 65 310 80C400 95 430 180 400 250C370 320 270 350 200 320C130 290 90 220 120 160Z" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.35" />
            <circle cx="280" cy="100" r="3" fill="currentColor" opacity="0.5" />
            <circle cx="380" cy="300" r="2.5" fill="currentColor" opacity="0.5" />
            <circle cx="140" cy="360" r="3" fill="currentColor" opacity="0.4" />
          </svg>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1F4E3A] bg-[#EAF2EC] px-3 py-1 rounded-full border border-[#C5DEC9]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1F4E3A] animate-pulse" />
                Environmental Intelligence Platform
              </span>
              <span className="text-xs text-[#6B7482] font-medium">
                Continuous Ambient Telemetry
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1A1F26] tracking-tight">
              Jaipur Air Quality Telemetry
            </h1>

            <p className="text-xs sm:text-sm text-[#505763] leading-relaxed max-w-xl">
              Authentic sensor concentrations reported directly from Jaipur continuous ambient stations. Governed by a 100% deterministic rule engine—no synthetic health speculation, black-box predictions, or unsupported composite scores.
            </p>
          </div>

          {/* Compact AQI Policy Disclosure Button */}
          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsDisclaimerExpanded((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F5EFE4] text-[#844E18] hover:bg-[#EFE5D5] border border-[#E3D3BE] transition-all cursor-pointer shadow-3xs"
              aria-expanded={isDisclaimerExpanded}
            >
              <svg
                className="w-4 h-4 text-[#A15C17]"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
                />
              </svg>
              <span>Why No Composite AQI?</span>
              <svg
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isDisclaimerExpanded ? 'rotate-180' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.5"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
            <span className="text-[11px] text-[#788190] italic">
              Raw sensor concentrations displayed as reported
            </span>
          </div>
        </div>

        {/* Collapsible Scientific & Statutory Integrity Panel */}
        {isDisclaimerExpanded && (
          <div className="mt-5 pt-5 border-t border-[#E6DDD0] text-xs text-[#505763] space-y-2.5 animate-in fade-in duration-200">
            <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAF6EC] border border-[#E7DECB]">
              <div className="w-2 h-full rounded-full bg-[#844E18] shrink-0" />
              <div className="space-y-2 flex-1">
                <p className="font-bold text-[#1A1F26] text-sm">
                  Strict CPCB National Air Quality Index (NAQI) Alignment:
                </p>
                <p className="leading-relaxed">
                  The official Indian National AQI requires verified 24-hour weighted averages, multi-pollutant sub-index aggregation algorithms, and regulatory data-sufficiency validations mandated by CPCB guidelines.
                </p>
                <p className="leading-relaxed">
                  Because the current upstream <code className="font-mono text-xs text-[#1F4E3A] bg-[#E3EDE5] px-1.5 py-0.5 rounded">data.gov.in</code> API feed supplies snapshot observations with undeclared measurement units and unverified averaging periods, <strong className="text-[#1A1F26] font-semibold">AirWise refuses to fabricate or guess an unofficial composite AQI score or qualitative category</strong> (such as &ldquo;Good&rdquo; or &ldquo;Poor&rdquo;).
                </p>
                <div className="pt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#6B7482]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1F4E3A]" />
                    Authentic sensor metrics only
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#BA5436]" />
                    Statutory NAAQS (2009) units referenced separately for scientific context
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Primary KPI & Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Monitoring Territory */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] shadow-3xs hover:shadow-xs hover:border-[#1F4E3A]/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7482] uppercase tracking-wider">
                Territory
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#EAF2EC] text-[#1F4E3A] flex items-center justify-center shadow-3xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#1A1F26] tracking-tight">
              Jaipur
            </div>
          </div>
          <div className="pt-3 border-t border-[#F2ECE1] mt-3 flex items-center justify-between text-xs text-[#5D6573]">
            <span>Rajasthan, India</span>
            <span className="text-[10.5px] font-semibold text-[#1F4E3A] bg-[#EAF2EC] px-2 py-0.5 rounded">
              Urban Core
            </span>
          </div>
        </div>

        {/* Card 2: Active Monitoring Stations */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] shadow-3xs hover:shadow-xs hover:border-[#1F4E3A]/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7482] uppercase tracking-wider">
                Monitoring Stations
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#EAF2EC] text-[#1F4E3A] flex items-center justify-center shadow-3xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5" />
                </svg>
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#1F4E3A] tracking-tight">
              {isInitialLoading
                ? 'Loading…'
                : hasErrorNoData
                ? 'Unavailable'
                : `${uniqueStations.size} Stations`}
            </div>
          </div>
          <div className="pt-3 border-t border-[#F2ECE1] mt-3 text-xs text-[#5D6573] truncate">
            {isInitialLoading
              ? 'Scanning stations…'
              : hasErrorNoData
              ? 'Failed to load telemetry'
              : 'Continuous Ambient CAAQMS'}
          </div>
        </div>

        {/* Card 3: Jaipur City Sensor Observations */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] shadow-3xs hover:shadow-xs hover:border-[#1F4E3A]/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7482] uppercase tracking-wider">
                City Observations
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#EAF2EC] text-[#1F4E3A] flex items-center justify-center shadow-3xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
                </svg>
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#1A1F26] tracking-tight">
              {isInitialLoading
                ? 'Loading…'
                : hasErrorNoData
                ? 'Unavailable'
                : `${records.length} Points`}
            </div>
          </div>
          <div className="pt-3 border-t border-[#F2ECE1] mt-3 text-xs text-[#5D6573] truncate">
            {isInitialLoading
              ? 'Fetching observations…'
              : hasErrorNoData
              ? 'Failed to load points'
              : freshness
              ? `${freshness.recent_count} recent · ${freshness.stale_count} aging/stale`
              : `${records.length} total readings`}
          </div>
        </div>

        {/* Card 4: Tracked Chemical Parameters */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] shadow-3xs hover:shadow-xs hover:border-[#1F4E3A]/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7482] uppercase tracking-wider">
                Tracked Parameters
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#FAF0EC] text-[#BA5436] flex items-center justify-center shadow-3xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.942A4.5 4.5 0 0 1 15.84 17H8.16a4.5 4.5 0 0 1-2.39-.758L4.2 15.3m15.6 0-.4 2.4A2.25 2.25 0 0 1 17.18 20H6.82a2.25 2.25 0 0 1-2.22-2.3l-.4-2.4" />
                </svg>
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#BA5436] tracking-tight">
              {isInitialLoading
                ? 'Loading…'
                : hasErrorNoData
                ? 'Unavailable'
                : `${uniquePollutants.length} Pollutants`}
            </div>
          </div>
          <div
            className="pt-3 border-t border-[#F2ECE1] mt-3 text-[11px] font-mono text-[#5D6573] truncate"
            title={uniquePollutants.join(', ')}
          >
            {isInitialLoading
              ? 'Analyzing…'
              : uniquePollutants.length > 0
              ? uniquePollutants.join(' · ')
              : 'No pollutants reported'}
          </div>
        </div>
      </div>

      {/* Upstream Retrieval & Coverage Audit Strip */}
      {isDataAvailable && pagination && (
        <div className="mt-4 px-4 py-3 rounded-2xl bg-[#F6F2EC] border border-[#E7E0D3] flex flex-col md:flex-row md:items-center md:justify-between text-xs text-[#555E6C] gap-2 shadow-3xs">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                pagination.is_complete ? 'bg-[#1F4E3A]' : 'bg-[#BA5436]'
              }`}
            />
            <span>
              <strong className="font-semibold text-[#1A1F26]">Data Feed Telemetry:</strong>{' '}
              {pagination.is_complete ? (
                <span>
                  {pagination.total_fetched}/{pagination.total_available} state records fetched across {pagination.pages_fetched} pages (Complete retrieval)
                </span>
              ) : (
                <span className="text-[#BA5436]">
                  {pagination.total_fetched}/{pagination.total_available} state records fetched (Partial feed — pagination threshold reached)
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2 md:border-l md:border-[#DDD6CA] md:pl-4">
            <span className="text-[#6E7787]">Active City Scope:</span>
            <span className="font-semibold text-[#1A1F26]">
              {records.length} observations filtered for Jaipur
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
