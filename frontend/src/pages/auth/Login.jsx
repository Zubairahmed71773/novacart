import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiEye, FiEyeOff } from 'react-icons/fi';

import AuthShell from './AuthShell';
import { Seo } from '../../components/common';
import { login } from '../../store/slices/authSlice';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const from = location.state?.from || '/home';

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await dispatch(login(form));
    if (login.fulfilled.match(result)) {
      toast.success(`Welcome back${result.payload.full_name ? `, ${result.payload.full_name.split(' ')[0]}` : ''}!`);
      navigate(result.payload.is_staff && from === '/home' ? '/admin' : from, { replace: true });
    } else {
      setError(result.payload);
    }
  };

  const fillDemo = (email, password) => setForm({ email, password });

  return (
    <AuthShell title="Welcome back" subtitle="Log in to track orders, save favourites and check out faster.">
      <Seo title="Log in" />
      <form onSubmit={submit} className="space-y-5">
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">{error}</p>}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs font-semibold text-brand-600 hover:underline">Forgot password?</Link>
          </div>
          <div className="relative">
            <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className="input pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400" aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </div>
        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>{loading ? 'Logging in…' : 'Log in'}</button>
      </form>

      <div className="mt-6 rounded-2xl border border-dashed border-stone-300 p-4 text-sm dark:border-stone-700">
        <p className="font-semibold">Demo accounts (for your presentation)</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-outline !py-1.5 text-xs" onClick={() => fillDemo('demo@novacart.com', 'Demo@12345')}>Customer</button>
          <button type="button" className="btn-outline !py-1.5 text-xs" onClick={() => fillDemo('admin@novacart.com', 'Admin@12345')}>Admin</button>
        </div>
      </div>

      <p className="mt-8 text-center text-sm text-stone-500">
        New to NovaCart? <Link to="/register" state={location.state} className="font-semibold text-stone-900 hover:text-brand-600 dark:text-white">Create an account</Link>
      </p>
    </AuthShell>
  );
}
