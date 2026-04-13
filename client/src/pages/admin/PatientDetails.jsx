import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/Tabs.jsx';
import api from '../../api/axios.js';
import { Activity, Plus, Stethoscope, TimerReset, Sparkles, Trash2 } from 'lucide-react';
import ProgressChart from '../../components/ProgressChart.jsx';
import CardioChart from '../../components/CardioChart.jsx';
import AdherenceWidget from '../../components/AdherenceWidget.jsx';

const WEEK_DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const defaultExercise = { day: 'Lunes', name: '', reps: '', sets: '', videoUrl: '', tips: '' };

const PatientDetails = () => {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [clinical, setClinical] = useState({ weight: '', height: '', injuries: '', goals: '' });
  const [records, setRecords] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [recordForm, setRecordForm] = useState({
    weight: '',
    height: '',
    injuries: '',
    goals: '',
    consideracionesImportantes: '',
    fechaFicha: ''
  });
  const [routineInfo, setRoutineInfo] = useState({
    title: '',
    restMinutes: '',
    startDate: '',
    endDate: '',
    exercises: [{ ...defaultExercise }]
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [weekly, setWeekly] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [cardioWeekly, setCardioWeekly] = useState([]);
  const [cardioMonthly, setCardioMonthly] = useState([]);
  const [habits, setHabits] = useState([]);
  const [habitForm, setHabitForm] = useState({ title: '', description: '', icon: '', targetDays: 7 });
  const [savingHabit, setSavingHabit] = useState(false);

  const fetchPatient = async () => {
    try {
      const res = await api.get(`/patients/${id}`);
      setPatient(res.data.data);
      const cd = res.data.data.clinicalData;
      if (cd) setClinical({ weight: cd.weight, height: cd.height, injuries: cd.injuries || '', goals: cd.goals || '' });
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo cargar el paciente');
    }
  };

  const fetchProgress = async () => {
    try {
      const res = await api.get(`/progress/user/${id}/summary`);
      setWeekly(res.data.data.weekly || []);
      setMonthly(res.data.data.monthly || []);
      const cardioRes = await api.get(`/progress/cardio/user/${id}/summary`);
      setCardioWeekly(cardioRes.data.data.weekly || []);
      setCardioMonthly(cardioRes.data.data.monthly || []);
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo cargar progreso');
    }
  };

  const fetchRoutines = async () => {
    try {
      const res = await api.get(`/routines/patient/${id}`);
      setRoutines(res.data.data || []);
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudieron cargar las rutinas');
    }
  };

  const fetchClinicalRecords = async () => {
    try {
      const res = await api.get(`/patients/${id}/clinical-records`);
      setRecords(res.data.data || []);
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo cargar el historial clínico');
    }
  };

  const fetchHabits = async () => {
    try {
      const res = await api.get(`/habits/patient/${id}`);
      setHabits(res.data.data || []);
    } catch {
      // sin hábitos aún, no bloquea
    }
  };

  useEffect(() => {
    fetchPatient();
    fetchRoutines();
    fetchClinicalRecords();
    fetchProgress();
    fetchHabits();
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setDate(today.getDate() + 28);
    setRoutineInfo((r) => ({ ...r, startDate: today.toISOString().slice(0, 10), endDate: nextMonth.toISOString().slice(0, 10) }));
    setRecordForm((prev) => ({ ...prev, fechaFicha: today.toISOString().slice(0, 10) }));
  }, [id]);

  const handleClinicalSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await api.put(`/patients/${id}/clinical`, clinical);
      setMessage('Ficha clínica guardada');
      fetchPatient();
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo guardar');
    } finally {
      setLoading(false);
    }
  };

  const handleClinicalRecordSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await api.post(`/patients/${id}/clinical-records`, recordForm);
      setMessage('Ficha clínica guardada');
      fetchClinicalRecords();
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo guardar la ficha clínica');
    } finally {
      setLoading(false);
    }
  };

  const handleExerciseChange = (index, field, value) => {
    setRoutineInfo((prev) => {
      const updated = [...prev.exercises];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, exercises: updated };
    });
  };

  const addExercise = () => setRoutineInfo((prev) => ({ ...prev, exercises: [...prev.exercises, { ...defaultExercise }] }));

  const handleFileChange = (index, file) => {
    if (!file) {
      handleExerciseChange(index, 'mediaUrl', '');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      handleExerciseChange(index, 'mediaUrl', reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRoutineSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const payload = {
        userId: Number(id),
        title: routineInfo.title,
        restMinutes: routineInfo.restMinutes ? Number(routineInfo.restMinutes) : undefined,
        startDate: routineInfo.startDate,
        endDate: routineInfo.endDate,
        // Flattened exercises mapped to API schema keeps UI simple while backend groups by day.
        exercises: routineInfo.exercises.map((ex) => ({
          day: ex.day,
          name: ex.name,
          reps: ex.reps,
          sets: ex.sets ? Number(ex.sets) : undefined,
          mediaUrl: ex.mediaUrl,
          videoUrl: ex.videoUrl,
          tips: ex.tips
        }))
      };
      await api.post('/routines', payload);
      setMessage('Rutina asignada');
      fetchPatient();
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo crear la rutina');
    } finally {
      setLoading(false);
    }
  };

  const handleHabitSubmit = async (e) => {
    e.preventDefault();
    setSavingHabit(true);
    setMessage('');
    try {
      await api.post('/habits', { ...habitForm, userId: Number(id) });
      setMessage('Hábito creado');
      setHabitForm({ title: '', description: '', icon: '', targetDays: 7 });
      fetchHabits();
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo crear el hábito');
    } finally {
      setSavingHabit(false);
    }
  };

  const handleDeleteHabit = async (habitId) => {
    if (!window.confirm('¿Eliminar este hábito y su historial?')) return;
    try {
      await api.delete(`/habits/${habitId}`);
      fetchHabits();
    } catch (err) {
      setMessage(err.response?.data?.message || 'No se pudo eliminar el hábito');
    }
  };

  const measurements = useMemo(() => patient?.measurements || [], [patient]);

  return (
    <div className="space-y-6 fade-in">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Ficha del paciente</p>
          <h1 className="text-2xl font-semibold">{patient?.name || 'Paciente'}</h1>
          <p className="text-sm text-slate-500">{patient?.email}</p>
        </div>
      </header>

      {message && <p className="text-sm text-blue-600">{message}</p>}

      <Tabs defaultValue="clinical">
        <TabsList>
          <TabsTrigger value="clinical">Ficha clínica</TabsTrigger>
          <TabsTrigger value="routine">Asignar rutina</TabsTrigger>
          <TabsTrigger value="progress">Progreso</TabsTrigger>
          <TabsTrigger value="adherence">Adherencia</TabsTrigger>
        </TabsList>

        <TabsContent value="clinical">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card p-5 hover-lift">
              <h3 className="font-semibold mb-3">Nueva ficha clínica</h3>
              <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleClinicalRecordSubmit}>
                <div>
                  <label className="text-sm text-slate-600">Peso (kg)</label>
                  <input
                    type="number"
                    value={recordForm.weight}
                    onChange={(e) => setRecordForm({ ...recordForm, weight: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Altura (cm)</label>
                  <input
                    type="number"
                    value={recordForm.height}
                    onChange={(e) => setRecordForm({ ...recordForm, height: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Fecha de ficha</label>
                  <input
                    type="date"
                    value={recordForm.fechaFicha}
                    onChange={(e) => setRecordForm({ ...recordForm, fechaFicha: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Objetivos</label>
                  <textarea
                    value={recordForm.goals}
                    onChange={(e) => setRecordForm({ ...recordForm, goals: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm text-slate-600">Lesiones</label>
                  <textarea
                    value={recordForm.injuries}
                    onChange={(e) => setRecordForm({ ...recordForm, injuries: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-sm text-slate-600">Consideraciones importantes</label>
                  <textarea
                    value={recordForm.consideracionesImportantes}
                    onChange={(e) => setRecordForm({ ...recordForm, consideracionesImportantes: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    rows={3}
                  />
                </div>
                <button type="submit" className="btn-primary md:col-span-2 flex items-center gap-2 justify-center" disabled={loading}>
                  <Stethoscope size={16} /> Guardar ficha
                </button>
              </form>
            </div>

            <div className="card p-5 hover-lift">
              <h3 className="font-semibold mb-3">Historial de fichas</h3>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {records.map((rec) => (
                  <div key={rec.id} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-slate-800">{new Date(rec.fechaFicha).toLocaleDateString()}</p>
                      <span className="text-xs text-slate-500">Peso: {rec.weight} kg · Altura: {rec.height} cm</span>
                    </div>
                    {rec.injuries && <p className="text-xs text-slate-500">Lesiones: {rec.injuries}</p>}
                    {rec.goals && <p className="text-xs text-slate-500">Objetivos: {rec.goals}</p>}
                    {rec.consideracionesImportantes && <p className="text-xs text-slate-500">Notas: {rec.consideracionesImportantes}</p>}
                  </div>
                ))}
                {!records.length && <p className="text-sm text-slate-500">No hay fichas previas.</p>}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="routine">
          <div className="card p-5 space-y-4 hover-lift">
            <form className="space-y-4" onSubmit={handleRoutineSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-sm text-slate-600">Título de la rutina (Volumen, Definición, Recomposición corporal)</label>
                  <input
                    type="text"
                    value={routineInfo.title}
                    onChange={(e) => setRoutineInfo({ ...routineInfo, title: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    placeholder="Ej. Volumen"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Inicio</label>
                  <input
                    type="date"
                    value={routineInfo.startDate}
                    onChange={(e) => setRoutineInfo({ ...routineInfo, startDate: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Fin</label>
                  <input
                    type="date"
                    value={routineInfo.endDate}
                    onChange={(e) => setRoutineInfo({ ...routineInfo, endDate: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Descanso entre sets (min)</label>
                  <input
                    type="number"
                    value={routineInfo.restMinutes}
                    onChange={(e) => setRoutineInfo({ ...routineInfo, restMinutes: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    placeholder="Ej. 2"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {routineInfo.exercises.map((ex, idx) => (
                  <div key={idx} className="border border-slate-100/70 rounded-xl p-3 grid grid-cols-1 md:grid-cols-7 gap-2 bg-white/60">
                    <select
                      value={ex.day}
                      onChange={(e) => handleExerciseChange(idx, 'day', e.target.value)}
                      className="border border-slate-200/70 rounded-lg px-3 py-2.5 bg-white/80"
                    >
                      {WEEK_DAYS.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Ejercicio"
                      value={ex.name}
                      onChange={(e) => handleExerciseChange(idx, 'name', e.target.value)}
                      className="border border-slate-200/70 rounded-lg px-3 py-2.5 bg-white/80"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Reps"
                      value={ex.reps}
                      onChange={(e) => handleExerciseChange(idx, 'reps', e.target.value)}
                      className="border border-slate-200/70 rounded-lg px-3 py-2.5 bg-white/80"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Series"
                      value={ex.sets}
                      onChange={(e) => handleExerciseChange(idx, 'sets', e.target.value)}
                      className="border border-slate-200/70 rounded-lg px-3 py-2.5 bg-white/80"
                    />
                    <input
                      type="text"
                      placeholder="Video URL"
                      value={ex.videoUrl}
                      onChange={(e) => handleExerciseChange(idx, 'videoUrl', e.target.value)}
                      className="border border-slate-200/70 rounded-lg px-3 py-2.5 bg-white/80"
                    />
                    <input
                      type="text"
                      placeholder="Tips"
                      value={ex.tips}
                      onChange={(e) => handleExerciseChange(idx, 'tips', e.target.value)}
                      className="border border-slate-200/70 rounded-lg px-3 py-2.5 bg-white/80"
                    />
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-500">Media</label>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={(e) => handleFileChange(idx, e.target.files?.[0])}
                        className="text-xs"
                      />
                    </div>
                  </div>
                ))}
                <button type="button" onClick={addExercise} className="text-primary text-sm flex items-center gap-2 hover:underline">
                  <Plus size={16} /> Agregar ejercicio
                </button>
              </div>

              <button type="submit" className="btn-primary w-full flex items-center gap-2 justify-center" disabled={loading}>
                <TimerReset size={16} /> Asignar rutina
              </button>
            </form>
          </div>
          {routines.length ? (
            <div className="card p-4 space-y-3 hover-lift">
              <h3 className="font-semibold text-slate-800">Rutinas asignadas</h3>
              <div className="space-y-3">
                {routines.map((r) => (
                  <div key={r.id} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{r.title || 'Rutina'}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(r.startDate).toLocaleDateString()} - {new Date(r.endDate).toLocaleDateString()}
                        </p>
                      </div>
                      {r.restMinutes ? <span className="text-xs text-slate-500">Descanso: {r.restMinutes} min</span> : null}
                    </div>
                    <div className="mt-2 space-y-2">
                      {Object.entries(
                        r.exercises.reduce((acc, ex) => {
                          acc[ex.day] = acc[ex.day] ? [...acc[ex.day], ex] : [ex];
                          return acc;
                        }, {})
                      ).map(([day, exs]) => (
                        <div key={day} className="border border-slate-100 rounded-lg p-2">
                          <p className="text-sm font-semibold text-slate-700">{day}</p>
                          <ul className="text-xs text-slate-600 list-disc pl-4 space-y-1">
                            {exs.map((ex) => (
                              <li key={ex.id}>
                                {ex.dayTitle ? `${ex.dayTitle} — ` : ''}{ex.name} - Reps: {ex.reps}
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
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="progress">
          <div className="card p-5 space-y-3 hover-lift">
            {/* Progreso de fuerza */}
            <div className="space-y-3">
              <h4 className="font-semibold text-slate-800">Progreso de pesos y repeticiones</h4>
              {[{ label: 'Semanal', data: weekly, key: 'strengthWeek' }, { label: 'Mensual', data: monthly, key: 'strengthMonth' }].map(
                (section) => (
                  <details key={section.key} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                    <summary className="flex items-center justify-between cursor-pointer">
                      <p className="text-sm text-slate-500">{section.label}</p>
                      <span className="text-primary text-xs">Ver/Ocultar</span>
                    </summary>
                    <div className="mt-2">
                      {section.data.length ? (
                        section.data.map((ex) => (
                          <div key={ex.exerciseId} className="mb-4 last:mb-0">
                            <div className="flex items-center justify-between">
                              <p className="font-semibold text-slate-800">{ex.exerciseName}</p>
                              <span className="text-xs text-slate-500">{ex.logs.length} registros</span>
                            </div>
                            <ProgressChart data={ex.logs} />
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">Sin datos.</p>
                      )}
                    </div>
                  </details>
                )
              )}
            </div>

            {/* Progreso cardio */}
            <div className="space-y-3">
              <h4 className="font-semibold text-slate-800">Progreso cardiovascular</h4>
              {[{ label: 'Semanal', data: cardioWeekly, key: 'cardioWeek' }, { label: 'Mensual', data: cardioMonthly, key: 'cardioMonth' }].map(
                (section) => (
                  <details key={section.key} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                    <summary className="flex items-center justify-between cursor-pointer">
                      <p className="text-sm text-slate-500">{section.label}</p>
                      <span className="text-primary text-xs">Ver/Ocultar</span>
                    </summary>
                    <div className="mt-2">
                      {section.data.length ? (
                        section.data.map((c) => (
                          <div key={c.type} className="mb-4 last:mb-0">
                            <div className="flex items-center justify-between">
                              <p className="font-semibold text-slate-800 capitalize">{c.type}</p>
                              <span className="text-xs text-slate-500">{c.logs.length} registros</span>
                            </div>
                            <CardioChart data={c.logs} />
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">Sin datos.</p>
                      )}
                    </div>
                  </details>
                )
              )}
            </div>
          </div>
        </TabsContent>
        {/* ── Tab Adherencia ────────────────────────────────── */}
        <TabsContent value="adherence">
          <div className="space-y-5">
            {/* Semáforo del paciente */}
            <div className="card p-5 hover-lift space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Activity size={16} className="text-primary" /> Adherencia del paciente
              </h3>
              <AdherenceWidget userId={Number(id)} />
            </div>

            {/* Gestión de hábitos */}
            <div className="card p-5 hover-lift space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Sparkles size={16} className="text-primary" /> Plan semanal de hábitos
              </h3>

              {/* Formulario crear hábito */}
              <form onSubmit={handleHabitSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2 flex gap-2">
                  <div className="w-20">
                    <label className="text-xs text-slate-500">Ícono</label>
                    <input
                      type="text"
                      placeholder="💧"
                      value={habitForm.icon}
                      onChange={(e) => setHabitForm({ ...habitForm, icon: e.target.value })}
                      className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 text-center text-lg focus:ring-2 focus:ring-primary focus:outline-none"
                      maxLength={2}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs text-slate-500">Hábito *</label>
                    <input
                      type="text"
                      placeholder="Ej: Beber 2L de agua"
                      value={habitForm.title}
                      onChange={(e) => setHabitForm({ ...habitForm, title: e.target.value })}
                      className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:outline-none"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-500">Descripción</label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={habitForm.description}
                    onChange={(e) => setHabitForm({ ...habitForm, description: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500">Días/semana objetivo</label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={habitForm.targetDays}
                    onChange={(e) => setHabitForm({ ...habitForm, targetDays: Number(e.target.value) })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingHabit}
                  className="md:col-span-2 btn-primary flex items-center gap-2 justify-center"
                >
                  <Plus size={16} /> {savingHabit ? 'Guardando...' : 'Agregar hábito'}
                </button>
              </form>

              {/* Lista de hábitos activos */}
              {habits.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100/60">
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Hábitos activos</p>
                  {habits.map((h) => (
                    <div key={h.id} className="flex items-center justify-between gap-3 border border-slate-100/70 rounded-xl px-3 py-2.5 bg-white/70">
                      <div className="flex items-center gap-2 min-w-0">
                        {h.icon && <span className="text-lg">{h.icon}</span>}
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-slate-800 truncate">{h.title}</p>
                          {h.description && <p className="text-xs text-slate-400 truncate">{h.description}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-slate-400">{h.targetDays}d/sem</span>
                        <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                          {h.logs?.length ?? 0} logs
                        </span>
                        <button
                          onClick={() => handleDeleteHabit(h.id)}
                          className="text-red-400 hover:text-red-600 transition"
                          aria-label="Eliminar hábito"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {habits.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">
                  Aún no hay hábitos asignados para este paciente.
                </p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientDetails;
