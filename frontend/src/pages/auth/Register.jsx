import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';

import AuthShell from './AuthShell';
import { Seo } from '../../components/common';
import { register } from '../../store/slices/authSlice';

/** Shows how strong the password is (0-4). */
function strength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}
const STRENGTH = [
  ['Too weak', 'bg-red-500'], ['Weak', 'bg-red-500'], ['Fair', 'bg-amber-500'], ['Good', 'bg-lime-500'], ['Strong', 'bg-emerald-500'],
];

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '' });
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={location.state?.from || '/home'} replace />;

  const score = strength(form.password);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (!agree) return setError('Please accept the terms to continue.');
    const result = await dispatch(register({ full_name: form.full_name, email: form.email, password: form.password }));
    if (register.fulfilled.match(result)) {
      toast.success('Account created! Check your email to verify it. 🎉');
      navigate(location.state?.from || '/home', { replace: true });
    } else {
      setError(result.payload);
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <AuthShell title="Create your account" subtitle="Join NovaCart for personalised picks, faster checkout and order tracking.">
      <Seo title="Sign up" />
      <form onSubmit={submit} className="space-y-5">
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">{error}</p>}
        <div>
          <label htmlFor="full_name" className="label">Full name</label>
          <input id="full_name" required autoComplete="name" className="input" value={form.full_name} onChange={set('full_name')} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required minLength={8} autoComplete="new-password" className="input" value={form.password} onChange={set('password')} aria-describedby="pw-help" />
          {form.password && (
            <div className="mt-2" id="pw-help">
              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? STRENGTH[score][1] : 'bg-stone-200 dark:bg-stone-800'}`} />)}
              </div>
              <p className="mt-1 text-xs text-stone-500">{STRENGTH[score][0]} - use 8+ characters with upper & lower case, a number and a symbol.</p>
            </div>
          )}
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm password</label>
          <input id="confirm" type="password" required autoComplete="new-password" className="input" value={form.confirm} onChange={set('confirm')} />
        </div>
        <label className="flex items-start gap-3 text-sm text-stone-600 dark:text-stone-400">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-500" />
          I agree to the Terms of Service and Privacy Policy.
        </label>
        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="mt-8 text-center text-sm text-stone-500">
        Already have an account? <Link to="/login" state={location.state} className="font-semibold text-stone-900 hover:text-brand-600 dark:text-white">Log in</Link>
      </p>
    </AuthShell>
  );
}
