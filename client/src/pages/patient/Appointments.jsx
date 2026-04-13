import { useEffect, useState } from 'react';
import api from '../../api/axios.js';

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await api.get('/appointments');
        setAppointments(res.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'No se pudo cargar citas');
      }
    };
    fetchAppointments();
  }, []);

  return (
    <div className="space-y-4 fade-in">
      <div className="card p-4 bg-white/80">
        <h1 className="text-xl font-semibold text-slate-900">Mis citas</h1>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="space-y-2 mt-3">
          {appointments.map((a) => (
            <div key={a.id} className="border border-slate-100 rounded-xl p-3 bg-white/70">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-800">{a.title}</p>
                  <p className="text-xs text-slate-500">{new Date(a.date).toLocaleString()}</p>
                </div>
                <span className="text-xs text-slate-500 uppercase">{a.status}</span>
              </div>
              {a.notes && <p className="text-xs text-slate-500 mt-1">Notas: {a.notes}</p>}
            </div>
          ))}
          {!appointments.length && <p className="text-sm text-slate-500">No tienes citas programadas.</p>}
        </div>
      </div>
    </div>
  );
};

export default Appointments;
