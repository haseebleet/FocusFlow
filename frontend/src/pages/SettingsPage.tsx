import { useState, type FormEvent } from "react";
import { CheckCircle2, ShieldCheck, Sliders } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { extractApiError } from "../services/api";
import type { ReminderSensitivity, ReminderTone } from "../types/focusflow";

export function SettingsPage() {
  const { user, updatePreferences } = useAuth();
  const prefs = user?.preferences;

  const [defaultFocus, setDefaultFocus] = useState(prefs?.default_focus_minutes ?? 35);
  const [defaultBreak, setDefaultBreak] = useState(prefs?.default_break_minutes ?? 5);
  const [tone, setTone] = useState<ReminderTone>(prefs?.reminder_tone ?? "gentle");
  const [sensitivity, setSensitivity] = useState<ReminderSensitivity>(prefs?.reminder_sensitivity ?? "balanced");
  const [detectTab, setDetectTab] = useState(prefs?.detect_tab_switch ?? true);
  const [detectIdle, setDetectIdle] = useState(prefs?.detect_idle ?? true);
  const [detectTyping, setDetectTyping] = useState(prefs?.detect_typing_rhythm ?? false);
  const [detectWebcam, setDetectWebcam] = useState(prefs?.detect_webcam_opt_in ?? false);
  const [manualOnly, setManualOnly] = useState(prefs?.manual_timer_only ?? false);
  const [minimalist, setMinimalist] = useState(prefs?.minimalist_mode ?? false);
  const [dailyGoal, setDailyGoal] = useState(prefs?.daily_goal_minutes ?? 120);
  const [restDays, setRestDays] = useState(prefs?.rest_days_per_week ?? 2);
  const [motivationGoal, setMotivationGoal] = useState(prefs?.personal_motivation_goal ?? "");

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setError("");
    try {
      await updatePreferences({
        default_focus_minutes: defaultFocus,
        default_break_minutes: defaultBreak,
        reminder_tone: tone,
        reminder_sensitivity: sensitivity,
        detect_tab_switch: detectTab,
        detect_idle: detectIdle,
        detect_typing_rhythm: detectTyping,
        detect_webcam_opt_in: detectWebcam,
        manual_timer_only: manualOnly,
        minimalist_mode: minimalist,
        daily_goal_minutes: dailyGoal,
        rest_days_per_week: restDays,
        personal_motivation_goal: motivationGoal,
      });
      setSavedMsg("Your preferences and privacy settings have been saved.");
    } catch (err) {
      setError(extractApiError(err, "Could not save preferences."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings & Privacy Controls</h1>
        <p className="text-sm text-slate-600 mt-1">
          Full user control over break reminder tone, attention signals, minimalist mode, and study goals.
        </p>
      </div>

      {savedMsg && (
        <div role="status" className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-sm text-teal-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-teal-600" /> {savedMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Break Reminder Tone & Frequency */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-indigo-600" />
          <h2 className="font-semibold text-slate-900">Adaptive Break Reminders</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Reminder Tone & Style
            </label>
            <select
              id="tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as ReminderTone)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="gentle">Gentle & Calm</option>
              <option value="coach">Coach / Action-Oriented</option>
              <option value="minimal">Minimal / Silent Indicator</option>
            </select>
          </div>

          <div>
            <label htmlFor="sensitivity" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Reminder Frequency / Sensitivity
            </label>
            <select
              id="sensitivity"
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.value as ReminderSensitivity)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="relaxed">Relaxed (Fewer prompts, longer flow)</option>
              <option value="balanced">Balanced (Recommended)</option>
              <option value="proactive">Proactive (Earlier drift alerts)</option>
            </select>
          </div>

          <div>
            <label htmlFor="focus-mins" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Focus Duration (minutes)
            </label>
            <input
              id="focus-mins"
              type="number"
              min={5}
              max={120}
              value={defaultFocus}
              onChange={(e) => setDefaultFocus(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="break-mins" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Default Break Duration (minutes)
            </label>
            <input
              id="break-mins"
              type="number"
              min={1}
              max={30}
              value={defaultBreak}
              onChange={(e) => setDefaultBreak(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Privacy-First Attention Signals */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-teal-600" />
          <h2 className="font-semibold text-slate-900">Privacy & Attention Signals</h2>
        </div>
        <p className="text-xs text-slate-600">
          Choose which local browser signals FocusFlow may observe. Zero keystroke content or camera frames ever leave your device.
        </p>

        <div className="space-y-3">
          {[
            {
              label: "Manual Timer Only (Disable all smart attention detection)",
              checked: manualOnly,
              onChange: setManualOnly,
            },
            {
              label: "Frequent tab / app switching detection (Page Visibility API)",
              checked: detectTab,
              onChange: setDetectTab,
              disabled: manualOnly,
            },
            {
              label: "Idle time detection (no mouse or keyboard activity)",
              checked: detectIdle,
              onChange: setDetectIdle,
              disabled: manualOnly,
            },
            {
              label: "Typing rhythm monitoring (inter-keystroke timing ONLY — never what you type)",
              checked: detectTyping,
              onChange: setDetectTyping,
              disabled: manualOnly,
            },
            {
              label: "Optional webcam fatigue check (OFF by default; requires explicit camera permission)",
              checked: detectWebcam,
              onChange: setDetectWebcam,
              disabled: manualOnly,
            },
          ].map((item) => (
            <label
              key={item.label}
              className={`flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer ${
                item.disabled ? "opacity-50" : "hover:bg-slate-50"
              }`}
            >
              <span className="text-sm text-slate-800">{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                disabled={item.disabled}
                onChange={(e) => item.onChange(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Minimalist Mode & Personal Motivation Goal */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-slate-900">Interface & Study Goals</h2>

        <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
          <div>
            <p className="text-sm font-medium text-slate-800">Minimalist / Calm Mode</p>
            <p className="text-xs text-slate-500">Hides XP and streak cards on the dashboard for a distraction-free planner.</p>
          </div>
          <input
            type="checkbox"
            checked={minimalist}
            onChange={(e) => setMinimalist(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="daily-goal" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Daily Focus Goal (minutes)
            </label>
            <input
              id="daily-goal"
              type="number"
              min={15}
              max={600}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rest-days" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Flexible Rest Days per Week (0–3)
            </label>
            <input
              id="rest-days"
              type="number"
              min={0}
              max={3}
              value={restDays}
              onChange={(e) => setRestDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="motivation" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Personal Upcoming Goal (shown gently on your Dashboard)
          </label>
          <textarea
            id="motivation"
            rows={2}
            maxLength={300}
            value={motivationGoal}
            onChange={(e) => setMotivationGoal(e.target.value)}
            placeholder="Write what you are working toward this week..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </section>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm cursor-pointer disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
}
