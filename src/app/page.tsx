'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { AirQualityApiResponse } from '@/types/air-quality';
import { UserContext } from '@/types/recommendations';
import { evaluateDataQuality, generateRecommendations } from '@/lib/recommendation-engine';
import { Header } from '@/components/Header';
import { AirQualityOverview } from '@/components/AirQualityOverview';
import { StationReadings } from '@/components/StationReadings';
import { UserContextSelector } from '@/components/UserContextSelector';
import { DailyGuidance } from '@/components/DailyGuidance';
import { Footer } from '@/components/Footer';

export default function PersonalModeDashboard() {
  const [data, setData] = useState<AirQualityApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | undefined>(undefined);

  // Session-only user context state (strictly in-memory, zero persistence to disk)
  const [userContext, setUserContext] = useState<UserContext>({
    role: 'student',
    transit_mode: 'walking',
    sensitivity: 'normal',
  });

  // Pure deterministic recommendations evaluated from already-fetched data
  const recommendations = useMemo(() => {
    if (!data?.records) return null;
    const quality = evaluateDataQuality(data.records, {
      pagination: data.meta?.pagination,
    });
    return generateRecommendations(userContext, quality);
  }, [data, userContext]);

  // Initial load inside effect without synchronous setState
  useEffect(() => {
    let isCancelled = false;

    async function loadInitialData() {
      try {
        const response = await fetch('/api/air-quality?city=Jaipur', {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
          cache: 'no-store',
        });

        const json = await response.json();

        if (isCancelled) return;

        if (!response.ok || !json.success) {
          const errorMsg =
            json?.error?.message ||
            'Failed to retrieve air quality data from the server.';
          setData(null);
          setError(errorMsg);
        } else {
          setData(json as AirQualityApiResponse);
          setLastFetchedAt(new Date().toISOString());
          setError(null);
        }
      } catch (err: unknown) {
        if (isCancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Network error while fetching air quality readings.';
        setData(null);
        setError(message);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Manual refresh handler triggered by user action
  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/air-quality?city=Jaipur', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        const errorMsg =
          json?.error?.message ||
          'Failed to retrieve air quality data from the server.';
        setData(null);
        setError(errorMsg);
      } else {
        setData(json as AirQualityApiResponse);
        setLastFetchedAt(new Date().toISOString());
        setError(null);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while fetching air quality readings.';
      setData(null);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1D232A]">
      {/* Header with Navigation, Location, Counts & Freshness */}
      <Header
        freshness={data?.meta?.data_freshness}
        pagination={data?.meta?.pagination}
        jaipurObservationsCount={data ? data.records.length : undefined}
        hasError={!!error && data === null}
        lastFetchedAt={lastFetchedAt}
        isLoading={isLoading}
        onRefresh={handleRefresh}
      />

      {/* Main Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Section 1: Overview & AQI Notice with Loading, Error and Zero States */}
        <AirQualityOverview
          data={data}
          isLoading={isLoading}
          error={error}
        />

        {/* Section 2: Continuous Station Monitoring Readings */}
        <StationReadings
          records={data?.records ?? []}
          isLoading={isLoading}
          error={error}
          onRetry={handleRefresh}
        />

        {/* Section 3: Personal Mode User Context Selector */}
        <UserContextSelector
          context={userContext}
          onChange={setUserContext}
        />

        {/* Section 4: Daily Guidance & Personal Action Plans */}
        <DailyGuidance
          recommendations={recommendations}
          isLoading={isLoading}
        />
      </main>

      {/* Footer & Data Provenance */}
      <Footer />
    </div>
  );
}
