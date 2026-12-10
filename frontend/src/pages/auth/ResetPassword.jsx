import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import AuthShell from './AuthShell';
import { Seo } from '../../components/common';
import { authApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const uid = params.get('uid');
  const token = params.get('token');

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      const res = await authApi.confirmReset({ uid, token, password: form.password });
      toast.success(res.detail);
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!uid || !token) {
    return (
      <AuthShell title="Invalid link">
        <p className="text-stone-500">This reset link is incomplete. Please request a new one.</p>
        <Link to="/forgot-password" className="btn-primary mt-6">Request new link</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Make it at least 8 characters and hard to guess.">
      <Seo title="Reset password" />
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="password" className="label">New password</label>
          <input id="password" type="password" minLength={8} required autoComplete="new-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm new password</label>
          <input id="confirm" type="password" required autoComplete="new-password" className="input" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>{loading ? 'Saving…' : 'Update password'}</button>
      </form>
    </AuthShell>
  );
}
