import axios from 'axios';
import type {
  RiskResponse,
  AlertsResponse,
  ObservationPayload,
  ObservationResponse,
  ObservationListResponse,
  SurveyPayload,
  SurveyResponse,
  SurveyListResponse,
  ThermalStressResponse,
  WardsResponse,
  WardDetail,
  MultilingualAdvisoryResponse,
  SendAlertPayload,
  SendAlertResponse,
} from '../types';
import type { AirQuality, DailyWeather, HourlyWeather } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001';
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const mockRisk: RiskResponse = {
  location: 'Pune',
  assessed_at: new Date().toISOString(),
  level: 'moderate',
  risk_category: 'MODERATE',
  score: 52,
  explanation: 'Moderate thermal conditions. Maintain regular hydration.',
  recommended_actions: ['Stay hydrated by drinking water regularly.', 'Take periodic rest breaks in shade.'],
  drivers: [],
  temperature_c: 32.4,
  humidity_percent: 68,
  heat_index_c: 39.1,
  wbgt_c: 28.7,
  utci_c: 34.2,
};

const mockAlerts: AlertsResponse = { alerts: [], active_count: 0 };

async function withFallback<T>(request: () => Promise<{ data: T }>, fallback: T): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return (await request()).data;
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  console.warn('HeatWatch API unavailable; using fallback data.', lastError);
  return fallback;
}

export const weatherService = {
  getCurrentWeather: async (location = 'Pune') => {
    const [weatherResponse, airQualityResponse] = await Promise.all([
      axios.get<OpenMeteoWeatherResponse>('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: 18.5204,
          longitude: 73.8567,
          current: 'temperature_2m,relative_humidity_2m,apparent_temperature,surface_pressure,wind_speed_10m,wind_direction_10m,uv_index,visibility',
          hourly: 'temperature_2m,relative_humidity_2m,apparent_temperature,direct_normal_irradiance',
          daily: 'temperature_2m_max,temperature_2m_min,sunrise,sunset',
          timezone: 'Asia/Kolkata',
        },
        timeout: 10000,
      }),
      axios.get<OpenMeteoAirQualityResponse>('https://air-quality-api.open-meteo.com/v1/air-quality', {
        params: {
          latitude: 18.5204,
          longitude: 73.8567,
          current: 'pm10,pm2_5,carbon_monoxide,sulphur_dioxide,european_aqi',
          timezone: 'Asia/Kolkata',
        },
        timeout: 10000,
      }),
    ]);
    const current = weatherResponse.data.current;
    const air = airQualityResponse.data.current;
    const hourly = weatherResponse.data.hourly;
    const daily = weatherResponse.data.daily;
    const normalizedHourly: HourlyWeather = {
      time: hourly.time,
      temperature_c: hourly.temperature_2m,
      apparent_temperature_c: hourly.apparent_temperature,
      relative_humidity_percent: hourly.relative_humidity_2m,
    };
    const normalizedDaily: DailyWeather = {
      time: daily.time,
      temperature_max_c: daily.temperature_2m_max,
      temperature_min_c: daily.temperature_2m_min,
      sunrise: daily.sunrise,
      sunset: daily.sunset,
    };
    const quality: AirQuality = {
      european_aqi: air.european_aqi,
      pm2_5: air.pm2_5,
      pm10: air.pm10,
      sulphur_dioxide: air.sulphur_dioxide,
      carbon_monoxide: air.carbon_monoxide,
    };
    return {
      location,
      observed_at: current.time,
      conditions: {
        temperature_c: current.temperature_2m,
        apparent_temperature_c: current.apparent_temperature,
        humidity_percent: current.relative_humidity_2m,
        wind_speed_kph: current.wind_speed_10m,
        surface_pressure_hpa: current.surface_pressure,
        uv_index: current.uv_index,
        condition: weatherDescription(current.weather_code),
        weather_code: current.weather_code,
      },
      wind_direction_deg: current.wind_direction_10m,
      visibility_km: Number((current.visibility / 1000).toFixed(1)),
      air_quality: quality,
      hourly: normalizedHourly,
      daily: normalizedDaily,
      source: 'open-meteo',
    };
  },
};

interface OpenMeteoWeatherResponse {
  current: { time: string; temperature_2m: number; relative_humidity_2m: number; apparent_temperature: number; surface_pressure: number; wind_speed_10m: number; wind_direction_10m: number; uv_index: number; visibility: number; weather_code: number };
  hourly: { time: string[]; temperature_2m: number[]; relative_humidity_2m: number[]; apparent_temperature: number[]; direct_normal_irradiance: number[] };
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; sunrise: string[]; sunset: string[] };
}

interface OpenMeteoAirQualityResponse { current: { pm10: number; pm2_5: number; carbon_monoxide: number; sulphur_dioxide: number; european_aqi: number } }

function weatherDescription(code: number): string {
  if ([0, 1].includes(code)) return 'Clear';
  if ([2, 3].includes(code)) return 'Cloudy';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'Showers';
  if ([95, 96, 99].includes(code)) return 'Thunderstorms';
  return 'Overcast';
}

export const riskService = {
  getRiskSummary: async (location = 'Pune', latitude?: number, longitude?: number) => {
    return withFallback(() => apiClient.get<RiskResponse>('/api/heat-risk', {
      params: { location, latitude, longitude },
    }), { ...mockRisk, location });
  },
};

export const thermalService = {
  getThermalStress: async (location = 'Pune', latitude?: number, longitude?: number) => {
    return withFallback(() => apiClient.get<ThermalStressResponse>('/api/thermal-stress', {
      params: { location, latitude, longitude },
    }), {
      heat_index_c: 39.1,
      heat_index_method: 'rothfusz',
      estimated_wbgt_c: 28.7,
      natural_wet_bulb_temperature_c: 24.2,
      estimated_globe_temperature_c: 36.4,
      utci_c: 34.2,
      mean_radiant_temperature_c: 38.1,
      thermal_stress_level: 'caution',
      utci_stress_level: 'moderate_heat_stress',
      thermal_stress_factors: [],
      temperature: 32.4,
      humidity: 68,
      wind_speed: 3.2,
      solar_radiation: 420,
      heat_index: 39.1,
      wbgt: 28.7,
      utci: 34.2,
      risk_level: 'HIGH',
      methodology: { heat_index: 'NWS', wbgt: 'Stull/NWS', utci: 'UTCI', limitations: [] },
    } as unknown as ThermalStressResponse);
  },
};

export const wardService = {
  getAllWards: async () => {
    return withFallback(() => apiClient.get<WardsResponse>('/api/wards'), {
      wards: [
        {
          id: 'shivajinagar',
          name: 'Shivajinagar',
          ward_no: 'Ward 5',
          latitude: 18.5308,
          longitude: 73.8475,
          temperature_c: 32.4,
          humidity_percent: 68,
          heat_index_c: 38.2,
          wbgt_c: 28.7,
          utci_c: 34.2,
          risk_score: 58,
          risk_level: 'HIGH',
          vulnerability_level: 'HIGH',
          vulnerability: { elderly: 'HIGH', outdoor_workers: 'HIGH', children: 'MODERATE', limited_cooling_access: 'MODERATE', density_level: 'VERY_HIGH', vulnerability_score: 72 },
          recommended_action: 'Activate shaded kiosks and public hydration advisories.',
          explanation: 'Elevated thermal stress in central transit corridor.',
          facilities: [{ name: 'Sassoon Hospital', type: 'Hospital / Heat Unit', distance_km: 2.1, status: 'Operational' }],
        },
        {
          id: 'hadapsar',
          name: 'Hadapsar',
          ward_no: 'Ward 21',
          latitude: 18.5089,
          longitude: 73.9260,
          temperature_c: 33.6,
          humidity_percent: 65,
          heat_index_c: 40.1,
          wbgt_c: 29.8,
          utci_c: 36.4,
          risk_score: 74,
          risk_level: 'VERY_HIGH',
          vulnerability_level: 'VERY_HIGH',
          vulnerability: { elderly: 'MODERATE', outdoor_workers: 'VERY_HIGH', children: 'HIGH', limited_cooling_access: 'HIGH', density_level: 'VERY_HIGH', vulnerability_score: 85 },
          recommended_action: 'Halt unshaded construction labor and deploy water tankers.',
          explanation: 'Industrial zone with dense outdoor labor and high thermal stress.',
          facilities: [{ name: 'Hadapsar General Hospital', type: 'Hospital', distance_km: 1.5, status: 'Operational' }],
        },
        {
          id: 'yerawada',
          name: 'Yerawada',
          ward_no: 'Ward 12',
          latitude: 18.5530,
          longitude: 73.8765,
          temperature_c: 33.1,
          humidity_percent: 67,
          heat_index_c: 39.5,
          wbgt_c: 29.2,
          utci_c: 35.8,
          risk_score: 78,
          risk_level: 'VERY_HIGH',
          vulnerability_level: 'VERY_HIGH',
          vulnerability: { elderly: 'HIGH', outdoor_workers: 'VERY_HIGH', children: 'VERY_HIGH', limited_cooling_access: 'VERY_HIGH', density_level: 'VERY_HIGH', vulnerability_score: 88 },
          recommended_action: 'Open public cooling centers and distribute ORS packets.',
          explanation: 'High population density with limited indoor cooling access.',
          facilities: [{ name: 'Rajiv Gandhi Hospital Yerawada', type: 'Hospital', distance_km: 0.8, status: 'Operational' }],
        },
        {
          id: 'kothrud',
          name: 'Kothrud',
          ward_no: 'Ward 34',
          latitude: 18.5074,
          longitude: 73.8077,
          temperature_c: 31.8,
          humidity_percent: 62,
          heat_index_c: 36.5,
          wbgt_c: 27.4,
          utci_c: 32.8,
          risk_score: 48,
          risk_level: 'HIGH',
          vulnerability_level: 'MODERATE',
          vulnerability: { elderly: 'VERY_HIGH', outdoor_workers: 'MODERATE', children: 'LOW', limited_cooling_access: 'LOW', density_level: 'HIGH', vulnerability_score: 58 },
          recommended_action: 'Advise senior citizens to stay in shaded/cool indoor spaces.',
          explanation: 'High demographic concentration of senior citizens.',
          facilities: [{ name: 'Sutar Hospital Kothrud', type: 'Hospital', distance_km: 1.1, status: 'Operational' }],
        },
        {
          id: 'katraj',
          name: 'Katraj',
          ward_no: 'Ward 40',
          latitude: 18.4575,
          longitude: 73.8677,
          temperature_c: 32.1,
          humidity_percent: 64,
          heat_index_c: 37.4,
          wbgt_c: 28.0,
          utci_c: 33.5,
          risk_score: 54,
          risk_level: 'HIGH',
          vulnerability_level: 'MODERATE',
          vulnerability: { elderly: 'MODERATE', outdoor_workers: 'HIGH', children: 'MODERATE', limited_cooling_access: 'MODERATE', density_level: 'HIGH', vulnerability_score: 64 },
          recommended_action: 'Maintain hydration kiosks at transit and market locations.',
          explanation: 'Transit node with elevated commuter and market exposure.',
          facilities: [{ name: 'Katraj Dispensary', type: 'UPHC', distance_km: 0.9, status: 'Operational' }],
        },
      ],
      city_average_risk: 62,
      active_alerts_count: 3,
      source: 'fallback',
    });
  },
  getWardDetail: async (wardId: string) => {
    return (await apiClient.get<WardDetail>(`/api/wards/${wardId}`)).data;
  },
};

export const advisoryService = {
  getAdvisories: async (riskLevel = 'HIGH', riskScore = 55, language = 'en') => {
    return withFallback(() => apiClient.get<MultilingualAdvisoryResponse>('/api/advisories', {
      params: { risk_level: riskLevel, risk_score: riskScore, language },
    }), {
      risk_level: riskLevel,
      risk_score: riskScore,
      language,
      headline: language === 'mr' ? 'उष्णता दक्षता सूचना' : 'ELEVATED HEAT ADVISORY',
      summary: language === 'mr' ? 'उष्णतेचा ताण वाढला आहे. पुरेसे पाणी प्या.' : 'Elevated thermal conditions. Stay hydrated.',
      public_guidance: ['Drink water regularly.', 'Seek shade during peak sunlight.'],
      worker_guidance: ['Maintain periodic hydration and shaded recovery breaks.'],
      vulnerable_guidance: ['Ensure vulnerable individuals stay in cool spaces.'],
      items: [],
    });
  },
};

export const alertService = {
  getAlerts: async () => {
    return withFallback(() => apiClient.get<AlertsResponse>('/api/alerts'), mockAlerts);
  },
  sendDemoAlert: async (payload: SendAlertPayload) => {
    const response = await apiClient.post<SendAlertResponse>('/api/alerts/send', payload);
    return response.data;
  },
};

export const observationService = {
  submitObservation: async (payload: ObservationPayload) => {
    try {
      const response = await apiClient.post<ObservationResponse>('/api/observations', payload);
      // Also store to localStorage for persistence
      const saved = JSON.parse(localStorage.getItem('heatwatch_observations') || '[]');
      saved.push({ ...payload, id: response.data.observation_id, timestamp: new Date().toISOString() });
      localStorage.setItem('heatwatch_observations', JSON.stringify(saved));
      return response.data;
    } catch {
      // Fallback local save if offline
      const id = 'local-obs-' + Date.now();
      const saved = JSON.parse(localStorage.getItem('heatwatch_observations') || '[]');
      saved.push({ ...payload, id, timestamp: new Date().toISOString() });
      localStorage.setItem('heatwatch_observations', JSON.stringify(saved));
      return { status: 'ok', observation_id: id, message: 'Saved locally (offline mode)' };
    }
  },
  getObservations: async () => {
    return withFallback(() => apiClient.get<ObservationListResponse>('/api/observations'), {
      total_observations: 2,
      observations: [
        {
          location_ward: 'Shivajinagar',
          feeling: 'Hot',
          shade_available: 'Partially',
          water_available: 'Yes',
          cooling_location: 'Yes',
          temperature_c: 32.4,
          humidity_percent: 68,
          heat_index_c: 38.2,
          wbgt_c: 28.7,
          utci_c: 34.2,
          risk_level: 'HIGH',
        },
      ],
      summary: { total: 2, high_risk_count: 2, shade_deficit_rate: 35.0 },
    });
  },
};

export const surveyService = {
  submitSurvey: async (payload: SurveyPayload) => {
    try {
      const response = await apiClient.post<SurveyResponse>('/api/survey', payload);
      // Also store to localStorage for persistence across reloads
      const saved = JSON.parse(localStorage.getItem('heatwatch_surveys') || '[]');
      saved.push({ ...payload, id: response.data.submission_id, timestamp: new Date().toISOString() });
      localStorage.setItem('heatwatch_surveys', JSON.stringify(saved));
      return response.data;
    } catch {
      // Fallback local save if offline
      const id = 'local-srv-' + Date.now();
      const saved = JSON.parse(localStorage.getItem('heatwatch_surveys') || '[]');
      saved.push({ ...payload, id, timestamp: new Date().toISOString() });
      localStorage.setItem('heatwatch_surveys', JSON.stringify(saved));
      return { status: 'ok', submission_id: id, message: 'Saved locally (offline mode)', recorded_at: new Date().toISOString() };
    }
  },
  getSurveys: async () => {
    return withFallback(() => apiClient.get<SurveyListResponse>('/api/survey'), {
      total_responses: 3,
      stats: {
        total_surveys: 3,
        hydration_access_rate: 66.7,
        cooling_center_awareness_rate: 66.7,
        high_sun_exposure_percentage: 66.7,
        average_facility_rating: 4.0,
      },
      responses: [],
    });
  },
};

export default apiClient;
