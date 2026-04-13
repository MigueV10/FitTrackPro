import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import api from '../../api/axios.js';
import ProgressChart from '../../components/ProgressChart.jsx';
import CardioChart from '../../components/CardioChart.jsx';

const Progress = () => {
  const { user } = useAuth();
  const [weekly, setWeekly] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [cardioWeekly, setCardioWeekly] = useState([]);
  const [cardioMonthly, setCardioMonthly] = useState([]);
  const [error, setError] = useState('');
  const [openSections, setOpenSections] = useState({
    weekly: false,
    monthly: false,
    cardioWeekly: false,
    cardioMonthly: false
  });

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const res = await api.get(`/progress/user/${user.id}/summary`);
        setWeekly(res.data.data.weekly || []);
        setMonthly(res.data.data.monthly || []);
        const cardioRes = await api.get(`/progress/cardio/user/${user.id}/summary`);
        setCardioWeekly(cardioRes.data.data.weekly || []);
        setCardioMonthly(cardioRes.data.data.monthly || []);
      } catch (err) {
        setError(err.response?.data?.message || 'No se pudo cargar el progreso');
      }
    };
    if (user?.id) fetchProgress();
  }, [user]);

  const renderSection = (key, title, data, type) => {
    const isOpen = openSections[key];
    const toggle = () => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
    return (
      <div className="card p-4 space-y-3 hover-lift">
        <button onClick={toggle} className="flex items-center justify-between w-full">
          <div className="text-left">
            <p className="text-sm text-slate-500">{title}</p>
            <h2 className="text-lg font-semibold">
              {type === 'strength' ? 'Progreso de pesos y repeticiones' : 'Progreso cardiovascular'}
            </h2>
          </div>
          <span className="text-primary text-sm">{isOpen ? 'Ocultar' : 'Mostrar'}</span>
        </button>
        {isOpen ? (
          data.length ? (
            data.map((item) => (
              <div key={type === 'strength' ? item.exerciseId : item.type} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-800 capitalize">
                    {type === 'strength' ? item.exerciseName : item.type}
                  </p>
                  <span className="text-xs text-slate-500">{item.logs.length} registros</span>
                </div>
                {type === 'strength' ? <ProgressChart data={item.logs} /> : <CardioChart data={item.logs} />}
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500">Aún no hay registros.</p>
          )
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-4 fade-in">
      {error && <p className="text-sm text-red-500">{error}</p>}
      {renderSection('weekly', 'Progreso semanal (últimos 7 días)', weekly, 'strength')}
      {renderSection('monthly', 'Progreso mensual (últimos 30 días)', monthly, 'strength')}
      {renderSection('cardioWeekly', 'Cardio semanal (últimos 7 días)', cardioWeekly, 'cardio')}
      {renderSection('cardioMonthly', 'Cardio mensual (últimos 30 días)', cardioMonthly, 'cardio')}
    </div>
  );
};

export default Progress;
