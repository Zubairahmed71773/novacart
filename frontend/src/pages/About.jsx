import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiAward, FiHeart, FiShield, FiTruck } from 'react-icons/fi';
import { Img, Page, Seo } from '../components/common';

const VALUES = [
  { icon: FiAward, title: 'Curated quality', text: 'Every product is chosen for design, durability and value.' },
  { icon: FiShield, title: 'Secure by design', text: 'JWT authentication, encrypted passwords and protected APIs.' },
  { icon: FiTruck, title: 'Fast delivery', text: 'Real-time order tracking from checkout to your doorstep.' },
  { icon: FiHeart, title: 'Customer first', text: 'Live chat support, easy returns and honest prices.' },
];

const STACK = ['React 18', 'Redux Toolkit', 'Tailwind CSS', 'Framer Motion', 'Django 5', 'Django REST Framework', 'JWT', 'PostgreSQL / SQLite', 'Docker', 'Vercel', 'Render'];

export default function About() {
  return (
    <Page>
      <Seo title="About us" description="The story behind NovaCart - a premium e-commerce platform built as a university semester project." />
      <section className="container-x grid items-center gap-12 py-16 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <p className="eyebrow">Our story</p>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-tight">Shopping, the way it should feel.</h1>
          <p className="mt-6 text-lg leading-relaxed text-stone-600 dark:text-stone-400">
            NovaCart started as a university semester project with one goal: build an online store that feels as polished as the
            big platforms while staying simple, secure and easy to understand. Every screen is designed around real people -
            clear choices, fast pages and no surprises at checkout.
          </p>
          <Link to="/products" className="btn-primary mt-8">Explore the store</Link>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="overflow-hidden rounded-[2rem]">
          <Img src="https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1000&q=75" alt="Team working together" className="aspect-[4/3] w-full object-cover" />
        </motion.div>
      </section>

      <section className="container-x grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {VALUES.map(({ icon: Icon, title, text }, i) => (
          <motion.div key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="card p-6">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-xl text-brand-600 dark:bg-stone-800"><Icon /></span>
            <h2 className="mt-4 text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-stone-500">{text}</p>
          </motion.div>
        ))}
      </section>

      <section className="container-x mt-20">
        <div className="card p-8 sm:p-12">
          <p className="eyebrow">Under the hood</p>
          <h2 className="mt-2 section-title">Built with modern technology</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {STACK.map((s) => <span key={s} className="badge border border-stone-200 px-4 py-2 text-sm dark:border-stone-700">{s}</span>)}
          </div>
        </div>
      </section>
    </Page>
  );
}
