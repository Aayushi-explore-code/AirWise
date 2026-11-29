/**
 * AirWise - Personal Mode & Data Quality Type Definitions
 * Milestones 1 & 2: Pure deterministic recommendation engine & Personal Mode interface
 */

export type UserRole = 'student' | 'professional';

export type TransitMode = 'walking' | 'cycling' | 'public_transit' | 'private_vehicle';

export type SensitivityProfile = 'normal' | 'respiratory_sensitive';

export interface UserContext {
  role: UserRole;
  transit_mode: TransitMode;
  sensitivity: SensitivityProfile;
}

export type DataQualityStatus = 'PROVISIONAL' | 'MODERATE' | 'HIGH' | 'UNAVAILABLE';

export interface DataQualityEvaluation {
  status: DataQualityStatus;
  effective_age_minutes: number | null;
  selected_pollutant: string | null;
  usable_stations_count: number;
  relative_spread: number | null;
  station_divergence: boolean;
  is_pm10_fallback: boolean;
  pagination_complete: boolean;
  timestamps_valid: boolean;
  has_future_timestamps: boolean;
  explanation: string;
  disclaimer: string;
}

export type ActionCardCategory = 'routine' | 'transit' | 'indoor' | 'stewardship' | 'health_notice';

export interface ActionCard {
  id: string;
  title: string;
  category: ActionCardCategory;
  guidance: string;
  context_label: string;
  is_precautionary_health: boolean;
  is_sustainability: boolean;
}

export interface PersonalModeRecommendations {
  data_quality: DataQualityEvaluation;
  action_cards: ActionCard[];
  stewardship_card: ActionCard;
  health_notice: ActionCard | null;
  unverified_units_disclaimer: string;
  evaluated_at: string;
}
