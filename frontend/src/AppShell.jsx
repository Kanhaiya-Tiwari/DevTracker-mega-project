import { useMemo, useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import DashboardPage from "./pages/DashboardPage";
import SkillDetailPage from "./pages/SkillDetailPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import AIChatPage from "./pages/AIChatPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import SettingsPage from "./pages/SettingsPage";
import BlogPage from "./pages/BlogPage";
import RewardSection from "./components/RewardSection";
import { useAuth } from "./hooks/useAuth";
import { useDevtrackrData } from "./hooks/useDevtrackrData";
import { NotificationProvider } from "./contexts/NotificationContext";
import { api } from "./services/api";

function AppContent() {
  const { token, user, loading: authLoading, login, register, logout } = useAuth();
  const [authView, setAuthView] = useState("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [view, setView] = useState("dashboard");
  const [theme] = useState("dark");
  const [addSkillBusy, setAddSkillBusy] = useState(false);
  const [insightBusy, setInsightBusy] = useState(false);
  const motivationQuotes = [
    "Small progress each day becomes remarkable results.",
    "Students: discipline today creates options tomorrow.",
    "Professionals: consistency beats intensity.",
    "One focused hour can change the direction of your career.",
    "Do not wait for motivation; let action create momentum.",
  ];
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQuoteIndex((current) => (current + 1) % motivationQuotes.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("theme-dark");
    document.documentElement.classList.remove("theme-light");
    localStorage.setItem("devtrackr_theme", "dark");
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    const feature = {
      skill: "skills",
      chat: "ai_coach",
      blog: "community",
    }[view] || view;
    api.trackFeatureView(token, feature).catch((error) => {
      console.warn("Could not record feature activity", error);
    });
  }, [token, user, view]);

  const {
    loading,
    error,
    skills,
    logsBySkill,
    selectedSkill,
    selectedLogs,
    selectedSkillId,
    setSelectedSkillId,
    allLogs,
    summary,
    insight,
    addSkill,
    addLog,
    refreshInsight,
  } = useDevtrackrData(token);

  async function onLogin(form) {
    setAuthBusy(true);
    setAuthError("");
    try {
      await login(form.email, form.password);
    } catch (e) {
      setAuthError(e.message || "Login failed");
    } finally {
      setAuthBusy(false);
    }
  }

  async function onRegister(form) {
    setAuthBusy(true);
    setAuthError("");
    try {
      await register(form);
    } catch (e) {
      setAuthError(e.message || "Registration failed");
    } finally {
      setAuthBusy(false);
    }
  }

  async function onAddSkill(payload) {
    setAddSkillBusy(true);
    try {
      await addSkill(payload);
    } finally {
      setAddSkillBusy(false);
    }
  }

  async function onQuickLog(skillId, amount = 1, quality = "medium", notes = "") {
    return await addLog({
      skill_id: skillId,
      hours: Number(amount),
      quality,
      notes,
    });
  }

  async function onRefreshInsight() {
    setInsightBusy(true);
    try {
      await refreshInsight();
    } finally {
      setInsightBusy(false);
    }
  }

  const content = useMemo(() => {
    if (view === "dashboard") {
      return (
        <DashboardPage
          skills={skills}
          logsBySkill={logsBySkill}
          selectedSkillId={selectedSkillId}
          setSelectedSkillId={setSelectedSkillId}
          summary={summary}
          insight={insight}
          onRefreshInsight={onRefreshInsight}
          onAddSkill={onAddSkill}
          addSkillLoading={addSkillBusy}
          insightLoading={insightBusy}
          token={token}
          onOpenSkill={(skillId) => {
            setSelectedSkillId(skillId);
            setView("skill");
          }}
        />
      );
    }

    if (view === "skill") {
      return (
        <SkillDetailPage
          skill={selectedSkill}
          logs={selectedLogs}
          insight={insight}
          onLog={onQuickLog}
          onRefreshInsight={onRefreshInsight}
          insightLoading={insightBusy}
          token={token}
        />
      );
    }

    if (view === "analytics") {
      return <AnalyticsPage logs={allLogs} />;
    }

    if (view === "chat") {
      return <AIChatPage skill={selectedSkill} insight={insight} token={token} />;
    }

    if (view === "leaderboard") {
      return <LeaderboardPage token={token} />;
    }

    if (view === "settings") {
      return <SettingsPage token={token} user={user} onUserUpdate={() => {}} />;
    }

    if (view === "blog") {
      return <BlogPage token={token} user={user} />;
    }

    if (view === "rewards") {
      return <RewardSection user={user} summary={summary} token={token} />;
    }

    return <AIChatPage skill={selectedSkill} insight={insight} token={token} />;
  }, [
    view,
    skills,
    logsBySkill,
    selectedSkillId,
    setSelectedSkillId,
    summary,
    insight,
    addSkillBusy,
    insightBusy,
    selectedSkill,
    selectedLogs,
    allLogs,
    user,
    token,
  ]);

  if (authLoading) {
    return <div className="min-h-screen grid place-items-center text-slate-300">Loading...</div>;
  }

  if (!user) {
    if (authView === "login") {
      return (
        <LoginPage
          onSubmit={onLogin}
          onSwitch={() => setAuthView("register")}
          loading={authBusy}
          error={authError}
        />
      );
    }

    return (
      <RegisterPage
        onSubmit={onRegister}
        onSwitch={() => setAuthView("login")}
        loading={authBusy}
        error={authError}
      />
    );
  }

  return (
    <div className="neon-workspace relative min-h-screen bg-page text-primary">
      {theme === "dark" && (
        <>
          <div className="pointer-events-none orb-one absolute -top-24 left-[-5%] h-[34rem] w-[34rem] rounded-full bg-emerald-400/15 blur-[100px]" />
          <div className="pointer-events-none orb-two absolute top-[35%] right-[-8%] h-[30rem] w-[30rem] rounded-full bg-lime-300/12 blur-[110px]" />
          <div className="pointer-events-none orb-three absolute -bottom-44 left-[28%] h-[26rem] w-[26rem] rounded-full bg-green-500/14 blur-[90px]" />
        </>
      )}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-20 -translate-x-1/2 px-4 text-center">
        <p key={quoteIndex} className="quote-enter rounded-full border border-emerald-300/25 bg-slate-950/75 px-5 py-2 text-sm font-semibold text-emerald-100 shadow-[0_0_35px_rgba(52,211,153,0.18)] backdrop-blur-xl">
          “{motivationQuotes[quoteIndex]}”
        </p>
      </div>
      <Navbar user={user} view={view} setView={setView} onLogout={logout} />
      <div className="relative mx-auto flex max-w-7xl gap-4 px-4 py-4">
        <Sidebar view={view} setView={setView} user={user} />
        <main className="min-w-0 flex-1 space-y-4">
          {loading ? <div className="rounded-xl border border-slate-200/20 bg-surface-strong p-4 text-primary">Loading workspace...</div> : null}
          {error ? <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-rose-800">{error}</div> : null}
          {content}
        </main>
      </div>
    </div>
  );
}

export default function AppShell() {
  return (
    <NotificationProvider>
      <AppContent />
    </NotificationProvider>
  );
}
