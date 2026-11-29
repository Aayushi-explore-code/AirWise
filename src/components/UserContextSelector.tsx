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
    <div className="rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF] p-5 sm:p-6 mb-8 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[#F0EBE1] gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[#1D232A] uppercase tracking-wider">
              Personal Mode Context Selector
            </h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EBF5EE] text-[#285A43] border border-[#CCE7D4]">
              Session-Only State
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Tailor daily routine and commute preparation. Selections reside in memory during this browser session only.
          </p>
        </div>

        <div className="text-[11px] text-[#788190] flex items-center gap-1.5 self-start sm:self-auto bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#EAE3D6]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#285A43]" />
          <span>Zero External AI Storage</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* 1. Daily Role Selector */}
        <div>
          <label className="block text-xs font-semibold text-[#1D232A] mb-1.5">
            Operational Role
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleRoleChange('student')}
              className={`px-3 py-2 rounded-xl text-xs font-medium border text-center transition ${
                context.role === 'student'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              🎓 Student
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('professional')}
              className={`px-3 py-2 rounded-xl text-xs font-medium border text-center transition ${
                context.role === 'professional'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              💼 Professional
            </button>
          </div>
        </div>

        {/* 2. Transit Mode Selector */}
        <div>
          <label className="block text-xs font-semibold text-[#1D232A] mb-1.5">
            Primary Commute Mode
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleTransitChange('walking')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                context.transit_mode === 'walking'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              🚶 Walking
            </button>
            <button
              type="button"
              onClick={() => handleTransitChange('cycling')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                context.transit_mode === 'cycling'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              🚲 Cycling
            </button>
            <button
              type="button"
              onClick={() => handleTransitChange('public_transit')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                context.transit_mode === 'public_transit'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              🚇 Public Transit
            </button>
            <button
              type="button"
              onClick={() => handleTransitChange('private_vehicle')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                context.transit_mode === 'private_vehicle'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              🚗 Private Vehicle
            </button>
          </div>
        </div>

        {/* 3. Sensitivity Profile */}
        <div>
          <label className="block text-xs font-semibold text-[#1D232A] mb-1.5">
            Sensitivity Profile (Private)
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSensitivityChange('normal')}
              className={`px-3 py-2 rounded-xl text-xs font-medium border text-center transition ${
                context.sensitivity === 'normal'
                  ? 'bg-[#285A43] text-white border-[#285A43] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#47505C] border-[#E2DBD0] hover:border-[#285A43]/50'
              }`}
            >
              Standard Profile
            </button>
            <button
              type="button"
              onClick={() => handleSensitivityChange('respiratory_sensitive')}
              className={`px-3 py-2 rounded-xl text-xs font-medium border text-center transition ${
                context.sensitivity === 'respiratory_sensitive'
                  ? 'bg-[#BA5436] text-white border-[#BA5436] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#BA5436] border-[#F4CCC4] hover:bg-[#FDF0ED]'
              }`}
            >
              Respiratory Sensitive
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
