import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiAlertCircle, FiCheckCircle, FiLock, FiMapPin, FiPackage, FiTrash2, FiUser } from 'react-icons/fi';

import { Modal, Page, Seo } from '../components/common';
import { authApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import useFetch from '../hooks/useFetch';
import { updateProfile } from '../store/slices/authSlice';
import { setLang } from '../store/slices/uiSlice';
import { formatDate } from '../utils/format';

const TABS = [
  ['profile', 'Personal info', FiUser],
  ['addresses', 'Addresses', FiMapPin],
  ['security', 'Security', FiLock],
];

export default function Profile() {
  const user = useSelector((s) => s.auth.user);
  const [tab, setTab] = useState('profile');

  const resend = () =>
    authApi.resendVerification().then((r) => toast.success(r.detail)).catch((e) => toast.error(getErrorMessage(e)));

  return (
    <Page className="container-x max-w-5xl py-10">
      <Seo title="My profile" />
      <div className="flex flex-wrap items-center gap-5">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-3xl font-bold uppercase text-white">
          {(user.full_name || user.email).charAt(0)}
        </span>
        <div>
          <h1 className="font-display text-3xl font-semibold">{user.full_name || 'My account'}</h1>
          <p className="text-stone-500">{user.email} · Member since {formatDate(user.date_joined)}</p>
        </div>
        <Link to="/orders" className="btn-outline ml-auto"><FiPackage /> My orders</Link>
      </div>

      {!user.is_email_verified && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          <FiAlertCircle className="text-lg" /> Your email is not verified yet.
          <button type="button" onClick={resend} className="font-semibold underline">Resend verification email</button>
        </div>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[14rem_1fr]">
        <nav className="flex gap-2 overflow-x-auto md:flex-col" aria-label="Profile sections">
          {TABS.map(([key, label, Icon]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`flex flex-none items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${tab === key ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900' : 'hover:bg-stone-100 dark:hover:bg-stone-900'}`}>
              <Icon /> {label}
            </button>
          ))}
        </nav>
        <div className="card p-6 sm:p-8">
          {tab === 'profile' && <ProfileForm user={user} />}
          {tab === 'addresses' && <Addresses />}
          {tab === 'security' && <SecurityForm />}
        </div>
      </div>
    </Page>
  );
}

function ProfileForm({ user }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({ full_name: user.full_name, phone: user.phone, preferred_language: user.preferred_language });
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await dispatch(updateProfile(form));
    setSaving(false);
    if (updateProfile.fulfilled.match(res)) {
      dispatch(setLang(form.preferred_language));
      toast.success('Profile updated');
    } else toast.error(res.payload);
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <h2 className="font-display text-xl font-semibold">Personal info</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="pf-name" className="label">Full name</label>
          <input id="pf-name" className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="pf-phone" className="label">Phone</label>
          <input id="pf-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <label htmlFor="pf-email" className="label">Email</label>
          <div className="relative">
            <input id="pf-email" className="input opacity-70" value={user.email} disabled />
            {user.is_email_verified && <FiCheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500" aria-label="Verified" />}
          </div>
        </div>
        <div>
          <label htmlFor="pf-lang" className="label">Preferred language</label>
          <select id="pf-lang" className="input" value={form.preferred_language} onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}>
            <option value="en">English</option>
            <option value="ur">اردو (Urdu)</option>
            <option value="fr">Français</option>
          </select>
        </div>
      </div>
      <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}

const EMPTY_ADDRESS = { label: 'Home', full_name: '', phone: '', address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: 'Pakistan', is_default: false };

function Addresses() {
  const { data: addresses, reload } = useFetch(() => authApi.addresses(), []);
  const [editing, setEditing] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing.id) await authApi.updateAddress(editing.id, editing);
      else await authApi.addAddress(editing);
      toast.success('Address saved');
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    await authApi.deleteAddress(id);
    reload();
  };

  const input = (key, label, wide = false) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`ad-${key}`} className="label">{label}</label>
      <input id={`ad-${key}`} className="input" required={!['address_line2', 'state'].includes(key)} value={editing[key]} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })} />
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Saved addresses</h2>
        <button type="button" className="btn-primary !py-2" onClick={() => setEditing({ ...EMPTY_ADDRESS })}>Add address</button>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {(addresses || []).map((a) => (
          <div key={a.id} className="rounded-2xl border border-stone-200 p-5 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <p className="font-semibold">{a.label}</p>
              {a.is_default && <span className="badge bg-brand-100 text-brand-800">Default</span>}
            </div>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{a.full_name} · {a.phone}<br />{a.address_line1}{a.address_line2 && `, ${a.address_line2}`}<br />{a.city}, {a.postal_code}, {a.country}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn-outline !py-1.5 text-xs" onClick={() => setEditing(a)}>Edit</button>
              <button type="button" className="btn-ghost !py-1.5 text-xs text-red-600" onClick={() => remove(a.id)} aria-label="Delete address"><FiTrash2 /></button>
            </div>
          </div>
        ))}
        {addresses?.length === 0 && <p className="text-sm text-stone-500">No saved addresses yet. Add one to check out faster.</p>}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'New address'} wide>
        {editing && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {input('label', 'Label (Home, Office…)')}
            {input('full_name', 'Full name')}
            {input('phone', 'Phone')}
            {input('country', 'Country')}
            {input('address_line1', 'Address', true)}
            {input('address_line2', 'Apartment (optional)', true)}
            {input('city', 'City')}
            {input('postal_code', 'Postal code')}
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={editing.is_default} onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })} className="accent-brand-500" />
              Use as my default address
            </label>
            <button type="submit" className="btn-primary sm:col-span-2">Save address</button>
          </form>
        )}
      </Modal>
    </div>
  );
}

function SecurityForm() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      const res = await authApi.changePassword({ current_password: form.current_password, new_password: form.new_password });
      toast.success(res.detail);
      setForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="max-w-md space-y-5">
      <h2 className="font-display text-xl font-semibold">Change password</h2>
      {[['current_password', 'Current password', 'current-password'], ['new_password', 'New password', 'new-password'], ['confirm', 'Confirm new password', 'new-password']].map(([key, label, ac]) => (
        <div key={key}>
          <label htmlFor={`sec-${key}`} className="label">{label}</label>
          <input id={`sec-${key}`} type="password" required autoComplete={ac} className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </div>
      ))}
      <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Updating…' : 'Update password'}</button>
      <p className="text-xs text-stone-500">Passwords are hashed with PBKDF2-SHA256 - we never store or see your actual password.</p>
    </form>
  );
}
