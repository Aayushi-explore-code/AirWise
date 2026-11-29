'use client';

import React from 'react';
import { DataFreshnessInfo, PaginationInfo } from '@/types/air-quality';

interface HeaderProps {
  freshness?: DataFreshnessInfo;
  pagination?: PaginationInfo;
  jaipurObservationsCount?: number;
  hasError?: boolean;
  lastFetchedAt?: string;
  isLoading: boolean;
  onRefresh: () => void;
}

export function Header({
  freshness,
  pagination,
  jaipurObservationsCount,
  hasError,
  lastFetchedAt,
  isLoading,
  onRefresh,
}: HeaderProps) {
  const formattedFetchTime = lastFetchedAt
    ? new Date(lastFetchedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E8E2D6] bg-[#FAF8F5]/95 backdrop-blur-md transition-shadow shadow-[0_2px_8px_-3px_rgba(26,31,38,0.05)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Header Bar */}
        <div className="flex items-center justify-between h-16 sm:h-18 gap-4">
          {/* Left: Brand Identity */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-gradient-to-br from-[#1F4E3A] to-[#285A43] flex items-center justify-center text-white shadow-sm ring-1 ring-[#1F4E3A]/20 shrink-0">
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-[#FAF8F5]"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.2"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
                />
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1A1F26]">
                  AirWise
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#EAF2EC] text-[#1F4E3A] border border-[#C5DEC9]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1F4E3A]" />
                  Personal Mode
                </span>
              </div>
              <p className="hidden sm:block text-xs text-[#5D6470] font-normal tracking-wide truncate">
                Your air. Your choices. Our impact.
              </p>
            </div>
          </div>

          {/* Right: Location, Quick Refresh & Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Location Pill */}
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#E2DAD0] bg-[#FFFFFF] shadow-xs text-left">
              <div className="w-2 h-2 rounded-full bg-[#BA5436] animate-pulse shrink-0" />
              <div className="leading-tight">
                <span className="block text-xs font-bold text-[#1A1F26] leading-none">
                  Jaipur
                </span>
                <span className="text-[10px] text-[#6E7787] hidden sm:block">
                  Rajasthan, IN
                </span>
              </div>
              <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-[#F9EDE8] text-[#BA5436] border border-[#F2D2C6]">
                Pilot
              </span>
            </div>

            {/* Refresh Button with Spinner & Loading State */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border border-[#DCD3C5] bg-[#FFFFFF] text-xs font-semibold text-[#1F4E3A] hover:bg-[#F3EEE5] hover:border-[#1F4E3A]/40 active:scale-95 transition-all disabled:opacity-50 shadow-xs cursor-pointer"
              title="Refresh government ambient station observations"
              aria-label="Refresh observations"
            >
              <svg
                className={`w-3.5 h-3.5 text-[#1F4E3A] ${isLoading ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.2"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              <span className="hidden sm:inline">
                {isLoading ? 'Updating…' : 'Refresh'}
              </span>
            </button>
          </div>
        </div>

        {/* Secondary Metadata Strip */}
        <div className="py-2 border-t border-[#EDE7DC] flex flex-wrap items-center justify-between text-[11.5px] text-[#555E6C] gap-y-1.5 gap-x-4">
          {/* Source Attribution */}
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1F4E3A]" />
            <span>
              Official Feed:{' '}
              <strong className="font-semibold text-[#1A1F26]">
                CPCB / data.gov.in
              </strong>{' '}
              <span className="text-[#6E7787] hidden md:inline">(Rajasthan State CAAQMS)</span>
            </span>
          </div>

          {/* Freshness, Observed Time & Counts */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {/* Freshness Badge */}
            {freshness && (
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                  freshness.freshness_status === 'all_recent'
                    ? 'bg-[#EBF5EE] text-[#1F4E3A] border border-[#C5DEC9]'
                    : freshness.freshness_status === 'partially_recent'
                    ? 'bg-[#FEF6E9] text-[#9A5612] border border-[#F6E1C0]'
                    : 'bg-[#FDF0ED] text-[#BA5436] border border-[#F4CCC4]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    freshness.freshness_status === 'all_recent'
                      ? 'bg-[#1F4E3A]'
                      : freshness.freshness_status === 'partially_recent'
                      ? 'bg-[#D97706]'
                      : 'bg-[#BA5436]'
                  }`}
                />
                {freshness.status_label}
              </span>
            )}

            {hasError && !freshness && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#FDF0ED] text-[#BA5436] border border-[#F4CCC4]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#BA5436]" />
                Feed Unavailable
              </span>
            )}

            {/* Observation Timestamp */}
            {freshness?.latest_update_raw && (
              <span className="hidden sm:inline">
                Observed:{' '}
                <strong className="font-semibold text-[#1A1F26]">
                  {freshness.latest_update_raw} IST
                </strong>
              </span>
            )}

            {/* Pagination & Count */}
            {pagination && (
              <span className="hidden lg:inline text-[#6B7482]">
                {pagination.is_complete ? (
                  <span className="text-[#1F4E3A]">
                    ✓ {pagination.total_fetched}/{pagination.total_available} state records
                  </span>
                ) : (
                  <span className="text-[#BA5436]">
                    ⚠️ Partial ({pagination.total_fetched}/{pagination.total_available} records)
                  </span>
                )}
                {typeof jaipurObservationsCount === 'number' && (
                  <span> • {jaipurObservationsCount} Jaipur observations</span>
                )}
              </span>
            )}

            {/* Local Client Retrieval Timestamp */}
            {formattedFetchTime && (
              <span className="text-[#788190] text-[10.5px]">
                Sync: {formattedFetchTime}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
