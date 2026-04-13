/**
 * Fase 5 – MyHabits (vista del paciente)
 *
 * Checklist diario de micro-hábitos:
 *  - Muestra los hábitos de hoy con estado completado / pendiente
 *  - Toggle para marcar/desmarcar cada hábito
 *  - Progreso del día en porcentaje
 *  - Historial de los últimos 7 días por hábito
 */

import { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { CheckCircle2, Circle, ChevronDown, ChevronUp, CalendarDays } from 'lucide-react';
import AdherenceWidget from '../../components/AdherenceWidget.jsx';

const WEEK_DAYS_SHORT = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'];

// Devuelve las últimas 7 fechas (hoy incluido) como "YYYY-MM-DD"
const getLast7Days = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
};

const MyHabits = () => {
  const { user } = useAuth();
  const [habits, setHabits] = useState([]);
  const [todayHabits, setTodayHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState({});
  const [expanded, setExpanded] = useState({});
  const [error, setError] = useState('');
  const last7Days = getLast7Days();

  const fetchHabits = useCallback(async () => {
    try {
      const [todayRes, allRes] = await Promise.all([
        api.get(`/habits/patient/${user.id}/today`),
        api.get(`/habits/patient/${user.id}`)
      ]);
      setTodayHabits(todayRes.data.data || []);
      setHabits(allRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar los hábitos');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleToggle = async (habit) => {
    if (toggling[habit.id]) return;
    setToggling((p) => ({ ...p, [habit.id]: true }));
    try {
      if (habit.completedToday) {
        await api.delete(`/habits/log/${habit.logId}`);
      } else {
        await api.post(`/habits/${habit.id}/log`);
      }
      await fetchHabits();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo actualizar el hábito');
    } finally {
      setToggling((p) => ({ ...p, [habit.id]: false }));
    }
  };

  const toggleExpand = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));

  // Calcular si un hábito fue completado en una fecha dada
  const wasCompletedOn = (habit, dateStr) => {
    const logs = habit.logs || [];
    return logs.some((l) => l.date?.split('T')[0] === dateStr);
  };

  const completedCount = todayHabits.filter((h) => h.completedToday).length;
  const totalCount = todayHabits.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (loading) {
    return (
      <div className="space-y-3 fade-in">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card p-4 animate-pulse">
            <div className="h-5 bg-slate-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4 fade-in">
      {/* Semáforo de adherencia */}
      <AdherenceWidget userId={user.id} />

      {/* Header del día */}
      <div className="card p-4 bg-gradient-to-r from-white/80 to-white/50 text-slate-900">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-sm text-slate-500">Plan de hoy</p>
            <h1 className="text-xl font-semibold">Mis Hábitos</h1>
            <p className="text-xs text-slate-500">
              {new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-primary">{progressPct}%</p>
            <p className="text-xs text-slate-500">
              {completedCount}/{totalCount} completados
            </p>
          </div>
        </div>

        {/* Barra de progreso del día */}
        {totalCount > 0 && (
          <div className="mt-3 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-500 px-1">{error}</p>}

      {/* Checklist */}
      {todayHabits.length === 0 ? (
        <div className="card p-6 text-center text-slate-400 bg-white/5 space-y-2">
          <CalendarDays size={32} className="mx-auto opacity-40" />
          <p className="text-sm">Tu entrenador aún no te ha asignado hábitos.</p>
          <p className="text-xs opacity-70">¡Próximamente verás tu plan diario aquí!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {todayHabits.map((habit) => {
            // Buscar el hábito completo para acceder a logs históricos
            const fullHabit = habits.find((h) => h.id === habit.id);
            const isExpanded = expanded[habit.id];

            return (
              <div
                key={habit.id}
                className={`card hover-lift border transition-all duration-200 ${
                  habit.completedToday
                    ? 'border-emerald-200 bg-emerald-50/80'
                    : 'border-slate-100/70 bg-white/80'
                }`}
              >
                {/* Fila principal */}
                <div className="flex items-center gap-3 p-4">
                  {/* Toggle */}
                  <button
                    onClick={() => handleToggle(habit)}
                    disabled={toggling[habit.id]}
                    className={`shrink-0 transition-all duration-200 ${
                      toggling[habit.id] ? 'opacity-50 cursor-wait' : 'hover:scale-110'
                    }`}
                    aria-label={habit.completedToday ? 'Desmarcar hábito' : 'Marcar como completado'}
                  >
                    {habit.completedToday ? (
                      <CheckCircle2 size={28} className="text-emerald-500" />
                    ) : (
                      <Circle size={28} className="text-slate-300" />
                    )}
                  </button>

                  {/* Ícono + título */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {habit.icon && <span className="text-xl">{habit.icon}</span>}
                      <p className={`font-semibold truncate ${habit.completedToday ? 'text-emerald-700 line-through decoration-emerald-400' : 'text-slate-900'}`}>
                        {habit.title}
                      </p>
                    </div>
                    {habit.description && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">{habit.description}</p>
                    )}
                  </div>

                  {/* Botón expandir historial */}
                  {fullHabit && (
                    <button
                      onClick={() => toggleExpand(habit.id)}
                      className="text-slate-400 hover:text-primary transition shrink-0"
                      aria-label="Ver historial"
                    >
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  )}
                </div>

                {/* Historial últimos 7 días */}
                {isExpanded && fullHabit && (
                  <div className="px-4 pb-4 border-t border-slate-100/60">
                    <p className="text-xs text-slate-400 mt-3 mb-2">Últimos 7 días</p>
                    <div className="flex items-end gap-1">
                      {last7Days.map((dateStr) => {
                        const done = wasCompletedOn(fullHabit, dateStr);
                        const dayIdx = new Date(dateStr + 'T12:00:00').getDay();
                        return (
                          <div key={dateStr} className="flex flex-col items-center gap-1 flex-1">
                            {done ? (
                              <CheckCircle2 size={18} className="text-emerald-500" />
                            ) : (
                              <Circle size={18} className="text-slate-200" />
                            )}
                            <span className="text-[10px] text-slate-400">{WEEK_DAYS_SHORT[dayIdx]}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Resumen motivacional al completar todo */}
      {totalCount > 0 && completedCount === totalCount && (
        <div className="card p-4 text-center bg-gradient-to-r from-emerald-50 to-cyan-50 border border-emerald-200">
          <p className="text-2xl">🎉</p>
          <p className="font-semibold text-emerald-700 mt-1">¡Completaste todos tus hábitos de hoy!</p>
          <p className="text-xs text-emerald-600 mt-0.5">Eso se llama disciplina. Vuelve mañana.</p>
        </div>
      )}
    </div>
  );
};

export default MyHabits;
