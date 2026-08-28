import axios from 'axios';
import type {
  RiskResponse,
  WeatherResponse,
  ThermalResponse,
  ForecastResponse,
  AlertsResponse,
  ObservationPayload,
  ObservationResponse
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001';
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

async function requestWithRetry<T>(request: () => Promise<{ data: T }>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return (await request()).data;
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw lastError;
}

export const weatherService = {
  getCurrentWeather: async (location = 'Pune', latitude = 18.5204, longitude = 73.8567) => {
    const response = await requestWithRetry(() =>
      apiClient.get<any>('/api/weather', { params: { latitude, longitude, location } })
    );
    const cond = response.conditions || {};
    const sunriseStr = response.sunrise ? [new Date(response.sunrise).toISOString()] : ['06:20'];
    const sunsetStr = response.sunset ? [new Date(response.sunset).toISOString()] : ['18:40'];

    return {
      location: response.location || location,
      observed_at: response.observed_at || new Date().toISOString(),
      conditions: {
        temperature_c: cond.temperature_c ?? 0,
        apparent_temperature_c: cond.apparent_temperature_c ?? 0,
        humidity_percent: cond.humidity_percent ?? 0,
        wind_speed_kph: cond.wind_speed_kph ?? 0,
        surface_pressure_hpa: cond.surface_pressure_hpa ?? 1013,
        uv_index: cond.uv_index ?? 0,
        condition: cond.condition || 'Clear',
        weather_code: cond.weather_code ?? 0,
      },
      source: response.source || 'open-meteo',
      wind_direction_deg: response.wind_direction_deg ?? 0,
      visibility_km: response.visibility_km ?? 0,
      air_quality: response.air_quality || {
        pm2_5: 25,
        pm10: 35,
        sulphur_dioxide: 5,
        carbon_monoxide: 1,
        european_aqi: 30,
      },
      hourly: response.hourly || {
        time: [],
        temperature_c: [],
        apparent_temperature_c: [],
        relative_humidity_percent: [],
      },
      daily: response.daily || {
        time: [],
        temperature_max_c: [],
        temperature_min_c: [],
        sunrise: sunriseStr,
        sunset: sunsetStr,
      },
      sunrise: response.sunrise,
      sunset: response.sunset,
    } as WeatherResponse;
  },
};


export const riskService = {
  getRiskSummary: async (location = 'Pune') => {
    return requestWithRetry(() => apiClient.get<RiskResponse>('/api/risk', {
      params: { location },
    }));
  },
};

export const thermalService = {
  getCurrentThermal: async (location = 'Pune') => requestWithRetry(() => apiClient.get<ThermalResponse>('/api/thermal', { params: { location } })),
};

export const forecastService = {
  getForecast: async (location = 'Pune') => requestWithRetry(() => apiClient.get<ForecastResponse>('/api/forecast', { params: { location } })),
};

export const alertService = {
  getAlerts: async () => {
    return requestWithRetry(() => apiClient.get<AlertsResponse>('/api/alerts'));
  },
};

export const observationService = {
  submitObservation: async (payload: ObservationPayload) => {
    const response = await apiClient.post<ObservationResponse>(`/api/observations`, payload);
    return response.data;
  },
};

export default apiClient;
