export type RiskLevel = 'low' | 'moderate' | 'high' | 'severe' | 'extreme';

export interface WeatherConditions {
  temperature_c: number;
  apparent_temperature_c: number;
  humidity_percent: number;
  wind_speed_kph: number;
  surface_pressure_hpa: number;
  uv_index: number;
  condition: string;
  weather_code: number;
  dew_point_c?: number;
  solar_radiation_w_m2?: number;
  direct_radiation_w_m2?: number;
  diffuse_radiation_w_m2?: number;
}

export interface WeatherResponse {
  location: string;
  observed_at: string;
  conditions: WeatherConditions;
  source: string;
  wind_direction_deg: number;
  visibility_km: number;
  air_quality: AirQuality;
  hourly: HourlyWeather;
  daily: DailyWeather;
}

export interface AirQuality {
  european_aqi: number;
  pm2_5: number;
  pm10: number;
  sulphur_dioxide: number;
  carbon_monoxide: number;
}

export interface HourlyWeather {
  time: string[];
  temperature_c: number[];
  apparent_temperature_c: number[];
  relative_humidity_percent: number[];
}

export interface DailyWeather {
  time: string[];
  temperature_max_c: number[];
  temperature_min_c: number[];
  sunrise: string[];
  sunset: string[];
}

export const defaultWeather: WeatherResponse = {
  location: 'Pune',
  observed_at: new Date().toISOString(),
  conditions: {
    temperature_c: 24.5,
    apparent_temperature_c: 25,
    humidity_percent: 85,
    surface_pressure_hpa: 1008,
    wind_speed_kph: 10.5,
    uv_index: 1,
    condition: 'Clear',
    weather_code: 0,
  },
  wind_direction_deg: 240,
  visibility_km: 8,
  air_quality: { pm2_5: 35, pm10: 23, sulphur_dioxide: 6, carbon_monoxide: 1, european_aqi: 35 },
  hourly: { time: [], temperature_c: [], apparent_temperature_c: [], relative_humidity_percent: [] },
  daily: { time: [], temperature_max_c: [30, 29, 29, 29, 28], temperature_min_c: [22, 22, 23, 22, 22], sunrise: ['06:21'], sunset: ['18:51'] },
  source: 'safe-default',
};

export interface RiskDriver {
  name: string;
  value: string;
  description: string;
}

export interface VulnerabilityBreakdown {
  elderly: string;
  outdoor_workers: string;
  children: string;
  limited_cooling_access: string;
  density_level: string;
  vulnerability_score: number;
}

export interface PeakHeatWindow {
  time: string;
  formatted_time: string;
  risk_score: number;
  risk_level: RiskLevel;
  temperature_c?: number;
  apparent_temperature_c?: number;
  humidity_percent?: number;
  uv_index?: number;
  estimated_wbgt_c?: number;
  utci_c?: number;
}

export interface RiskResponse {
  location: string;
  assessed_at: string;
  level: RiskLevel;
  risk_category?: string;
  score: number;
  explanation?: string;
  recommended_actions?: string[];
  drivers: RiskDriver[];
  vulnerability?: VulnerabilityBreakdown;
  temperature_c?: number;
  humidity_percent?: number;
  heat_index_c?: number;
  wbgt_c?: number;
  utci_c?: number;
  source?: string;
  peak_window?: PeakHeatWindow;
}

export const defaultRisk: RiskResponse = {
  location: 'Pune',
  assessed_at: new Date().toISOString(),
  level: 'moderate',
  risk_category: 'MODERATE',
  score: 52,
  explanation: 'Moderate thermal conditions in Pune. Maintain hydration.',
  recommended_actions: ['Stay hydrated by drinking water regularly.', 'Take periodic rest breaks in shade.'],
  drivers: [],
  temperature_c: 32.4,
  humidity_percent: 68,
  heat_index_c: 39.1,
  wbgt_c: 28.7,
  utci_c: 34.2,
};

export interface ThermalStressResponse {
  heat_index_c: number;
  heat_index_method: string;
  estimated_wbgt_c: number;
  natural_wet_bulb_temperature_c: number;
  estimated_globe_temperature_c: number;
  utci_c: number;
  mean_radiant_temperature_c: number;
  thermal_stress_level: string;
  utci_stress_level: string;
  thermal_stress_factors: string[];
  temperature?: number;
  humidity?: number;
  wind_speed?: number;
  solar_radiation?: number;
  heat_index?: number;
  wbgt?: number;
  utci?: number;
  risk_level?: string;
}

export interface WardFacility {
  name: string;
  type: string;
  distance_km: number;
  status: string;
}

export interface WardDetail {
  id: string;
  name: string;
  ward_no: string;
  latitude: number;
  longitude: number;
  temperature_c: number;
  humidity_percent: number;
  heat_index_c: number;
  wbgt_c: number;
  utci_c: number;
  risk_score: number;
  risk_level: string;
  vulnerability_level: string;
  vulnerability: VulnerabilityBreakdown;
  recommended_action: string;
  explanation: string;
  facilities: WardFacility[];
}

export interface WardsResponse {
  wards: WardDetail[];
  city_average_risk: number;
  active_alerts_count: number;
  source: string;
}

export interface HeatAlert {
  id: string;
  alert_type: string;
  category?: string;
  severity: RiskLevel;
  ward: string;
  ward_id?: string;
  risk_score: number;
  current_risk_score: number;
  expected_peak_score: number;
  expected_peak_time: string;
  created_at: string;
  status: 'active' | 'acknowledged' | 'resolved';
  recommended_response: string;
  reason?: string;
  translations?: Record<string, { alert_type?: string; recommended_response?: string; reason?: string }>;
}

export interface AlertsResponse {
  alerts: HeatAlert[];
  active_count: number;
}

export interface MultilingualAdvisoryResponse {
  risk_level: string;
  risk_score: number;
  language: string;
  headline: string;
  summary: string;
  public_guidance: string[];
  worker_guidance: string[];
  vulnerable_guidance: string[];
  items: Array<{ category: string; target_group: string; risk_level: string; advice: string; icon: string }>;
}

export interface SendAlertPayload {
  recipient: string;
  channel: 'sms' | 'whatsapp';
  language: 'en' | 'mr' | 'hi';
  risk_level: string;
  message: string;
  ward: string;
}

export interface SendAlertResponse {
  status: string;
  delivery_status: string;
  channel: string;
  recipient: string;
  language: string;
  risk_level: string;
  ward: string;
  message: string;
  timestamp: string;
  log_notice: string;
}

export interface ObservationPayload {
  location_ward: string;
  feeling: string;
  shade_available: string;
  water_available: string;
  cooling_location: string;
  temperature_c?: number;
  humidity_percent?: number;
  wind_speed_kph?: number;
  solar_radiation_w_m2?: number;
  heat_index_c?: number;
  wbgt_c?: number;
  utci_c?: number;
  risk_level?: string;
  timestamp?: string;
}

export interface ObservationResponse {
  status: string;
  observation_id: string;
  message?: string;
}

export interface ObservationListResponse {
  total_observations: number;
  observations: ObservationPayload[];
  summary?: {
    total?: number;
    high_risk_count?: number;
    shade_deficit_rate?: number;
  };
}

export interface SurveyPayload {
  survey_id: string;
  ward: string;
  daily_sun_exposure_hours?: string;
  commute_water_available?: string;
  cooling_center_awareness?: string;
  improvement_feedback?: string;
  rating?: number;
  timestamp?: string;
}

export interface SurveyResponse {
  status: string;
  submission_id: string;
  message: string;
  recorded_at: string;
}

export interface SurveyStats {
  total_surveys: number;
  hydration_access_rate: number;
  cooling_center_awareness_rate: number;
  high_sun_exposure_percentage: number;
  average_facility_rating: number;
}

export interface SurveyListResponse {
  total_responses: number;
  stats: SurveyStats;
  responses: SurveyPayload[];
}
