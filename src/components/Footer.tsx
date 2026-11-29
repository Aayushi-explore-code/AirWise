'use client';

import React from 'react';

export function Footer() {
  return (
    <footer className="border-t border-[#EAE3D6] bg-[#F4EFEA] py-10 text-xs text-[#6B7280]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#1D232A]">AirWise</span>
              <span className="text-[11px] text-[#285A43] font-medium bg-[#E8F1EC] px-2 py-0.5 rounded-full border border-[#CCE2D4]">
                India-First Urban Air-Quality Platform
              </span>
            </div>
            <p className="text-xs text-[#525B66] mt-1">
              Your air. Your choices. Our impact. Empowering students and working professionals with authentic data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <span>
              CPCB Resource ID:{' '}
              <code className="font-mono text-[#1D232A] bg-[#FFFFFF] px-1.5 py-0.5 rounded border border-[#E0D8CB]">
                3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
              </code>
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5DEC7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[11px] text-[#78818F]">
          <p>
            Data provided by Central Pollution Control Board (CPCB) via Open Government Data (data.gov.in). Standard units mapped from CPCB National Ambient Air Quality Standards (2009).
          </p>
          <p>© {new Date().getFullYear()} AirWise. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}