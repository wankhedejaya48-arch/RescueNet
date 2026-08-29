import { AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import type { HeatAlert, RiskLevel } from '../types';
import { clsx } from 'clsx';

interface AlertCardProps {
  alert: HeatAlert;
}

const severityColors: Record<RiskLevel, { text: string; bg: string; border: string }> = {
  low: { text: 'text-green-600', bg: 'bg-green-600', border: 'border-green-100' },
  moderate: { text: 'text-orange-500', bg: 'bg-orange-500', border: 'border-orange-100' },
  high: { text: 'text-orange-600', bg: 'bg-orange-600', border: 'border-orange-200' },
  severe: { text: 'text-red-600', bg: 'bg-red-600', border: 'border-red-200' },
  extreme: { text: 'text-purple-600', bg: 'bg-purple-600', border: 'border-purple-200' },
};

export function AlertCard({ alert }: AlertCardProps) {
  const colors = severityColors[alert.severity] || severityColors.moderate;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        'bg-white rounded-[28px] p-5 shadow-sm border border-slate-100 space-y-4',
        'relative overflow-hidden'
      )}
    >
      <div className="flex justify-between items-start relative z-10">
        <div className="flex gap-4">
          <div className={clsx('w-12 h-12 rounded-2xl flex items-center justify-center shrink-0', colors.bg, 'bg-opacity-10')}>
            <AlertTriangle size={24} className={colors.text} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-slate-900 tracking-tight leading-snug">
                {alert.alert_type}
              </h3>
            </div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
              {alert.ward}, Pune • {alert.created_at}
            </p>
          </div>
        </div>
        <div className={clsx('px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest', colors.bg, 'text-white shrink-0')}>
          {alert.severity}
        </div>
      </div>

      <div className="pl-16 space-y-2">
        {alert.reason && (
          <p className="text-slate-600 text-xs font-medium leading-relaxed">
            {alert.reason}
          </p>
        )}
        <div className="pt-1">
          <span className={clsx('text-[10px] font-black tracking-wide block', colors.text)}>
            {alert.recommended_response}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
