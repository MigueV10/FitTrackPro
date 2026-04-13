import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'ADMIN') navigate('/admin');
      else navigate('/app');
    } catch (err) {
      setError(err.response?.data?.message || 'Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 relative overflow-hidden">
      <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.18),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(34,211,238,0.2),transparent_30%)]" />
      <div className="card w-full max-w-md p-8 relative fade-in hover-lift">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center rounded-2xl shadow-lg shadow-primary/20">
            <Dumbbell />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Bienvenido</p>
            <h1 className="text-2xl font-semibold text-slate-900">FitTrack Pro</h1>
          </div>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-sm text-slate-600">Email</label>
            <input
              type="email"
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm text-slate-600">Contraseña</label>
            <input
              type="password"
              className="mt-1 w-full border border-slate-200/70 bg-white/60 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button type="submit" className="btn-primary w-full h-11 font-semibold" disabled={loading}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
