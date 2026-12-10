import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiClock, FiMail, FiMapPin, FiMessageCircle, FiPhone } from 'react-icons/fi';

import { Page, Seo } from '../components/common';
import { supportApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { setChatOpen } from '../store/slices/uiSlice';

export default function Contact() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [form, setForm] = useState({ name: user?.full_name || '', email: user?.email || '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await supportApi.contact(form);
      toast.success(res.detail);
      setForm({ ...form, subject: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <Page className="container-x py-14">
      <Seo title="Contact us" description="Questions about an order or a product? Contact the NovaCart team." />
      <div className="max-w-2xl">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 font-display text-5xl font-semibold">We'd love to hear from you.</h1>
        <p className="mt-4 text-lg text-stone-500">Questions about an order, a product or a partnership? Send us a message and we'll reply within 24 hours.</p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <form onSubmit={submit} className="card grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <label htmlFor="c-name" className="label">Name</label>
            <input id="c-name" required className="input" value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label htmlFor="c-email" className="label">Email</label>
            <input id="c-email" type="email" required className="input" value={form.email} onChange={set('email')} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="c-subject" className="label">Subject</label>
            <input id="c-subject" required maxLength={200} className="input" value={form.subject} onChange={set('subject')} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="c-message" className="label">Message</label>
            <textarea id="c-message" required maxLength={3000} className="input min-h-[10rem]" value={form.message} onChange={set('message')} />
          </div>
          <button type="submit" className="btn-primary sm:col-span-2 sm:justify-self-start" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
        </form>

        <div className="space-y-4">
          {[
            [FiMail, 'Email', 'support@novacart.dev'],
            [FiPhone, 'Phone', '+92 51 000 0000'],
            [FiMapPin, 'Address', 'Islamabad, Pakistan'],
            [FiClock, 'Hours', 'Mon-Sat, 9:00-18:00'],
          ].map(([Icon, label, value]) => (
            <div key={label} className="card flex items-center gap-4 p-5">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-stone-800"><Icon /></span>
              <div>
                <p className="text-xs uppercase tracking-wider text-stone-500">{label}</p>
                <p className="font-semibold">{value}</p>
              </div>
            </div>
          ))}
          <button type="button" onClick={() => dispatch(setChatOpen(true))} className="btn-gold w-full py-3.5"><FiMessageCircle /> Start a live chat</button>
        </div>
      </div>
    </Page>
  );
}
