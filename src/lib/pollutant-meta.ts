/**
 * AirWise - Pollutant Metadata & Upstream Schema Constraints
 *
 * Mandatory Presentation Correction:
 * 1. The data.gov.in / CPCB API resource does NOT provide a unit column in its response payload.
 * 2. Statutory CPCB NAAQS (2009) units (µg/m³ and mg/m³ for CO) are statutory regulatory benchmarks,
 *    NOT verified API metadata.
 * 3. All raw numeric readings must be explicitly labeled with "Unit unverified in API metadata".
 */

export interface PollutantInfo {
  id: string;
  chemicalFormula: string;
  name: string;
  shortName: string;
  statutoryBenchmarkUnit: string;
  isUnitUnverifiedInApi: true;
  unitNotice: string;
  description: string;
  healthContext: string;
}

export const UNIT_UNVERIFIED_LABEL = 'Unit unverified in API metadata';

export const POLLUTANT_METADATA: Record<string, PollutantInfo> = {
  'PM2.5': {
    id: 'PM2.5',
    chemicalFormula: 'PM₂.₅',
    name: 'Fine Particulate Matter',
    shortName: 'PM2.5',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Fine inhalable particles with diameters 2.5 micrometers and smaller.',
    healthContext: 'Can penetrate deep into the lungs and enter the bloodstream.',
  },
  PM10: {
    id: 'PM10',
    chemicalFormula: 'PM₁₀',
    name: 'Respirable Particulate Matter',
    shortName: 'PM10',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Inhalable particles with diameters 10 micrometers and smaller (e.g. road dust).',
    healthContext: 'Irritates eyes, nose, throat, and respiratory tract.',
  },
  NO2: {
    id: 'NO2',
    chemicalFormula: 'NO₂',
    name: 'Nitrogen Dioxide',
    shortName: 'NO2',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Gaseous pollutant formed primarily from vehicular emissions and power plants.',
    healthContext: 'Aggravates respiratory conditions such as asthma.',
  },
  SO2: {
    id: 'SO2',
    chemicalFormula: 'SO₂',
    name: 'Sulfur Dioxide',
    shortName: 'SO2',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Pungent toxic gas produced by combustion of fossil fuels and industrial activity.',
    healthContext: 'Causes coughing, wheezing, and shortness of breath.',
  },
  CO: {
    id: 'CO',
    chemicalFormula: 'CO',
    name: 'Carbon Monoxide',
    shortName: 'CO',
    statutoryBenchmarkUnit: 'mg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Colorless, odorless gas resulting from incomplete combustion of fuels.',
    healthContext: 'Reduces oxygen delivery to the body’s organs and tissues.',
  },
  OZONE: {
    id: 'OZONE',
    chemicalFormula: 'O₃',
    name: 'Ground-Level Ozone',
    shortName: 'Ozone',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Secondary photochemical pollutant formed by sunlight reacting with NOx and VOCs.',
    healthContext: 'Triggers chest pain, coughing, and airway inflammation.',
  },
  NH3: {
    id: 'NH3',
    chemicalFormula: 'NH₃',
    name: 'Ammonia',
    shortName: 'Ammonia',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Alkaline gas arising from agricultural runoff, sewage, and industrial processes.',
    healthContext: 'Causes eye and respiratory irritation.',
  },
  PB: {
    id: 'PB',
    chemicalFormula: 'Pb',
    name: 'Lead',
    shortName: 'Lead',
    statutoryBenchmarkUnit: 'µg/m³',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Heavy metal particulate emitted by industrial processes and smelting.',
    healthContext: 'Accumulates in blood, bones, and tissues.',
  },
};

/**
 * Returns metadata for a given pollutant ID.
 */
export function getPollutantInfo(pollutantId: string): PollutantInfo {
  const normalizedKey = pollutantId.trim().toUpperCase();
  if (POLLUTANT_METADATA[normalizedKey]) {
    return POLLUTANT_METADATA[normalizedKey];
  }

  return {
    id: pollutantId,
    chemicalFormula: pollutantId,
    name: pollutantId,
    shortName: pollutantId,
    statutoryBenchmarkUnit: 'Unspecified',
    isUnitUnverifiedInApi: true,
    unitNotice: UNIT_UNVERIFIED_LABEL,
    description: 'Observation metric reported by CAAQMS station.',
    healthContext: 'Monitoring parameter.',
  };
}

export interface FormattedReading {
  display: string;
  unitNotice: string;
  statutoryBenchmarkUnit: string;
  isMissing: boolean;
  statusText: string;
}

/**
 * Formats a reading value, carefully distinguishing missing/null from 0.
 * Explicitly surfaces the unverified unit label.
 */
export function formatReading(value: number | null, statutoryBenchmarkUnit?: string): FormattedReading {
  const benchmark = statutoryBenchmarkUnit || 'Unspecified';

  if (value === null || value === undefined) {
    return {
      display: 'N/A',
      unitNotice: UNIT_UNVERIFIED_LABEL,
      statutoryBenchmarkUnit: benchmark,
      isMissing: true,
      statusText: 'Sensor inactive / no reading',
    };
  }

  // Value is a verified number (including 0)
  return {
    display: value.toLocaleString('en-IN', { maximumFractionDigits: 1 }),
    unitNotice: UNIT_UNVERIFIED_LABEL,
    statutoryBenchmarkUnit: benchmark,
    isMissing: false,
    statusText: 'Active sensor observation',
  };
}
