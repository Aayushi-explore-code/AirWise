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
  // Format last retrieval time for display
  const formattedFetchTime = lastFetchedAt
    ? new Date(lastFetchedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <header className="border-b border-[#EAE4D9] bg-[#FAF8F5]/90 backdrop-blur-md sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand, Modes & Actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-4 gap-4 border-b border-[#F0EBE1] md:border-b-0">
          {/* Logo & Tagline */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#285A43] flex items-center justify-center text-white shadow-sm ring-1 ring-[#1E4433]/20">
                <svg
                  className="w-5 h-5 text-[#FAF8F5]"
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
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold tracking-tight text-[#1D232A]">
                    AirWise
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EAF2EC] text-[#285A43] border border-[#CCE3D3]">
                    Personal Mode
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] font-normal tracking-wide">
                  Your air. Your choices. Our impact.
                </p>
              </div>
            </div>

            {/* Mobile Refresh Button */}
            <div className="md:hidden">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="inline-flex items-center justify-center p-2 rounded-lg border border-[#E0D9CC] bg-[#FFFFFF] text-[#285A43] hover:bg-[#F3EFE7] active:scale-95 transition"
                title="Refresh observations"
                aria-label="Refresh observations"
              >
                <svg
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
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
              </button>
            </div>
          </div>

          {/* Location Selector & Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* City Display */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E3DCcf] bg-[#FFFFFF] shadow-2xs">
              <svg
                className="w-4 h-4 text-[#BA5436]"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                />
              </svg>
              <div className="text-left">
                <span className="block text-xs font-semibold text-[#1D232A]">
                  Jaipur, Rajasthan
                </span>
              </div>
              <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-[#F8EFE9] text-[#BA5436] border border-[#F0D8CD]">
                Pilot City
              </span>
            </div>

            {/* Desktop Refresh Button */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E3DCcf] bg-[#FFFFFF] text-xs font-medium text-[#285A43] hover:bg-[#F3EFE7] active:scale-95 transition disabled:opacity-50 shadow-2xs"
            >
              <svg
                className={`w-3.5 h-3.5 text-[#285A43] ${isLoading ? 'animate-spin' : ''}`}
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
              <span>{isLoading ? 'Updating…' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Sub-bar: Provenance, Timestamp, Freshness & Completeness */}
        <div className="py-2.5 flex flex-wrap items-center justify-between text-xs text-[#575F69] border-t border-[#F2ECE2] gap-2">
          {/* Source Attribution */}
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#285A43]" />
            <span>
              Source:{' '}
              <strong className="font-medium text-[#1D232A]">
                CPCB / data.gov.in
              </strong>{' '}
              (Official Rajasthan State Feed)
            </span>
          </div>

          {/* Freshness, Counts & Timestamp */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Freshness Badge */}
            {freshness && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                  freshness.freshness_status === 'all_recent'
                    ? 'bg-[#EBF5EE] text-[#22573F] border border-[#CCE7D4]'
                    : freshness.freshness_status === 'partially_recent'
                    ? 'bg-[#FEF6E9] text-[#9A5612] border border-[#F6E1C0]'
                    : 'bg-[#FDF0ED] text-[#A83E25] border border-[#F4CCC4]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    freshness.freshness_status === 'all_recent'
                      ? 'bg-[#2E7D56]'
                      : freshness.freshness_status === 'partially_recent'
                      ? 'bg-[#D97706]'
                      : 'bg-[#DC2626]'
                  }`}
                />
                {freshness.status_label}
              </span>
            )}

            {/* Error Badge when no data */}
            {hasError && !freshness && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#FDF0ED] text-[#A83E25] border border-[#F4CCC4]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                Feed Unavailable
              </span>
            )}

            {/* Observation Timestamp */}
            {freshness?.latest_update_raw && (
              <span>
                Observed:{' '}
                <strong className="font-medium text-[#1D232A]">
                  {freshness.latest_update_raw} IST
                </strong>
              </span>
            )}

            {/* Distinct Upstream State Feed Count & Jaipur City Count */}
            {pagination &&
              typeof pagination.total_fetched === 'number' &&
              typeof pagination.total_available === 'number' && (
                <span className="hidden sm:inline-flex items-center text-[#737C87] text-[11px] gap-1.5">
                  {pagination.is_complete ? (
                    <span className="text-[#2B6149]">
                      ✓ {pagination.total_fetched}/{pagination.total_available} state records fetched
                    </span>
                  ) : (
                    <span className="text-[#BA5436]">
                      ⚠️ Partial feed ({pagination.total_fetched}/{pagination.total_available} state records fetched)
                    </span>
                  )}
                  {typeof jaipurObservationsCount === 'number' && (
                    <span className="text-[#555D68]">
                      • {jaipurObservationsCount} Jaipur observations
                    </span>
                  )}
                </span>
              )}

            {/* Retrieval Timestamp */}
            {formattedFetchTime && (
              <span className="hidden lg:inline text-[#88919D] text-[11px]">
                Retrieved: {formattedFetchTime}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
