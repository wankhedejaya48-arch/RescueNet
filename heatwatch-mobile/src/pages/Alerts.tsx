import { useState } from 'react';
import { AlertCard } from '../components/AlertCard.tsx';
import { useAlerts } from '../hooks/useAlerts.ts';
import {
  ShieldCheck,
  RefreshCw,
  Search,
  AlertTriangle,
  Send,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  X,
  Languages,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { alertService } from '../services/api.ts';
import type { SendAlertResponse } from '../types';

export function Alerts() {
  const { alerts, loading, error, refresh } = useAlerts();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selectedLang, setSelectedLang] = useState<'en' | 'mr' | 'hi'>('en');

  // Demo Notification Modal State
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoChannel, setDemoChannel] = useState<'sms' | 'whatsapp'>('sms');
  const [demoRecipient, setDemoRecipient] = useState('+91 98220 12345');
  const [demoWard, setDemoWard] = useState('Shivajinagar');
  const [demoSending, setDemoSending] = useState(false);
  const [demoResult, setDemoResult] = useState<SendAlertResponse | null>(null);

  const localAlerts = [
    {
      id: 'local-1',
      alert_type: 'CRITICAL HEAT ADVISORY - Hadapsar & Yerawada',
      category: 'Critical',
      severity: 'severe' as const,
      ward: 'Hadapsar & Yerawada',
      risk_score: 78,
      current_risk_score: 78,
      expected_peak_score: 86,
      expected_peak_time: '14:00',
      created_at: new Date().toISOString(),
      status: 'active' as const,
      recommended_response: 'Avoid prolonged outdoor exposure. Stay hydrated.',
      reason: 'Elevated WBGT and intense radiant load.',
      translations: {
        mr: {
          alert_type: 'हडपसर व येरवडा - अतिउष्णता इशारा',
          recommended_response: 'दीर्घकाळ उन्हात राहणे टाळा. पुरेसे पाणी प्या.',
          reason: 'उष्णतेचा निर्देशांक अतिधोकादायक पातळीवर पोहोचला आहे.',
        },
        hi: {
          alert_type: 'हडपसर और येरवडा - गंभीर लू चेतावनी',
          recommended_response: 'धूप में निकलने से बचें और पर्याप्त पानी पिएं।',
          reason: 'थर्मल स्ट्रेस इंडेक्स गंभीर स्तर पर दर्ज किया गया है।',
        },
      },
    },
    {
      id: 'local-2',
      alert_type: 'PMC Hydration & ORS Kiosk Active - Shivajinagar',
      category: 'Hydration Points',
      severity: 'moderate' as const,
      ward: 'Shivajinagar',
      risk_score: 52,
      current_risk_score: 52,
      expected_peak_score: 60,
      expected_peak_time: '15:00',
      created_at: new Date().toISOString(),
      status: 'active' as const,
      recommended_response: 'Free drinking water and ORS packets available.',
      reason: 'Municipal Heat Action Plan deployment.',
      translations: {
        mr: {
          alert_type: 'महापालिका मोफत जल व ओआरएस केंद्र - शिवाजीनगर',
          recommended_response: 'मोफत पिण्याचे पाणी आणि ओआरएस पाकिटे उपलब्ध.',
          reason: 'नागरिकांच्या सुरक्षेसाठी जल केंद्र सुरू.',
        },
        hi: {
          alert_type: 'पीएमसी नि:शुल्क पेयजल केंद्र - शिवाजीनगर',
          recommended_response: 'मुफ्त पेयजल और ओआरएस उपलब्ध है।',
          reason: 'गर्मी राहत योजना के तहत केंद्र कार्यरत।',
        },
      },
    },
    {
      id: 'local-3',
      alert_type: 'Municipal Shaded Cooling Hub Open - Yerawada',
      category: 'Cooling Centres',
      severity: 'high' as const,
      ward: 'Yerawada',
      risk_score: 72,
      current_risk_score: 72,
      expected_peak_score: 80,
      expected_peak_time: '13:30',
      created_at: new Date().toISOString(),
      status: 'active' as const,
      recommended_response: 'Shaded hall with misting fans and first aid open to public.',
      reason: 'High density neighborhood thermal protection.',
      translations: {
        mr: {
          alert_type: 'थंड सावली केंद्र खुले - येरवडा',
          recommended_response: 'पंखे, पिण्याचे पाणी आणि प्रथमोपचाराची सोय उपलब्ध.',
          reason: 'उष्णतेपासून नागरिकांच्या संरक्षणासाठी केंद्र सुरू.',
        },
        hi: {
          alert_type: 'कूलिंग सेंटर खुला - येरवडा',
          recommended_response: 'पंखे, पीने का पानी और प्राथमिक उपचार की सुविधा।',
          reason: 'गर्मी से बचाव हेतु कूलिंग सेंटर संचालित।',
        },
      },
    },
  ];

  const visibleAlerts = alerts.length ? alerts : localAlerts;
  const filteredAlerts = visibleAlerts.filter((alert) => {
    if (filter === 'Critical' && !['severe', 'extreme'].includes(alert.severity)) return false;
    if (filter === 'Advisories' && !alert.alert_type.toLowerCase().includes('advisory')) return false;
    if (filter === 'Hydration Points' && !(alert.category === 'Hydration Points' || alert.alert_type.toLowerCase().includes('hydration') || alert.alert_type.toLowerCase().includes('kiosk'))) return false;
    if (filter === 'Cooling Centres' && !(alert.category === 'Cooling Centres' || alert.alert_type.toLowerCase().includes('cooling') || alert.alert_type.toLowerCase().includes('सावली'))) return false;

    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      alert.alert_type?.toLowerCase().includes(query) ||
      alert.ward?.toLowerCase().includes(query) ||
      alert.recommended_response?.toLowerCase().includes(query) ||
      alert.severity?.toLowerCase().includes(query)
    );
  });

  const handleSendDemoAlert = async () => {
    setDemoSending(true);
    const textMsg = selectedLang === 'mr'
      ? `[PMC HeatWatch] ${demoWard}: उष्णतेचा ताण वाढला आहे. सावलीत राहा आणि पुरेसे पाणी प्या.`
      : selectedLang === 'hi'
      ? `[PMC HeatWatch] ${demoWard}: गंभीर गर्मी की चेतावनी। धूप से बचें और पर्याप्त पानी पिएं।`
      : `[PMC HeatWatch] ${demoWard}: High heat stress detected. Avoid prolonged outdoor activity and stay hydrated.`;

    try {
      const res = await alertService.sendDemoAlert({
        recipient: demoRecipient,
        channel: demoChannel,
        language: selectedLang,
        risk_level: 'HIGH',
        ward: demoWard,
        message: textMsg,
      });
      setDemoResult(res);
    } catch (e) {
      // Fallback demo response if backend is offline
      setDemoResult({
        status: 'DEMO NOTIFICATION',
        delivery_status: 'simulated',
        channel: demoChannel,
        recipient: demoRecipient,
        language: selectedLang,
        risk_level: 'HIGH',
        ward: demoWard,
        message: textMsg,
        timestamp: new Date().toISOString(),
        log_notice: 'Notification processed in DEMO MODE. Provider gateway abstracted.',
      });
    } finally {
      setDemoSending(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <header className="flex justify-between items-center px-1">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Alert Center</h1>
          <p className="text-slate-500 text-xs font-medium">Real-time civic & occupational heat advisories</p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh alerts"
          className="p-2.5 bg-white border border-slate-200/80 shadow-sm rounded-xl text-slate-500 hover:text-blue-600 disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </header>

      {/* Language Selector Bar */}
      <div className="flex items-center justify-between bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-1.5 px-2 text-slate-500 text-xs font-bold">
          <Languages size={15} className="text-blue-600" />
          <span>Language:</span>
        </div>
        <div className="flex gap-1">
          {[
            ['en', 'English'],
            ['mr', 'मराठी'],
            ['hi', 'हिंदी'],
          ].map(([code, label]) => (
            <button
              key={code}
              onClick={() => setSelectedLang(code as 'en' | 'mr' | 'hi')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                selectedLang === code
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search alerts by ward, category, or risk level..."
          className="w-full bg-white border border-slate-200/80 rounded-xl py-3 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      {/* Filter Chips + Demo Trigger */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Critical', 'Advisories', 'Hydration Points', 'Cooling Centres'].map((chip) => (
          <button
            key={chip}
            onClick={() => setFilter(chip)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
              filter === chip
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            {chip}
          </button>
        ))}
        <button
          onClick={() => {
            setShowDemoModal(true);
            setDemoResult(null);
          }}
          className="ml-auto px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
        >
          <Send size={14} /> SMS / WhatsApp Demo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-3 col-span-full">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>
              <RefreshCw size={28} className="text-blue-600" />
            </motion.div>
            <p className="text-slate-500 text-sm font-medium">Checking active municipal alerts...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-white rounded-2xl space-y-4 border border-slate-200/80 shadow-sm col-span-full">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500">
              <AlertTriangle size={24} />
            </div>
            <div className="space-y-1">
              <p className="text-slate-900 font-semibold text-base">Unable to load alerts</p>
              <p className="text-slate-500 text-xs">Please verify your connection and try again.</p>
            </div>
            <button
              onClick={refresh}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-medium text-sm shadow-sm transition-colors"
            >
              Retry
            </button>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 space-y-3 bg-white border border-slate-200/70 rounded-2xl shadow-sm text-center col-span-full">
            <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
              <ShieldCheck size={26} />
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="text-base font-semibold text-slate-900">No active heat alerts</p>
              <p className="text-xs text-slate-500 leading-relaxed">
                All Pune wards are within normal thermal thresholds.
              </p>
            </div>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            // Apply language translation if available
            const trans = selectedLang !== 'en' && alert.translations?.[selectedLang];
            const localizedAlert = trans
              ? {
                  ...alert,
                  alert_type: trans.alert_type || alert.alert_type,
                  recommended_response: trans.recommended_response || alert.recommended_response,
                  reason: trans.reason || alert.reason,
                }
              : alert;
            return <AlertCard key={alert.id} alert={localizedAlert} />;
          })
        )}
      </div>

      {/* Demo Alert Dispatch Modal */}
      <AnimatePresence>
        {showDemoModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-5">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 text-slate-700 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Smartphone className="text-amber-500" size={20} />
                  <h2 className="text-lg font-black text-slate-900">Alert Dispatch Architecture</h2>
                </div>
                <button onClick={() => setShowDemoModal(false)} className="text-slate-400 hover:text-slate-700">
                  <X size={18} />
                </button>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200/70 rounded-2xl text-[11px] text-amber-800 space-y-1">
                <p className="font-bold">DEMO NOTIFICATION MODE</p>
                <p>Simulates SMS/WhatsApp gateway delivery and logs the notification to the municipal backend.</p>
              </div>

              {demoResult ? (
                <div className="space-y-4 text-center py-2">
                  <div
                    className={clsx(
                      "w-14 h-14 rounded-full flex items-center justify-center mx-auto text-2xl",
                      demoResult.delivery_status === 'sent'
                        ? "bg-emerald-100 text-emerald-600"
                        : demoResult.delivery_status === 'failed'
                        ? "bg-red-100 text-red-600"
                        : "bg-blue-100 text-blue-600"
                    )}
                  >
                    {demoResult.delivery_status === 'failed' ? (
                      <AlertTriangle size={32} />
                    ) : (
                      <CheckCircle2 size={32} />
                    )}
                  </div>
                  <div>
                    <span
                      className={clsx(
                        "inline-block px-2.5 py-0.5 rounded-md font-black text-[10px] uppercase mb-1.5",
                        demoResult.delivery_status === 'sent'
                          ? "bg-emerald-100 text-emerald-800"
                          : demoResult.delivery_status === 'failed'
                          ? "bg-red-100 text-red-800"
                          : "bg-blue-100 text-blue-800"
                      )}
                    >
                      {demoResult.delivery_status === 'sent'
                        ? 'Real Mode · Delivered'
                        : demoResult.delivery_status === 'failed'
                        ? 'Delivery Failed'
                        : 'Demo Mode · Simulated'}
                    </span>
                    <h3 className="font-black text-slate-900 text-base">{demoResult.status}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Recipient: {demoResult.recipient} • Channel: {(demoResult.channel || 'SMS').toUpperCase()}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-2xl text-left text-xs font-mono text-slate-700 border border-slate-100 space-y-1">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Message Content:</p>
                    <p>{demoResult.message}</p>
                    {demoResult.log_notice && (
                      <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                        Notice: {demoResult.log_notice}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setDemoResult(null)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm cursor-pointer shadow-sm"
                  >
                    Send Another Alert
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">Delivery Channel</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDemoChannel('sms')}
                        className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs ${
                          demoChannel === 'sms'
                            ? 'border-blue-600 bg-blue-50 text-blue-600'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <Smartphone size={16} /> SMS Alert
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoChannel('whatsapp')}
                        className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs ${
                          demoChannel === 'whatsapp'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-600'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <MessageSquare size={16} /> WhatsApp Alert
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Recipient Number</label>
                    <input
                      type="text"
                      value={demoRecipient}
                      onChange={(e) => setDemoRecipient(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Target Pune Ward</label>
                    <select
                      value={demoWard}
                      onChange={(e) => setDemoWard(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                    >
                      <option>Shivajinagar</option>
                      <option>Hadapsar</option>
                      <option>Yerawada</option>
                      <option>Kothrud</option>
                      <option>Katraj</option>
                      <option>Baner</option>
                      <option>Dhanori</option>
                    </select>
                  </div>

                  <button
                    onClick={handleSendDemoAlert}
                    disabled={demoSending}
                    className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    {demoSending ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                    Dispatch Demo Notification
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}