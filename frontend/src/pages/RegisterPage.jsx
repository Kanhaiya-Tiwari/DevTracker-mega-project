import { useState } from "react";
import { ArrowRight, Sparkles, Target } from "lucide-react";
import Input from "../components/Input";
import Button from "../components/Button";

export default function RegisterPage({ onSubmit, onSwitch, loading, error }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <main className="auth-screen relative min-h-screen grid place-items-center px-4 py-10 overflow-hidden text-primary">
      <div className="auth-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-emerald-400/20 blur-[110px] auth-orb-one" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-lime-300/15 blur-[120px] auth-orb-two" />
      <div className="glass-card auth-login-card relative w-full max-w-md rounded-3xl p-7 shadow-2xl sm:p-9">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-lime-400 to-cyan-400 text-slate-950 shadow-[0_0_35px_rgba(52,211,153,0.38)]">
          <Target className="h-9 w-9" strokeWidth={2.5} />
        </div>
        <div className="text-center">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-emerald-300"><Sparkles className="h-4 w-4" /> DevTrackr</p>
          <h1 className="mt-2 text-3xl font-black text-white">Create account</h1>
          <p className="mt-2 text-sm text-slate-300">Create your daily execution system.</p>
        </div>

        <form className="mt-7 space-y-4" onSubmit={(e) => { e.preventDefault(); onSubmit({ name, email, password }); }}>
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <Button className="w-full !py-3" disabled={loading}>
            <span className="flex items-center justify-center gap-2">{loading ? "Creating..." : "Create Account"} <ArrowRight className="h-5 w-5" /></span>
          </Button>
        </form>

        {error ? <p className="mt-3 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p> : null}

        <button type="button" onClick={onSwitch} className="mt-5 w-full rounded-xl border border-emerald-300/20 bg-emerald-400/5 px-4 py-3 text-sm font-bold text-emerald-200 hover:bg-emerald-400/10">
          Already have account? Login
        </button>
      </div>
    </main>
  );
}
