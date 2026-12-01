import { Logo } from "../components/Logo";

/** Split card used by /login and /signup: a photo panel on the left, the form on the right. */
export function AuthShell({ children, title, subtitle }: { children: React.ReactNode; title: React.ReactNode; subtitle: string }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-[0_30px_60px_-30px_rgba(28,25,23,0.4)] ring-1 ring-stone-900/[0.06] lg:grid-cols-[1fr_1.1fr]">
      <section className="bg-night relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <img src="/seed/van1-camp.svg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-transparent" />
        <div className="relative"><Logo light /></div>
        <div className="relative space-y-3">
          <h1 className="text-4xl leading-tight font-extrabold">{title}</h1>
          <p className="text-white/75">{subtitle}</p>
        </div>
      </section>
      <div className="space-y-8 p-6 sm:p-10">{children}</div>
    </div>
  );
}
