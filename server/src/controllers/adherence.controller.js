/**
 * Fase 4 – Motor de Adherencia
 *
 * Calcula para un paciente:
 *  - streak          : días consecutivos con al menos un log (fuerza o cardio)
 *  - longestStreak   : racha más larga de los últimos 90 días
 *  - weeklyCompliance: % de días con actividad en los últimos 7 días
 *  - trafficLight    : 'green' | 'yellow' | 'red'
 *  - weeklyActivity  : array[7] con { date, hasLog } (lun → hoy)
 *  - lastActivity    : fecha del último log registrado (null si nunca)
 *  - totalLogsThisWeek: número total de logs en los últimos 7 días
 */

import prisma from '../prisma.js';

// Devuelve "YYYY-MM-DD" en UTC para una fecha dada
const toDateStr = (d) => d.toISOString().split('T')[0];

// Retrocede startDate al inicio del día (UTC 00:00:00)
const startOfDay = (d) => {
  const copy = new Date(d);
  copy.setUTCHours(0, 0, 0, 0);
  return copy;
};

export const getAdherence = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);

    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const today = startOfDay(new Date());
    const ninetyDaysAgo = new Date(today);
    ninetyDaysAgo.setDate(today.getDate() - 89); // 90 días inclusive

    // ── Obtener todos los logs de los últimos 90 días ──────────────────────
    const [exerciseLogs, cardioLogs] = await Promise.all([
      prisma.exerciseLog.findMany({
        where: {
          exercise: { routine: { userId } },
          date: { gte: ninetyDaysAgo }
        },
        select: { date: true }
      }),
      prisma.cardioLog.findMany({
        where: { userId, date: { gte: ninetyDaysAgo } },
        select: { date: true }
      })
    ]);

    // Conjunto de fechas únicas con al menos un log
    const datesWithLogs = new Set([
      ...exerciseLogs.map((l) => toDateStr(l.date)),
      ...cardioLogs.map((l) => toDateStr(l.date))
    ]);

    // ── Actividad de los últimos 7 días (hoy incluido) ────────────────────
    const weeklyActivity = [];
    let totalLogsThisWeek = 0;
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = toDateStr(d);
      const hasLog = datesWithLogs.has(dateStr);
      weeklyActivity.push({ date: dateStr, hasLog });
      if (hasLog) totalLogsThisWeek++;
    }

    // ── Streak actual (días consecutivos hacia atrás desde hoy) ──────────
    let streak = 0;
    const cursor = new Date(today);
    while (true) {
      if (datesWithLogs.has(toDateStr(cursor))) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    // ── Racha más larga en los 90 días ───────────────────────────────────
    let longestStreak = 0;
    let currentRun = 0;
    for (let i = 0; i < 90; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - (89 - i)); // iterar de más antiguo a hoy
      if (datesWithLogs.has(toDateStr(d))) {
        currentRun++;
        if (currentRun > longestStreak) longestStreak = currentRun;
      } else {
        currentRun = 0;
      }
    }

    // ── Última actividad ──────────────────────────────────────────────────
    const allDates = [...datesWithLogs].sort();
    const lastActivity = allDates.length ? allDates[allDates.length - 1] : null;

    // ── Compliance semanal (%) ────────────────────────────────────────────
    const weeklyCompliance = Math.round((totalLogsThisWeek / 7) * 100);

    // ── Semáforo de adherencia ────────────────────────────────────────────
    //  green  → 4+ días con actividad esta semana (≥57%)
    //  yellow → 2–3 días (28–56%)
    //  red    → 0–1 días (<28%)
    let trafficLight;
    if (weeklyCompliance >= 57) trafficLight = 'green';
    else if (weeklyCompliance >= 28) trafficLight = 'yellow';
    else trafficLight = 'red';

    // Si lleva 3+ días sin actividad, forzar al menos yellow→red
    if (lastActivity) {
      const daysSinceLast = Math.floor(
        (today.getTime() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceLast >= 3 && trafficLight === 'yellow') trafficLight = 'red';
    }

    return res.json({
      success: true,
      data: {
        streak,
        longestStreak,
        weeklyCompliance,
        trafficLight,
        weeklyActivity,
        lastActivity,
        totalLogsThisWeek
      }
    });
  } catch (error) {
    console.error('getAdherence error', error);
    return res.status(500).json({ success: false, message: 'No se pudo calcular la adherencia' });
  }
};
