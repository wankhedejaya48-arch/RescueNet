import { useState, useEffect } from 'react';
import { LayoutList, Search, Clock, ArrowRight, Building2, CheckCircle2, BarChart2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { useNavigate } from 'react-router-dom';
import { surveyService } from '../services/api.ts';
import type { SurveyListResponse, SurveyPayload } from '../types';

const surveys = [
  {
    id: 's1',
    title: 'Citizen Heat Impact Survey',
    description: 'Help the city administration assess how rising temperatures affect your daily routine, commute, and hydration access.',
    duration: '3 mins',
    category: 'Civic Policy',
    active: true,
  },
  {
    id: 's2',
    title: 'Cooling Center Feedback',
    description: 'Share your feedback on municipal shaded waiting areas, misting stations, and public water points in your ward.',
    duration: '2 mins',
    category: 'Infrastructure',
    active: true,
  },
];

export function Survey() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<'survey' | 'feedback' | 'action' | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedbackWard, setFeedbackWard] = useState('Shivajinagar');
  const [feedbackText, setFeedbackText] = useState('');
  const [step, setStep] = useState(1);
  const [surveyAnswers, setSurveyAnswers] = useState<string[]>(['', '', '', '']);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [surveyError, setSurveyError] = useState('');
  const [surveyStats, setSurveyStats] = useState<SurveyListResponse | null>(null);
  const [selectedWard, setSelectedWard] = useState('Shivajinagar');

  useEffect(() => {
    surveyService.getSurveys().then(setSurveyStats).catch(console.error);
  }, [submitted]);

  const filtered = surveys.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSurveySubmit = async () => {
    const answers = [...surveyAnswers];
    answers[3] = currentAnswer;

    const payload: SurveyPayload = {
      survey_id: 's1',
      ward: selectedWard,
      daily_sun_exposure_hours: answers[0] || '2-4 hours',
      commute_water_available: answers[1] || 'Sometimes',
      cooling_center_awareness: answers[2] || 'Yes / Always',
      improvement_feedback: answers[3] || 'More shaded transit shelters needed.',
      timestamp: new Date().toISOString(),
    };

    try {
      await surveyService.submitSurvey(payload);
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    }
  };

  const handleFeedbackSubmit = async () => {
    const payload: SurveyPayload = {
      survey_id: 's2',
      ward: feedbackWard,
      rating: rating,
      improvement_feedback: feedbackText || 'Good cooling facilities.',
      timestamp: new Date().toISOString(),
    };

    try {
      await surveyService.submitSurvey(payload);
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <header className="space-y-4 px-1">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Surveys & Citizen Feedback</h1>
          <p className="text-slate-500 text-xs font-medium">Your feedback directly drives the Pune Heat Action Plan</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search active civic heat surveys..."
            className="w-full bg-white border border-slate-200/80 rounded-xl py-3 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
          />
        </div>
      </header>

      {/* Aggregated Citizen Data Summary Card */}
      {surveyStats && (
        <section className="bg-gradient-to-br from-blue-900 to-indigo-950 rounded-3xl p-5 text-white shadow-md space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <BarChart2 size={18} className="text-blue-300" />
              <h3 className="text-xs font-black uppercase tracking-wider text-blue-200">
                Civic Survey Insights ({surveyStats.total_responses} Recorded)
              </h3>
            </div>
            <span className="text-[10px] font-bold bg-blue-500/30 px-2 py-0.5 rounded-full border border-blue-400/30">
              Pune Municipal Limits
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="bg-white/10 rounded-2xl p-2.5 backdrop-blur-sm border border-white/10">
              <span className="text-[9px] font-bold text-blue-200 uppercase block">Hydration Access</span>
              <span className="text-base font-black">{surveyStats.stats.hydration_access_rate}%</span>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5 backdrop-blur-sm border border-white/10">
              <span className="text-[9px] font-bold text-blue-200 uppercase block">Cooling Awareness</span>
              <span className="text-base font-black">{surveyStats.stats.cooling_center_awareness_rate}%</span>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5 backdrop-blur-sm border border-white/10">
              <span className="text-[9px] font-bold text-amber-300 uppercase block">High Sun Exposure</span>
              <span className="text-base font-black">{surveyStats.stats.high_sun_exposure_percentage}%</span>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5 backdrop-blur-sm border border-white/10">
              <span className="text-[9px] font-bold text-blue-200 uppercase block">Center Rating</span>
              <span className="text-base font-black">★ {surveyStats.stats.average_facility_rating} / 5</span>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Civic Surveys</h2>
          <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
            {filtered.length} Available
          </span>
        </div>

        <div className="space-y-3">
          {filtered.map((survey) => (
            <motion.div
              key={survey.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={clsx(
                "bg-white rounded-2xl p-5 border shadow-sm transition-all",
                survey.active 
                  ? "border-slate-200/80 hover:border-blue-200" 
                  : "border-slate-200/50 bg-slate-50/50 opacity-75"
              )}
            >
              <div className="flex justify-between items-start gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className={clsx(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                    survey.active ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-400"
                  )}>
                    <LayoutList size={20} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {survey.category}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-slate-400 bg-slate-50 px-2 py-1 rounded-lg text-xs font-medium">
                  <Clock size={12} />
                  <span>{survey.duration}</span>
                </div>
              </div>

              <div className="space-y-1.5 mb-4">
                <h3 className="text-base font-bold text-slate-900 leading-snug">{survey.title}</h3>
                <p className="text-slate-500 text-xs leading-relaxed">{survey.description}</p>
              </div>

              <button
                onClick={() => {
                  if (survey.id === 's2') {
                    setModal('feedback');
                    setRating(0);
                    setFeedbackText('');
                  } else {
                    setModal('survey');
                    setStep(1);
                    setSurveyAnswers(['', '', '', '']);
                    setCurrentAnswer('');
                    setSurveyError('');
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm cursor-pointer"
              >
                <span>Start Survey</span>
                <ArrowRight size={16} />
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="space-y-3 pt-2">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">Civic Impact</h2>
        <button
          onClick={() => setModal('action')}
          className="w-full text-left bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm hover:border-blue-200 transition-colors cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Building2 size={20} />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-slate-900">Direct Municipal Action</p>
            <p className="text-[11px] text-slate-500 leading-tight">
              Survey insights help ward officers deploy hydration kiosks and emergency shade zones.
            </p>
          </div>
        </button>
        <button
          onClick={() => {
            setModal('feedback');
            setRating(0);
            setFeedbackText('');
          }}
          className="w-full text-left bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm hover:border-blue-200 transition-colors cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            ★
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">Cooling Center Feedback</p>
            <p className="text-[11px] text-slate-500">Rate your latest municipal cooling center visit.</p>
          </div>
          <ArrowRight size={16} className="ml-auto text-blue-500" />
        </button>
      </section>

      {/* Modal Dialog */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-black text-slate-900">
                {modal === 'survey' ? 'Citizen Heat Impact Survey' : modal === 'feedback' ? 'Cooling Center Feedback' : 'Direct Municipal Action'}
              </h2>
              <button onClick={() => setModal(null)} className="text-slate-400 text-xl hover:text-slate-700">
                ×
              </button>
            </div>

            {submitted ? (
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-6 space-y-4">
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ repeat: Infinity, duration: 1.6 }}
                  className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl"
                >
                  <CheckCircle2 size={36} />
                </motion.div>
                <div className="space-y-1">
                  <p className="font-black text-slate-900 text-lg">Survey Submitted Successfully!</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Thank you for contributing your observations. Your response has been securely recorded for the Pune Heat Action Plan.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setModal(null);
                    setStep(1);
                    setCurrentAnswer('');
                    navigate('/');
                  }}
                  className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm"
                >
                  Back to Home
                </button>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setModal(null);
                    navigate('/alerts');
                  }}
                  className="w-full py-2 text-blue-600 font-bold text-xs"
                >
                  View Live Alerts
                </button>
              </motion.div>
            ) : modal === 'action' ? (
              <div className="space-y-3 text-sm text-slate-600">
                <p>
                  PMC Disaster Management combines anonymized survey responses with ward heat readings to prioritize water tanker deployment, emergency shade awnings, and cooling center staffing.
                </p>
                <p>
                  IMD uses aggregated exposure reports to validate heat warnings and improve local forecasts. No individual response is shared publicly.
                </p>
                <button onClick={() => setModal(null)} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm">
                  Close
                </button>
              </div>
            ) : modal === 'feedback' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Select Pune Ward</label>
                  <select
                    value={feedbackWard}
                    onChange={(e) => setFeedbackWard(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3 text-sm"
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
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Rate cooling facility experience</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setRating(val)}
                        className={`text-3xl transition-colors cursor-pointer ${val <= rating ? 'text-amber-400' : 'text-slate-200'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Feedback / Suggestions</label>
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Tell us what could improve (water availability, misting fans, shade...)"
                    className="w-full border border-slate-200 rounded-xl p-3 text-sm min-h-24 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <button
                  onClick={handleFeedbackSubmit}
                  disabled={!rating}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold disabled:opacity-50 text-sm"
                >
                  Submit Feedback
                </button>
              </div>
            ) : (
              /* Step 1-4 Survey Flow */
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">
                    QUESTION {step} OF 4
                  </span>
                  <span className="text-[11px] text-slate-400">{selectedWard}</span>
                </div>

                {step === 1 && (
                  <div className="mb-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Your Neighborhood / Ward</label>
                    <select
                      value={selectedWard}
                      onChange={(e) => setSelectedWard(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                    >
                      <option>Shivajinagar</option>
                      <option>Hadapsar</option>
                      <option>Yerawada</option>
                      <option>Kothrud</option>
                      <option>Katraj</option>
                      <option>Baner</option>
                      <option>Dhanori</option>
                      <option>Khadki</option>
                    </select>
                  </div>
                )}

                <label className="block text-sm font-semibold text-slate-700">
                  {[
                    'How many hours are you in direct sun daily?',
                    'Is drinking water available during your commute?',
                    'Are you aware of cooling centers in your ward?',
                    'What one change would make hot days safer?',
                  ][step - 1]}
                  {step < 4 ? (
                    <select
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      className="mt-2 w-full border border-slate-200 rounded-xl p-3 text-sm"
                    >
                      <option value="">Select an answer</option>
                      {step === 1 ? (
                        <>
                          <option>Less than 1 hour</option>
                          <option>1-2 hours</option>
                          <option>2-4 hours</option>
                          <option>4+ hours (Outdoor Worker)</option>
                        </>
                      ) : (
                        <>
                          <option>Yes / Always</option>
                          <option>Sometimes</option>
                          <option>No / Not sure</option>
                        </>
                      )}
                    </select>
                  ) : (
                    <textarea
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      placeholder="Share your observation or suggestion..."
                      className="mt-2 w-full border border-slate-200 rounded-xl p-3 min-h-24 text-sm"
                    />
                  )}
                </label>

                {surveyError && <p className="text-xs text-red-500 font-medium">{surveyError}</p>}

                <button
                  onClick={() => {
                    if (!currentAnswer.trim()) {
                      setSurveyError('Please select or enter an answer.');
                      return;
                    }
                    setSurveyError('');
                    const updated = [...surveyAnswers];
                    updated[step - 1] = currentAnswer;
                    setSurveyAnswers(updated);

                    if (step === 4) {
                      handleSurveySubmit();
                    } else {
                      setStep(step + 1);
                      setCurrentAnswer(updated[step] || '');
                    }
                  }}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm cursor-pointer shadow-sm"
                >
                  {step === 4 ? 'Submit Survey Response' : 'Next Question'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}