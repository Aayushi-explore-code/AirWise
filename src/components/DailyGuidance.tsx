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
        badge: 'bg-[#EBF5EE] text-[#1F4E3A] border-[#C5DEC9]',
        dot: 'bg-[#1F4E3A]',
        label: 'High Data Confidence',
        subtitle: 'Meets Freshness & Station Spread Heuristics',
      };
    case 'MODERATE':
      return {
        badge: 'bg-[#FEF6E9] text-[#9A5612] border-[#F6E1C0]',
        dot: 'bg-[#D97706]',
        label: 'Moderate Data Confidence',
        subtitle: 'Aging Telemetry or Parameter Fallback Heuristic',
      };
    case 'PROVISIONAL':
      return {
        badge: 'bg-[#FDF0ED] text-[#BA5436] border-[#F4CCC4]',
        dot: 'bg-[#BA5436]',
        label: 'Provisional Data',
        subtitle: 'Telemetry Outside Freshness or Station Thresholds',
      };
    case 'UNAVAILABLE':
    default:
      return {
        badge: 'bg-[#F3EFE7] text-[#6B7280] border-[#E5DECF]',
        dot: 'bg-[#9CA3AF]',
        label: 'Data Unavailable',
        subtitle: 'Awaiting Valid Observations',
      };
  }
}

export function DailyGuidance({ recommendations, isLoading }: DailyGuidanceProps) {
  const quality = recommendations?.data_quality;
  const status = quality?.status ?? 'UNAVAILABLE';
  const badgeStyle = getStatusBadgeClasses(status);

  // Icon mapping for action card categories
  const getCardIcon = (contextLabel: string, index: number) => {
    const label = contextLabel.toLowerCase();
    if (label.includes('role') || label.includes('student') || label.includes('professional')) {
      return (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      );
    }
    if (label.includes('transit') || label.includes('commute') || label.includes('walking') || label.includes('cycling')) {
      return (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" />
        </svg>
      );
    }
    if (label.includes('indoor') || label.includes('routine')) {
      return (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
      );
    }
    return (
      <span className="font-bold text-xs">{index + 1}</span>
    );
  };

  return (
    <section className="mb-10" id="daily-guidance" aria-label="Personal Mode Daily Guidance">
      <div className="rounded-2xl border border-[#E8E2D6] bg-[#FFFFFF] p-6 sm:p-8 shadow-xs">
        {/* Section Header & Data Confidence Badge */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between pb-6 border-b border-[#F0EBE1] gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1F4E3A]" />
              <h2 className="text-xl font-bold text-[#1A1F26] tracking-tight">
                Daily Guidance & Personal Action Plan
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-bold bg-[#EAF2EC] text-[#1F4E3A] border border-[#CCE3D3]">
                Deterministic Rule Engine Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#5D6573] max-w-2xl leading-relaxed">
              Objective, evidence-based recommendations generated from pre-approved deterministic templates and authentic ambient station observations. No ungrounded clinical claims or black-box generative AI advice.
            </p>
          </div>

          {/* Data Quality Status Pill */}
          <div className="self-start lg:self-auto shrink-0">
            <div
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${badgeStyle.badge} shadow-3xs`}
              title={quality?.explanation || 'Data Quality Status'}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${badgeStyle.dot} shrink-0`} />
              <div>
                <span className="block leading-none">{badgeStyle.label}</span>
                <span className="text-[10px] font-normal opacity-80 mt-0.5 block leading-none">
                  {badgeStyle.subtitle}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Data Quality Status Explanation Panel */}
        {quality && (
          <div className="mt-5 p-4 rounded-xl border border-[#EAE2D2] bg-[#FAF8F5] text-xs text-[#505763]">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-lg bg-[#EAE2D2] text-[#1F4E3A] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                ℹ
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#1A1F26]">
                    AirWise Defined Heuristic Evaluation:
                  </span>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#EAF2EC] text-[#1F4E3A]">
                    {badgeStyle.label}
                  </span>
                </div>
                <p className="leading-relaxed text-[#374151]">
                  {quality.explanation}
                </p>
                <p className="text-[11px] text-[#788190] leading-relaxed italic border-t border-[#F0EBE1] pt-1.5">
                  Notice: Data Confidence evaluates telemetry freshness, station coverage, and numeric spread under AirWise software heuristics. It does not certify official regulatory compliance or assess individual medical risk.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && !recommendations && (
          <div className="py-12 text-center text-xs text-[#6B7280]">
            Evaluating continuous station telemetry and compiling personalized action plan…
          </div>
        )}

        {/* Dynamic Action Cards Grid */}
        {recommendations && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-6">
            {recommendations.action_cards.map((card, index) => (
              <div
                key={card.id}
                className="p-5 rounded-2xl border border-[#E8E2D6] bg-gradient-to-b from-[#FFFFFF] to-[#FAF8F5] hover:border-[#1F4E3A]/40 transition-all shadow-3xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="w-9 h-9 rounded-xl bg-[#EAF2EC] text-[#1F4E3A] flex items-center justify-center font-bold text-sm shadow-3xs">
                      {getCardIcon(card.context_label, index)}
                    </div>
                    <span className="text-[10.5px] font-bold text-[#555E6C] bg-[#EFEAE0] px-2.5 py-1 rounded-md border border-[#E5DECF]">
                      {card.context_label}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#1A1F26] mb-2 leading-snug">
                    {card.title}
                  </h3>

                  <p className="text-xs text-[#525B66] leading-relaxed">
                    {card.guidance}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0EBE1] mt-4 flex items-center justify-between text-[10.5px] text-[#788190]">
                  <span>Action Directive</span>
                  <span className="font-semibold text-[#1F4E3A]">Step {index + 1} of 3</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Precautionary Health Notice (Quarantined, Non-Pharmacological) */}
        {recommendations?.health_notice && (
          <div className="mt-6 p-5 sm:p-6 rounded-2xl border border-[#F4CCC4] bg-gradient-to-br from-[#FDF4F2] to-[#FAF0ED] text-[#1A1F26] shadow-3xs">
            <div className="flex items-start gap-4">
              <div className="p-2.5 rounded-xl bg-[#FCE6E2] text-[#BA5436] shrink-0 mt-0.5 shadow-3xs">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                </svg>
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-[#BA5436]">
                    {recommendations.health_notice.title}
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F8E2DC] text-[#BA5436] border border-[#F0C9BE]">
                    Non-Pharmacological Precaution
                  </span>
                </div>
                <p className="text-xs text-[#525B66] leading-relaxed">
                  {recommendations.health_notice.guidance}
                </p>
                <p className="text-[10.5px] text-[#788190] italic pt-1">
                  Disclaimer: AirWise does not provide medical diagnoses or medication dosage schedules. Consult your licensed healthcare provider for individualized management.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Visually Distinct Container: Environmental Stewardship & Sustainable Transit */}
        {recommendations?.stewardship_card && (
          <div className="mt-6 p-5 sm:p-6 rounded-2xl border border-[#C5DEC9] bg-gradient-to-br from-[#F3F8F5] to-[#EBF4EE] text-[#1A1F26] shadow-3xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#1F4E3A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs">
                  🌱
                </div>
                <h4 className="text-sm font-bold text-[#1F4E3A]">
                  {recommendations.stewardship_card.title}
                </h4>
              </div>
              <span className="text-[10.5px] font-bold text-[#1F4E3A] bg-[#DDEEE2] border border-[#BFDFCA] px-2.5 py-0.5 rounded-md self-start sm:self-auto">
                {recommendations.stewardship_card.context_label}
              </span>
            </div>
            <p className="text-xs text-[#3E5245] leading-relaxed max-w-3xl">
              {recommendations.stewardship_card.guidance}
            </p>
            <div className="mt-3 pt-2.5 border-t border-[#CCE2D3] text-[10.5px] text-[#55705E] flex items-center gap-1.5">
              <span>ℹ</span>
              <span>
                General environmental awareness suggestion. Distinct from sensor-derived personal exposure guidance.
              </span>
            </div>
          </div>
        )}

        {/* Mandatory Upstream Data Metadata Notice */}
        <div className="mt-6 pt-4 border-t border-[#F2ECE1] text-[11px] text-[#788190] leading-normal flex items-start gap-2.5">
          <span className="text-[#844E18] font-bold text-sm shrink-0 leading-none mt-0.5">⚠️</span>
          <span>
            {recommendations?.unverified_units_disclaimer ||
              'Data Notice: The upstream data.gov.in API feed reports numerical observations without declared measurement units or averaging periods in its metadata.'}
          </span>
        </div>
      </div>
    </section>
  );
}
