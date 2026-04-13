import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LogOut, CalendarCheck, Activity, CalendarRange, Sparkles } from 'lucide-react';

const UserLayout = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/app/routine', icon: CalendarCheck, label: 'Rutina' },
    { to: '/app/progress', icon: Activity, label: 'Progreso' },
    { to: '/app/habits', icon: Sparkles, label: 'Hábitos' },
    { to: '/app/appointments', icon: CalendarRange, label: 'Citas' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-slate-50 flex flex-col">
      <header className="p-4 flex items-center justify-between bg-white/5 backdrop-blur-xl border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center rounded-2xl text-sm font-bold shadow-lg shadow-primary/20">
            FT
          </div>
          <div>
            <p className="text-xs text-slate-300">Mis rutinas</p>
            <p className="font-semibold text-lg text-white">FitTrack Pro</p>
          </div>
        </div>
        <button onClick={handleLogout} className="text-red-300 hover:text-red-200 flex items-center gap-1 text-sm transition">
          <LogOut size={16} /> Salir
        </button>
      </header>

      <main className="flex-1 p-4 bg-gradient-to-b from-white/5 to-white/0 pb-20">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t border-white/10 bg-white/5 backdrop-blur-xl grid grid-cols-4 z-10">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-3 text-xs transition ${
                isActive ? 'text-primary' : 'text-slate-300 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            <span className="mt-0.5">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default UserLayout;
