import { Link } from 'react-router-dom';
import { Page, Seo } from '../components/common';

export default function NotFound() {
  return (
    <Page className="container-x grid min-h-[60vh] place-items-center text-center">
      <Seo title="Page not found" />
      <div>
        <p className="font-display text-8xl font-semibold text-brand-500">404</p>
        <h1 className="mt-4 font-display text-3xl font-semibold">This page wandered off.</h1>
        <p className="mt-2 text-stone-500">The link may be broken, or the page may have moved.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/home" className="btn-primary">Go home</Link>
          <Link to="/products" className="btn-outline">Browse products</Link>
        </div>
      </div>
    </Page>
  );
}
