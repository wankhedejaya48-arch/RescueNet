import { useHomeData } from '../hooks/useHomeData.ts';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Droplets, Sun, Gauge, Thermometer, RefreshCw, MapPin, CloudRain, Navigation, Eye, Sunrise, Sunset } from 'lucide-react';
import { defaultWeather, type WeatherResponse } from '../types';
import { ErrorScreen } from './ErrorScreen.tsx';

export function Home() {
  const { weather, risk, thermal, forecast, loading, error, refresh } = useHomeData();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const safeWeather: WeatherResponse = weather ?? defaultWeather;

  if (error && !weather) return <ErrorScreen onRetry={refresh} message={error} />;
  if (loading && !weather) return <div className="min-h-screen flex items-center justify-center text-blue-700 font-bold">Loading live weather...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 px-4 sm:px-6 py-6 pb-28">
      <header className="flex justify-between items-center px-1 mb-4">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span className="text-slate-900">Pimpri Chinchwad</span>
          </h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Pune · {now.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} • {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })} IST</p>
        </div>
        <button onClick={refresh} className="p-2.5 bg-white border border-slate-200 rounded-3xl text-slate-600 hover:text-blue-600 shadow-sm transition-colors" aria-label="Refresh weather">
          <RefreshCw size={20} />
        </button>
      </header>


      <WeatherHero weather={safeWeather} now={now} />

      {risk && thermal && <section className="origin-risk-summary" aria-label="Current heat risk">
        <div><span>Heat Risk</span><strong>{risk.score}/100</strong><b>{risk.level.toUpperCase()}</b><small>{riskRecommendation(risk.level)}</small></div>
        <div><span>Estimated WBGT</span><strong>{thermal.estimated_wbgt_c.toFixed(1)}°C</strong><small>Estimated, not measured</small></div>
        <div><span>Heat Index</span><strong>{thermal.heat_index_c.toFixed(1)}°C</strong><small>{risk.peak_window ? `Peak ${risk.peak_window.formatted_time}` : 'Live conditions'}</small></div>
      </section>}

      <PremiumWidgets weather={safeWeather} />

      <section className="origin-readiness origin-readiness-panel" aria-label="Outdoor readiness">
        <WidgetHeading icon={Sun} title="Outdoor Readiness" />
        <span>Outdoor activities <b>Unsuitable</b></span>
        <span>Stargazing <b>Poor</b></span>
      </section>

      {forecast?.days.length ? <section className="origin-forecast" aria-label="Five day forecast">
        <div className="origin-widget-heading"><Sun size={16} /><span>5-Day Forecast</span></div>
        <div className="origin-forecast-grid">{forecast.days.map((day) => <div key={day.date}><b>{new Date(day.date).toLocaleDateString('en-IN', { weekday: 'short' })}</b><span>{day.condition}</span><strong>{Math.round(day.high_c)}° / {Math.round(day.low_c)}°</strong><small>{day.risk_level ?? 'Unavailable'} · {day.risk_score ?? '--'}</small><em>Peak {day.peak_time_local ?? 'Unavailable'}</em></div>)}</div>
      </section> : null}

    </div>
  );
}

export function WeatherHero({ weather, now }: { weather: NonNullable<ReturnType<typeof useHomeData>['weather']>; now: Date }) {
  const conditions = weather.conditions;
  return <section className="origin-hero" aria-label="Current weather"><div className="origin-clouds" aria-hidden="true"><i /><i /><i /></div><div className="origin-hero-top"><div><span className="origin-eyebrow"><CloudRain size={14} /> {weather.location === 'Pune' ? 'PIMPRI CHINCHWAD' : weather.location.toUpperCase()} · LIVE</span><h2>{Math.round(conditions.temperature_c)}°C</h2><p>{conditions.condition} <span>•</span> Feels like {Math.round(conditions.apparent_temperature_c)}°C</p></div><div className="origin-hero-side"><div className="origin-location"><MapPin size={15} />{weather.location === 'Pune' ? 'Pune' : weather.location}</div><span className="origin-aqi-chip">AQI · PM2.5 {Math.round(weather.air_quality.pm2_5)}</span></div></div><div className="origin-hero-bottom"><span>Visibility {weather.visibility_km.toFixed(1)} km</span><span>Updated {formatWeatherTime(weather.observed_at)}</span><span>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div></section>;
}

function formatWeatherTime(value: string) {
  return new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function uvLabel(value: number) {
  if (value < 3) return 'Weakest';
  if (value < 6) return 'Moderate';
  if (value < 8) return 'High';
  return 'Extreme';
}

function compassLabel(degrees: number) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return directions[Math.round(degrees / 45) % directions.length];
}

function riskRecommendation(level: string) {
  if (level === 'severe' || level === 'extreme') return 'Avoid non-essential outdoor activity.';
  if (level === 'high') return 'Use shade and hydrate frequently.';
  return 'Stay hydrated and monitor conditions.';
}

function openWeatherSearch(query: string) {
  window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
}

export function PremiumWidgets({ weather }: { weather: NonNullable<ReturnType<typeof useHomeData>['weather']> }) {
  const conditions = weather.conditions;
  const widget = (search: string, content: ReactNode, className = '') => <button type="button" className={`origin-widget text-left cursor-pointer active:scale-95 transition-transform hover:border-blue-400 ${className}`} onClick={() => openWeatherSearch(search)}>{content}</button>;
  const air = weather.air_quality;
  const sunrise = formatWeatherTime(weather.daily.sunrise[0]);
  const sunset = formatWeatherTime(weather.daily.sunset[0]);
  return <section className="origin-widget-grid" aria-label="Premium meteorological widgets">{widget('current feels like temperature pune', <><WidgetHeading icon={Thermometer} title="Feels Like" /><strong>{conditions.apparent_temperature_c.toFixed(1)}°C</strong><div className="origin-gradient-slider"><i style={{ left: `${Math.min(92, Math.max(8, conditions.apparent_temperature_c * 2.2))}%` }} /></div><small>{conditions.apparent_temperature_c < 27 ? 'Comfortable' : 'Warm'}</small></>)}{widget('current wind speed and direction pune', <><WidgetHeading icon={Navigation} title="Wind Direction" /><div className="origin-compass"><span>N</span><span>E</span><span>S</span><span>W</span><i style={{ transform: `rotate(${weather.wind_direction_deg}deg)` }} /><b>Force {Math.max(1, Math.round(conditions.wind_speed_kph / 4))}<br /><small>{compassLabel(weather.wind_direction_deg)}</small></b></div><small className="origin-widget-note">{conditions.wind_speed_kph.toFixed(1)} km/h · {compassLabel(weather.wind_direction_deg)}</small></>)}{widget('current humidity percentage pune', <><WidgetHeading icon={Droplets} title="Humidity" /><div className="origin-drop"><Droplets size={35} /><strong>{conditions.humidity_percent}%</strong></div><small>{conditions.humidity_percent > 70 ? 'Damp' : 'Comfortable'} · Live</small></>)}{widget('current uv index pune', <><WidgetHeading icon={Sun} title="UV Index" /><div className="origin-spectrum" /><strong className="origin-widget-value">{conditions.uv_index.toFixed(1)} <small>Level · {uvLabel(conditions.uv_index)}</small></strong></>)}{widget('current visibility distance pune', <><WidgetHeading icon={Eye} title="Visibility" /><div className="origin-visibility"><i /><i /><i /><i /><i /></div><strong className="origin-widget-value">{weather.visibility_km.toFixed(1)} km <small>{weather.visibility_km > 5 ? 'Normal' : 'Reduced'}</small></strong></>)}{widget('current barometric pressure pune hpa', <><WidgetHeading icon={Gauge} title="Pressure" /><div className="origin-pressure"><i /><span>{Math.round(conditions.surface_pressure_hpa)}</span></div><strong className="origin-widget-value">{conditions.surface_pressure_hpa.toFixed(0)} hPa <small>Average</small></strong></>)}{widget('current air quality index pune pm2.5', <><WidgetHeading icon={ActivityIcon} title="Air Quality" /><div className="origin-aqi-gauge"><strong>{Math.round(air.european_aqi)}</strong><span>{air.european_aqi <= 50 ? 'Good' : air.european_aqi <= 100 ? 'Moderate' : 'Poor'}</span></div><div className="origin-aqi-bars">{[['PM2.5', air.pm2_5], ['PM10', air.pm10], ['SO2', air.sulphur_dioxide], ['CO', air.carbon_monoxide]].map(([label, value]) => <div key={label}><span>{label}</span><i><b style={{ width: `${Math.min(100, Number(value) * 2)}%` }} /></i><em>{Number(value).toFixed(0)}</em></div>)}</div></>, 'origin-aqi')}{widget('today sunrise and sunset time pune', <><WidgetHeading icon={Sunrise} title="Sunrise & Sunset" /><svg viewBox="0 0 300 100" role="img" aria-label="Sun and moon trajectory"><path d="M15 82 Q150 -15 285 82" /><circle cx="150" cy="28" r="6" /><circle cx="220" cy="53" r="5" /></svg><div><span><Sunrise size={14} />{sunrise} Sunrise</span><span><Sunset size={14} />{sunset} Sunset</span></div></>, 'origin-sun-path')}</section>;
}

function WidgetHeading({ icon: Icon, title }: { icon: ComponentType<{ size?: number }>; title: string }) { return <div className="origin-widget-heading"><Icon size={16} /><span>{title}</span></div>; }
function ActivityIcon({ size = 16 }: { size?: number }) { return <span style={{ fontSize: size }}>◉</span>; }

