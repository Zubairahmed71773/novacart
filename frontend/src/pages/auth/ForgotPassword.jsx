import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiMail } from 'react-icons/fi';

import AuthShell from './AuthShell';
import { Seo } from '../../components/common';
import { authApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.requestReset(email);
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Forgot your password?" subtitle="No worries - we'll email you a secure link to choose a new one.">
      <Seo title="Forgot password" />
      {sent ? (
        <div className="rounded-2xl bg-emerald-50 p-5 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
          <p className="flex items-center gap-2 font-semibold"><FiMail /> Check your inbox</p>
          <p className="mt-2 text-sm">If an account exists for {email}, a reset link is on its way. (Running locally? The link is printed in the Django terminal.)</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <button type="submit" className="btn-primary w-full py-3" disabled={loading}>{loading ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p className="mt-8 text-center text-sm"><Link to="/login" className="font-semibold text-brand-600">← Back to log in</Link></p>
    </AuthShell>
  );
}
