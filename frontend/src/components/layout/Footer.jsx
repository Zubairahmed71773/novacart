import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiGithub, FiInstagram, FiLinkedin, FiTwitter } from 'react-icons/fi';
import { Logo } from '../common';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['All products', '/products'],
      ['Electronics', '/category/electronics'],
      ['Fashion', '/category/fashion'],
      ['Accessories', '/category/accessories'],
      ['On sale', '/products?on_sale=true'],
    ],
  },
  {
    title: 'Help',
    links: [
      ['Track order', '/track'],
      ['Contact us', '/contact'],
      ['Compare products', '/compare'],
      ['My account', '/profile'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About us', '/about'],
      ['Our story', '/'],
      ['Admin', '/admin'],
    ],
  },
];

export default function Footer() {
  const [email, setEmail] = useState('');

  const subscribe = (e) => {
    e.preventDefault();
    toast.success('Thanks for subscribing! 💌');
    setEmail('');
  };

  return (
    <footer className="mt-24 border-t border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.4fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            Curated premium products, honest prices and delivery you can count on. Built with React, Django and a lot of care.
          </p>
          <form onSubmit={subscribe} className="mt-6 flex max-w-sm gap-2">
            <label htmlFor="newsletter" className="sr-only">Email address</label>
            <input id="newsletter" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="input rounded-full" />
            <button type="submit" className="btn-primary flex-none">Subscribe</button>
          </form>
          <div className="mt-6 flex gap-2">
            {[FiInstagram, FiTwitter, FiLinkedin, FiGithub].map((Icon, i) => (
              <a key={i} href="#" className="icon-btn border border-stone-200 dark:border-stone-800" aria-label="Social link">
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold uppercase tracking-wider">{col.title}</h3>
              <ul className="mt-4 space-y-3">
                {col.links.map(([label, to]) => (
                  <li key={label}>
                    <Link to={to} className="text-sm text-stone-500 transition hover:text-stone-900 dark:text-stone-400 dark:hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-stone-100 dark:border-stone-900">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs text-stone-500 sm:flex-row">
          <p>© {new Date().getFullYear()} NovaCart. University semester project - for educational use.</p>
          <p>Secure checkout · JWT authentication · SSL encrypted</p>
        </div>
      </div>
    </footer>
  );
}
