import { LayoutDashboard, Target, BarChart3, Bot, NotebookPen, Trophy, Gift, Settings } from "lucide-react";

export default function Sidebar({ view, setView, user }) {
  const navGroups = [
    {
      label: "Main",
      items: [
        { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard, color: "text-sky-300", desc: "Overview & stats" },
        { id: "skill", label: "Skills", Icon: Target, color: "text-violet-300", desc: "Track your learning" },
        { id: "analytics", label: "Analytics", Icon: BarChart3, color: "text-emerald-300", desc: "Deep insights" },
      ],
    },
    {
      label: "AI & Community",
      items: [
        { id: "chat", label: "AI Coach", Icon: Bot, color: "text-fuchsia-300", desc: "Lovable AI" },
        { id: "blog", label: "Community", Icon: NotebookPen, color: "text-amber-300", desc: "Share insights" },
        { id: "leaderboard", label: "Leaderboard", Icon: Trophy, color: "text-yellow-300", desc: "Top performers" },
      ],
    },
    {
      label: "Growth",
      items: [
        { id: "rewards", label: "Rewards", Icon: Gift, color: "text-pink-300", desc: "XP & achievements" },
      ],
    },
    {
      label: "Account",
      items: [
        { id: "settings", label: "Settings", Icon: Settings, color: "text-cyan-300", desc: "Profile & prefs" },
      ],
    },
  ];

  return (
    <aside className="hidden md:block md:w-72 shrink-0">
      <div className="glass-card sidebar-glow sticky top-4 rounded-2xl p-4 shadow-xl shadow-black/30 space-y-5">
        {/* User mini-card */}
        {user && (
          <div className="px-3 py-3 rounded-xl bg-gradient-to-br from-sky-500/10 to-blue-600/5 border border-sky-500/15">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 via-fuchsia-500 to-violet-700 flex items-center justify-center text-lg font-black text-white shrink-0 shadow-lg shadow-fuchsia-700/30">
                {(user.name || "U").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-white truncate">{user.name}</p>
                <p className="text-sm text-amber-300">Level {user.level || 1} • {user.xp || 0} XP</p>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <div className="rounded-lg bg-white/5 px-2 py-1.5 text-center">
                <p className="text-base text-amber-300 font-bold">🔥 {user.streak || 0}</p>
                <p className="text-sm text-slate-400">streak</p>
              </div>
              <div className="rounded-lg bg-white/5 px-2 py-1.5 text-center">
                <p className="text-base text-emerald-300 font-bold">⚡ {user.xp || 0}</p>
                <p className="text-sm text-slate-400">XP</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-sm font-bold uppercase tracking-wider text-slate-400">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`sidebar-nav flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-base transition duration-200 group ${
                    view === item.id
                      ? "bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 text-white shadow-lg shadow-fuchsia-900/40"
                      : "text-slate-200 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <item.Icon className={`h-7 w-7 shrink-0 ${view === item.id ? "text-white" : item.color}`} strokeWidth={2.2} />
                  <div className="text-left min-w-0">
                    <p className="font-bold text-[15px] leading-tight">{item.label}</p>
                    <p className={`mt-0.5 text-sm truncate ${view === item.id ? "text-fuchsia-100" : "text-slate-400"}`}>{item.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
