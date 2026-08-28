import { useState, useEffect } from 'react';
import { weatherService, riskService, thermalService, forecastService } from '../services/api.ts';
import type { WeatherResponse, RiskResponse, ThermalResponse, ForecastResponse } from '../types';

export function useHomeData() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [risk, setRisk] = useState<RiskResponse | null>(null);
  const [thermal, setThermal] = useState<ThermalResponse | null>(null);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [weatherRes, riskRes, thermalRes, forecastRes] = await Promise.allSettled([
        weatherService.getCurrentWeather(),
        riskService.getRiskSummary(),
        thermalService.getCurrentThermal(),
        forecastService.getForecast(),
      ]);

      if (weatherRes.status === 'fulfilled') setWeather(weatherRes.value);
      if (riskRes.status === 'fulfilled') setRisk(riskRes.value);
      if (thermalRes.status === 'fulfilled') setThermal(thermalRes.value);
      if (forecastRes.status === 'fulfilled') setForecast(forecastRes.value);

      if (
        weatherRes.status === 'rejected' &&
        riskRes.status === 'rejected' &&
        thermalRes.status === 'rejected' &&
        forecastRes.status === 'rejected'
      ) {
        setError('Unable to load weather data. Please check your connection.');
      } else {
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching home data:', err);
      setError('Unable to load weather data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 300000); // Refresh every 5 mins
    return () => clearInterval(interval);
  }, []);

  return { weather, risk, thermal, forecast, loading, error, refresh: fetchData };
}
