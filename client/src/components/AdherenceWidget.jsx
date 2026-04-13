/**
 * Fase 5 – AdherenceWidget
 *
 * Muestra el semáforo de adherencia, racha actual y actividad semanal.
 * Puede usarse tanto en la vista del paciente como en el panel del admin.
 *
 * Props:
 *   userId  – ID del paciente a consultar
 *   compact – si true, muestra versión reducida (sin actividad diaria detallada)
 */

import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import { Flame, Activity, CheckCircle2, XCircle } from 'lucide-react';

const DAY_LABELS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

const TRAFFIC = {
  green: {
    bg: 'bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-500',
    text: 'text-emerald-700',
    badge: 'bg-emerald-100 text-emerald-700',
    message: '¡Vas excelente! Sigue así.'
  },
  yellow: {
    bg: 'bg-amber-50 border-amber-200',
    dot: 'bg-amber-400',
    text: 'text-amber-700',
    badge: 'bg-amber-100 text-amber-700',
    message: 'Buen esfuerzo. Puedes mejorar la constancia.'
  },
  red: {
    bg: 'bg-red-50 border-red-200',
    dot: 'bg-red-500',
    text: 'text-red-700',
    badge: 'bg-red-100 text-red-700',
    message: 'Te has alejado de tu rutina. ¡Hoy es un buen día para volver!'
  }
};

const AdherenceWidget = ({ userId, compact = false }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    api
      .get(`/stats/patients/${userId}/adherence`)
      .then((res) => setData(res.data.data))
      .catch(() => setError('No se pudo cargar la adherencia'))
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <div className="card p-4 animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-3" />
        <div className="h-8 bg-slate-100 rounded" />
      </div>
    );
  }

  if (error || !data) {
    return null;
  }

  const config = TRAFFIC[data.trafficLight] || TRAFFIC.yellow;

  // Mapear weeklyActivity a etiquetas de día legibles
  const weekCells = data.weeklyActivity.map((d, i) => ({
    label: DAY_LABELS[i] || DAY_LABELS[i % 7],
    hasLog: d.hasLog,
    date: d.date
  }));

  return (
    <div className={`card border p-4 space-y-3 ${config.bg}`}>
      {/* Fila superior: semáforo + racha */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-block w-3 h-3 rounded-full ${config.dot} shadow-sm`} />
          <span className={`text-sm font-semibold ${config.text}`}>{config.message}</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Racha */}
          <span className={`flex items-center gap-1 text-sm font-semibold px-2 py-0.5 rounded-full ${config.badge}`}>
            <Flame size={14} className="shrink-0" />
            {data.streak} {data.streak === 1 ? 'día' : 'días'} seguidos
          </span>
          {/* Compliance */}
          <span className={`flex items-center gap-1 text-sm font-semibold px-2 py-0.5 rounded-full ${config.badge}`}>
            <Activity size={14} className="shrink-0" />
            {data.weeklyCompliance}% esta semana
          </span>
        </div>
      </div>

      {/* Barra de compliance */}
      <div className="w-full h-2 bg-white/60 rounded-full overflow-hidden border border-white/30">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            data.trafficLight === 'green'
              ? 'bg-emerald-500'
              : data.trafficLight === 'yellow'
              ? 'bg-amber-400'
              : 'bg-red-500'
          }`}
          style={{ width: `${data.weeklyCompliance}%` }}
        />
      </div>

      {/* Actividad diaria (7 días) — solo si no compact */}
      {!compact && (
        <div className="flex items-end justify-between gap-1">
          {weekCells.map((cell) => (
            <div key={cell.date} className="flex flex-col items-center gap-1 flex-1">
              {cell.hasLog ? (
                <CheckCircle2 size={20} className="text-emerald-500" />
              ) : (
                <XCircle size={20} className="text-slate-300" />
              )}
              <span className="text-[10px] text-slate-500 font-medium">{cell.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Racha más larga */}
      {!compact && data.longestStreak > 0 && (
        <p className={`text-xs ${config.text} opacity-70`}>
          Mejor racha: {data.longestStreak} días · Último entreno:{' '}
          {data.lastActivity
            ? new Date(data.lastActivity + 'T12:00:00').toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
            : 'sin registros'}
        </p>
      )}
    </div>
  );
};

export default AdherenceWidget;
