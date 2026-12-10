import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiSend } from 'react-icons/fi';

import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { formatDate, timeAgo } from '../../utils/format';
import { AdminHeader } from './AdminLayout';

/** Support inbox: live chats with customers + contact-form messages. */
export default function AdminSupport() {
  const [tab, setTab] = useState('chats');
  return (
    <>
      <AdminHeader title="Support inbox" subtitle="Reply to customers in real time" />
      <div className="mb-5 flex gap-2">
        {[['chats', 'Live chats'], ['contacts', 'Contact messages']].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`badge px-4 py-2 text-sm ${tab === key ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900' : 'border border-stone-300 dark:border-stone-700'}`}>{label}</button>
        ))}
      </div>
      {tab === 'chats' ? <Chats /> : <Contacts />}
    </>
  );
}

function Chats() {
  const { data: chats, reload } = useFetch(() => adminApi.chats(), []);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  // Refresh the open conversation and the list every 8 seconds.
  useEffect(() => {
    const tick = () => {
      reload();
      if (active) adminApi.chat(active.user_id).then(setMessages).catch(() => {});
    };
    if (active) adminApi.chat(active.user_id).then(setMessages).catch(() => {});
    const timer = setInterval(tick, 8000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      setMessages(await adminApi.replyChat(active.user_id, text.trim()));
      setText('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="card grid h-[36rem] overflow-hidden md:grid-cols-[18rem_1fr]">
      <ul className="overflow-y-auto border-b border-stone-200 dark:border-stone-800 md:border-b-0 md:border-r">
        {(chats || []).length === 0 && <li className="p-6 text-sm text-stone-500">No conversations yet. Customers can start one from the chat bubble.</li>}
        {(chats || []).map((c) => (
          <li key={c.user_id}>
            <button type="button" onClick={() => setActive(c)} className={`flex w-full flex-col gap-0.5 border-b border-stone-100 px-4 py-3 text-left dark:border-stone-800 ${active?.user_id === c.user_id ? 'bg-brand-50 dark:bg-stone-800' : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'}`}>
              <span className="flex items-center justify-between">
                <span className="font-semibold">{c.name}</span>
                {c.unread > 0 && <span className="badge bg-brand-500 text-white">{c.unread}</span>}
              </span>
              <span className="truncate text-xs text-stone-500">{c.last_message}</span>
              <span className="text-[10px] text-stone-400">{timeAgo(c.last_message_at)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex min-h-0 flex-col">
        {!active ? (
          <p className="m-auto text-sm text-stone-500">Select a conversation</p>
        ) : (
          <>
            <div className="border-b border-stone-100 px-5 py-3 dark:border-stone-800"><p className="font-semibold">{active.name}</p><p className="text-xs text-stone-500">{active.email}</p></div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${m.sender === 'user' ? 'bg-stone-100 dark:bg-stone-800' : m.sender === 'bot' ? 'bg-brand-50 text-brand-900 dark:bg-brand-500/10 dark:text-brand-200' : 'bg-stone-900 text-white'}`}>
                    <span className="mb-0.5 block text-[10px] font-bold uppercase opacity-60">{m.sender === 'user' ? 'Customer' : m.sender === 'bot' ? 'Bot' : 'You'}</span>
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-stone-100 p-3 dark:border-stone-800">
              <label htmlFor="admin-reply" className="sr-only">Reply</label>
              <input id="admin-reply" className="input rounded-full" placeholder="Type your reply…" value={text} onChange={(e) => setText(e.target.value)} />
              <button type="submit" className="btn-primary" aria-label="Send reply"><FiSend /></button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function Contacts() {
  const { data, reload } = useFetch(() => adminApi.contacts(), []);
  const resolve = async (id) => {
    await adminApi.resolveContact(id);
    toast.success('Marked as resolved');
    reload();
  };
  const items = data?.results || [];
  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-stone-500">No contact messages yet.</p>}
      {items.map((m) => (
        <div key={m.id} className={`card p-5 ${m.is_resolved ? 'opacity-60' : ''}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{m.subject}</p>
            <span className="text-xs text-stone-400">{formatDate(m.created_at, true)}</span>
          </div>
          <p className="text-sm text-stone-500">{m.name} · <a href={`mailto:${m.email}`} className="text-brand-600">{m.email}</a></p>
          <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
          {!m.is_resolved && <button type="button" onClick={() => resolve(m.id)} className="btn-outline mt-4 !py-1.5 text-xs"><FiCheck /> Mark resolved</button>}
        </div>
      ))}
    </div>
  );
}
