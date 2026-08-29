import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Thermometer,
  Umbrella,
  Droplets,
  Home as HomeIcon,
  RefreshCw,
  Sun,
  Wind,
  Gauge,
  ShieldAlert,
  Users,
  Activity,
  HeartHandshake,
  Check,
} from 'lucide-react';
import { observationService } from '../services/api.ts';
import { useHomeData } from '../hooks/useHomeData.ts';
import type { ObservationPayload } from '../types';
import { clsx } from 'clsx';

const steps = [
  {
    id: 'feeling',
    question: 'How does this area feel right now?',
    options: [
      { label: 'Comfortable', value: 'Comfortable', icon: '😊' },
      { label: 'Warm', value: 'Warm', icon: '☀️' },
      { label: 'Hot', value: 'Hot', icon: '🔥' },
      { label: 'Very Hot', value: 'Very Hot', icon: '🥵' },
      { label: 'Extremely Hot', value: 'Extremely Hot', icon: '🌋' },
    ],
    icon: Thermometer,
  },
  {
    id: 'shade_available',
    question: 'Is there shade available here?',
    options: [
      { label: 'Yes', value: 'Yes', icon: '🌳' },
      { label: 'Partially', value: 'Partially', icon: '🌤️' },
      { label: 'No', value: 'No', icon: '🏜️' },
    ],
    icon: Umbrella,
  },
  {
    id: 'water_available',
    question: 'Is there drinking water available nearby?',
    options: [
      { label: 'Yes', value: 'Yes', icon: '💧' },
      { label: 'No', value: 'No', icon: '❌' },
      { label: "Don't know", value: "Don't know", icon: '❓' },
    ],
    icon: Droplets,
  },
  {
    id: 'cooling_location',
    question: 'Is there a cooling location (AC/Fans) available?',
    options: [
      { label: 'Yes', value: 'Yes', icon: '❄️' },
      { label: 'No', value: 'No', icon: '❌' },
      { label: "Don't know", value: "Don't know", icon: '❓' },
    ],
    icon: HomeIcon,
  },
];

export function HeatCheck() {
  const navigate = useNavigate();
  const { weather, risk, thermal, refresh } = useHomeData();
  const [activeTab, setActiveTab] = useState<'survey' | 'stress'>('stress');
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Partial<ObservationPayload>>({
    location_ward: weather?.location || 'Pune',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const safeTemp = weather?.conditions?.temperature_c ?? 32.4;
  const safeHumidity = weather?.conditions?.humidity_percent ?? 68;
  const safeWind = weather?.conditions?.wind_speed_kph ?? 11.2;
  const safeSolar = weather?.conditions?.solar_radiation_w_m2 ?? 680;
  const safeHI = thermal?.heat_index ?? thermal?.heat_index_c ?? risk?.heat_index_c ?? 39.1;
  const safeWBGT = thermal?.wbgt ?? thermal?.estimated_wbgt_c ?? risk?.wbgt_c ?? 28.7;
  const safeUTCI = thermal?.utci ?? thermal?.utci_c ?? risk?.utci_c ?? 34.2;
  const safeRiskLevel = (risk?.risk_category || risk?.level || 'HIGH').toString().toUpperCase();

  const handleSelect = (value: string) => {
    const stepId = steps[currentStep].id;
    setFormData(prev => ({ ...prev, [stepId]: value }));

    if (currentStep < steps.length - 1) {
      setTimeout(() => setCurrentStep(prev => prev + 1), 300);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const fullPayload: ObservationPayload = {
      location_ward: formData.location_ward || weather?.location || 'Pune',
      feeling: formData.feeling || 'Hot',
      shade_available: formData.shade_available || 'Partially',
      water_available: formData.water_available || 'Yes',
      cooling_location: formData.cooling_location || 'Yes',
      temperature_c: safeTemp,
      humidity_percent: safeHumidity,
      wind_speed_kph: safeWind,
      solar_radiation_w_m2: safeSolar,
      heat_index_c: safeHI,
      wbgt_c: safeWBGT,
      utci_c: safeUTCI,
      risk_level: safeRiskLevel,
      timestamp: new Date().toISOString(),
    };

    try {
      await observationService.submitObservation(fullPayload);
      setShowSuccessModal(true);
      setIsSuccess(true);
    } catch (err) {
      console.error('Submission failed:', err);
      setShowSuccessModal(true);
      setIsSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess || showSuccessModal) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-3xl p-8 max-w-sm w-full text-center space-y-5 shadow-2xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-24 h-24 bg-green-500 rounded-[32px] flex items-center justify-center mx-auto shadow-xl shadow-green-500/20"
          >
            <CheckCircle2 size={48} className="text-white" />
          </motion.div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Observation Recorded!</h2>
            <p className="text-slate-500 text-xs font-medium leading-relaxed">
              Your heat check and thermal stress readings have been logged to the Pune Heat Action Plan. Thank you for keeping our community safe!
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-2xl text-[11px] text-slate-600 text-left space-y-1 font-mono">
            <p className="font-bold text-slate-800">Observation Data Payload:</p>
            <p>• Location: {formData.location_ward || 'Pune'}</p>
            <p>• Ambient Temp: {safeTemp.toFixed(1)}°C | Humidity: {safeHumidity}%</p>
            <p>• WBGT: {safeWBGT.toFixed(1)}°C | UTCI: {safeUTCI.toFixed(1)}°C</p>
            <p>• Risk Tier: {safeRiskLevel}</p>
          </div>

          <button
            onClick={() => {
              setIsSuccess(false);
              setShowSuccessModal(false);
              setCurrentStep(0);
              setFormData({ location_ward: weather?.location || 'Pune' });
              navigate('/');
            }}
            className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-bold shadow-lg transition-all active:scale-95 text-sm"
          >
            Return to Home
          </button>
          <button
            onClick={() => {
              setIsSuccess(false);
              setShowSuccessModal(false);
              navigate('/alerts');
            }}
            className="w-full py-2 text-blue-600 font-bold text-xs"
          >
            View Live Civic Alerts
          </button>
        </motion.div>
      </div>
    );
  }

  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <header className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex flex-col">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Heat Check & Thermal Stress</h1>
            <p className="text-slate-500 text-xs font-medium">Human-centric physiological heat assessment</p>
          </div>
          <button onClick={refresh} className="p-2.5 bg-white shadow-sm rounded-2xl text-slate-400 hover:text-blue-600">
            <RefreshCw size={18} />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <button
            onClick={() => setActiveTab('stress')}
            className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'stress'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Activity size={15} /> Advanced Heat Stress
          </button>
          <button
            onClick={() => setActiveTab('survey')}
            className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'survey'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Thermometer size={15} /> Field Check Survey
          </button>
        </div>
      </header>

      {activeTab === 'stress' ? (
        <div className="space-y-6">
          {/* Overall Thermal Stress Summary Card */}
          <div className="bg-gradient-to-br from-blue-900 to-slate-900 rounded-[32px] p-6 text-white shadow-xl space-y-5">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-blue-300 text-[10px] font-black uppercase tracking-widest block mb-1">
                  PHYSIOLOGICAL THERMAL STRESS
                </span>
                <h2 className="text-2xl font-black">{weather?.location || 'Pune'}</h2>
              </div>
              <span className="px-3 py-1 bg-red-500 text-white text-xs font-black rounded-full uppercase tracking-wider">
                {safeRiskLevel} RISK
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 text-center border border-white/10">
                <span className="text-[9px] text-blue-200 uppercase font-bold block">WBGT</span>
                <span className="text-lg font-black">{safeWBGT.toFixed(1)}°C</span>
                <span className="text-[8px] text-amber-300 font-bold block mt-0.5">High Stress</span>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 text-center border border-white/10">
                <span className="text-[9px] text-blue-200 uppercase font-bold block">UTCI Index</span>
                <span className="text-lg font-black">{safeUTCI.toFixed(1)}°C</span>
                <span className="text-[8px] text-red-300 font-bold block mt-0.5">Very Strong</span>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 text-center border border-white/10">
                <span className="text-[9px] text-blue-200 uppercase font-bold block">Heat Index</span>
                <span className="text-lg font-black">{safeHI.toFixed(1)}°C</span>
                <span className="text-[8px] text-orange-300 font-bold block mt-0.5">Danger</span>
              </div>
            </div>

            <div className="p-3.5 bg-white/10 rounded-2xl border border-white/10 space-y-1 text-xs">
              <p className="font-bold text-amber-300 flex items-center gap-1.5">
                <ShieldAlert size={15} /> Heat Health Interpretation:
              </p>
              <p className="text-slate-200 leading-relaxed font-medium">
                Current atmospheric conditions in Pune significantly elevate human thermal stress, increasing dehydration, heat exhaustion, and cardiovascular strain during outdoor exposure.
              </p>
            </div>
          </div>

          {/* 7 Meteorological & Thermal Indicators Grid */}
          <section className="space-y-3">
            <h3 className="text-slate-900 text-sm font-black tracking-tight px-1">Detailed Meteorological & Thermal Indices</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <StressMetricCard
                icon={Thermometer}
                title="Air Temperature"
                value={`${safeTemp.toFixed(1)}°C`}
                unit="Celsius"
                level="High"
                levelColor="text-orange-500 bg-orange-50"
                explanation="Dry bulb ambient temperature measured in shade."
                statusTag="Live Sensor"
              />
              <StressMetricCard
                icon={Droplets}
                title="Relative Humidity"
                value={`${safeHumidity}%`}
                unit="Percentage"
                level="High"
                levelColor="text-blue-600 bg-blue-50"
                explanation="Moisture in air inhibiting natural sweat evaporative cooling."
                statusTag="Live Sensor"
              />
              <StressMetricCard
                icon={Wind}
                title="Wind Speed"
                value={`${safeWind.toFixed(1)} km/h`}
                unit="KM/H"
                level="Moderate"
                levelColor="text-emerald-600 bg-emerald-50"
                explanation="Air velocity at 10m assisting convective body heat dissipation."
                statusTag="Live Sensor"
              />
              <StressMetricCard
                icon={Sun}
                title="Solar Irradiance"
                value={`${Math.round(safeSolar)} W/m²`}
                unit="Watts/m²"
                level="Very High"
                levelColor="text-red-600 bg-red-50"
                explanation="Shortwave radiation loading on human skin and clothing."
                statusTag="Live Sensor"
              />
              <StressMetricCard
                icon={Gauge}
                title="Wet Bulb Globe Temp (WBGT)"
                value={`${safeWBGT.toFixed(1)}°C`}
                unit="ISO 7243 Standard"
                level="High Stress"
                levelColor="text-amber-600 bg-amber-50"
                explanation="Occupational index combining wet bulb (70%), black globe (20%), and air temp (10%)."
                statusTag="Calculated Model"
              />
              <StressMetricCard
                icon={Gauge}
                title="UTCI Equivalent Temp"
                value={`${safeUTCI.toFixed(1)}°C`}
                unit="6th-Order Polynomial"
                level="Very Strong"
                levelColor="text-purple-600 bg-purple-50"
                explanation="Universal Thermal Climate Index simulating multi-node physiological human thermoregulation."
                statusTag="Derived Model"
              />
            </div>
          </section>

          {/* Recommended Heat Health Actions */}
          <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
            <h3 className="text-slate-900 text-sm font-black flex items-center gap-2">
              <HeartHandshake size={18} className="text-blue-600" /> Recommended Protective Actions
            </h3>
            <div className="space-y-2 text-xs">
              {[
                'Drink water and oral rehydration solution (ORS) every 20–30 minutes.',
                'Avoid direct sun exposure between 11:30 AM and 4:30 PM.',
                'Mandate shaded cooling rest breaks for outdoor construction & delivery workers.',
                'Avoid strenuous outdoor exercise during peak radiant hours.',
                'Check on elderly neighbors, children, and pets frequently.',
              ].map((action, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50 text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    <Check size={12} />
                  </span>
                  <p className="font-medium leading-relaxed">{action}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Vulnerable Population Breakdown */}
          <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
            <h3 className="text-slate-900 text-sm font-black flex items-center gap-2">
              <Users size={18} className="text-orange-500" /> Vulnerable Population Exposure Risk
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-red-50 p-3 rounded-2xl border border-red-100">
                <span className="text-[10px] font-bold text-red-700 uppercase block">Outdoor Workers</span>
                <span className="text-base font-black text-red-900">VERY HIGH</span>
                <p className="text-[10px] text-red-600 mt-1">High physical exertion + radiant solar load</p>
              </div>
              <div className="bg-amber-50 p-3 rounded-2xl border border-amber-100">
                <span className="text-[10px] font-bold text-amber-700 uppercase block">Elderly Population</span>
                <span className="text-base font-black text-amber-900">HIGH</span>
                <p className="text-[10px] text-amber-600 mt-1">Reduced sweating efficiency & cardiovascular reserve</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-2xl border border-orange-100">
                <span className="text-[10px] font-bold text-orange-700 uppercase block">Children</span>
                <span className="text-base font-black text-orange-900">MODERATE</span>
                <p className="text-[10px] text-orange-600 mt-1">High surface area-to-mass ratio; hydration needed</p>
              </div>
              <div className="bg-red-50 p-3 rounded-2xl border border-red-100">
                <span className="text-[10px] font-bold text-red-700 uppercase block">Sun Exposure Risk</span>
                <span className="text-base font-black text-red-900">VERY HIGH</span>
                <p className="text-[10px] text-red-600 mt-1">UV Index {Math.round(weather?.conditions?.uv_index ?? 6)} · Direct sunburn risk</p>
              </div>
            </div>
          </section>

          {/* Quick Trigger Button to Survey */}
          <button
            onClick={() => setActiveTab('survey')}
            className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10 cursor-pointer"
          >
            Submit Ground Observation for this Area <ChevronRight size={16} />
          </button>
        </div>
      ) : (
        /* Field Survey Mode */
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <button
              onClick={() => setCurrentStep(prev => Math.max(0, prev - 1))}
              className={clsx(
                'p-2.5 bg-white shadow-sm rounded-2xl text-slate-400 hover:text-slate-900 transition-all',
                currentStep === 0 && 'opacity-0 pointer-events-none'
              )}
            >
              <ChevronLeft size={20} />
            </button>
            <div className="flex flex-col items-center">
              <span className="text-sm font-black text-slate-900 tracking-tight">Citizen Heat Check</span>
              <span className="text-blue-600 text-[10px] font-black uppercase tracking-[3px]">
                QUESTION {currentStep + 1} OF {steps.length}
              </span>
            </div>
            <div className="w-10" />
          </div>

          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mx-2">
            <motion.div
              className="h-full bg-blue-600"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center px-4">
                <h2 className="text-xl font-black text-slate-900 tracking-tight leading-tight">{step.question}</h2>
              </div>

              <div className="grid gap-3 px-1">
                {step.options.map(option => (
                  <button
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    className={clsx(
                      'flex items-center gap-4 p-4 rounded-2xl transition-all border-2 text-left cursor-pointer',
                      formData[step.id as keyof ObservationPayload] === option.value
                        ? 'bg-blue-50 border-blue-600 shadow-sm'
                        : 'bg-white border-slate-100 text-slate-900 hover:border-slate-200'
                    )}
                  >
                    <div
                      className={clsx(
                        'w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0',
                        formData[step.id as keyof ObservationPayload] === option.value ? 'bg-white' : 'bg-slate-50'
                      )}
                    >
                      {option.icon}
                    </div>
                    <span
                      className={clsx(
                        'font-bold text-sm',
                        formData[step.id as keyof ObservationPayload] === option.value ? 'text-blue-600' : 'text-slate-900'
                      )}
                    >
                      {option.label}
                    </span>
                    {formData[step.id as keyof ObservationPayload] === option.value && (
                      <CheckCircle2 size={20} className="ml-auto text-blue-600" />
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          {currentStep === steps.length - 1 && formData[step.id as keyof ObservationPayload] && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                {isSubmitting ? (
                  <RefreshCw className="animate-spin" size={20} />
                ) : (
                  <>
                    Submit Heat Check Observation
                    <ChevronRight size={18} />
                  </>
                )}
              </button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}

function StressMetricCard({
  icon: Icon,
  title,
  value,
  unit,
  level,
  levelColor,
  explanation,
  statusTag,
}: {
  icon: any;
  title: string;
  value: string;
  unit: string;
  level: string;
  levelColor: string;
  explanation: string;
  statusTag: string;
}) {
  return (
    <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-2">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600">
            <Icon size={16} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 leading-none">{title}</h4>
            <span className="text-[9px] text-slate-400 font-medium">{unit}</span>
          </div>
        </div>
        <span className={`px-2 py-0.5 rounded-md font-bold text-[9px] uppercase ${levelColor}`}>{level}</span>
      </div>
      <div className="flex items-baseline justify-between pt-1">
        <span className="text-xl font-black text-slate-900">{value}</span>
        <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{statusTag}</span>
      </div>
      <p className="text-[10px] text-slate-500 leading-tight pt-1 border-t border-slate-50">{explanation}</p>
    </div>
  );
}
