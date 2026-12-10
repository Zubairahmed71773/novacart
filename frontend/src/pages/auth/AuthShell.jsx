import { Img, Logo, Page } from '../../components/common';

/** Split-screen layout shared by login, register and password pages. */
export default function AuthShell({ title, subtitle, children }) {
  return (
    <Page className="container-x py-10 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-stone-200 bg-white shadow-soft dark:border-stone-800 dark:bg-stone-900 lg:grid-cols-2">
        <div className="relative hidden lg:block">
          <Img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=75" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 to-transparent" />
          <div className="absolute bottom-0 p-10 text-white">
            <p className="font-display text-3xl font-semibold leading-snug">"Style is a way to say who you are without having to speak."</p>
            <p className="mt-3 text-sm text-white/70">- Rachel Zoe</p>
          </div>
        </div>
        <div className="p-8 sm:p-12">
          <Logo />
          <h1 className="mt-8 font-display text-3xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-2 text-stone-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </Page>
  );
}
