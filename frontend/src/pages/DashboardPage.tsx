import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Shield,
  Sparkles,
  Target,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { focusflowService } from "../services/focusflowService";
import type { AnalyticsSummary, GamificationProfile, StudyTask } from "../types/focusflow";

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [gamification, setGamification] = useState<GamificationProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const isMinimalist = Boolean(user?.preferences.minimalist_mode);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [t, a, g] = await Promise.all([
          focusflowService.listTasks({ today_only: true }),
          focusflowService.getAnalytics(),
          focusflowService.getGamification(),
        ]);
        if (mounted) {
          setTasks(t);
          setAnalytics(a);
          setGamification(g);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading your study dashboard...</div>;
  }

  const todayMins = analytics?.today_focus_minutes ?? 0;
  const dailyGoal = analytics?.daily_goal_minutes ?? 120;
  const goalPct = Math.min(100, Math.round((todayMins / dailyGoal) * 100));
  const pendingToday = tasks.filter((t) => t.status !== "done");

  return (
    <div className="space-y-6">
      {/* Header + Quick Focus CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.full_name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isMinimalist
              ? "Minimalist Mode is active — showing only your essential tasks and focus progress."
              : "Here is your calm study overview for today."}
          </p>
        </div>
        <button
          onClick={() => navigate("/focus")}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          Start Focus Session
        </button>
      </div>

      {/* Personal Motivation Goal Banner (Survey Q15) */}
      {user?.preferences.personal_motivation_goal && (
        <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 flex items-start gap-3">
          <Target className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Your Upcoming Goal</p>
            <p className="text-sm text-slate-800 mt-0.5">{user.preferences.personal_motivation_goal}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className={`grid gap-4 ${isMinimalist ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Today's Focus</span>
            <Clock className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {todayMins} <span className="text-sm font-normal text-slate-500">/ {dailyGoal} min</span>
          </p>
          <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${goalPct}%` }} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Planned for Today</span>
            <CalendarCheck className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{pendingToday.length} tasks</p>
          <p className="mt-2 text-xs text-slate-500">
            Avg. attention score: <span className="font-semibold text-teal-700">{analytics?.avg_attention_score ?? 100}%</span>
          </p>
        </div>

        {!isMinimalist && (
          <>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Calm Daily Streak</span>
                <Flame className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {gamification?.current_streak ?? 0} days
              </p>
              <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-teal-600" />
                {gamification?.rest_days_remaining ?? 2} flexible rest days left
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Level & XP</span>
                <Sparkles className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                Level {gamification?.level ?? 1}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {gamification?.total_xp ?? 0} XP total · {gamification?.xp_in_current_level ?? 0}/{gamification?.xp_for_next_level ?? 250} to next
              </p>
            </div>
          </>
        )}
      </div>

      {/* Main Grid: Today's Tasks + Weekly Focus Chart */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Today's Study Plan</h2>
            <Link to="/planner" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
              Open Planner <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingToday.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
              <CheckCircle2 className="h-8 w-8 text-teal-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-800">All tasks scheduled for today are complete!</p>
              <Link to="/planner" className="mt-2 inline-block text-xs font-semibold text-indigo-600 hover:underline">
                Add another flexible task to today's plan
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {pendingToday.map((task) => {
                const doneSubs = task.subtasks.filter((s) => s.done).length;
                return (
                  <li
                    key={task.id}
                    className="p-3.5 rounded-lg border border-slate-200 hover:border-indigo-200 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {task.course_name && (
                          <span
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                            style={{ backgroundColor: task.course_color || "#4F46E5" }}
                          >
                            {task.course_name}
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                            task.priority === "high"
                              ? "bg-rose-50 text-rose-700"
                              : task.priority === "medium"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {task.completed_blocks}/{task.estimated_blocks} focus blocks
                        {task.subtasks.length > 0 && ` · ${doneSubs}/${task.subtasks.length} sub-tasks done`}
                        {task.due_date && ` · Due ${task.due_date}`}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/focus?taskId=${task.id}`)}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" /> Focus
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 7-Day Focus Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">7-Day Focus Minutes</h2>
            <Link to="/analytics" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Details
            </Link>
          </div>
          <div className="h-52 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.daily_breakdown ?? []}>
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }}
                  formatter={(value: number) => [`${value} min`, "Focus"]}
                />
                <Bar dataKey="focus_minutes" fill="#4F46E5" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Total this week: <span className="font-semibold text-slate-800">{analytics?.week_focus_minutes ?? 0} mins</span>{" "}
            across {analytics?.total_sessions ?? 0} sessions.
          </p>
        </div>
      </div>
    </div>
  );
}
