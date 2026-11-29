'use client';

import React from 'react';
import { PersonalModeRecommendations, DataQualityStatus } from '@/types/recommendations';

interface DailyGuidanceProps {
  recommendations: PersonalModeRecommendations | null;
  isLoading?: boolean;
}

function getStatusBadgeClasses(status: DataQualityStatus) {
  switch (status) {
    case 'HIGH':
      return {
        badge: 'bg-[#EBF5EE] text-[#285A43] border-[#CCE7D4]',
        dot: 'bg-[#285A43]',
        label: 'High Data Confidence',
      };
    case 'MODERATE':
      return {
        badge: 'bg-[#FEF6E9] text-[#9A5612] border-[#F6E1C0]',
        dot: 'bg-[#D97706]',
        label: 'Moderate Data Confidence',
      };
    case 'PROVISIONAL':
      return {
        badge: 'bg-[#FDF0ED] text-[#BA5436] border-[#F4CCC4]',
        dot: 'bg-[#BA5436]',
        label: 'Provisional',
      };
    case 'UNAVAILABLE':
    default:
      return {
        badge: 'bg-[#F3EFE7] text-[#6B7280] border-[#E5DECF]',
        dot: 'bg-[#9CA3AF]',
        label: 'Unavailable',
      };
  }
}

export function DailyGuidance({ recommendations, isLoading }: DailyGuidanceProps) {
  const quality = recommendations?.data_quality;
  const status = quality?.status ?? 'UNAVAILABLE';
  const badgeStyle = getStatusBadgeClasses(status);

  return (
    <section className="mb-10" aria-label="Personal Mode Daily Guidance">
      <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-6 sm:p-8 shadow-2xs">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-[#F0EBE1] gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-1">
              <h2 className="text-lg font-bold text-[#1D232A] tracking-tight">
                Daily Guidance & Personal Action Plan
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EBF5EE] text-[#285A43] border border-[#CCE7D4]">
                Deterministic Engine Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#5D6573] max-w-2xl leading-relaxed">
              Tailored routine, commute, and indoor lifestyle guidance derived from deterministic rules and ambient government telemetry. No synthetic AI claims or ungrounded health thresholds.
            </p>
          </div>

          {/* Data Quality Status Badge */}
          <div className="self-start sm:self-auto shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${badgeStyle.badge}`}
              title={quality?.explanation || 'Data Quality Status'}
            >
              <span className={`w-2 h-2 rounded-full ${badgeStyle.dot}`} />
              {badgeStyle.label}
            </span>
          </div>
        </div>

        {/* Data Quality Explanation Banner */}
        {quality && (
          <div className="mt-5 p-4 rounded-xl border border-[#EAE2D2] bg-[#FAF7F0] text-xs text-[#4F5763]">
            <div className="flex items-start gap-2.5">
              <span className="text-[#285A43] font-bold text-sm leading-none mt-0.5">ℹ</span>
              <div className="space-y-1">
                <p className="font-medium text-[#1D232A] leading-relaxed">
                  {quality.explanation}
                </p>
                <p className="text-[11px] text-[#788190] leading-normal italic">
                  {quality.disclaimer}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && !recommendations && (
          <div className="py-12 text-center text-xs text-[#6B7280]">
            Evaluating ambient telemetry and generating action plans…
          </div>
        )}

        {/* Dynamic Action Cards Grid */}
        {recommendations && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-6">
            {recommendations.action_cards.map((card, index) => (
              <div
                key={card.id}
                className="p-5 rounded-xl border border-[#EFEAE0] bg-[#FAF8F5] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-7 h-7 rounded-lg bg-[#EBF5EE] text-[#285A43] flex items-center justify-center font-bold text-xs">
                      {index + 1}
                    </div>
                    <span className="text-[10px] font-semibold text-[#6B7280] bg-[#EDE7DA] px-2 py-0.5 rounded">
                      {card.context_label}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#1D232A] mb-1.5">
                    {card.title}
                  </h3>
                  <p className="text-xs text-[#525B66] leading-relaxed">
                    {card.guidance}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Precautionary Health Notice (Quarantined, Non-Pharmacological) */}
        {recommendations?.health_notice && (
          <div className="mt-6 p-5 rounded-xl border border-[#F4CCC4] bg-[#FDF2F0] text-[#1D232A]">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[#FCE6E2] text-[#BA5436] shrink-0 mt-0.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                </svg>
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[#BA5436]">
                  {recommendations.health_notice.title}
                </h4>
                <p className="text-xs text-[#5D6470] leading-relaxed">
                  {recommendations.health_notice.guidance}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Separate Container: Environmental Stewardship & Sustainable Transit */}
        {recommendations?.stewardship_card && (
          <div className="mt-6 p-5 rounded-xl border border-[#D5E6DC] bg-[#F4F9F6] text-[#1D232A]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#285A43]" />
                <h4 className="text-sm font-bold text-[#285A43]">
                  {recommendations.stewardship_card.title}
                </h4>
              </div>
              <span className="text-[10px] font-semibold text-[#285A43] bg-[#E0EFE6] px-2 py-0.5 rounded self-start sm:self-auto">
                {recommendations.stewardship_card.context_label}
              </span>
            </div>
            <p className="text-xs text-[#4F5B54] leading-relaxed">
              {recommendations.stewardship_card.guidance}
            </p>
          </div>
        )}

        {/* Mandatory Upstream Data Notice */}
        <div className="mt-6 pt-4 border-t border-[#F2ECE1] text-[11px] text-[#7B8390] leading-normal flex items-start gap-2">
          <span className="text-[#8C5E28] font-bold">⚠️</span>
          <span>
            {recommendations?.unverified_units_disclaimer ||
              'Data Notice: The upstream data.gov.in API feed reports numerical observations without declared measurement units or averaging periods in its metadata.'}
          </span>
        </div>
      </div>
    </section>
  );
}
