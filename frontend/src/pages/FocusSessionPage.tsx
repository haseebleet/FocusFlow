import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Activity,
  Camera,
  CameraOff,
  CheckCircle2,
  Coffee,
  Eye,
  Keyboard,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { focusflowService } from "../services/focusflowService";
import type { FocusMode, FocusSessionRecord, StudyTask } from "../types/focusflow";

type TimerState = "IDLE" | "FOCUSING" | "PAUSED" | "BREAK_SUGGESTED" | "ON_BREAK" | "COMPLETED";

const BREAK_ACTIVITIES = [
  "20-20-20 Eye Rest: Look at something 20 feet away for 20 seconds.",
  "Stand up, roll your shoulders, and take 3 slow deep breaths.",
  "Drink a glass of water — keep your phone face-down to avoid 30-min scrolling.",
];

export function FocusSessionPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const prefs = user?.preferences;

  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(searchParams.get("taskId") || "");
  const [mode, setMode] = useState<FocusMode>(prefs?.manual_timer_only ? "manual" : "adaptive");
  const [plannedMinutes, setPlannedMinutes] = useState<number>(prefs?.default_focus_minutes ?? 35);
  const [breakMinutesPlanned] = useState<number>(prefs?.default_break_minutes ?? 5);

  // STN State Machine
  const [timerState, setTimerState] = useState<TimerState>("IDLE");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [breakRemainingSeconds, setBreakRemainingSeconds] = useState(breakMinutesPlanned * 60);
  const [totalBreakSeconds, setTotalBreakSeconds] = useState(0);

  // Privacy-safe attention telemetry
  const [tabSwitches, setTabSwitches] = useState(0);
  const [idleEvents, setIdleEvents] = useState(0);
  const [typingDriftEvents, setTypingDriftEvents] = useState(0);
  const [breakPromptsShown, setBreakPromptsShown] = useState(0);
  const [breakPromptsAccepted, setBreakPromptsAccepted] = useState(0);
  const [breakPromptsSnoozed, setBreakPromptsSnoozed] = useState(0);
  const [triggerReason, setTriggerReason] = useState("");
  const [snoozeUntilSecond, setSnoozeUntilSecond] = useState(0);

  // Optional scratchpad (for typing rhythm timing ONLY — content is never analyzed)
  const [notes, setNotes] = useState("");
  const lastKeyTimeRef = useRef<number>(0);
  const longPausesRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(Date.now());

  // Optional webcam fatigue check (strictly OFF by default)
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [saving, setSaving] = useState(false);
  const [completedRecord, setCompletedRecord] = useState<FocusSessionRecord | null>(null);

  useEffect(() => {
    void focusflowService.listTasks().then((list) => setTasks(list.filter((t) => t.status !== "done")));
  }, []);

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamActive(false);
  }, []);

  useEffect(() => {
    return () => stopWebcam();
  }, [stopWebcam]);

  const toggleWebcam = async () => {
    setWebcamError("");
    if (webcamActive) {
      stopWebcam();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setWebcamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setWebcamError("Camera permission declined or unavailable. FocusFlow continues smoothly without camera.");
      setWebcamActive(false);
    }
  };

  const triggerBreakSuggestion = useCallback(
    (reason: string) => {
      if (timerState !== "FOCUSING") return;
      if (elapsedSeconds < snoozeUntilSecond) return;
      setTriggerReason(reason);
      setBreakPromptsShown((c) => c + 1);
      setTimerState("BREAK_SUGGESTED");
    },
    [timerState, elapsedSeconds, snoozeUntilSecond]
  );

  // Main Timer Tick
  useEffect(() => {
    if (timerState !== "FOCUSING" && timerState !== "ON_BREAK") return;

    const interval = window.setInterval(() => {
      if (timerState === "FOCUSING") {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          // Auto-suggest break when planned adaptive/manual duration completes
          if (mode !== "flow" && next >= plannedMinutes * 60) {
            setTriggerReason(`You completed your ${plannedMinutes}-minute focus block.`);
            setBreakPromptsShown((c) => c + 1);
            setTimerState("BREAK_SUGGESTED");
          }
          return next;
        });

        // Idle time detector (if enabled and not manual mode)
        if (mode !== "manual" && prefs?.detect_idle) {
          const idleThresholdMs =
            prefs.reminder_sensitivity === "proactive"
              ? 60_000
              : prefs.reminder_sensitivity === "relaxed"
              ? 180_000
              : 120_000;
          if (Date.now() - lastActivityRef.current > idleThresholdMs) {
            lastActivityRef.current = Date.now();
            setIdleEvents((c) => c + 1);
            triggerBreakSuggestion("Extended idle time detected — your attention may have drifted.");
          }
        }
      } else if (timerState === "ON_BREAK") {
        setTotalBreakSeconds((s) => s + 1);
        setBreakRemainingSeconds((prev) => {
          if (prev <= 1) {
            setTimerState("FOCUSING");
            return breakMinutesPlanned * 60;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerState, mode, plannedMinutes, breakMinutesPlanned, prefs, triggerBreakSuggestion]);

  // Tab Switching & Activity Listeners
  useEffect(() => {
    if (timerState !== "FOCUSING") return;

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };

    const handleVisibility = () => {
      if (document.hidden && mode !== "manual" && prefs?.detect_tab_switch) {
        setTabSwitches((prev) => {
          const next = prev + 1;
          const threshold =
            prefs.reminder_sensitivity === "proactive" ? 2 : prefs.reminder_sensitivity === "relaxed" ? 5 : 3;
          if (next >= threshold && next % threshold === 0) {
            triggerBreakSuggestion(`Detected ${next} tab switches — a short reset may help restore focus.`);
          }
          return next;
        });
      }
    };

    window.addEventListener("mousemove", markActive);
    window.addEventListener("keydown", markActive);
    window.addEventListener("pointerdown", markActive);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("mousemove", markActive);
      window.removeEventListener("keydown", markActive);
      window.removeEventListener("pointerdown", markActive);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [timerState, mode, prefs, triggerBreakSuggestion]);

  // Typing Rhythm Monitor (inter-keystroke timing ONLY — never inspects characters)
  const handleScratchpadKeyDown = () => {
    lastActivityRef.current = Date.now();
    if (timerState !== "FOCUSING" || mode === "manual" || !prefs?.detect_typing_rhythm) return;
    const now = Date.now();
    if (lastKeyTimeRef.current > 0) {
      const gap = now - lastKeyTimeRef.current;
      if (gap > 4500 && gap < 25000) {
        longPausesRef.current += 1;
        if (longPausesRef.current >= 4) {
          longPausesRef.current = 0;
          setTypingDriftEvents((c) => c + 1);
          triggerBreakSuggestion("Irregular typing cadence detected — you might be hitting mental fatigue.");
        }
      }
    }
    lastKeyTimeRef.current = now;
  };

  const handleStart = () => {
    setCompletedRecord(null);
    lastActivityRef.current = Date.now();
    setTimerState("FOCUSING");
  };

  const handleAcceptBreak = () => {
    setBreakPromptsAccepted((c) => c + 1);
    setBreakRemainingSeconds(breakMinutesPlanned * 60);
    setTimerState("ON_BREAK");
  };

  const handleSnoozeBreak = () => {
    setBreakPromptsSnoozed((c) => c + 1);
    setSnoozeUntilSecond(elapsedSeconds + 600); // 10 minutes flow protection
    setTimerState("FOCUSING");
  };

  const handleFinishSession = async () => {
    setSaving(true);
    stopWebcam();
    const actualMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const breakMins = Math.round(totalBreakSeconds / 60);
    try {
      const saved = await focusflowService.completeSession({
        task_id: selectedTaskId || null,
        mode,
        planned_minutes: plannedMinutes,
        actual_minutes: actualMinutes,
        break_minutes: breakMins,
        tab_switches: tabSwitches,
        idle_events: idleEvents,
        typing_drift_events: typingDriftEvents,
        break_prompts_shown: breakPromptsShown,
        break_prompts_accepted: breakPromptsAccepted,
        break_prompts_snoozed: breakPromptsSnoozed,
        notes,
      });
      setCompletedRecord(saved);
      setTimerState("COMPLETED");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    stopWebcam();
    setTimerState("IDLE");
    setElapsedSeconds(0);
    setTotalBreakSeconds(0);
    setTabSwitches(0);
    setIdleEvents(0);
    setTypingDriftEvents(0);
    setBreakPromptsShown(0);
    setBreakPromptsAccepted(0);
    setBreakPromptsSnoozed(0);
    setCompletedRecord(null);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const displaySeconds =
    timerState === "ON_BREAK"
      ? breakRemainingSeconds
      : mode === "flow"
      ? elapsedSeconds
      : Math.max(0, plannedMinutes * 60 - elapsedSeconds);

  const tone = prefs?.reminder_tone ?? "gentle";
  const toneHeadline =
    tone === "coach"
      ? "Time for a 5-minute recovery reset!"
      : tone === "minimal"
      ? "Break suggested"
      : "Ready for a calm breather?";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Attention-Aware Focus Session</h1>
          <p className="text-sm text-slate-600 mt-1">
            Adapts to your natural energy — never interrupts deep flow, and respects your privacy.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold self-start">
          State: <span className="text-indigo-700">{timerState.replace("_", " ")}</span>
        </span>
      </div>

      {/* Adaptive Break Reminder Banner (STN state: BREAK_SUGGESTED) */}
      {timerState === "BREAK_SUGGESTED" && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            tone === "minimal"
              ? "bg-white border-slate-300"
              : tone === "coach"
              ? "bg-indigo-50 border-indigo-200"
              : "bg-teal-50 border-teal-200"
          }`}
        >
          <div className="flex items-start gap-3">
            <Coffee className="h-6 w-6 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-semibold text-slate-900">{toneHeadline}</h2>
              <p className="text-sm text-slate-700 mt-0.5">{triggerReason}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleAcceptBreak}
              className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
            >
              Take {breakMinutesPlanned}m Break
            </button>
            <button
              onClick={handleSnoozeBreak}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Snooze 10m (I'm in Flow)
            </button>
          </div>
        </div>
      )}

      {/* Completed Session Summary */}
      {timerState === "COMPLETED" && completedRecord && (
        <div className="bg-white rounded-2xl border border-teal-200 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-teal-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Focus Session Saved!</h2>
              <p className="text-sm text-slate-600">
                Great consistency — your analytics, streak, and study challenge progress have been updated.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Focused Time</p>
              <p className="text-lg font-bold text-slate-900">{completedRecord.actual_minutes} min</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Attention Score</p>
              <p className="text-lg font-bold text-teal-700">{completedRecord.attention_score}%</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Breaks Accepted</p>
              <p className="text-lg font-bold text-slate-900">{completedRecord.break_prompts_accepted}</p>
            </div>
            <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-100">
              <p className="text-xs text-indigo-700">XP Earned</p>
              <p className="text-lg font-bold text-indigo-700">+{completedRecord.xp_earned} XP</p>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            Start Another Session
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Timer Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          {/* Task & Mode Selector */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-select" className="block text-xs font-semibold text-slate-600 mb-1.5">
                Study Task
              </label>
              <select
                id="task-select"
                value={selectedTaskId}
                disabled={timerState === "FOCUSING" || timerState === "ON_BREAK"}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white disabled:bg-slate-50"
              >
                <option value="">Free Focus Session (No specific task)</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Timer Mode</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "adaptive", label: "Adaptive" },
                    { id: "flow", label: "Flow (Up)" },
                    { id: "manual", label: "Manual" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={timerState === "FOCUSING" || timerState === "ON_BREAK"}
                    onClick={() => setMode(m.id)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                      mode === m.id
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Flexible Duration Presets (solves 50% fixed 25/5 complaint) */}
          {mode !== "flow" && timerState === "IDLE" && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[15, 25, 35, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setPlannedMinutes(mins)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    plannedMinutes === mins
                      ? "bg-indigo-100 text-indigo-800 border border-indigo-300"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          )}

          {/* Clock Display */}
          <div className="py-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              {timerState === "ON_BREAK"
                ? "Guided Break — Step Away & Recharge"
                : mode === "flow"
                ? "Deep Flow Count-Up (Uninterrupted)"
                : "Focus Countdown"}
            </p>
            <div
              className={`mt-2 text-6xl sm:text-7xl font-bold font-mono-timer tracking-tight ${
                timerState === "ON_BREAK" ? "text-teal-600" : "text-slate-900"
              }`}
            >
              {formatTime(displaySeconds)}
            </div>

            {timerState === "ON_BREAK" && (
              <div className="mt-4 max-w-md mx-auto p-3.5 rounded-xl bg-teal-50 border border-teal-100 text-xs text-teal-800">
                <p className="font-semibold mb-1">Anti-Doomscroll Break Tip:</p>
                <p>{BREAK_ACTIVITIES[breakPromptsAccepted % BREAK_ACTIVITIES.length]}</p>
              </div>
            )}
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {timerState === "IDLE" || timerState === "PAUSED" ? (
              <button
                onClick={handleStart}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-sm cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {timerState === "PAUSED" ? "Resume Focus" : "Start Focus Session"}
              </button>
            ) : timerState === "FOCUSING" ? (
              <>
                <button
                  onClick={() => setTimerState("PAUSED")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Pause className="h-4 w-4" /> Pause
                </button>
                <button
                  onClick={() =>
                    triggerBreakSuggestion("Attention drift simulated (tab switches / fatigue threshold reached).")
                  }
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-sm font-semibold hover:bg-teal-100 cursor-pointer"
                  title="Demonstrate the attention-aware break prompt immediately"
                >
                  <Zap className="h-4 w-4" /> Test Adaptive Break
                </button>
                <button
                  onClick={handleFinishSession}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                >
                  <Square className="h-4 w-4" /> {saving ? "Saving..." : "End & Save"}
                </button>
              </>
            ) : timerState === "ON_BREAK" ? (
              <button
                onClick={() => setTimerState("FOCUSING")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700 cursor-pointer"
              >
                <Play className="h-4 w-4" /> Return to Focus Early
              </button>
            ) : null}

            {(timerState === "PAUSED" || timerState === "FOCUSING") && (
              <button
                onClick={handleReset}
                className="p-3 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Reset timer"
                title="Reset timer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Focus Scratchpad (also feeds optional typing rhythm timing monitor) */}
          <div className="pt-2 border-t border-slate-100">
            <label htmlFor="focus-notes" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Session Notes / Scratchpad (saved with your session)
            </label>
            <textarea
              id="focus-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onKeyDown={handleScratchpadKeyDown}
              placeholder="Jot down quick ideas or blockers so you stay on task..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Right Column: Live Attention Signals & Privacy Transparency */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-600" />
                Live Attention Signals
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">
                On-Device Only
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="flex items-center gap-2 text-slate-700">
                  <Eye className="h-4 w-4 text-indigo-600" /> Tab / App Switches
                </span>
                <span className="font-semibold text-slate-900">
                  {prefs?.detect_tab_switch && mode !== "manual" ? tabSwitches : "OFF"}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="flex items-center gap-2 text-slate-700">
                  <MousePointerClick className="h-4 w-4 text-indigo-600" /> Idle Drift Events
                </span>
                <span className="font-semibold text-slate-900">
                  {prefs?.detect_idle && mode !== "manual" ? idleEvents : "OFF"}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <span className="flex items-center gap-2 text-slate-700">
                  <Keyboard className="h-4 w-4 text-indigo-600" /> Typing Rhythm (Timing Only)
                </span>
                <span className="font-semibold text-slate-900">
                  {prefs?.detect_typing_rhythm && mode !== "manual" ? typingDriftEvents : "OFF"}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
              FocusFlow never logs keystroke content or screenshots. Only local timing counts are used to suggest breaks.
            </p>
          </div>

          {/* Optional Webcam Fatigue Check (Strictly OFF by Default per Project #4) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                {webcamActive ? <Camera className="h-4 w-4 text-teal-600" /> : <CameraOff className="h-4 w-4 text-slate-400" />}
                Optional Webcam Check
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {webcamActive ? "Opted In" : "OFF by Default"}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Strictly optional. Video stays 100% in your browser memory and is never uploaded or recorded.
            </p>

            {webcamError && <p className="text-xs text-rose-600">{webcamError}</p>}

            {webcamActive && (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-36 object-cover rounded-lg border border-slate-200 bg-slate-900"
              />
            )}

            <button
              type="button"
              onClick={toggleWebcam}
              className={`w-full py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                webcamActive
                  ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {webcamActive ? "Turn Off Camera Immediately" : "Enable Optional Camera Check"}
            </button>
          </div>

          <div className="bg-indigo-50/70 rounded-2xl border border-indigo-100 p-4 text-xs text-indigo-900 flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <p>
              <strong>Tip:</strong> Put your phone on Do Not Disturb before pressing Start — 80% of surveyed students
              identified phone notifications as their #1 distraction.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
