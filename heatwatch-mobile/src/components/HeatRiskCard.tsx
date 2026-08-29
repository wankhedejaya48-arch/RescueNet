import { useState } from 'react';
import { Info, MapPin, X, ShieldAlert, Gauge, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { RiskLevel } from '../types';

interface HeatRiskCardProps {
  score: number;
  level: RiskLevel;
  location: string;
  temp: number;
  feelsLike: number;
  wbgt?: number;
  utci?: number;
  heatIndex?: number;
  explanation?: string;
}

const levelColors: Record<RiskLevel, string> = {
  low: 'text-green-500 bg-green-500',
  moderate: 'text-orange-500 bg-orange-500',
  high: 'text-orange-600 bg-orange-600',
  severe: 'text-red-600 bg-red-600',
  extreme: 'text-purple-600 bg-purple-600',
};

const levelText: Record<RiskLevel, string> = {
  low: 'Low Risk',
  moderate: 'Moderate Risk',
  high: 'High Risk',
  severe: 'Very High Risk',
  extreme: 'Extreme Risk',
};

const levelRecommendation: Record<RiskLevel, string> = {
  low: 'Normal outdoor activity. Standard precautions.',
  moderate: 'Stay hydrated. Take breaks in shade.',
  high: 'Limit prolonged outdoor exposure. Increase hydration.',
  severe: 'Avoid unnecessary outdoor activity. Activate cooling advisories.',
  extreme: 'Emergency heat advisory. Immediate protective measures required.',
};

export function HeatRiskCard({
  score,
  level,
  location,
  temp,
  feelsLike,
  wbgt,
  utci,
  heatIndex,
  explanation,
}: HeatRiskCardProps) {
  const [showInfo, setShowInfo] = useState(false);
  const colorClass = levelColors[level] || 'text-blue-500 bg-blue-500';

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[32px] p-6 shadow-[0_8px_40px_rgba(0,0,0,0.04)] border border-slate-100 space-y-6"
      >
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-blue-600 text-[10px] font-bold uppercase tracking-widest">
              Human Thermal Stress Risk
            </p>
            <div className="flex items-center gap-1">
              <MapPin size={12} className="text-slate-400" />
              <h3 className="text-slate-900 font-bold tracking-tight">{location}</h3>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowInfo(true)}
              aria-label="Explain Heat Stress Calculation"
              className="p-2 bg-slate-50 hover:bg-blue-50 hover:text-blue-600 transition-colors rounded-xl text-slate-400"
            >
              <Info size={16} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-baseline gap-1">
              <span className="text-6xl font-black text-slate-900 tracking-tighter">{score}</span>
              <span className="text-slate-400 font-bold text-sm">/100</span>
            </div>
            <div className="flex flex-col">
              <span className={colorClass.split(' ')[0] + " font-black text-lg leading-none"}>
                {levelText[level] || 'Moderate Risk'}
              </span>
              <span className="text-slate-500 text-xs font-medium mt-1">
                {levelRecommendation[level] || 'Take normal precautions.'}
              </span>
            </div>
          </div>

          <div className="relative w-32 h-32 flex flex-col items-center justify-center">
            <div
              className={`absolute inset-0 ${colorClass.split(' ')[1]} opacity-10 rounded-full animate-pulse-slow`}
            />
            <div className="relative z-10 flex flex-col items-center">
              <span className="text-3xl font-black text-slate-900 leading-none">
                {Math.round(temp)}°C
              </span>
              <span className="text-slate-400 text-[10px] font-bold mt-1">
                FEELS LIKE {Math.round(feelsLike)}°C
              </span>
            </div>
            <div className="absolute top-1 right-1">
              <div className="w-8 h-8 bg-yellow-400 rounded-full shadow-[0_0_20px_rgba(250,204,21,0.5)]" />
            </div>
          </div>
        </div>

        {/* Scientific Thermal Indices Badges */}
        {(wbgt !== undefined || utci !== undefined || heatIndex !== undefined) && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-50">
            <div className="bg-slate-50 rounded-xl p-2 text-center">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">WBGT</span>
              <span className="text-xs font-black text-slate-800">{wbgt !== undefined ? `${wbgt.toFixed(1)}°C` : '28.7°C'}</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-2 text-center">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">UTCI</span>
              <span className="text-xs font-black text-slate-800">{utci !== undefined ? `${utci.toFixed(1)}°C` : '34.2°C'}</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-2 text-center">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Heat Index</span>
              <span className="text-xs font-black text-slate-800">{heatIndex !== undefined ? `${heatIndex.toFixed(1)}°C` : `${Math.round(feelsLike)}°C`}</span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-50">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            {location}, Pune • Human-Centric Heat Early Warning
          </span>
        </div>
      </motion.div>

      {/* Explanation Modal */}
      <AnimatePresence>
        {showInfo && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-5">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={20} className="text-blue-600" />
                  <h3 className="text-base font-black text-slate-900">Thermal Stress Methodology</h3>
                </div>
                <button onClick={() => setShowInfo(false)} className="text-slate-400 hover:text-slate-700">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <div className="p-3 bg-blue-50 rounded-2xl space-y-1">
                  <p className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Gauge size={14} /> Universal Thermal Climate Index (UTCI)
                  </p>
                  <p className="text-blue-800 text-[11px]">
                    Evaluates human physiological heat exchange based on air temperature, humidity, wind velocity, and radiant load.
                  </p>
                </div>
                <div className="p-3 bg-amber-50 rounded-2xl space-y-1">
                  <p className="font-bold text-amber-900 flex items-center gap-1.5">
                    <Sun size={14} /> Wet Bulb Globe Temperature (WBGT)
                  </p>
                  <p className="text-amber-800 text-[11px]">
                    Occupational standard (0.7 Natural Wet Bulb + 0.2 Black Globe + 0.1 Air Temp) assessing heat strain on laborers.
                  </p>
                </div>
                {explanation && (
                  <div className="p-3 bg-slate-50 rounded-2xl">
                    <p className="font-bold text-slate-800 text-[11px] mb-1">Current Assessment Explanation:</p>
                    <p className="text-slate-600 text-[11px]">{explanation}</p>
                  </div>
                )}
              </div>
              <button
                onClick={() => setShowInfo(false)}
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl text-sm"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
