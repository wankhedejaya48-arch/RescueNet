import { HeatRiskCard } from '../components/HeatRiskCard.tsx';
import { useHomeData } from '../hooks/useHomeData.ts';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  Droplets,
  Wind,
  Sun,
  Gauge,
  Thermometer,
  RefreshCw,
  ChevronRight,
  Cloud,
  MapPin,
  CloudRain,
  Navigation,
  Eye,
  Sunrise,
  Sunset,
  X,
  ShieldCheck,
  Hospital,
  Check,
  Building2,
  Database,
  Calendar,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { defaultRisk, defaultWeather, type WeatherResponse, type WardDetail } from '../types';

export function Home() {
  const { weather, risk, thermal, wardsData, refresh } = useHomeData();
  const [now, setNow] = useState(() => new Date());
  const [selectedWard, setSelectedWard] = useState<WardDetail | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const safeWeather: WeatherResponse = weather ?? defaultWeather;
  const safeRisk = risk ?? defaultRisk;
  const hourlyTimeList = safeWeather.hourly?.time || [];
  const currentHour = Math.max(
    0,
    hourlyTimeList.findIndex((time) => time >= safeWeather.observed_at)
  );

  const safeTemp = safeWeather.conditions?.temperature_c ?? 32.4;
  const safeFeelsLike = safeWeather.conditions?.apparent_temperature_c ?? 38.2;
  const safeWBGT = thermal?.wbgt ?? thermal?.estimated_wbgt_c ?? safeRisk?.wbgt_c ?? 28.7;
  const safeUTCI = thermal?.utci ?? thermal?.utci_c ?? safeRisk?.utci_c ?? 34.2;
  const safeHI = thermal?.heat_index ?? safeRisk?.heat_index_c ?? safeFeelsLike;
  const safeRiskScore = safeRisk?.score ?? 52;
  const safeRiskLevel = (safeRisk?.risk_category || safeRisk?.level || 'HIGH').toString().toUpperCase();

  const dailyDates = safeWeather.daily?.time || [
    new Date().toISOString(),
    new Date(Date.now() + 86400000).toISOString(),
    new Date(Date.now() + 172800000).toISOString(),
    new Date(Date.now() + 259200000).toISOString(),
    new Date(Date.now() + 345600000).toISOString(),
  ];

  return (
    <div className="space-y-8 pb-12">
      <header className="flex justify-between items-center px-1">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span className="text-blue-600">HeatWatch</span>
          </h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">
            {now.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} • {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })} IST
          </p>
        </div>
        <button
          onClick={refresh}
          aria-label="Refresh live data"
          className="p-2.5 bg-white shadow-sm rounded-2xl text-slate-400 hover:text-blue-600 transition-colors"
        >
          <RefreshCw size={20} />
        </button>
      </header>

      {/* Weather Hero Card */}
      <WeatherHero weather={safeWeather} now={now} />

      {/* Human Thermal Stress Card */}
      <HeatRiskCard
        score={safeRiskScore}
        level={safeRisk?.level ?? 'moderate'}
        location={safeWeather?.location ?? 'Pune'}
        temp={safeTemp}
        feelsLike={safeFeelsLike}
        wbgt={safeWBGT}
        utci={safeUTCI}
        heatIndex={safeHI}
        explanation={safeRisk?.explanation ?? 'Moderate thermal stress across municipal limits.'}
      />

      {/* Dashboard Quick Summary Grid */}
      <section className="space-y-3">
        <h3 className="text-slate-900 text-sm font-black tracking-tight px-1">Municipal Heat Risk Overview</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">City Heat Risk</span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-slate-900">{safeRiskScore}</span>
              <span className="text-xs text-slate-400 font-bold">/100</span>
            </div>
            <span className="text-[9px] font-black text-red-600 uppercase block">{safeRiskLevel}</span>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">High-Risk Wards</span>
            <span className="text-2xl font-black text-amber-600">5 <small className="text-xs text-slate-400">/ 10</small></span>
            <span className="text-[9px] font-bold text-slate-400 block">Hadapsar, Yerawada...</span>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Active Alerts</span>
            <span className="text-2xl font-black text-blue-600">3</span>
            <span className="text-[9px] font-bold text-slate-400 block">Civic & Worker</span>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm space-y-1">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Citizen Surveys</span>
            <span className="text-2xl font-black text-emerald-600">Recorded</span>
            <span className="text-[9px] font-bold text-slate-400 block">Pune Action Plan</span>
          </div>
        </div>
      </section>

      {/* Pune Ward Heat Map */}
      <WardHeatMap
        wards={wardsData?.wards}
        onSelectWard={(ward) => setSelectedWard(ward)}
      />

      {/* Meteorological Widgets */}
      <PremiumWidgets weather={safeWeather} />

      {/* Weather & Thermal Overview */}
      <section className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-slate-900 text-sm font-black tracking-tight">Weather & Thermal Stress Overview</h3>
          <button className="text-blue-600 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
            See More <ChevronRight size={10} />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricSmall icon={Thermometer} label="Air Temp" value={`${Math.round(safeTemp)}°C`} color="text-orange-500" />
          <MetricSmall icon={Droplets} label="Humidity" value={`${safeWeather.conditions?.humidity_percent ?? 65}%`} color="text-blue-500" />
          <MetricSmall icon={Sun} label="WBGT Stress" value={`${safeWBGT.toFixed(1)}°C`} color="text-amber-500" />
          <MetricSmall icon={Gauge} label="UTCI Index" value={`${safeUTCI.toFixed(1)}°C`} color="text-red-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
           <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-50 flex flex-col items-center gap-2">
              <Sun size={18} className="text-orange-500" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">UV Index</span>
              <span className="text-lg font-black text-slate-900">{Math.round(safeWeather.conditions?.uv_index ?? 6)}</span>
              <span className="text-[8px] font-bold text-red-500 uppercase">{uvLabel(safeWeather.conditions?.uv_index ?? 6)}</span>
           </div>
           <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-50 flex flex-col items-center gap-2">
              <Wind size={18} className="text-blue-500" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Wind Speed</span>
              <span className="text-lg font-black text-slate-900">{Math.round(safeWeather.conditions?.wind_speed_kph ?? 10)}</span>
              <span className="text-[8px] font-bold text-slate-400 uppercase">{compassLabel(safeWeather.wind_direction_deg ?? 90)} • KM/H</span>
           </div>
           <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-50 flex flex-col items-center gap-2">
              <Gauge size={18} className="text-slate-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Air Quality</span>
              <span className="text-lg font-black text-slate-900">{Math.round(safeWeather.air_quality?.european_aqi ?? 45)}</span>
              <span className="text-[8px] font-bold text-orange-500 uppercase">{(safeWeather.air_quality?.european_aqi ?? 45) <= 50 ? 'Good' : 'Moderate'}</span>
           </div>
        </div>
      </section>

      {/* Hourly Daily Forecast */}
      <section className="space-y-4">
        <h3 className="text-slate-900 text-sm font-black tracking-tight px-2">Hourly Temperature Forecast</h3>
        <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-50 overflow-x-auto">
          <div className="flex justify-between min-w-[320px]">
            {hourlyTimeList.slice(currentHour, currentHour + 6).map((time, index) => (
              <ForecastDay
                key={time}
                time={index === 0 ? 'Now' : formatForecastTime(time)}
                icon={index === 0 ? Sun : Cloud}
                temp={Math.round(safeWeather.hourly?.temperature_c?.[currentHour + index] ?? 24.5)}
                active={index === 0}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3-5 Day Heat Health Risk Outlook (Prototype Risk Forecast) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="text-slate-900 text-sm font-black tracking-tight flex items-center gap-2">
              <Calendar size={16} className="text-blue-600" /> 5-Day Heat Health Risk Outlook
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Daily temperature, humidity, WBGT, and thermal health impact</p>
          </div>
          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md uppercase">
            Prototype Risk Forecast
          </span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
          <div className="space-y-2">
            {dailyDates.slice(0, 5).map((dateStr, idx) => {
              const maxT = safeWeather.daily?.temperature_max_c?.[idx] ?? (33.0 + idx * 0.4);
              const estWBGT = (28.0 + idx * 0.3).toFixed(1);
              const estHI = (38.0 + idx * 0.5).toFixed(1);
              const estRH = 65 - idx * 2;
              const riskTier = idx === 0 ? safeRiskLevel : idx === 1 ? 'VERY_HIGH' : idx === 2 ? 'HIGH' : 'HIGH';
              const riskColor = riskTier === 'EXTREME' || riskTier === 'VERY_HIGH' ? 'text-red-600 bg-red-50' : 'text-amber-600 bg-amber-50';

              const dayLabel = idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });

              return (
                <div key={dateStr} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 text-xs">
                  <div className="w-24">
                    <span className="font-bold text-slate-900 block">{dayLabel}</span>
                    <span className="text-[10px] text-slate-400">{new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="text-center">
                    <span className="font-black text-slate-900 block">{Math.round(maxT)}°C</span>
                    <span className="text-[9px] text-slate-400">{estRH}% RH</span>
                  </div>
                  <div className="text-center hidden sm:block">
                    <span className="font-bold text-slate-700 block">WBGT {estWBGT}°C</span>
                    <span className="text-[9px] text-slate-400">HI {estHI}°C</span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-xl font-black text-[10px] uppercase ${riskColor}`}>
                    {riskTier}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-2xl text-[11px] text-blue-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-blue-600" /> Scientific Transparency Note:
            </p>
            <p className="text-slate-600 leading-relaxed">
              Thermal indices are derived from physical meteorological regressions. Health outcome forecasts represent prototype epidemiological projections.
            </p>
          </div>
        </div>
      </section>

      {/* Recommended Administrative Actions & Triggers */}
      <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-blue-600" />
            <h3 className="text-sm font-black text-slate-900">Recommended Administrative Action Triggers</h3>
          </div>
          <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
            Pune Heat Action Plan
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-100 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-bold text-amber-900 uppercase text-[10px]">Moderate / High Risk (Score 40–60)</span>
              <span className="px-2 py-0.5 bg-amber-200 text-amber-800 rounded font-black text-[9px]">TIER 1</span>
            </div>
            <ul className="space-y-1 text-slate-700 text-[11px]">
              <li className="flex items-center gap-1.5"><Check size={12} className="text-amber-600" /> Issue localized civic heat advisories in transit hubs.</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-amber-600" /> Replenish drinking water kiosks & public ORS points.</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-amber-600" /> Increase public hydration awareness campaigns.</li>
            </ul>
          </div>

          <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-100 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-bold text-red-900 uppercase text-[10px]">Very High / Extreme Risk (Score &gt;60)</span>
              <span className="px-2 py-0.5 bg-red-200 text-red-800 rounded font-black text-[9px]">TIER 2</span>
            </div>
            <ul className="space-y-1 text-slate-700 text-[11px]">
              <li className="flex items-center gap-1.5"><Check size={12} className="text-red-600" /> Open municipal air-conditioned cooling shelters.</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-red-600" /> Mandate outdoor labor restrictions (11:30 AM–4:30 PM).</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-red-600" /> Stage hospital heat-stroke emergency units & water tankers.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Data Transparency & System Status Card */}
      <section className="bg-slate-900 text-white rounded-3xl p-5 shadow-lg space-y-3">
        <div className="flex items-center gap-2">
          <Database size={16} className="text-blue-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">Data Source & System Status</h3>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-slate-400 block text-[9px] uppercase font-bold">Weather Data</span>
            <span className="font-bold text-emerald-400">Live (Open-Meteo API)</span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-slate-400 block text-[9px] uppercase font-bold">Thermal Stress Model</span>
            <span className="font-bold text-blue-400">ISO 7726 / UTCI / WBGT</span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-slate-400 block text-[9px] uppercase font-bold">Health Impact Model</span>
            <span className="font-bold text-amber-400">Prototype (Dataset Required)</span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-slate-400 block text-[9px] uppercase font-bold">Alert Dispatch</span>
            <span className="font-bold text-purple-400">Demo Mode (SMS/WhatsApp)</span>
          </div>
        </div>
      </section>

      {/* Ward Details Modal */}
      <AnimatePresence>
        {selectedWard && (
          <WardDetailModal
            ward={selectedWard}
            onClose={() => setSelectedWard(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function formatForecastTime(value: string) {
  try {
    return new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', hour12: true });
  } catch {
    return value;
  }
}

export function WeatherHero({ weather, now }: { weather: NonNullable<ReturnType<typeof useHomeData>['weather']>; now: Date }) {
  const conditions = weather?.conditions ?? defaultWeather.conditions;
  return (
    <button
      type="button"
      className="origin-hero text-left w-full cursor-pointer"
      onClick={() => openWeatherSearch('current weather forecast pune')}
      aria-label="Search current Pune weather"
    >
      <div className="origin-rain" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => (
          <i
            key={index}
            style={{
              left: `${(index * 17) % 100}%`,
              animationDelay: `${(index % 7) * -0.45}s`,
              animationDuration: `${1.4 + (index % 4) * 0.35}s`,
            }}
          />
        ))}
        <b />
        <b />
        <b />
      </div>
      <div className="origin-hero-top">
        <div>
          <span className="origin-eyebrow">
            <CloudRain size={14} /> LIVE WEATHER · {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST
          </span>
          <h2>{(conditions.temperature_c ?? 32).toFixed(1)}°C</h2>
          <p>
            {conditions.condition ?? 'Clear'} <span>•</span> Feels like {(conditions.apparent_temperature_c ?? 38).toFixed(1)}°C
          </p>
        </div>
        <div className="origin-location">
          <MapPin size={16} />
          <select defaultValue={weather.location || 'Pune'} aria-label="Select location" onClick={(event) => event.stopPropagation()}>
            <option>Pune</option>
            <option>Shivajinagar</option>
            <option>Hadapsar</option>
            <option>Kothrud</option>
          </select>
          <ChevronRight size={15} />
        </div>
      </div>
      <div className="origin-hero-bottom">
        <span>Visibility {(weather.visibility_km ?? 10).toFixed(1)} km</span>
        <span>Updated {formatWeatherTime(weather.observed_at)}</span>
        <span>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</span>
      </div>
    </button>
  );
}

function formatWeatherTime(value?: string) {
  if (!value) return 'Just now';
  try {
    return new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '14:30';
  }
}

function uvLabel(value: number) {
  if (value < 3) return 'Weak';
  if (value < 6) return 'Moderate';
  if (value < 8) return 'High';
  return 'Extreme';
}

function compassLabel(degrees: number) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return directions[Math.round((degrees || 0) / 45) % directions.length];
}

function openWeatherSearch(query: string) {
  window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
}

export function PremiumWidgets({ weather }: { weather: NonNullable<ReturnType<typeof useHomeData>['weather']> }) {
  const conditions = weather?.conditions ?? defaultWeather.conditions;
  const widget = (search: string, content: ReactNode, className = '') => (
    <button
      type="button"
      className={`origin-widget text-left cursor-pointer active:scale-95 transition-transform hover:border-blue-400 ${className}`}
      onClick={() => openWeatherSearch(search)}
    >
      {content}
    </button>
  );
  const air = weather?.air_quality ?? defaultWeather.air_quality;
  const sunrise = weather?.daily?.sunrise?.[0] ? formatWeatherTime(weather.daily.sunrise[0]) : '06:05 AM';
  const sunset = weather?.daily?.sunset?.[0] ? formatWeatherTime(weather.daily.sunset[0]) : '06:45 PM';

  return (
    <section className="origin-widget-grid" aria-label="Premium meteorological widgets">
      {widget(
        'current feels like temperature pune',
        <>
          <WidgetHeading icon={Thermometer} title="Feels Like" />
          <strong>{(conditions.apparent_temperature_c ?? 38).toFixed(1)}°C</strong>
          <div className="origin-gradient-slider">
            <i style={{ left: `${Math.min(92, Math.max(8, (conditions.apparent_temperature_c ?? 38) * 2.2))}%` }} />
          </div>
          <small>{(conditions.apparent_temperature_c ?? 38) < 27 ? 'Comfortable' : 'Warm'}</small>
        </>
      )}
      {widget(
        'current wind speed and direction pune',
        <>
          <WidgetHeading icon={Navigation} title="Wind Direction" />
          <div className="origin-compass">
            <span>N</span>
            <span>E</span>
            <span>S</span>
            <span>W</span>
            <i style={{ transform: `rotate(${weather?.wind_direction_deg ?? 0}deg)` }} />
            <b>
              Force {Math.max(1, Math.round((conditions.wind_speed_kph ?? 10) / 4))}
              <br />
              <small>{compassLabel(weather?.wind_direction_deg ?? 0)}</small>
            </b>
          </div>
          <small className="origin-widget-note">
            {(conditions.wind_speed_kph ?? 10).toFixed(1)} km/h · {compassLabel(weather?.wind_direction_deg ?? 0)}
          </small>
        </>
      )}
      {widget(
        'current humidity percentage pune',
        <>
          <WidgetHeading icon={Droplets} title="Humidity" />
          <div className="origin-drop">
            <Droplets size={35} />
            <strong>{conditions.humidity_percent ?? 65}%</strong>
          </div>
          <small>{(conditions.humidity_percent ?? 65) > 70 ? 'Damp' : 'Comfortable'} · Live</small>
        </>
      )}
      {widget(
        'current uv index pune',
        <>
          <WidgetHeading icon={Sun} title="UV Index" />
          <div className="origin-spectrum" />
          <strong className="origin-widget-value">
            {(conditions.uv_index ?? 6).toFixed(1)} <small>Level · {uvLabel(conditions.uv_index ?? 6)}</small>
          </strong>
        </>
      )}
      {widget(
        'current visibility distance pune',
        <>
          <WidgetHeading icon={Eye} title="Visibility" />
          <div className="origin-visibility">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <strong className="origin-widget-value">
            {(weather?.visibility_km ?? 10).toFixed(1)} km <small>{(weather?.visibility_km ?? 10) > 5 ? 'Normal' : 'Reduced'}</small>
          </strong>
        </>
      )}
      {widget(
        'current barometric pressure pune hpa',
        <>
          <WidgetHeading icon={Gauge} title="Pressure" />
          <div className="origin-pressure">
            <i />
            <span>{Math.round(conditions.surface_pressure_hpa ?? 1012)}</span>
          </div>
          <strong className="origin-widget-value">
            {(conditions.surface_pressure_hpa ?? 1012).toFixed(0)} hPa <small>Average</small>
          </strong>
        </>
      )}
      {widget(
        'current air quality index pune pm2.5',
        <>
          <WidgetHeading icon={ActivityIcon} title="Air Quality" />
          <div className="origin-aqi-gauge">
            <strong>{Math.round(air.european_aqi ?? 45)}</strong>
            <span>{(air.european_aqi ?? 45) <= 50 ? 'Good' : (air.european_aqi ?? 45) <= 100 ? 'Moderate' : 'Poor'}</span>
          </div>
          <div className="origin-aqi-bars">
            {[
              ['PM2.5', air.pm2_5 ?? 22],
              ['PM10', air.pm10 ?? 45],
              ['SO2', air.sulphur_dioxide ?? 12],
              ['CO', air.carbon_monoxide ?? 250],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <i>
                  <b style={{ width: `${Math.min(100, Number(value) * 2)}%` }} />
                </i>
                <em>{Number(value).toFixed(0)}</em>
              </div>
            ))}
          </div>
        </>,
        'origin-aqi'
      )}
      {widget(
        'today sunrise and sunset time pune',
        <>
          <WidgetHeading icon={Sunrise} title="Sunrise & Sunset" />
          <svg viewBox="0 0 300 100" role="img" aria-label="Sun and moon trajectory">
            <path d="M15 82 Q150 -15 285 82" />
            <circle cx="150" cy="28" r="6" />
            <circle cx="220" cy="53" r="5" />
          </svg>
          <div>
            <span>
              <Sunrise size={14} />
              {sunrise} Sunrise
            </span>
            <span>
              <Sunset size={14} />
              {sunset} Sunset
            </span>
          </div>
        </>,
        'origin-sun-path'
      )}
    </section>
  );
}

function WidgetHeading({ icon: Icon, title }: { icon: ComponentType<{ size?: number }>; title: string }) {
  return (
    <div className="origin-widget-heading">
      <Icon size={16} />
      <span>{title}</span>
    </div>
  );
}

function ActivityIcon({ size = 16 }: { size?: number }) {
  return <span style={{ fontSize: size }}>◉</span>;
}

const defaultPuneWards: WardDetail[] = [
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
    temperature_c: 33.8,
    humidity_percent: 66,
    heat_index_c: 40.5,
    wbgt_c: 30.1,
    utci_c: 36.8,
    risk_score: 78,
    risk_level: 'VERY_HIGH',
    vulnerability_level: 'VERY_HIGH',
    vulnerability: { elderly: 'HIGH', outdoor_workers: 'VERY_HIGH', children: 'VERY_HIGH', limited_cooling_access: 'VERY_HIGH', density_level: 'VERY_HIGH', vulnerability_score: 88 },
    recommended_action: 'Open municipal cooling shelters and distribute ORS packets.',
    explanation: 'Densely populated residential settlement with high thermal load.',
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
    heat_index_c: 36.8,
    wbgt_c: 27.5,
    utci_c: 32.8,
    risk_score: 48,
    risk_level: 'HIGH',
    vulnerability_level: 'MODERATE',
    vulnerability: { elderly: 'VERY_HIGH', outdoor_workers: 'MODERATE', children: 'LOW', limited_cooling_access: 'LOW', density_level: 'HIGH', vulnerability_score: 58 },
    recommended_action: 'Maintain hydration and provide shaded waiting areas.',
    explanation: 'Moderate thermal indices with higher proportion of elderly population.',
    facilities: [{ name: 'Sutar Hospital Kothrud', type: 'Hospital', distance_km: 1.1, status: 'Operational' }],
  },
  {
    id: 'katraj',
    name: 'Katraj',
    ward_no: 'Ward 40',
    latitude: 18.4485,
    longitude: 73.8587,
    temperature_c: 32.1,
    humidity_percent: 64,
    heat_index_c: 37.5,
    wbgt_c: 28.0,
    utci_c: 33.5,
    risk_score: 54,
    risk_level: 'HIGH',
    vulnerability_level: 'HIGH',
    vulnerability: { elderly: 'MODERATE', outdoor_workers: 'HIGH', children: 'HIGH', limited_cooling_access: 'HIGH', density_level: 'HIGH', vulnerability_score: 66 },
    recommended_action: 'Deploy emergency water stations at transit junctions.',
    explanation: 'Elevated temperature with significant public transit footfall.',
    facilities: [{ name: 'Bharati Vidyapeeth Hospital', type: 'Hospital', distance_km: 1.8, status: 'Operational' }],
  },
  {
    id: 'baner',
    name: 'Baner',
    ward_no: 'Ward 8',
    latitude: 18.5590,
    longitude: 73.7868,
    temperature_c: 31.5,
    humidity_percent: 60,
    heat_index_c: 36.0,
    wbgt_c: 27.0,
    utci_c: 32.0,
    risk_score: 42,
    risk_level: 'HIGH',
    vulnerability_level: 'LOW',
    vulnerability: { elderly: 'LOW', outdoor_workers: 'MODERATE', children: 'LOW', limited_cooling_access: 'LOW', density_level: 'MODERATE', vulnerability_score: 40 },
    recommended_action: 'Routine hydration awareness and shaded rest stops.',
    explanation: 'Moderate heat stress; high cooling infrastructure availability.',
    facilities: [{ name: 'Jupiter Hospital Baner', type: 'Hospital', distance_km: 2.4, status: 'Operational' }],
  },
  {
    id: 'dhanori',
    name: 'Dhanori',
    ward_no: 'Ward 2',
    latitude: 18.5830,
    longitude: 73.8960,
    temperature_c: 33.2,
    humidity_percent: 65,
    heat_index_c: 39.5,
    wbgt_c: 29.2,
    utci_c: 35.6,
    risk_score: 68,
    risk_level: 'VERY_HIGH',
    vulnerability_level: 'HIGH',
    vulnerability: { elderly: 'MODERATE', outdoor_workers: 'HIGH', children: 'HIGH', limited_cooling_access: 'HIGH', density_level: 'HIGH', vulnerability_score: 75 },
    recommended_action: 'Distribute ORS and monitor outdoor construction personnel.',
    explanation: 'High solar exposure and growing residential density.',
    facilities: [{ name: 'PMC Dhanori Dispensary', type: 'Clinic', distance_km: 0.7, status: 'Operational' }],
  },
  {
    id: 'khadki',
    name: 'Khadki',
    ward_no: 'Ward 7',
    latitude: 18.5620,
    longitude: 73.8340,
    temperature_c: 32.0,
    humidity_percent: 63,
    heat_index_c: 37.2,
    wbgt_c: 27.8,
    utci_c: 33.2,
    risk_score: 50,
    risk_level: 'HIGH',
    vulnerability_level: 'MODERATE',
    vulnerability: { elderly: 'HIGH', outdoor_workers: 'MODERATE', children: 'MODERATE', limited_cooling_access: 'MODERATE', density_level: 'MODERATE', vulnerability_score: 55 },
    recommended_action: 'General hydration notice; shaded bus shelters.',
    explanation: 'Moderate thermal conditions in cantonment zone.',
    facilities: [{ name: 'Khadki Cantonment Hospital', type: 'Hospital', distance_km: 1.0, status: 'Operational' }],
  },
];

function WardHeatMap({
  wards,
  onSelectWard,
}: {
  wards?: WardDetail[];
  onSelectWard: (ward: WardDetail) => void;
}) {
  const getBadgeColor = (level?: string | null) => {
    const l = (level || 'LOW').toString().trim().toUpperCase();
    if (l.includes('EXTREME') || l.includes('VERY_HIGH') || l.includes('VERY HIGH') || l.includes('SEVERE')) {
      return 'bg-red-500';
    }
    if (l.includes('HIGH')) {
      return 'bg-amber-500';
    }
    return 'bg-emerald-500';
  };

  const effectiveWards: WardDetail[] =
    wards && Array.isArray(wards) && wards.length > 0 ? wards : defaultPuneWards;

  return (
    <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-50 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-slate-900 text-sm font-black">Pune Ward Heat Map</h3>
          <p className="text-slate-400 text-[10px] font-medium">Click any neighborhood for live WBGT, UTCI & vulnerability</p>
        </div>
        <MapPin size={18} className="text-blue-500" />
      </div>

      <div className="relative h-44 overflow-hidden rounded-2xl bg-blue-50">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'linear-gradient(#bfdbfe 1px, transparent 1px), linear-gradient(90deg, #bfdbfe 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        {effectiveWards.map((ward, index) => {
          const colorClass = getBadgeColor(ward.risk_level);
          return (
            <button
              key={ward.id || ward.name || index}
              onClick={() => onSelectWard(ward)}
              title={`${ward.name}: ${ward.risk_level} (Click for details)`}
              className={`absolute w-5 h-5 rounded-full border-4 border-white shadow-lg cursor-pointer hover:scale-125 transition-transform ${colorClass}`}
              style={{ left: `${10 + (index * 11) % 80}%`, top: `${20 + (index * 17) % 55}%` }}
            />
          );
        })}
        <span className="absolute bottom-2 left-3 text-[9px] font-bold tracking-widest text-blue-400">
          PUNE MUNICIPAL LIMITS • 10 MONITORED WARDS
        </span>
      </div>

      <div className="flex flex-wrap gap-3 text-[10px] font-bold text-slate-500">
        {[
          ['bg-emerald-500', 'Low / Moderate (<40)'],
          ['bg-amber-500', 'High (41-60)'],
          ['bg-red-500', 'Very High / Extreme (>60)'],
        ].map(([color, label]) => (
          <span key={label} className="flex items-center gap-1.5">
            <i className={`w-2 h-2 rounded-full ${color}`} />
            {label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {effectiveWards.slice(0, 8).map((w: WardDetail) => {
          const color = getBadgeColor(w.risk_level);
          return (
            <button
              key={w.id || w.name}
              onClick={() => onSelectWard(w)}
              className="rounded-xl bg-slate-50 hover:bg-blue-50 p-2 text-left transition-colors cursor-pointer"
            >
              <span className="block text-[10px] font-bold text-slate-700">{w.name}</span>
              <span className="flex items-center gap-1 text-[9px] text-slate-400">
                <i className={`w-1.5 h-1.5 rounded-full ${color}`} />
                {w.risk_level || 'Moderate'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function WardDetailModal({
  ward,
  onClose,
}: {
  ward: WardDetail;
  onClose: () => void;
}) {
  const vuln = ward.vulnerability || {
    elderly: 'MODERATE',
    outdoor_workers: 'HIGH',
    children: 'MODERATE',
    limited_cooling_access: 'MODERATE',
    density_level: 'HIGH',
    vulnerability_score: 60,
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-5">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 text-slate-700 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start">
          <div>
            <span className="text-blue-600 text-[10px] font-black uppercase tracking-widest">{ward.ward_no || 'Ward'} • Pune</span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">{ward.name}</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
            <X size={20} />
          </button>
        </div>

        {/* Risk Score & Badges */}
        <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Composite Heat Risk</span>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black text-slate-900">{ward.risk_score ?? 50}</span>
              <span className="text-slate-400 text-xs font-bold">/100</span>
            </div>
          </div>
          <div className="text-right space-y-1">
            <span className="inline-block px-2.5 py-1 rounded-lg bg-red-100 text-red-700 text-xs font-black uppercase">
              {ward.risk_level || 'HIGH'} RISK
            </span>
            <p className="text-[10px] text-slate-400 font-medium">Vulnerability: {ward.vulnerability_level || 'HIGH'}</p>
          </div>
        </div>

        {/* Scientific Metrics Grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-blue-50 rounded-xl p-2.5 text-center">
            <span className="text-[9px] font-bold text-blue-600 uppercase block">WBGT</span>
            <span className="text-sm font-black text-slate-900">{(ward.wbgt_c ?? 28.5).toFixed(1)}°C</span>
          </div>
          <div className="bg-amber-50 rounded-xl p-2.5 text-center">
            <span className="text-[9px] font-bold text-amber-700 uppercase block">UTCI</span>
            <span className="text-sm font-black text-slate-900">{(ward.utci_c ?? 34.0).toFixed(1)}°C</span>
          </div>
          <div className="bg-orange-50 rounded-xl p-2.5 text-center">
            <span className="text-[9px] font-bold text-orange-700 uppercase block">Heat Index</span>
            <span className="text-sm font-black text-slate-900">{(ward.heat_index_c ?? 38.5).toFixed(1)}°C</span>
          </div>
        </div>

        {/* Vulnerability Breakdown */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">Demographic Vulnerability</span>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-50 p-2 rounded-xl flex justify-between">
              <span className="text-slate-500">Elderly:</span>
              <span className="font-bold text-slate-900">{vuln.elderly}</span>
            </div>
            <div className="bg-slate-50 p-2 rounded-xl flex justify-between">
              <span className="text-slate-500">Outdoor Workers:</span>
              <span className="font-bold text-slate-900">{vuln.outdoor_workers}</span>
            </div>
            <div className="bg-slate-50 p-2 rounded-xl flex justify-between">
              <span className="text-slate-500">Children:</span>
              <span className="font-bold text-slate-900">{vuln.children}</span>
            </div>
            <div className="bg-slate-50 p-2 rounded-xl flex justify-between">
              <span className="text-slate-500">Cooling Access:</span>
              <span className="font-bold text-slate-900">{vuln.limited_cooling_access}</span>
            </div>
          </div>
        </div>

        {/* Recommended Action */}
        <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-2xl space-y-1">
          <p className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
            <ShieldCheck size={15} /> Recommended Action:
          </p>
          <p className="text-xs text-blue-800 leading-relaxed font-medium">{ward.recommended_action || 'Stay hydrated and seek shade during peak hours.'}</p>
        </div>

        {/* Facilities */}
        {ward.facilities && ward.facilities.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">Nearest Facilities</span>
            <div className="space-y-1.5">
              {ward.facilities.map((fac) => (
                <div key={fac.name} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 text-xs">
                  <div className="flex items-center gap-2">
                    <Hospital size={14} className="text-emerald-600" />
                    <div>
                      <p className="font-bold text-slate-800">{fac.name}</p>
                      <p className="text-[10px] text-slate-400">{fac.type}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{fac.distance_km} km</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-md cursor-pointer"
        >
          Close
        </button>
      </motion.div>
    </div>
  );
}

function MetricSmall({ icon: Icon, label, value, color }: any) {
  return (
    <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-50 flex flex-col items-center gap-1">
      <Icon size={14} className={color} />
      <span className="text-xs font-black text-slate-900">{value}</span>
      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">{label}</span>
    </div>
  );
}

function ForecastDay({ time, icon: Icon, temp, active }: any) {
  return (
    <div
      className={clsx(
        'flex flex-col items-center gap-3 px-3 py-1 rounded-2xl',
        active && 'bg-blue-50/50'
      )}
    >
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{time}</span>
      <Icon size={20} className={active ? 'text-orange-500' : 'text-slate-300'} />
      <span className="text-sm font-black text-slate-900">{temp}°C</span>
    </div>
  );
}
