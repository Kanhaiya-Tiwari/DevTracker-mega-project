import { useState } from "react";
import { ArrowRight, BarChart3, BookOpen, Flame, ShieldCheck, Sparkles, Target } from "lucide-react";
import Input from "../components/Input";
import Button from "../components/Button";

export default function LoginPage({ onSubmit, onSwitch, loading, error }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const features = [
    { Icon: Target, label: "Goals", color: "text-emerald-300", bg: "bg-emerald-400/15" },
    { Icon: BarChart3, label: "Analytics", color: "text-cyan-300", bg: "bg-cyan-400/15" },
    { Icon: Flame, label: "Streaks", color: "text-amber-300", bg: "bg-amber-400/15" },
  ];

  return (
    <main className="auth-screen relative min-h-screen overflow-hidden text-primary">
      <div className="auth-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-emerald-400/20 blur-[110px] auth-orb-one" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-lime-300/15 blur-[120px] auth-orb-two" />
      <div className="pointer-events-none absolute left-[55%] top-[-12rem] h-80 w-80 rounded-full bg-fuchsia-500/10 blur-[100px]" />

      <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="hidden lg:block">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-4 py-2 text-sm font-bold text-emerald-200 backdrop-blur-xl">
            <Sparkles className="h-4 w-4" /> Build better habits every day
          </div>
          <h1 className="text-5xl font-black leading-[1.05] text-white xl:text-6xl">
            Turn focus into
            <span className="block bg-gradient-to-r from-emerald-300 via-lime-300 to-cyan-300 bg-clip-text text-transparent"> measurable progress.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
            Plan skills, log focused sessions, track streaks and build the professional momentum your future needs.
          </p>

          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {features.map(({ Icon, label, color, bg }) => (
              <div key={label} className="auth-feature rounded-2xl border border-white/10 bg-slate-950/55 p-4 backdrop-blur-xl">
                <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}>
                  <Icon className={`h-6 w-6 ${color}`} />
                </div>
                <p className="font-bold text-white">{label}</p>
                <p className="mt-1 text-xs text-slate-400">Stay consistent</p>
              </div>
            ))}
          </div>

          <div className="mt-8 max-w-xl overflow-hidden rounded-2xl border border-emerald-300/20 bg-slate-950/70 shadow-[0_0_45px_rgba(52,211,153,0.12)]">
            <div className="h-36 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=85')" }} />
            <div className="flex items-start gap-3 p-4">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <p className="text-sm font-medium text-slate-200">“Success is the sum of small efforts, repeated day in and day out.”</p>
            </div>
          </div>
        </section>

        <section className="glass-card auth-login-card mx-auto w-full max-w-md rounded-3xl p-7 shadow-[0_30px_90px_rgba(0,0,0,0.55)] sm:p-9">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-lime-400 to-cyan-400 text-slate-950 shadow-[0_0_35px_rgba(52,211,153,0.38)]">
            <Target className="h-9 w-9" strokeWidth={2.5} />
          </div>
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-300">DevTrackr</p>
            <h2 className="mt-2 text-3xl font-black text-white">Welcome back</h2>
            <p className="mt-2 text-sm text-slate-300">Continue your streak and keep moving forward.</p>
          </div>

          <form className="mt-7 space-y-4" onSubmit={(e) => { e.preventDefault(); onSubmit({ email, password }); }}>
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button className="w-full !py-3 !text-base" disabled={loading}>
              <span className="flex items-center justify-center gap-2">
                {loading ? "Logging in..." : "Login"} <ArrowRight className="h-5 w-5" />
              </span>
            </Button>
          </form>

          {error ? <p className="mt-3 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p> : null}

          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            Secure access to your workspace
          </div>
          <button type="button" onClick={onSwitch} className="mt-5 w-full rounded-xl border border-emerald-300/20 bg-emerald-400/5 px-4 py-3 text-sm font-bold text-emerald-200 hover:bg-emerald-400/10">
            New here? Create account
          </button>
        </section>
      </div>
    </main>
  );
}
