'use client';

import React from 'react';
import { UserContext, UserRole, TransitMode, SensitivityProfile } from '@/types/recommendations';

interface UserContextSelectorProps {
  context: UserContext;
  onChange: (updated: UserContext) => void;
}

export function UserContextSelector({ context, onChange }: UserContextSelectorProps) {
  const handleRoleChange = (role: UserRole) => {
    onChange({ ...context, role });
  };

  const handleTransitChange = (transit_mode: TransitMode) => {
    onChange({ ...context, transit_mode });
  };

  const handleSensitivityChange = (sensitivity: SensitivityProfile) => {
    onChange({ ...context, sensitivity });
  };

  return (
    <section className="mb-8" id="personal-mode" aria-label="Personal Mode Context Selector">
      <div className="rounded-2xl border border-[#E8E2D6] bg-gradient-to-br from-[#FFFFFF] to-[#FAF8F5] p-5 sm:p-7 shadow-xs">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-[#F0EBE1] gap-3 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1F4E3A]" />
              <h2 className="text-lg font-bold text-[#1A1F26] tracking-tight">
                Personal Mode — Context & Routine Preferences
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-bold bg-[#EAF2EC] text-[#1F4E3A] border border-[#CCE3D3]">
                Zero Cloud Storage
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#5D6573] mt-1 max-w-2xl leading-relaxed">
              Personalize your precautionary routine plan and commute recommendations. Selections are stored strictly in browser memory (React state) and are never sent to external AI servers.
            </p>
          </div>

          <div className="text-[11px] text-[#6E7787] flex items-center gap-1.5 self-start sm:self-auto bg-[#FFFFFF] px-3 py-1.5 rounded-xl border border-[#E2DAD0] shadow-3xs">
            <span className="w-2 h-2 rounded-full bg-[#1F4E3A]" />
            <span className="font-semibold text-[#1A1F26]">Private Session Only</span>
          </div>
        </div>

        {/* 3 Main Context Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Daily Role */}
          <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EAE3D6] shadow-3xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1A1F26]">
                  1. Operational Role
                </span>
                <span className="text-[10px] text-[#6E7787]">Schedule Type</span>
              </div>
              <p className="text-xs text-[#646D7D] mb-3 leading-normal">
                Adjusts daytime campus schedule vs. corporate commute timing.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={context.role === 'student'}
                onClick={() => handleRoleChange('student')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  context.role === 'student'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <div className="text-lg mb-1">🎓</div>
                <div>
                  <div className={`text-xs font-bold ${context.role === 'student' ? 'text-white' : 'text-[#1A1F26]'}`}>
                    Student
                  </div>
                  <div className={`text-[10px] ${context.role === 'student' ? 'text-[#D7E8DC]' : 'text-[#6B7280]'}`}>
                    Campus routine
                  </div>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={context.role === 'professional'}
                onClick={() => handleRoleChange('professional')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  context.role === 'professional'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <div className="text-lg mb-1">💼</div>
                <div>
                  <div className={`text-xs font-bold ${context.role === 'professional' ? 'text-white' : 'text-[#1A1F26]'}`}>
                    Professional
                  </div>
                  <div className={`text-[10px] ${context.role === 'professional' ? 'text-[#D7E8DC]' : 'text-[#6B7280]'}`}>
                    Office schedule
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Column 2: Transit Mode */}
          <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EAE3D6] shadow-3xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1A1F26]">
                  2. Primary Commute
                </span>
                <span className="text-[10px] text-[#6E7787]">Logistics Mode</span>
              </div>
              <p className="text-xs text-[#646D7D] mb-3 leading-normal">
                Practical preparation for your specific mode of travel.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={context.transit_mode === 'walking'}
                onClick={() => handleTransitChange('walking')}
                className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  context.transit_mode === 'walking'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <span className="text-base shrink-0">🚶</span>
                <span className="text-xs font-bold truncate">Walking</span>
              </button>

              <button
                type="button"
                aria-pressed={context.transit_mode === 'cycling'}
                onClick={() => handleTransitChange('cycling')}
                className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  context.transit_mode === 'cycling'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <span className="text-base shrink-0">🚲</span>
                <span className="text-xs font-bold truncate">Cycling</span>
              </button>

              <button
                type="button"
                aria-pressed={context.transit_mode === 'public_transit'}
                onClick={() => handleTransitChange('public_transit')}
                className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  context.transit_mode === 'public_transit'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <span className="text-base shrink-0">🚇</span>
                <span className="text-xs font-bold truncate">Transit</span>
              </button>

              <button
                type="button"
                aria-pressed={context.transit_mode === 'private_vehicle'}
                onClick={() => handleTransitChange('private_vehicle')}
                className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  context.transit_mode === 'private_vehicle'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <span className="text-base shrink-0">🚗</span>
                <span className="text-xs font-bold truncate">Vehicle</span>
              </button>
            </div>
          </div>

          {/* Column 3: Health & Sensitivity Profile */}
          <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EAE3D6] shadow-3xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1A1F26]">
                  3. Sensitivity Profile
                </span>
                <span className="text-[10px] text-[#6E7787]">Private Setting</span>
              </div>
              <p className="text-xs text-[#646D7D] mb-3 leading-normal">
                Activates conservative non-pharmacological precautionary notices.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={context.sensitivity === 'normal'}
                onClick={() => handleSensitivityChange('normal')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  context.sensitivity === 'normal'
                    ? 'bg-[#1F4E3A] text-white border-[#1F4E3A] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#374151] border-[#E2DAD0] hover:border-[#1F4E3A]/40'
                }`}
              >
                <div className="text-base mb-1">🌿</div>
                <div>
                  <div className={`text-xs font-bold ${context.sensitivity === 'normal' ? 'text-white' : 'text-[#1A1F26]'}`}>
                    Standard
                  </div>
                  <div className={`text-[10px] ${context.sensitivity === 'normal' ? 'text-[#D7E8DC]' : 'text-[#6B7280]'}`}>
                    Baseline guidance
                  </div>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={context.sensitivity === 'respiratory_sensitive'}
                onClick={() => handleSensitivityChange('respiratory_sensitive')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  context.sensitivity === 'respiratory_sensitive'
                    ? 'bg-[#BA5436] text-white border-[#BA5436] shadow-xs'
                    : 'bg-[#FAF8F5] text-[#BA5436] border-[#F4CCC4] hover:bg-[#FDF0ED]'
                }`}
              >
                <div className="text-base mb-1">🫁</div>
                <div>
                  <div className={`text-xs font-bold ${context.sensitivity === 'respiratory_sensitive' ? 'text-white' : 'text-[#BA5436]'}`}>
                    Respiratory
                  </div>
                  <div className={`text-[10px] ${context.sensitivity === 'respiratory_sensitive' ? 'text-[#F9EDE8]' : 'text-[#A0452C]'}`}>
                    Conservative precautions
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
