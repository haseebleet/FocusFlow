import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Coffee,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { focusflowService } from "../../services/focusflowService";
import type { ReminderTone } from "../../types/focusflow";

const tonePreviews: Record<
  ReminderTone,
  { label: string; badge: string; title: string; message: string; primaryCta: string; secondaryCta: string }
> = {
  gentle: {
    label: "Gentle & Calm",
    badge: "Low-pressure nudge",
    title: "Time for a quick breather?",
    message:
      "You've switched tabs 3 times in the last few minutes after 32 minutes of steady work. A calm 5-minute eye rest will help you come back refreshed.",
    primaryCta: "Take 5-min Rest",
    secondaryCta: "Snooze 10m (In Flow)",
  },
  coach: {
    label: "Coach / Action-Oriented",
    badge: "Structured reset",
    title: "Reset your focus — 5-minute recovery block",
    message:
      "Attention drift detected after 32m of focus. Step away from the screen, stretch, and hydrate so you finish Chapter 3 strong.",
    primaryCta: "Start 5m Recovery",
    secondaryCta: "Extend 10m",
  },
  minimal: {
    label: "Minimal / Silent",
    badge: "Subtle indicator only",
    title: "Break suggested · 32m elapsed",
    message: "Quiet status badge only — no sound or popup interruption.",
    primaryCta: "Break (5m)",
    secondaryCta: "Continue",
  },
};

export function HomePage() {
  const [selectedTone, setSelectedTone] = useState<ReminderTone>("gentle");
  const [demoLoading, setDemoLoading] = useState(false);
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();

  const handleTryDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await focusflowService.demoLogin();
      loginWithTokens(res);
      navigate("/dashboard");
    } catch {
      navigate("/login");
    } finally {
      setDemoLoading(false);
    }
  };

  const preview = tonePreviews[selectedTone];

  return (
    <div>
      {/* Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-5">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Attention-Aware Study Planning · Zero Guilt Gamification
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              Study in deep flow. Take breaks right when your focus actually drifts.
            </h1>
            <p className="mt-5 text-lg text-slate-600 leading-relaxed">
              Standard 25/5 timers interrupt you when you are in the zone — and pushy gamified apps add stress. FocusFlow
              adapts break reminders to your real attention signals, protects streaks with flexible rest days, and offers
              a clean Minimalist Mode whenever you want zero clutter.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer disabled:opacity-60"
              >
                {demoLoading ? "Opening Demo Workspace..." : "Try Interactive Demo"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-50 transition-colors"
              >
                Create Free Account
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal-600" /> Webcam OFF by default
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-600" /> Flexible Rest Days (No streak guilt)
              </span>
              <span className="flex items-center gap-1.5">
                <Sliders className="h-4 w-4 text-teal-600" /> Customizable tone & frequency
              </span>
            </div>
          </div>

          {/* Interactive Break Tone Preview Card */}
          <div id="adaptive-breaks" className="bg-slate-50 rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Interactive Reminder Tone Preview
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 font-medium">
                Live Preview
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-5" role="tablist" aria-label="Reminder tone selector">
              {(["gentle", "coach", "minimal"] as ReminderTone[]).map((tone) => (
                <button
                  key={tone}
                  role="tab"
                  aria-selected={selectedTone === tone}
                  onClick={() => setSelectedTone(tone)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedTone === tone
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tonePreviews[tone].label.split(" ")[0]}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
                  <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                  {preview.badge}
                </span>
                <span className="font-mono-timer text-xs text-slate-400">32:14 focused</span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">{preview.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{preview.message}</p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold">
                  {preview.primaryCta}
                </span>
                <span className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold">
                  {preview.secondaryCta}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Designed around how students actually study
          </h2>
          <p className="mt-2 text-slate-600">
            Every feature in FocusFlow addresses real student frustrations — from forgetting breaks until burnout to
            feeling overwhelmed by large thesis or exam tasks.
          </p>
        </div>

        <div className="mt-10 grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Brain className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-900">Attention-Aware Break Engine</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Detects tab switching, idle drift, and optional typing cadence (timing only — never keystroke content) so
              breaks arrive when focus dips, never mid-flow.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="h-10 w-10 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
              <Clock className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-900">Flexible Planning & Sub-Tasks</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Break intimidating exams and thesis chapters into small sub-tasks, plan your morning, and flexibly add
              tasks during the day without rigid schedules.
            </p>
          </div>

          <div id="ethical-gamification" className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-900">Calm, Cooperative Gamification</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Earn XP, milestone badges, and daily streaks protected by 2 flexible rest days per week — plus cooperative
              group study challenges instead of stressful leaderboards.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
