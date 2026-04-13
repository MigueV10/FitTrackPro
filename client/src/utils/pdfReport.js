/**
 * Fase 6 – Generador de Reporte PDF Pro
 *
 * Genera un informe completo de fitness en PDF con:
 *  - Portada profesional con logo + QR
 *  - Semáforo de adherencia y actividad semanal
 *  - Rutina activa (por día)
 *  - Progreso de fuerza con mini gráficas de barras
 *  - Progreso cardiovascular con mini gráficas
 *  - Pie de página con número de página en cada hoja
 *  - Marca de agua en cada página
 *
 * Uso:
 *   import { generateFitnessReport } from '../../utils/pdfReport.js';
 *   const doc = await generateFitnessReport({ user, routine, exerciseData, cardioData, adherence, logoDataUrl });
 *   doc.save('reporte-fittrack.pdf');
 */

import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

// ── Constantes de diseño ──────────────────────────────────────────────────────
const COLORS = {
  primary: [99, 102, 241],       // indigo #6366f1
  accent:  [34, 211, 238],       // cyan   #22d3ee
  dark:    [15, 23, 42],         // slate-900
  mid:     [71, 85, 105],        // slate-500
  light:   [148, 163, 184],      // slate-400
  border:  [226, 232, 240],      // slate-200
  green:   [16, 185, 129],       // emerald-500
  yellow:  [245, 158, 11],       // amber-500
  red:     [239, 68, 68],        // red-500
  white:   [255, 255, 255],
  bg:      [248, 250, 252]       // slate-50
};

const FONT = {
  title:    { size: 22, style: 'bold'   },
  section:  { size: 14, style: 'bold'   },
  subtitle: { size: 11, style: 'bold'   },
  body:     { size:  9, style: 'normal' },
  small:    { size:  8, style: 'normal' },
  tiny:     { size:  7, style: 'normal' }
};

// ── Helpers generales ─────────────────────────────────────────────────────────

const setColor  = (doc, rgb) => doc.setTextColor(...rgb);
const setFill   = (doc, rgb) => doc.setFillColor(...rgb);
const setDraw   = (doc, rgb) => doc.setDrawColor(...rgb);
const setFont   = (doc, { size, style }) => { doc.setFontSize(size); doc.setFont('helvetica', style); };

const pageW = (doc) => doc.internal.pageSize.getWidth();   // 210 mm
const pageH = (doc) => doc.internal.pageSize.getHeight();  // 297 mm

/** Agrega una nueva página si y supera el límite seguro */
const guard = (doc, y, needed = 10) => {
  if (y + needed > pageH(doc) - 20) {
    doc.addPage();
    return 20;
  }
  return y;
};

/** Línea horizontal */
const hLine = (doc, y, margin, color = COLORS.border) => {
  setDraw(doc, color);
  doc.line(margin, y, pageW(doc) - margin, y);
  return y + 4;
};

/** Rectángulo relleno */
const fillRect = (doc, x, y, w, h, color) => {
  setFill(doc, color);
  doc.rect(x, y, w, h, 'F');
};

/** Barra de progreso horizontal */
const progressBar = (doc, x, y, totalW, h, pct, color) => {
  fillRect(doc, x, y, totalW, h, COLORS.border);
  fillRect(doc, x, y, totalW * (pct / 100), h, color);
};

/** Celda de tabla con borde ligero */
const tableCell = (doc, text, x, y, w, h, opts = {}) => {
  const { bg, bold, align = 'left', color = COLORS.dark } = opts;
  if (bg) fillRect(doc, x, y, w, h, bg);
  setDraw(doc, COLORS.border);
  doc.rect(x, y, w, h, 'S');
  setFont(doc, { size: FONT.body.size, style: bold ? 'bold' : 'normal' });
  setColor(doc, color);
  const textX = align === 'center' ? x + w / 2 : align === 'right' ? x + w - 2 : x + 2;
  doc.text(String(text ?? '—'), textX, y + h - 2.5, { align });
};

/** Mini gráfica de barras verticales */
const miniBarChart = (doc, values, labels, x, y, chartW, chartH, color = COLORS.primary) => {
  if (!values.length) return y + chartH + 4;
  const max = Math.max(...values, 1);
  const barW = Math.min((chartW / values.length) - 2, 12);
  const gap = (chartW - barW * values.length) / Math.max(values.length - 1, 1);

  // Eje X
  setDraw(doc, COLORS.border);
  doc.line(x, y + chartH, x + chartW, y + chartH);

  values.forEach((v, i) => {
    const barH = Math.max((v / max) * chartH, 1);
    const bx = x + i * (barW + (values.length > 1 ? gap : 0));
    const by = y + chartH - barH;
    fillRect(doc, bx, by, barW, barH, color);

    // Label
    if (labels?.[i]) {
      setFont(doc, FONT.tiny);
      setColor(doc, COLORS.light);
      doc.text(String(labels[i]).slice(0, 5), bx + barW / 2, y + chartH + 5, { align: 'center' });
    }
  });

  return y + chartH + 8;
};

/** Encabezado de sección con barra de color */
const sectionHeader = (doc, title, y, margin) => {
  fillRect(doc, margin, y, pageW(doc) - margin * 2, 8, COLORS.primary);
  setFont(doc, FONT.section);
  setColor(doc, COLORS.white);
  doc.text(title, margin + 3, y + 5.5);
  return y + 12;
};

/** Sub-encabezado */
const subHeader = (doc, text, y, margin) => {
  setFont(doc, FONT.subtitle);
  setColor(doc, COLORS.primary);
  doc.text(text, margin, y);
  return y + 6;
};

/** Texto body con salto de línea automático */
const bodyText = (doc, text, x, y, maxW) => {
  setFont(doc, FONT.body);
  setColor(doc, COLORS.mid);
  const lines = doc.splitTextToSize(String(text ?? ''), maxW);
  doc.text(lines, x, y);
  return y + lines.length * 4.5;
};

// ── Pie de página y marca de agua ─────────────────────────────────────────────

const addFooters = (doc, logoDataUrl) => {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    const W = pageW(doc); const H = pageH(doc);

    // Marca de agua (logo semitransparente) solo si hay logo
    if (logoDataUrl && i > 1) {
      try {
        const cx = W / 2 - 25; const cy = H / 2 - 25;
        if (doc.setGState && doc.GState) {
          doc.setGState(doc.GState({ opacity: 0.05 }));
          doc.addImage(logoDataUrl, 'JPEG', cx, cy, 50, 50);
          doc.setGState(doc.GState({ opacity: 1 }));
        }
      } catch (_) { /* logo opcional */ }
    }

    // Línea pie
    setDraw(doc, COLORS.border);
    doc.line(15, H - 12, W - 15, H - 12);
    setFont(doc, FONT.tiny);
    setColor(doc, COLORS.light);
    doc.text('FitTrack Pro — by AN Nutrición', 15, H - 7);
    doc.text(`Página ${i} de ${total}`, W - 15, H - 7, { align: 'right' });
    doc.text(new Date().toLocaleDateString('es-CL'), W / 2, H - 7, { align: 'center' });
  }
};

// ── Sección 1: Portada ────────────────────────────────────────────────────────

const drawCover = (doc, { user, routine, logoDataUrl, qrDataUrl, W, H, M }) => {
  // Gradiente simulado con rectángulos
  fillRect(doc, 0, 0, W, 70, COLORS.primary);
  // Degradado al accent (approx)
  for (let i = 0; i < 20; i++) {
    const r = Math.round(99  + (34  - 99)  * (i / 20));
    const g = Math.round(102 + (211 - 102) * (i / 20));
    const b = Math.round(241 + (238 - 241) * (i / 20));
    fillRect(doc, 0, 50 + i * 1, W, 1.2, [r, g, b]);
  }

  // Logo (si existe)
  if (logoDataUrl) {
    try { doc.addImage(logoDataUrl, 'JPEG', M, 10, 20, 20); } catch (_) {}
  }

  // Título en portada
  setFont(doc, { size: 28, style: 'bold' });
  setColor(doc, COLORS.white);
  doc.text('FitTrack Pro', logoDataUrl ? M + 25 : M, 24);
  setFont(doc, { size: 11, style: 'normal' });
  doc.text('by AN Nutrición', logoDataUrl ? M + 25 : M, 32);

  // Tag line
  setFont(doc, { size: 14, style: 'bold' });
  doc.text('INFORME DE PROGRESO FITNESS', M, 56);

  // Cuerpo de portada
  let y = 90;

  // Nombre del paciente
  setFont(doc, { size: 20, style: 'bold' });
  setColor(doc, COLORS.dark);
  doc.text(user?.name || 'Paciente', M, y); y += 8;

  setFont(doc, FONT.body);
  setColor(doc, COLORS.mid);
  doc.text(user?.email || '', M, y); y += 14;

  // Datos de rutina
  if (routine) {
    fillRect(doc, M, y, W - M * 2, 28, COLORS.bg);
    setDraw(doc, COLORS.border);
    doc.rect(M, y, W - M * 2, 28, 'S');

    setFont(doc, FONT.subtitle);
    setColor(doc, COLORS.primary);
    doc.text('Rutina activa', M + 4, y + 7);

    setFont(doc, FONT.body);
    setColor(doc, COLORS.dark);
    doc.text(routine.title || 'Rutina', M + 4, y + 14);
    setColor(doc, COLORS.mid);
    const sd = new Date(routine.startDate).toLocaleDateString('es-CL');
    const ed = new Date(routine.endDate).toLocaleDateString('es-CL');
    doc.text(`Período: ${sd} — ${ed}`, M + 4, y + 21);
    if (routine.restMinutes) {
      doc.text(`Descanso entre series: ${routine.restMinutes} min`, M + 4, y + 26.5);
    }
    y += 36;
  }

  // Fecha de generación
  setFont(doc, FONT.small);
  setColor(doc, COLORS.mid);
  const genDate = new Date().toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  doc.text(`Generado el ${genDate}`, M, y);

  // QR Code (esquina inferior derecha)
  if (qrDataUrl) {
    const qrSize = 36;
    const qrX = W - M - qrSize;
    const qrY = H - 60;
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      setFont(doc, FONT.tiny);
      setColor(doc, COLORS.light);
      doc.text('Escanear para más info', qrX + qrSize / 2, qrY + qrSize + 4, { align: 'center' });
    } catch (_) {}
  }
};

// ── Sección 2: Adherencia ─────────────────────────────────────────────────────

const drawAdherence = (doc, adherence, M) => {
  const W = pageW(doc);
  const CW = W - M * 2;
  let y = 20;

  y = sectionHeader(doc, 'Adherencia & Constancia', y, M);

  if (!adherence) {
    bodyText(doc, 'Sin datos de adherencia disponibles.', M, y, CW);
    return;
  }

  // Semáforo
  const lightColors = {
    green:  COLORS.green,
    yellow: COLORS.yellow,
    red:    COLORS.red
  };
  const lightLabels = {
    green:  'VERDE — Excelente constancia',
    yellow: 'AMARILLO — Constancia mejorable',
    red:    'ROJO — Se necesita retomar la rutina'
  };
  const lightColor = lightColors[adherence.trafficLight] || COLORS.yellow;
  const lightLabel = lightLabels[adherence.trafficLight] || lightLabels.yellow;

  // Píldora de estado
  fillRect(doc, M, y, CW, 12, lightColor.map ? lightColor : COLORS.green);
  setFill(doc, lightColor);
  doc.roundedRect(M, y, CW, 12, 2, 2, 'F');
  setFont(doc, { size: 10, style: 'bold' });
  setColor(doc, COLORS.white);
  doc.text(`● ${lightLabel}`, M + 5, y + 8);
  y += 18;

  // Stats en 3 columnas
  const col = CW / 3;
  const stats = [
    { label: 'Racha actual', value: `${adherence.streak} días` },
    { label: 'Mejor racha',  value: `${adherence.longestStreak} días` },
    { label: 'Compliance',   value: `${adherence.weeklyCompliance}%` }
  ];
  stats.forEach((s, i) => {
    const cx = M + i * col;
    fillRect(doc, cx, y, col - 2, 20, COLORS.bg);
    setFont(doc, FONT.tiny);
    setColor(doc, COLORS.mid);
    doc.text(s.label, cx + (col - 2) / 2, y + 7, { align: 'center' });
    setFont(doc, { size: 14, style: 'bold' });
    setColor(doc, COLORS.primary);
    doc.text(s.value, cx + (col - 2) / 2, y + 16, { align: 'center' });
  });
  y += 26;

  // Barra de compliance
  setFont(doc, FONT.small);
  setColor(doc, COLORS.mid);
  doc.text('Cumplimiento semanal', M, y); y += 4;
  progressBar(doc, M, y, CW, 5, adherence.weeklyCompliance, lightColor);
  y += 12;

  // Actividad 7 días
  y = subHeader(doc, 'Actividad últimos 7 días', y, M);
  const days = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
  const cellW = CW / 7;
  adherence.weeklyActivity?.forEach((d, i) => {
    const cx = M + i * cellW;
    fillRect(doc, cx, y, cellW - 1, 14, d.hasLog ? COLORS.green.map(c => Math.min(c + 100, 255)) : COLORS.bg);
    setDraw(doc, d.hasLog ? COLORS.green : COLORS.border);
    doc.rect(cx, y, cellW - 1, 14, 'S');
    setFont(doc, FONT.tiny);
    setColor(doc, d.hasLog ? COLORS.green : COLORS.light);
    doc.text(days[i] || '—', cx + (cellW - 1) / 2, y + 5.5, { align: 'center' });
    doc.text(d.hasLog ? '✓' : '○', cx + (cellW - 1) / 2, y + 11, { align: 'center' });
  });
  y += 20;

  // Última actividad
  if (adherence.lastActivity) {
    setFont(doc, FONT.small);
    setColor(doc, COLORS.mid);
    const lastDate = new Date(adherence.lastActivity + 'T12:00:00')
      .toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    doc.text(`Último entrenamiento registrado: ${lastDate}`, M, y);
  }
};

// ── Sección 3: Rutina ─────────────────────────────────────────────────────────

const drawRoutine = (doc, routine) => {
  const W = pageW(doc); const H = pageH(doc); const M = 15;
  const CW = W - M * 2;
  let y = 20;

  y = sectionHeader(doc, `Rutina: ${routine.title || 'Plan de entrenamiento'}`, y, M);

  setFont(doc, FONT.small);
  setColor(doc, COLORS.mid);
  const sd = new Date(routine.startDate).toLocaleDateString('es-CL');
  const ed = new Date(routine.endDate).toLocaleDateString('es-CL');
  doc.text(`Período: ${sd} — ${ed}${routine.restMinutes ? `  |  Descanso: ${routine.restMinutes} min` : ''}`, M, y);
  y += 8;

  // Agrupar ejercicios por día
  const grouped = (routine.exercises || []).reduce((acc, ex) => {
    acc[ex.day] = acc[ex.day] ? [...acc[ex.day], ex] : [ex];
    return acc;
  }, {});

  // Cabecera de tabla
  const cols = { day: 0, name: 0, reps: CW * 0.6, sets: CW * 0.72, tips: CW * 0.84 };
  const COL_W = [CW * 0.18, CW * 0.42, CW * 0.12, CW * 0.12, CW * 0.16];
  const ROW_H = 7;

  Object.entries(grouped).forEach(([day, exercises]) => {
    y = guard(doc, y, 20);

    // Día header
    fillRect(doc, M, y, CW, 7, [219, 234, 254]); // blue-100
    setFont(doc, { size: 9, style: 'bold' });
    setColor(doc, [30, 64, 175]); // blue-800
    doc.text(day.toUpperCase(), M + 3, y + 5);
    y += 7;

    // Cabecera columnas
    ['Ejercicio', 'Series', 'Reps', 'Tips'].forEach((h, i) => {
      tableCell(doc, h, M + COL_W.slice(0, i + 1).reduce((a, b) => a + b, 0) - COL_W[i + 1 < COL_W.length ? i : i] + (i === 0 ? 0 : 0), y, COL_W[i], ROW_H - 1, {
        bg: COLORS.bg, bold: true, color: COLORS.mid
      });
    });
    // Manual header (more control)
    let cx = M;
    ['Ejercicio', 'Series', 'Reps', 'Tips'].forEach((h, i) => {
      // skip first draw, redo clean
    });
    // Clean header row
    ['Ejercicio', 'Series', 'Reps', 'Tips'].forEach((h, i) => {
      const w = [CW * 0.44, CW * 0.14, CW * 0.12, CW * 0.30][i];
      tableCell(doc, h, cx, y, w, ROW_H, { bg: COLORS.bg, bold: true, color: COLORS.mid, align: i > 0 ? 'center' : 'left' });
      cx += w;
    });
    y += ROW_H;

    // Filas de ejercicios
    exercises.forEach((ex, idx) => {
      y = guard(doc, y, ROW_H + 2);
      const rowBg = idx % 2 === 0 ? COLORS.white : COLORS.bg;
      cx = M;
      [
        [ex.name, CW * 0.44, 'left'],
        [ex.sets ?? '—', CW * 0.14, 'center'],
        [ex.reps, CW * 0.12, 'center'],
        [ex.tips ? doc.splitTextToSize(ex.tips, CW * 0.28)[0] : '—', CW * 0.30, 'left']
      ].forEach(([txt, w, align]) => {
        tableCell(doc, txt, cx, y, w, ROW_H, { bg: rowBg, align });
        cx += w;
      });
      y += ROW_H;
    });
    y += 5;
  });
};

// ── Sección 4: Progreso de fuerza ─────────────────────────────────────────────

const drawStrengthProgress = (doc, monthlyData) => {
  const W = pageW(doc); const H = pageH(doc); const M = 15;
  const CW = W - M * 2;
  let y = 20;

  y = sectionHeader(doc, 'Progreso de Fuerza (últimas 4 semanas)', y, M);

  if (!monthlyData?.length) {
    bodyText(doc, 'Sin datos de progreso de fuerza registrados.', M, y, CW);
    return;
  }

  monthlyData.forEach((ex) => {
    y = guard(doc, y, 50);

    y = subHeader(doc, ex.exerciseName, y, M);

    if (!ex.logs?.length) {
      bodyText(doc, 'Sin registros.', M, y, CW);
      y += 8;
      return;
    }

    // Tabla de logs
    const ROW_H = 6;
    const colWidths = [CW * 0.22, CW * 0.18, CW * 0.14, CW * 0.14, CW * 0.14, CW * 0.18];
    const headers = ['Fecha', 'Peso (kg)', 'Reps', 'RPE', 'RIR', ''];

    // Header row
    let cx = M;
    headers.forEach((h, i) => {
      tableCell(doc, h, cx, y, colWidths[i], ROW_H, { bg: COLORS.bg, bold: true, color: COLORS.mid, align: 'center' });
      cx += colWidths[i];
    });
    y += ROW_H;

    // Últimos 8 registros
    ex.logs.slice(-8).forEach((log, idx) => {
      y = guard(doc, y, ROW_H + 1);
      cx = M;
      const bg = idx % 2 === 0 ? COLORS.white : COLORS.bg;
      [
        [new Date(log.date).toLocaleDateString('es-CL'), colWidths[0]],
        [log.weight, colWidths[1]],
        [log.reps, colWidths[2]],
        [log.rpe, colWidths[3]],
        [log.rir, colWidths[4]],
        ['', colWidths[5]]
      ].forEach(([v, w]) => {
        tableCell(doc, v, cx, y, w, ROW_H, { bg, align: 'center' });
        cx += w;
      });
      y += ROW_H;
    });
    y += 4;

    // Mini bar chart de peso levantado
    if (ex.logs.length > 1) {
      y = guard(doc, y, 28);
      const recentLogs = ex.logs.slice(-10);
      const weights = recentLogs.map((l) => l.weight);
      const dateLabels = recentLogs.map((l) => new Date(l.date).toLocaleDateString('es-CL').slice(0, 5));

      setFont(doc, FONT.tiny);
      setColor(doc, COLORS.light);
      doc.text('Evolución de peso (kg)', M, y); y += 3;
      y = miniBarChart(doc, weights, dateLabels, M, y, CW * 0.55, 18, COLORS.primary);
    }

    y += 4;
    hLine(doc, y, M);
    y += 4;
  });
};

// ── Sección 5: Progreso cardiovascular ───────────────────────────────────────

const drawCardioProgress = (doc, monthlyData) => {
  const W = pageW(doc); const H = pageH(doc); const M = 15;
  const CW = W - M * 2;
  let y = 20;

  y = sectionHeader(doc, 'Progreso Cardiovascular (últimas 4 semanas)', y, M);

  if (!monthlyData?.length) {
    bodyText(doc, 'Sin datos de cardio registrados.', M, y, CW);
    return;
  }

  const typeLabels = {
    eliptica: 'Elíptica', caminadora: 'Caminadora', remo: 'Remo',
    bicicleta: 'Bicicleta', escaladora: 'Escaladora', natacion: 'Natación',
    caminata: 'Caminata', trote: 'Trote', ciclismo: 'Ciclismo'
  };

  monthlyData.forEach((cardio) => {
    y = guard(doc, y, 50);

    const label = typeLabels[cardio.type] || cardio.type;
    y = subHeader(doc, label, y, M);

    if (!cardio.logs?.length) {
      bodyText(doc, 'Sin registros.', M, y, CW);
      y += 8;
      return;
    }

    // Tabla
    const ROW_H = 6;
    const colW = [CW * 0.20, CW * 0.16, CW * 0.16, CW * 0.16, CW * 0.16, CW * 0.16];
    const headers = ['Fecha', 'Tiempo (min)', 'Calorías', 'BPM', 'VO2', 'RPE'];

    let cx = M;
    headers.forEach((h, i) => {
      tableCell(doc, h, cx, y, colW[i], ROW_H, { bg: COLORS.bg, bold: true, color: COLORS.mid, align: 'center' });
      cx += colW[i];
    });
    y += ROW_H;

    cardio.logs.slice(-8).forEach((log, idx) => {
      y = guard(doc, y, ROW_H + 1);
      cx = M;
      const bg = idx % 2 === 0 ? COLORS.white : COLORS.bg;
      [
        [new Date(log.date).toLocaleDateString('es-CL'), colW[0]],
        [log.timeMinutes, colW[1]],
        [log.calories ?? '—', colW[2]],
        [log.heartRate ?? '—', colW[3]],
        [log.vo2 ?? '—', colW[4]],
        [log.rpe ?? '—', colW[5]]
      ].forEach(([v, w]) => {
        tableCell(doc, v, cx, y, w, ROW_H, { bg, align: 'center' });
        cx += w;
      });
      y += ROW_H;
    });
    y += 4;

    // Mini chart de tiempo
    if (cardio.logs.length > 1) {
      y = guard(doc, y, 28);
      const recentLogs = cardio.logs.slice(-10);
      const times = recentLogs.map((l) => l.timeMinutes);
      const dateLabels = recentLogs.map((l) => new Date(l.date).toLocaleDateString('es-CL').slice(0, 5));

      setFont(doc, FONT.tiny);
      setColor(doc, COLORS.light);
      doc.text('Evolución de tiempo (min)', M, y); y += 3;
      y = miniBarChart(doc, times, dateLabels, M, y, CW * 0.55, 18, COLORS.accent);
    }

    y += 4;
    hLine(doc, y, M);
    y += 4;
  });
};

// ── Función principal ─────────────────────────────────────────────────────────

export const generateFitnessReport = async ({ user, routine, exerciseData, cardioData, adherence, logoDataUrl }) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = pageW(doc);
  const H = pageH(doc);
  const M = 15;

  // Generar QR con URL del repo / identificador del reporte
  let qrDataUrl = null;
  try {
    qrDataUrl = await QRCode.toDataURL('https://github.com/MigueV10/FitTrackPro', {
      width: 256, margin: 1, color: { dark: '#0f172a', light: '#ffffff' }
    });
  } catch (_) { /* QR opcional */ }

  // ── Página 1: Portada ──
  drawCover(doc, { user, routine, logoDataUrl, qrDataUrl, W, H, M });

  // ── Página 2: Adherencia ──
  doc.addPage();
  drawAdherence(doc, adherence, M);

  // ── Página 3+: Rutina ──
  if (routine?.exercises?.length) {
    doc.addPage();
    drawRoutine(doc, routine);
  }

  // ── Progreso de fuerza ──
  const monthlyStrength = exerciseData?.monthly ?? [];
  if (monthlyStrength.length) {
    doc.addPage();
    drawStrengthProgress(doc, monthlyStrength);
  }

  // ── Progreso cardio ──
  const monthlyCardio = cardioData?.monthly ?? [];
  if (monthlyCardio.length) {
    doc.addPage();
    drawCardioProgress(doc, monthlyCardio);
  }

  // ── Pie de página en todas las páginas ──
  addFooters(doc, logoDataUrl);

  return doc;
};
