import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import { Activity } from 'lucide-react';

const Appointments = () => {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [pending, setPending] = useState([]);
  const [done, setDone] = useState([]);
  const [form, setForm] = useState({ userId: '', title: '', date: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const [patientsRes, apptRes] = await Promise.all([api.get('/patients'), api.get('/appointments')]);
      setPatients(patientsRes.data.data || []);
      const all = apptRes.data.data || [];
      setAppointments(all);
      setPending(all.filter((a) => a.status === 'PENDING'));
      setDone(all.filter((a) => a.status === 'DONE'));
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo cargar la información');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/appointments', form);
      setForm({ userId: '', title: '', date: '', notes: '' });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo crear la cita');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkDone = async (id) => {
    try {
      await api.put(`/appointments/${id}/status`, { status: 'DONE' });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo actualizar la cita');
    }
  };

  return (
    <div className="space-y-6 fade-in">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Agenda</p>
          <h1 className="text-2xl font-semibold">Citas</h1>
        </div>
      </header>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="card p-4 hover-lift space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Activity className="text-primary" />
          <h2 className="font-semibold">Agendar cita</h2>
        </div>
        <form className="grid grid-cols-1 md:grid-cols-2 gap-3" onSubmit={handleSubmit}>
          <div>
            <label className="text-sm text-slate-600">Paciente</label>
            <select
              value={form.userId}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
              required
            >
              <option value="">Selecciona paciente</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-slate-600">Título</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
              required
            />
          </div>
          <div>
            <label className="text-sm text-slate-600">Fecha y hora</label>
            <input
              type="datetime-local"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm text-slate-600">Notas</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button type="submit" className="btn-primary text-sm px-4 py-2" disabled={saving}>
              {saving ? 'Guardando...' : 'Agendar cita'}
            </button>
          </div>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2 max-h-80 overflow-y-auto">
            <h3 className="font-semibold text-slate-800">Pendientes</h3>
            {pending.map((a) => (
              <div key={a.id} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-800">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(a.date).toLocaleString()} — {a.user?.name || ''}
                    </p>
                  </div>
                  <button
                    onClick={() => handleMarkDone(a.id)}
                    className="text-xs text-white bg-primary px-3 py-1 rounded-lg hover:opacity-90"
                  >
                    Marcar realizada
                  </button>
                </div>
                {a.notes && <p className="text-xs text-slate-500 mt-1">Notas: {a.notes}</p>}
              </div>
            ))}
            {!pending.length && <p className="text-sm text-slate-500">No hay citas pendientes.</p>}
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            <h3 className="font-semibold text-slate-800">Realizadas</h3>
            {done.map((a) => (
              <div key={a.id} className="border border-slate-100/70 rounded-xl p-3 bg-white/70">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-800">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(a.date).toLocaleString()} — {a.user?.name || ''}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 uppercase">{a.status}</span>
                </div>
                {a.notes && <p className="text-xs text-slate-500 mt-1">Notas: {a.notes}</p>}
              </div>
            ))}
            {!done.length && <p className="text-sm text-slate-500">No hay citas realizadas.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Appointments;
