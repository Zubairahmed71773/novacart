import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiCheckCircle, FiXCircle } from 'react-icons/fi';

import AuthShell from './AuthShell';
import { Seo, Spinner } from '../../components/common';
import { authApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { setUser } from '../../store/slices/authSlice';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [state, setState] = useState({ status: 'loading', message: '' });

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setState({ status: 'error', message: 'This link is missing its verification token.' });
      return;
    }
    authApi
      .verifyEmail(token)
      .then((res) => {
        setState({ status: 'ok', message: res.detail });
        if (user && res.user?.id === user.id) dispatch(setUser(res.user));
      })
      .catch((err) => setState({ status: 'error', message: getErrorMessage(err) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return (
    <AuthShell title="Email verification">
      <Seo title="Verify email" />
      {state.status === 'loading' && <div className="flex items-center gap-3"><Spinner /> Verifying your email…</div>}
      {state.status === 'ok' && (
        <div>
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-600"><FiCheckCircle /> {state.message}</p>
          <Link to="/home" className="btn-primary mt-6">Start shopping</Link>
        </div>
      )}
      {state.status === 'error' && (
        <div>
          <p className="flex items-center gap-2 font-semibold text-red-600"><FiXCircle /> {state.message}</p>
          <p className="mt-3 text-sm text-stone-500">You can request a new link from your profile page.</p>
          <Link to="/profile" className="btn-outline mt-6">Go to profile</Link>
        </div>
      )}
    </AuthShell>
  );
}
