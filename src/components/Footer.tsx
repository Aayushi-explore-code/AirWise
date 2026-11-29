'use client';

import React from 'react';

export function Footer() {
  return (
    <footer className="border-t border-[#E8E2D6] bg-[#F4EFEA] py-12 text-xs text-[#6B7280]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2.5">
              <span className="text-base font-extrabold text-[#1A1F26] tracking-tight">
                AirWise
              </span>
              <span className="text-[11px] text-[#1F4E3A] font-semibold bg-[#EAF2EC] px-2.5 py-0.5 rounded-full border border-[#CCE3D3]">
                India-First Urban Air-Quality Platform
              </span>
            </div>
            <p className="text-xs text-[#5D6573] leading-relaxed">
              Your air. Your choices. Our impact. Empowering students, professionals, and communities with authentic ambient air data, deterministic guidance, and absolute session privacy.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-[#5D6573]">
            <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E2DAD0] shadow-3xs">
              <div className="text-[10px] uppercase font-bold text-[#6B7280] mb-0.5">
                Official Government Resource
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#1A1F26]">CPCB CAAQMS</span>
                <code className="font-mono text-[11px] text-[#1F4E3A] bg-[#FAF8F5] px-1.5 py-0.5 rounded border border-[#E8E2D6]">
                  3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
                </code>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-[#E5DEC7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[11px] text-[#788190]">
          <p className="max-w-2xl leading-normal">
            Ambient telemetry published by Central Pollution Control Board (CPCB) and Rajasthan State Pollution Control Board (RSPCB) via Open Government Data (data.gov.in). Standard benchmark units referenced from CPCB National Ambient Air Quality Standards (2009).
          </p>
          <p className="shrink-0 font-medium">© {new Date().getFullYear()} AirWise. Challenge 6 Submission.</p>
        </div>
      </div>
    </footer>
  );
}
