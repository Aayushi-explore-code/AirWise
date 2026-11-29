/**
 * AirWise - Deterministic Precautionary Rules & Action Templates
 * Milestones 1 & 2: Pure deterministic template engine (No GenAI dependencies)
 *
 * Constraints:
 * 1. Zero threshold-triggered health claims from unverified units or unknown averaging periods.
 * 2. Indoor ventilation awareness is strictly educational non-sensor guidance, NEVER an instruction to ventilate based on station readings.
 * 3. Transit mode and role personalize generic lifestyle suggestions only, never implying a sensor-derived exposure or safety advantage.
 * 4. Respiratory sensitivity advice is non-pharmacological and strictly refers to personal physician action plans (no medication instructions).
 * 5. Environmental stewardship is kept distinct from personal exposure protection.
 */

import { UserRole, TransitMode, ActionCard } from '@/types/recommendations';

export const UNVERIFIED_UNITS_DISCLAIMER =
  'Data Notice: The upstream data.gov.in API feed reports numerical observations without declared measurement units or averaging periods in its metadata. Numeric readings are shown as reported; statutory regulatory exceedances or official AQI classifications cannot be determined from this feed.';

export const DATA_QUALITY_DISCLAIMER =
  'Data Confidence reflects measurement freshness, parameter completeness, and monitoring station density from government telemetry. This rating evaluates data quality and sensor confidence only, NOT air pollution severity or health risk.';

/**
 * Pre-approved deterministic templates for user roles (Student vs. Working Professional).
 * Strictly generic lifestyle & routine suggestions.
 */
export const ROLE_TEMPLATES: Record<UserRole, { title: string; guidance: string }> = {
  student: {
    title: 'Campus & Study Routine Preparation',
    guidance:
      'Plan your campus day with adequate hydration and schedule library or indoor study intervals during extended study sessions. Keep campus commute essentials organized before departing.',
  },
  professional: {
    title: 'Workplace & Commute Preparation',
    guidance:
      'Structure your daily schedule with regular hydration and indoor workspace breaks. Check building facility guidance for indoor climate comfort during long workdays.',
  },
};

/**
 * Pre-approved deterministic templates for transit modes.
 * Tailors generic logistical tips without asserting any sensor-derived exposure or safety advantage.
 */
export const TRANSIT_TEMPLATES: Record<TransitMode, { title: string; guidance: string; contextLabel: string }> = {
  walking: {
    title: 'Pedestrian Route Logistics',
    guidance:
      'Carry water for hydration and wear comfortable walking shoes. Note: Route-level pollution or personal exposure levels are not measured by city ambient stations.',
    contextLabel: 'Walking Logistics',
  },
  cycling: {
    title: 'Cycling Route Preparation',
    guidance:
      'Perform a standard pre-ride bicycle safety check, stay hydrated, and wear reflective gear for visibility. Ambient station readings reflect general urban background air and do not measure road-level exposure.',
    contextLabel: 'Cycling Logistics',
  },
  public_transit: {
    title: 'Public Transit Planning',
    guidance:
      'Review local bus or metro timetables in advance to minimize platform waiting time. Station ambient readings do not measure in-vehicle micro-environments or station platform air quality.',
    contextLabel: 'Public Transit Planning',
  },
  private_vehicle: {
    title: 'Vehicle Cabin Comfort & Maintenance',
    guidance:
      'Ensure standard vehicle cabin air filters are serviced according to manufacturer maintenance intervals. Avoid prolonged air recirculation to prevent stale air and indoor carbon dioxide buildup.',
    contextLabel: 'Vehicle Comfort',
  },
};

/**
 * Pre-approved educational indoor awareness template.
 * Strictly educational non-sensor guideline; NEVER instructs users to open/close windows based on station readings.
 */
export const INDOOR_AWARENESS_TEMPLATE: ActionCard = {
  id: 'indoor-awareness',
  title: 'Indoor Living Space Awareness',
  category: 'indoor',
  guidance:
    'Maintain general indoor cleanliness and manage indoor dust and combustion sources (such as incense or unvented stoves). City-level outdoor sensor readings do not reflect indoor air exchange rates or indoor micro-environments.',
  context_label: 'Indoor Environment Education',
  is_precautionary_health: false,
  is_sustainability: false,
};

/**
 * Separate Environmental Stewardship & Sustainable Transit template.
 * Qualitative modal efficiency only; no fabricated quantitative kg CO2 claims.
 */
export const ENVIRONMENTAL_STEWARDSHIP_TEMPLATE: ActionCard = {
  id: 'environmental-stewardship',
  title: 'Environmental Stewardship & Sustainable Transit',
  category: 'stewardship',
  guidance:
    'Choosing active mobility (walking, cycling) or mass transit (Jaipur Metro, city buses) reduces collective urban tailpipe emissions and traffic congestion across the city. Individual modal choice supports cleaner urban air for the entire community.',
  context_label: 'Community Impact',
  is_precautionary_health: false,
  is_sustainability: true,
};

/**
 * Conservative precautionary health notice for respiratory-sensitive individuals.
 * Quarantined from any external service; strictly non-pharmacological; no medication instructions.
 */
export const RESPIRATORY_PRECAUTION_TEMPLATE: ActionCard = {
  id: 'respiratory-precautionary-notice',
  title: 'Precautionary Health Notice: Respiratory Sensitivity',
  category: 'health_notice',
  guidance:
    'Individuals with asthma, chronic bronchitis, or respiratory sensitivities should follow their personal Asthma/Allergy Action Plan established with their physician and ensure prescribed rescue medication is accessible during travel. AirWise does not provide medical or medication instructions.',
  context_label: 'Personal Precaution',
  is_precautionary_health: true,
  is_sustainability: false,
};
