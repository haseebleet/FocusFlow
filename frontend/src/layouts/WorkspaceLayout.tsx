import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/planner", label: "Study Planner", icon: BookOpen },
  { to: "/focus", label: "Focus Session", icon: Timer },
  { to: "/rewards", label: "Rewards & Squads", icon: Trophy },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings & Privacy", icon: Settings },
];

export function WorkspaceLayout() {
  const { user, logout, updatePreferences } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isMinimalist = Boolean(user?.preferences.minimalist_mode);

  const handleToggleMinimalist = async () => {
    await updatePreferences({ minimalist_mode: !isMinimalist });
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Workspace Navigation"
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
          <NavLink to="/dashboard" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <span className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base tracking-tight">FocusFlow</span>
          </NavLink>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          {/* Quick Minimalist Mode Toggle (from Survey Q12/Q13: 50% prefer clean minimalist planner) */}
          <button
            onClick={handleToggleMinimalist}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            title="Hide gamification clutter for calm, distraction-free study"
          >
            <span className="flex items-center gap-2">
              {isMinimalist ? <EyeOff className="h-3.5 w-3.5 text-teal-600" /> : <Eye className="h-3.5 w-3.5 text-indigo-600" />}
              Minimalist Mode
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                isMinimalist ? "bg-teal-100 text-teal-800" : "bg-slate-200 text-slate-600"
              }`}
            >
              {isMinimalist ? "ON" : "OFF"}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.full_name}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between lg:justify-end gap-4 sticky top-0 z-20">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
              Tone:{" "}
              <span className="capitalize text-indigo-700 font-semibold">
                {user?.preferences.reminder_tone || "gentle"}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 font-medium">
              <span className="h-2 w-2 rounded-full bg-teal-500" />
              {user?.preferences.manual_timer_only ? "Manual Timer" : "Attention-Aware Active"}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
