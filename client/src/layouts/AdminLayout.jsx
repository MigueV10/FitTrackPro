import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Dumbbell, LogOut, Users, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NavItem = ({ to, icon: Icon, label }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center gap-2 px-3 py-2 rounded-lg transition ${
        isActive ? 'bg-blue-100 text-primary' : 'text-slate-600 hover:bg-slate-100'
      }`
    }
  >
    <Icon size={18} />
    <span className="text-sm font-medium">{label}</span>
  </NavLink>
);

const AdminLayout = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 text-slate-900 flex">
      <aside className="w-72 bg-white/80 backdrop-blur-xl border-r border-slate-200/70 p-5 flex flex-col gap-6 shadow-xl shadow-slate-200 fade-in">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center rounded-2xl shadow-lg shadow-primary/20 hover-lift">
            <Dumbbell />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Admin</p>
            <p className="font-semibold text-lg">FitTrack Pro</p>
          </div>
        </div>
        <nav className="flex-1 space-y-2">
          <NavItem to="/admin/dashboard" icon={Users} label="Pacientes" />
          <NavItem to="/admin/appointments" icon={BarChart2} label="Citas" />
        </nav>
        <div className="border-t border-slate-200/70 pt-4">
          <p className="text-sm text-slate-500 mb-2">{user?.name}</p>
          <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-red-500 hover:text-red-600 transition-colors">
            <LogOut size={18} /> Salir
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8 space-y-6 fade-in">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
