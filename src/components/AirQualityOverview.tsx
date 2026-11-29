'use client';

import React, { useMemo } from 'react';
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
  const meta = data?.meta;
  const records = useMemo(() => data?.records ?? [], [data?.records]);

  // 1. Unique stations derived directly from returned records
  const uniqueStations = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.station && r.station.trim()) {
        set.add(r.station.trim());
      }
    }
    return set;
  }, [records]);

  // 2. Unique pollutants derived directly from returned records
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

  // Determine view states
  const isDataAvailable = data !== null && !isLoading;
  const isInitialLoading = isLoading && data === null;
  const hasErrorNoData = !!error && data === null;

  return (
    <section className="mb-8">
      {/* Integrity & AQI Disclaimer Notice */}
      <div className="rounded-2xl border border-[#E8DFC8] bg-[#FBF8EF] p-5 sm:p-6 mb-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="p-2 rounded-xl bg-[#F0E6D0] text-[#925514] shrink-0 mt-0.5">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            </svg>
          </div>

          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#1F242B] tracking-tight">
                Individual Pollutant Concentration Feed
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#F3E7D3] text-[#864A12] border border-[#E3CEB1]">
                Composite AQI Unavailable
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#505763] leading-relaxed">
              The official composite Indian National Air Quality Index (AQI) requires strict multi-pollutant sub-index aggregation algorithms and 24-hour weighted validations mandated by CPCB guidelines.
              Because the current upstream <code className="font-mono text-xs text-[#285A43] bg-[#EAE3D2] px-1 py-0.5 rounded">data.gov.in</code> feed transmits raw individual pollutant observations directly from continuous ambient stations, <strong className="text-[#1F242B] font-semibold">AirWise does not fabricate or guess a composite AQI score or qualitative category</strong> (such as &ldquo;Good&rdquo; or &ldquo;Poor&rdquo;).
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-[#6B7280]">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#285A43]" />
                Displaying authentic sensor metrics only
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#BA5436]" />
                Units unverified in API metadata; NAAQS values provided as statutory reference only
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Focus Territory */}
        <div className="p-5 rounded-2xl border border-[#EAE3D5] bg-[#FFFFFF] shadow-2xs">
          <div className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1">
            Focus Territory
          </div>
          <div className="text-xl font-bold text-[#1D232A]">
            Jaipur
          </div>
          <div className="text-xs text-[#525B66] mt-1 flex items-center gap-1.5">
            <span>Rajasthan, India</span>
            <span className="text-[#9CA3AF]">•</span>
            <span className="text-[#285A43] font-medium">Urban Core</span>
          </div>
        </div>

        {/* Card 2: Monitoring Stations */}
        <div className="p-5 rounded-2xl border border-[#EAE3D5] bg-[#FFFFFF] shadow-2xs">
          <div className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1">
            Monitoring Stations
          </div>
          <div className="text-xl font-bold text-[#285A43]">
            {isInitialLoading
              ? 'Loading…'
              : hasErrorNoData
              ? 'Unavailable'
              : `${uniqueStations.size} Stations`}
          </div>
          <div className="text-xs text-[#525B66] mt-1">
            {isInitialLoading
              ? 'Scanning stations…'
              : hasErrorNoData
              ? 'Failed to load station data'
              : 'Continuous Ambient Stations (CAAQMS)'}
          </div>
        </div>

        {/* Card 3: Jaipur City Sensor Observations (Exact records.length, zero-safe, error-safe) */}
        <div className="p-5 rounded-2xl border border-[#EAE3D5] bg-[#FFFFFF] shadow-2xs">
          <div className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1">
            City Sensor Observations
          </div>
          <div className="text-xl font-bold text-[#1D232A]">
            {isInitialLoading
              ? 'Loading…'
              : hasErrorNoData
              ? 'Unavailable'
              : `${records.length} Observations`}
          </div>
          <div className="text-xs text-[#525B66] mt-1">
            {isInitialLoading
              ? 'Fetching observations…'
              : hasErrorNoData
              ? 'Failed to load observations'
              : records.length === 0
              ? '0 Jaipur observations displayed'
              : freshness
              ? `${records.length} Jaipur observations (${freshness.recent_count} recent · ${freshness.stale_count} stale)`
              : `${records.length} Jaipur observations displayed`}
          </div>
        </div>

        {/* Card 4: Tracked Pollutants (Unique Pollutants, strictly no hardcoded names) */}
        <div className="p-5 rounded-2xl border border-[#EAE3D5] bg-[#FFFFFF] shadow-2xs">
          <div className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-1">
            Tracked Pollutants
          </div>
          <div className="text-xl font-bold text-[#BA5436]">
            {isInitialLoading
              ? 'Loading…'
              : hasErrorNoData
              ? 'Unavailable'
              : `${uniquePollutants.length} Pollutants`}
          </div>
          <div
            className="text-[11px] text-[#525B66] mt-1 font-mono truncate"
            title={uniquePollutants.length > 0 ? uniquePollutants.join(' · ') : undefined}
          >
            {isInitialLoading
              ? 'Scanning parameters…'
              : hasErrorNoData
              ? 'Parameters unavailable'
              : uniquePollutants.length > 0
              ? uniquePollutants.join(' · ')
              : 'No pollutants reported'}
          </div>
        </div>
      </div>

      {/* Separate Upstream State Feed & Dashboard Record Counts Sub-bar */}
      {isDataAvailable && pagination && (
        <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#F6F2EC] border border-[#E7E0D3] flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-[#5D6470] gap-2">
          {/* Upstream CPCB State Feed Count */}
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                pagination.is_complete ? 'bg-[#285A43]' : 'bg-[#BA5436]'
              }`}
            />
            <span>
              <strong>Upstream CPCB State Feed:</strong>{' '}
              {pagination.is_complete ? (
                <span>
                  {pagination.total_fetched}/{pagination.total_available} state records fetched across{' '}
                  {pagination.pages_fetched} pages (Complete)
                </span>
              ) : (
                <span className="text-[#BA5436]">
                  {pagination.total_fetched}/{pagination.total_available} state records fetched (Partial
                  feed — pagination limit reached)
                </span>
              )}
            </span>
          </div>

          {/* Filtered Dashboard Count */}
          <div className="flex items-center gap-2 sm:border-l sm:border-[#DDD6CA] sm:pl-3">
            <span>
              <strong>Dashboard Filter:</strong>{' '}
              <span className="font-semibold text-[#1D232A]">
                {records.length} Jaipur observations displayed
              </span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
