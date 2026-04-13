import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, PlusCircle, Activity, X, Trash2, Edit3 } from 'lucide-react';
import api from '../../api/axios.js';

const Dashboard = () => {
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', weight: '', height: '', birthDate: '' });
  const [generatedPwd, setGeneratedPwd] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const fetchData = async () => {
    try {
      const [patientsRes, statsRes] = await Promise.all([
        api.get('/patients'),
        api.get('/stats/admin/overview')
      ]);
      setPatients(patientsRes.data.data || []);
      setStats(statsRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo cargar la información');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setGeneratedPwd('');
    try {
      const payload = {
        email: form.email,
        name: form.name,
        password: form.password || undefined,
        birthDate: form.birthDate || undefined,
        clinicalData: form.weight || form.height ? { weight: Number(form.weight || 0), height: Number(form.height || 0) } : undefined
      };
      if (selectedPatient) {
        await api.put(`/patients/${selectedPatient.id}`, payload);
      } else {
        const res = await api.post('/patients', payload);
        setGeneratedPwd(res.data.data.generatedPassword || '');
      }
      setForm({ name: '', email: '', password: '', weight: '', height: '', birthDate: '' });
      setSelectedPatient(null);
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo crear el paciente');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 fade-in">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Panel de control</p>
          <h1 className="text-2xl font-semibold">Pacientes</h1>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2 text-sm hover-lift">
          <PlusCircle size={16} /> Nuevo paciente
        </button>
      </header>

      {stats && (
        <div id="stats" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card p-4 hover-lift">
            <p className="text-sm text-slate-500">Pacientes activos</p>
            <p className="text-2xl font-semibold">{stats.patients}</p>
          </div>
          <div className="card p-4 hover-lift">
            <p className="text-sm text-slate-500">Rutinas creadas</p>
            <p className="text-2xl font-semibold">{stats.routines}</p>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}
      {generatedPwd && (
        <p className="text-sm text-blue-600">
          Paciente creado. Contraseña temporal: <span className="font-semibold">{generatedPwd}</span>
        </p>
      )}

      <div className="card p-4 hover-lift">
        <div className="flex items-center gap-2 mb-4">
          <Users className="text-primary" />
          <h2 className="font-semibold">Listado de pacientes</h2>
        </div>
        <div className="divide-y divide-slate-100/70">
          {patients.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between hover:bg-slate-50 px-2 rounded-lg transition">
              <Link to={`/admin/patients/${p.id}`} className="flex-1">
                <div>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-sm text-slate-500">{p.email}</p>
                </div>
              </Link>
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <Link to={`/admin/patients/${p.id}`} className="hover:text-primary flex items-center gap-1">
                  <Activity size={16} /> Ver
                </Link>
                <button
                  onClick={() => {
                    setSelectedPatient(p);
                    setShowModal(true);
                    setForm({
                      name: p.name,
                      email: p.email,
                      password: '',
                      weight: p?.clinicalData?.weight || '',
                      height: p?.clinicalData?.height || '',
                      birthDate: p.birthDate ? new Date(p.birthDate).toISOString().slice(0, 10) : ''
                    });
                  }}
                  className="hover:text-primary flex items-center gap-1"
                >
                  <Edit3 size={16} /> Editar
                </button>
                <button
                  onClick={() => {
                    setSelectedPatient(p);
                    setShowConfirmDelete(true);
                  }}
                  className="text-red-500 hover:text-red-600 flex items-center gap-1"
                >
                  <Trash2 size={16} /> Borrar
                </button>
              </div>
            </div>
          ))}
          {!patients.length && <p className="text-sm text-slate-500 py-2">Sin pacientes registrados.</p>}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card w-full max-w-lg p-6 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-slate-400 hover:text-slate-600"
            >
              <X size={18} />
            </button>
            <h3 className="text-lg font-semibold mb-4">{selectedPatient ? 'Editar paciente' : 'Nuevo paciente'}</h3>
            <form className="space-y-3" onSubmit={handleCreate}>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-sm text-slate-600">Nombre</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-sm text-slate-600">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-sm text-slate-600">Fecha de nacimiento</label>
                  <input
                    type="date"
                    value={form.birthDate}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-sm text-slate-600">Contraseña (opcional, se generará una si se deja vacío)</label>
                  <input
                    type="text"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                    placeholder="Se generará una contraseña temporal si se deja vacío"
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Peso (kg) opcional</label>
                  <input
                    type="number"
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600">Altura (cm) opcional</label>
                  <input
                    type="number"
                    value={form.height}
                    onChange={(e) => setForm({ ...form, height: e.target.value })}
                    className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? (selectedPatient ? 'Actualizando...' : 'Creando...') : selectedPatient ? 'Actualizar' : 'Crear paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showConfirmDelete && selectedPatient && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold mb-2">Eliminar paciente</h3>
            <p className="text-sm text-slate-600 mb-4">
              ¿Seguro que deseas eliminar a {selectedPatient.name}? Esta acción es irreversible.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowConfirmDelete(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  try {
                    await api.delete(`/patients/${selectedPatient.id}`);
                    fetchData();
                    setShowConfirmDelete(false);
                  } catch (err) {
                    setError(err.response?.data?.message || 'No se pudo eliminar');
                  }
                }}
                className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
