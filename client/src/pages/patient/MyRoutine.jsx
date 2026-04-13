import { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { PlayCircle, FileDown, Loader2 } from 'lucide-react';
import logoAN from '../../images/logo AN.jpeg';
import CardioChart from '../../components/CardioChart.jsx';
import AdherenceWidget from '../../components/AdherenceWidget.jsx';
import { generateFitnessReport } from '../../utils/pdfReport.js';

const MyRoutine = () => {
  const { user } = useAuth();
  const [routines, setRoutines] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [logForm, setLogForm] = useState({});
  const [logs, setLogs] = useState({});
  const [loadingLog, setLoadingLog] = useState({});
  const [logoDataUrl, setLogoDataUrl] = useState(null);
  const [cardioForm, setCardioForm] = useState({
    type: 'eliptica',
    timeMinutes: '',
    calories: '',
    heartRate: '',
    vo2: ''
  });
  const [cardioLogs, setCardioLogs] = useState([]);
  const [openCardio, setOpenCardio] = useState({});
  const [generatingPdf, setGeneratingPdf] = useState(false);
  // Fase 3 Fix – sincronizado con CARDIO_TYPES del backend
  const cardioTypes = [
    { value: 'eliptica', label: 'Elíptica' },
    { value: 'caminadora', label: 'Caminadora' },
    { value: 'remo', label: 'Remo' },
    { value: 'bicicleta', label: 'Bicicleta' },
    { value: 'escaladora', label: 'Escaladora' },
    { value: 'natacion', label: 'Natación' },
    { value: 'caminata', label: 'Caminata al aire libre' },
    { value: 'trote', label: 'Trote al aire libre' },
    { value: 'ciclismo', label: 'Ciclismo' }
  ];

  useEffect(() => {
    const fetchRoutines = async () => {
      try {
        const res = await api.get(`/routines/patient/${user.id}/active`);
        setRoutines(res.data.data ? [res.data.data] : []);
      } catch (err) {
        setError(err.response?.data?.message || 'No se pudieron cargar las rutinas');
      }
    };

    const fetchCardio = async () => {
      try {
        const res = await api.get(`/progress/cardio/user/${user.id}/summary`);
        setCardioLogs(res.data.data.weekly || []);
      } catch (e) {
        console.error('No se pudo cargar cardio', e);
      }
    };

    const fetchHistory = async () => {
      try {
        const res = await api.get(`/routines/patient/${user.id}`);
        setHistory(res.data.data || []);
      } catch (e) {
        console.error('No se pudo cargar historial de rutinas', e);
      }
    };

    if (user?.id) {
      fetchRoutines();
      fetchCardio();
      fetchHistory();
    }

    const loadLogo = async () => {
      try {
        const resp = await fetch(logoAN);
        const blob = await resp.blob();
        const reader = new FileReader();
        reader.onloadend = () => setLogoDataUrl(reader.result);
        reader.readAsDataURL(blob);
      } catch (e) {
        console.error('No se pudo cargar el logo', e);
      }
    };
    loadLogo();
  }, [user]);

  const fetchLogs = async (exerciseId) => {
    try {
      const res = await api.get(`/progress/${exerciseId}`);
      setLogs((prev) => ({ ...prev, [exerciseId]: res.data.data || [] }));
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar los registros');
    }
  };

  const handleLogChange = (exerciseId, field, value) => {
    setLogForm((prev) => ({
      ...prev,
      [exerciseId]: {
        weight: prev[exerciseId]?.weight ?? '',
        reps: prev[exerciseId]?.reps ?? '',
        rpe: prev[exerciseId]?.rpe ?? '',
        rir: prev[exerciseId]?.rir ?? '',
        [field]: value
      }
    }));
  };

  const rpeOptions = [
    { value: 10, label: '10 — Máximo esfuerzo (0 RIR)', rir: 0 },
    { value: 9.5, label: '9.5 — Esfuerzo casi máximo (1 RIR)', rir: 1 },
    { value: 9, label: '9 — Extremadamente intenso (1 RIR)', rir: 1 },
    { value: 8.5, label: '8.5 — Muy intenso (2 RIR)', rir: 2 },
    { value: 8, label: '8 — Intenso (2 RIR)', rir: 2 },
    { value: 7.5, label: '7.5 — Moderadamente difícil (3 RIR)', rir: 3 },
    { value: 7, label: '7 — Esfuerzo moderado (3 RIR)', rir: 3 },
    { value: 6, label: '6 — Cómodo (5 RIR)', rir: 5 },
    { value: 5, label: '5 — Cómodo (5 RIR)', rir: 5 },
    { value: 4, label: '4 — Fácil (7 RIR)', rir: 7 },
    { value: 3, label: '3 — Fácil (7 RIR)', rir: 7 },
    { value: 2, label: '2 — Fácil (7 RIR)', rir: 7 },
    { value: 1, label: '1 — Fácil (7 RIR)', rir: 7 }
  ];

  const handleLogSubmit = async (exerciseId) => {
    try {
      setLoadingLog((p) => ({ ...p, [exerciseId]: true }));
      const entry = logForm[exerciseId] || {};
      if (!entry.rpe) {
        setError('Selecciona un RPE');
        setLoadingLog((p) => ({ ...p, [exerciseId]: false }));
        return;
      }
      const rpeEntry = rpeOptions.find((o) => Number(o.value) === Number(entry.rpe));
      if (!rpeEntry) {
        setError('RPE inválido');
        setLoadingLog((p) => ({ ...p, [exerciseId]: false }));
        return;
      }
      await api.post('/progress', {
        exerciseId,
        weight: entry.weight === '' ? null : Number(entry.weight),
        reps: entry.reps === '' ? null : Number(entry.reps),
        rpe: Number(entry.rpe),
        rir: rpeEntry.rir
      });
      await fetchLogs(exerciseId);
      // Mantiene visibles los valores actuales
      setLogForm((prev) => ({
        ...prev,
        [exerciseId]: {
          weight: prev[exerciseId]?.weight ?? '',
          reps: prev[exerciseId]?.reps ?? '',
          rpe: prev[exerciseId]?.rpe ?? '',
          rir: rpeEntry.rir
        }
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo guardar el progreso');
    } finally {
      setLoadingLog((p) => ({ ...p, [exerciseId]: false }));
    }
  };

  const handleCardioSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/progress/cardio', {
        type: cardioForm.type,
        timeMinutes: cardioForm.timeMinutes,
        calories: cardioForm.calories,
        heartRate: cardioForm.heartRate,
        vo2: cardioForm.vo2
      });
      // refrescar cardio weekly
      const res = await api.get(`/progress/cardio/user/${user.id}/summary`);
      setCardioLogs(res.data.data.weekly || []);
      setCardioForm({ type: 'eliptica', timeMinutes: '', calories: '', heartRate: '', vo2: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo guardar cardio');
    }
  };

  const current = routines[0];
  const grouped = useMemo(() => {
    if (!current) return {};
    return current.exercises.reduce((acc, ex) => {
      acc[ex.day] = acc[ex.day] ? [...acc[ex.day], ex] : [ex];
      return acc;
    }, {});
  }, [current]);

  // Fase 6 – PDF Pro: reporte completo con adherencia, progreso y QR
  const handleDownloadReport = async () => {
    if (!current || generatingPdf) return;
    setGeneratingPdf(true);
    setError('');
    try {
      const [progressRes, cardioRes, adherenceRes] = await Promise.all([
        api.get(`/progress/user/${user.id}/summary`),
        api.get(`/progress/cardio/user/${user.id}/summary`),
        api.get(`/stats/patients/${user.id}/adherence`)
      ]);

      const doc = await generateFitnessReport({
        user,
        routine: current,
        exerciseData: progressRes.data.data,
        cardioData:   cardioRes.data.data,
        adherence:    adherenceRes.data.data,
        logoDataUrl
      });

      const fileName = `fittrack-${(user.name || 'reporte').toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(fileName);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo generar el reporte PDF');
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-4 fade-in">
      {/* Semáforo de adherencia compacto */}
      <AdherenceWidget userId={user.id} compact />

      <div className="card p-4 bg-gradient-to-r from-white/80 to-white/50 text-slate-900">
        <p className="text-sm text-slate-500">Mi plan</p>
        <h1 className="text-xl font-semibold">{current?.title || 'Rutina semanal'}</h1>
        {current && (
          <p className="text-sm text-slate-500">Del {new Date(current.startDate).toLocaleDateString()} al {new Date(current.endDate).toLocaleDateString()}</p>
        )}
        {current?.restMinutes && <p className="text-sm text-slate-500">Descanso sugerido: {current.restMinutes} min</p>}
        {current && (
          <button
            onClick={handleDownloadReport}
            disabled={generatingPdf}
            className="mt-3 btn-primary text-sm flex items-center gap-2"
          >
            {generatingPdf ? (
              <><Loader2 size={14} className="animate-spin" /> Generando reporte...</>
            ) : (
              <><FileDown size={14} /> Descargar Reporte PDF</>
            )}
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {current ? (
        Object.entries(grouped).map(([day, exercises]) => (
          <div key={day} className="card p-4 space-y-3 hover-lift bg-white/80">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">{day}</h2>
              <span className="text-xs text-slate-500">{exercises.length} ejercicios</span>
            </div>
            {exercises.map((ex) => (
              <div key={ex.id} className="border border-slate-100/70 rounded-xl px-3 py-2 flex items-center justify-between bg-white/60">
                <div className="flex-1">
                  <p className="font-medium text-slate-900">{ex.name}</p>
                  <p className="text-sm text-slate-500">
                    Reps: {ex.reps}
                    {ex.sets ? ` · Series: ${ex.sets}` : ''}
                  </p>
                  {ex.tips && <p className="text-xs text-slate-500">{ex.tips}</p>}
                  {ex.mediaUrl && ex.mediaUrl.startsWith('data:video') && (
                    <video controls className="mt-2 rounded-lg w-full max-w-xs">
                      <source src={ex.mediaUrl} />
                    </video>
                  )}
                  {ex.mediaUrl && ex.mediaUrl.startsWith('data:image') && (
                    <img src={ex.mediaUrl} alt={ex.name} className="mt-2 rounded-lg w-full max-w-xs" />
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    <select
                      value={logForm[ex.id]?.rpe ?? ''}
                      onChange={(e) => {
                        const selected = rpeOptions.find((o) => Number(o.value) === Number(e.target.value));
                        handleLogChange(ex.id, 'rpe', e.target.value);
                        handleLogChange(ex.id, 'rir', selected ? selected.rir : '');
                      }}
                      className="border border-slate-200/70 bg-white/60 rounded-lg px-3 py-2 text-sm text-slate-900"
                      required
                    >
                      <option value="">Selecciona RPE</option>
                      {rpeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <div className="text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                      RIR: {logForm[ex.id]?.rir ?? '—'}
                    </div>
                    <input
                      type="number"
                      placeholder="Peso (kg)"
                      value={logForm[ex.id]?.weight ?? ''}
                      onChange={(e) => handleLogChange(ex.id, 'weight', e.target.value)}
                      className="w-28 border border-slate-200/70 bg-white/60 rounded-lg px-2 py-1 text-sm text-slate-900"
                    />
                    <input
                      type="number"
                      placeholder="Reps"
                      value={logForm[ex.id]?.reps ?? ''}
                      onChange={(e) => handleLogChange(ex.id, 'reps', e.target.value)}
                      className="w-24 border border-slate-200/70 bg-white/60 rounded-lg px-2 py-1 text-sm text-slate-900"
                    />
                    <button
                      onClick={() => handleLogSubmit(ex.id)}
                      className="btn-primary text-xs px-3 py-2"
                      disabled={loadingLog[ex.id]}
                    >
                      {loadingLog[ex.id] ? 'Guardando...' : 'Registrar'}
                    </button>
                    <button
                      onClick={() => fetchLogs(ex.id)}
                      className="text-primary text-xs hover:underline"
                    >
                      Ver progreso
                    </button>
                  </div>
                  {logs[ex.id]?.length ? (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs text-slate-500">
                        Último registro: {logs[ex.id][logs[ex.id].length - 1]?.weight} kg ·{' '}
                        {logs[ex.id][logs[ex.id].length - 1]?.reps} reps
                      </p>
                      <ResponsiveContainer width="100%" height={180}>
                        <LineChart data={logs[ex.id].map((l) => ({ ...l, dateLabel: new Date(l.date).toLocaleDateString() }))}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="dateLabel" tick={{ fontSize: 10, fill: '#0f172a' }} />
                          <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                          <Tooltip
                            labelStyle={{ color: '#0f172a' }}
                            contentStyle={{ color: '#0f172a' }}
                            formatter={(value, _name, props) => [
                              value,
                              props.dataKey === 'weight'
                                ? 'Peso (kg)'
                                : props.dataKey === 'reps'
                                ? 'Repeticiones'
                                : props.dataKey === 'rpe'
                                ? 'RPE'
                                : 'RIR'
                            ]}
                          />
                          <Line type="monotone" dataKey="weight" stroke="#6366f1" strokeWidth={2} dot={{ r: 2 }} name="Peso (kg)" />
                          <Line type="monotone" dataKey="reps" stroke="#22d3ee" strokeWidth={2} dot={{ r: 2 }} name="Repeticiones" />
                          <Line type="monotone" dataKey="rpe" stroke="#ef4444" strokeWidth={2} dot={{ r: 2 }} name="RPE" />
                          <Line type="monotone" dataKey="rir" stroke="#10b981" strokeWidth={2} dot={{ r: 2 }} name="RIR" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : null}
                </div>
                {ex.videoUrl && (
                  <a
                    href={ex.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary text-sm flex items-center gap-1 hover:underline ml-4"
                  >
                    <PlayCircle size={16} /> Video
                  </a>
                )}
              </div>
            ))}
          </div>
        ))
      ) : (
        <div className="card p-4 text-sm text-slate-200 bg-white/5">Aún no tienes una rutina asignada.</div>
      )}

      {/* Historial de rutinas */}
      {history.length > 1 && (
        <div className="card p-4 bg-white/80 hover-lift">
          <details>
            <summary className="cursor-pointer text-sm text-slate-600">Historial de rutinas</summary>
            <div className="mt-3 space-y-3">
              {history.map((r) => (
                <div key={r.id} className="border border-slate-100/70 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">{r.title || 'Rutina'}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(r.startDate).toLocaleDateString()} - {new Date(r.endDate).toLocaleDateString()}
                      </p>
                    </div>
                    {r.restMinutes ? <span className="text-xs text-slate-500">Descanso: {r.restMinutes} min</span> : null}
                  </div>
                  <div className="mt-2 space-y-2">
                    {Object.entries(
                      (r.exercises || []).reduce((acc, ex) => {
                        acc[ex.day] = acc[ex.day] ? [...acc[ex.day], ex] : [ex];
                        return acc;
                      }, {})
                    ).map(([day, exs]) => (
                      <div key={day} className="border border-slate-100 rounded-lg p-2">
                        <p className="text-sm font-semibold text-slate-700">{day}</p>
                        <ul className="text-xs text-slate-600 list-disc pl-4 space-y-1">
                          {exs.map((ex) => (
                            <li key={ex.id}>
                              {ex.name} — Reps: {ex.reps}
                              {ex.sets ? ` · Series: ${ex.sets}` : ''}
                              {ex.tips ? ` · ${ex.tips}` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* Cardio form and chart */}
      <div className="card p-4 space-y-3 hover-lift bg-white/80">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">Cardio</p>
            <h2 className="text-lg font-semibold text-slate-900">Registrar cardio</h2>
          </div>
        </div>
        <form className="grid grid-cols-2 md:grid-cols-3 gap-3" onSubmit={handleCardioSubmit}>
          <div className="col-span-2 md:col-span-1">
            <label className="text-sm text-slate-600">Tipo</label>
            <select
              value={cardioForm.type}
              onChange={(e) => setCardioForm({ ...cardioForm, type: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
            >
              {cardioTypes.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-slate-600">Tiempo (min)</label>
            <input
              type="number"
              value={cardioForm.timeMinutes}
              onChange={(e) => setCardioForm({ ...cardioForm, timeMinutes: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
              required
            />
          </div>
          <div>
            <label className="text-sm text-slate-600">Calorías</label>
            <input
              type="number"
              value={cardioForm.calories}
              onChange={(e) => setCardioForm({ ...cardioForm, calories: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600">Pulsaciones (ppm)</label>
            <input
              type="number"
              value={cardioForm.heartRate}
              onChange={(e) => setCardioForm({ ...cardioForm, heartRate: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600">VO2</label>
            <input
              type="number"
              value={cardioForm.vo2}
              onChange={(e) => setCardioForm({ ...cardioForm, vo2: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="btn-primary text-sm px-4 py-2">
              Guardar cardio
            </button>
          </div>
        </form>

        {cardioLogs.length ? (
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-800">Cardio semanal</h3>
            {cardioLogs.map((c) => (
              <div key={c.type} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-semibold capitalize text-slate-900">{c.type}</p>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{c.logs.length} registros</span>
                    <button
                      onClick={() => setOpenCardio((prev) => ({ ...prev, [c.type]: !prev[c.type] }))}
                      className="text-primary hover:underline"
                    >
                      {openCardio[c.type] ? 'Ocultar' : 'Ver progreso'}
                    </button>
                  </div>
                </div>
                {openCardio[c.type] ? <CardioChart data={c.logs} /> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default MyRoutine;
