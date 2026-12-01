import { useEffect, useState } from "react";
import { Activity, BarChart3, Clock, Coffee } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { focusflowService } from "../services/focusflowService";
import type { AnalyticsSummary } from "../types/focusflow";

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void focusflowService
      .getAnalytics()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading focus analytics...</div>;
  }

  const signalBreakdown = [
    { name: "Tab Switches", count: data?.total_tab_switches ?? 0 },
    { name: "Idle Drifts", count: data?.total_idle_events ?? 0 },
    { name: "Typing Cadence", count: data?.total_typing_drift_events ?? 0 },
    { name: "Breaks Accepted", count: data?.total_breaks_taken ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Focus Analytics & Attention Insights</h1>
        <p className="text-sm text-slate-600 mt-1">
          Visual weekly summaries to help you discover your natural focus windows and healthy break habits.
        </p>
      </div>

      {/* KPI Summary */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Weekly Focus Time</span>
            <Clock className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data?.week_focus_minutes ?? 0} min</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Average Attention Score</span>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-teal-700">{data?.avg_attention_score ?? 100}%</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Completed Sessions</span>
            <BarChart3 className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data?.total_sessions ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Mindful Breaks Taken</span>
            <Coffee className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data?.total_breaks_taken ?? 0}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Weekly Focus vs. Break Minutes</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.daily_breakdown ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="focus_minutes" name="Focus (min)" fill="#4F46E5" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="break_minutes" name="Break (min)" fill="#0D9488" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Attention Signals & Break Response</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={signalBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis dataKey="name" type="category" width={115} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }} />
                <Bar dataKey="count" name="Events" fill="#6366F1" radius={[0, 6, 6, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Sessions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Recent Focus Sessions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Task / Mode</th>
                <th className="px-6 py-3">Focus</th>
                <th className="px-6 py-3">Break</th>
                <th className="px-6 py-3">Signals</th>
                <th className="px-6 py-3">Attention</th>
                <th className="px-6 py-3">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.recent_sessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">{s.task_title || "Free Focus Session"}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {s.mode} mode {s.notes ? `· ${s.notes}` : ""}
                    </p>
                  </td>
                  <td className="px-6 py-3.5 font-medium text-slate-800">{s.actual_minutes} min</td>
                  <td className="px-6 py-3.5 text-slate-600">{s.break_minutes} min</td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">
                    {s.tab_switches} tabs · {s.idle_events} idle
                  </td>
                  <td className="px-6 py-3.5">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700">
                      {s.attention_score}%
                    </span>
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-indigo-700">+{s.xp_earned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
