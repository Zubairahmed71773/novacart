import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiMessageCircle, FiSend, FiX } from 'react-icons/fi';

import { supportApi } from '../../api/services';
import { setChatOpen } from '../../store/slices/uiSlice';
import useT from '../../i18n/useT';
import { Spinner } from '../common';

const QUICK_QUESTIONS = ['Shipping times?', 'How do returns work?', 'Any discount code?', 'Track my order'];

/** Floating live-chat support. An FAQ bot answers instantly; agents reply from the admin dashboard. */
export default function ChatWidget() {
  const dispatch = useDispatch();
  const t = useT();
  const open = useSelector((s) => s.ui.chatOpen);
  const user = useSelector((s) => s.auth.user);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  // Load and refresh the conversation while the chat is open.
  useEffect(() => {
    if (!open || !user) return undefined;
    const load = () => supportApi.chat().then(setMessages).catch(() => {});
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, [open, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = async (value) => {
    const message = (value ?? text).trim();
    if (!message || sending) return;
    setSending(true);
    setText('');
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, sender: 'user', text: message }]);
    try {
      setMessages(await supportApi.sendChat(message));
    } catch {
      setMessages((m) => [...m, { id: `err-${Date.now()}`, sender: 'bot', text: 'Sorry, the message could not be sent. Please try again.' }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => dispatch(setChatOpen(!open))}
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-stone-900 text-2xl text-white shadow-xl shadow-stone-900/20 dark:bg-brand-500"
        aria-label={open ? 'Close chat' : t('chat_with_us')}
      >
        {open ? <FiX /> : <FiMessageCircle />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="card fixed bottom-24 right-4 z-40 flex h-[min(32rem,calc(100vh-8rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden shadow-soft"
            aria-label="Support chat"
          >
            <header className="bg-stone-900 px-5 py-4 text-white">
              <p className="font-display text-lg font-semibold">NovaCart Support</p>
              <p className="flex items-center gap-2 text-xs text-stone-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> We usually reply in a few minutes
              </p>
            </header>

            {!user ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-stone-600 dark:text-stone-400">Please log in so we can keep your conversation safe.</p>
                <Link to="/login" onClick={() => dispatch(setChatOpen(false))} className="btn-primary">{t('login')}</Link>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
                  {messages.length === 0 && (
                    <div className="rounded-2xl bg-stone-100 p-3 text-sm dark:bg-stone-800">
                      👋 Hi {user.full_name?.split(' ')[0] || 'there'}! How can we help you today?
                    </div>
                  )}
                  {messages.map((m) => (
                    <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
                          m.sender === 'user'
                            ? 'rounded-br-md bg-stone-900 text-white dark:bg-brand-500'
                            : 'rounded-bl-md bg-stone-100 dark:bg-stone-800'
                        }`}
                      >
                        {m.sender === 'agent' && <span className="mb-0.5 block text-[10px] font-bold uppercase text-brand-600">Agent</span>}
                        {m.text}
                      </div>
                    </div>
                  ))}
                  {sending && <Spinner className="h-4 w-4" />}
                  <div ref={endRef} />
                </div>
                <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2">
                  {QUICK_QUESTIONS.map((q) => (
                    <button key={q} type="button" onClick={() => send(q)} className="badge flex-none border border-stone-200 py-1 text-stone-600 hover:border-brand-500 dark:border-stone-700 dark:text-stone-300">
                      {q}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send();
                  }}
                  className="flex gap-2 border-t border-stone-100 p-3 dark:border-stone-800"
                >
                  <label htmlFor="chat-input" className="sr-only">Message</label>
                  <input id="chat-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('type_message')} className="input rounded-full" maxLength={2000} />
                  <button type="submit" className="btn-gold h-10 w-10 flex-none !p-0" aria-label="Send" disabled={!text.trim() || sending}>
                    <FiSend />
                  </button>
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
