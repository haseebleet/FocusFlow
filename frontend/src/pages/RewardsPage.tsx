import { useEffect, useState, type FormEvent } from "react";
import {
  Award,
  Brain,
  CheckCircle2,
  Clock,
  Coffee,
  Copy,
  Flame,
  Plus,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import { extractApiError } from "../services/api";
import { focusflowService } from "../services/focusflowService";
import type { GamificationProfile, StudyChallenge } from "../types/focusflow";

function BadgeIcon({ name, unlocked }: { name: string; unlocked: boolean }) {
  const cls = `h-5 w-5 ${unlocked ? "text-indigo-600" : "text-slate-400"}`;
  switch (name) {
    case "Flame":
      return <Flame className={cls} />;
    case "Brain":
      return <Brain className={cls} />;
    case "Coffee":
      return <Coffee className={cls} />;
    case "CheckCircle2":
      return <CheckCircle2 className={cls} />;
    case "Clock":
      return <Clock className={cls} />;
    case "Users":
      return <Users className={cls} />;
    default:
      return <Award className={cls} />;
  }
}

export function RewardsPage() {
  const [profile, setProfile] = useState<GamificationProfile | null>(null);
  const [challenges, setChallenges] = useState<StudyChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Create challenge form
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetMinutes, setTargetMinutes] = useState(300);

  // Join challenge form
  const [inviteCode, setInviteCode] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [p, c] = await Promise.all([
          focusflowService.getGamification(),
          focusflowService.listChallenges(),
        ]);
        if (mounted) {
          setProfile(p);
          setChallenges(c);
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

  const handleCreateChallenge = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const created = await focusflowService.createChallenge({
        title,
        description,
        target_minutes: targetMinutes,
        days_duration: 7,
      });
      setChallenges((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setShowCreate(false);
      setMessage(`Created study challenge! Share invite code ${created.invite_code} with friends.`);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleJoinChallenge = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const joined = await focusflowService.joinChallenge(inviteCode);
      setChallenges((prev) => (prev.some((c) => c.id === joined.id) ? prev : [joined, ...prev]));
      setInviteCode("");
      setMessage(`Joined "${joined.title}"!`);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading rewards and study challenges...</div>;
  }

  const levelPct = profile ? Math.round((profile.xp_in_current_level / profile.xp_for_next_level) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Rewards, Milestones & Study Squads</h1>
        <p className="text-sm text-slate-600 mt-1">
          Ethical, zero-guilt motivation: flexible rest days protect your streak, and group challenges are cooperative — never stressful leaderboards.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-sm text-teal-800">{message}</div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Streak + Level Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">XP & Focus Level</span>
            <Sparkles className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">Level {profile?.level ?? 1}</span>
            <span className="text-sm font-medium text-indigo-600">{profile?.total_xp ?? 0} XP total</span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${levelPct}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            {profile?.xp_in_current_level ?? 0} / {profile?.xp_for_next_level ?? 250} XP toward Level{" "}
            {(profile?.level ?? 1) + 1} · Taking mindful breaks earns bonus XP!
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Guilt-Free Daily Streak
            </span>
            <Flame className="h-5 w-5 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">{profile?.current_streak ?? 0} Days</span>
            <span className="text-xs text-slate-500">Best: {profile?.longest_streak ?? 0} days</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 text-xs font-medium">
            <Shield className="h-4 w-4 text-teal-600" />
            {profile?.rest_days_remaining ?? 2} of {profile?.rest_days_per_week ?? 2} Flexible Rest Days available this week
          </div>
          <p className="text-xs text-slate-500">
            Rest days automatically shield your streak if you take a day off to recharge.
          </p>
        </div>
      </div>

      {/* Milestone Badges */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Milestone Badges</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profile?.badges.map((badge) => {
            const pct = Math.round((badge.progress / badge.target) * 100);
            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border transition-colors ${
                  badge.unlocked
                    ? "bg-indigo-50/40 border-indigo-200"
                    : "bg-slate-50/70 border-slate-200 opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      badge.unlocked ? "bg-indigo-100" : "bg-slate-200"
                    }`}
                  >
                    <BadgeIcon name={badge.icon} unlocked={badge.unlocked} />
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      badge.unlocked ? "bg-teal-100 text-teal-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {badge.unlocked ? "Unlocked" : `${badge.progress}/${badge.target}`}
                  </span>
                </div>
                <h3 className="mt-3 font-semibold text-sm text-slate-900">{badge.title}</h3>
                <p className="text-xs text-slate-600 mt-0.5">{badge.description}</p>
                <div className="mt-3 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${badge.unlocked ? "bg-teal-600" : "bg-indigo-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cooperative Shared Study Challenges (Project #4 Use Case 4) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Cooperative Study Challenges</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Pool focus minutes with classmates toward a shared goal — everyone wins together.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleJoinChallenge} className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="Invite code (e.g. CALM2026)"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                required
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs w-44"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Join
              </button>
            </form>
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Challenge
            </button>
          </div>
        </div>

        {showCreate && (
          <form onSubmit={handleCreateChallenge} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Challenge title (e.g., Thesis Draft Week)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm sm:col-span-2"
              />
              <input
                type="number"
                min={30}
                max={5000}
                value={targetMinutes}
                onChange={(e) => setTargetMinutes(Number(e.target.value))}
                placeholder="Group target (mins)"
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Short description for your study squad..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              Launch Cooperative Challenge
            </button>
          </form>
        )}

        <div className="space-y-4">
          {challenges.map((ch) => (
            <div key={ch.id} className="p-5 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{ch.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{ch.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(ch.invite_code);
                    setMessage(`Copied invite code ${ch.invite_code} to clipboard.`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold self-start cursor-pointer"
                >
                  Code: {ch.invite_code} <Copy className="h-3 w-3" />
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                  <span>
                    Shared Progress: <strong>{ch.current_minutes}</strong> / {ch.target_minutes} min
                  </span>
                  <span className="font-semibold text-teal-700">{ch.progress_percent}%</span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all"
                    style={{ width: `${ch.progress_percent}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {ch.members.map((m) => (
                  <span
                    key={m.user_id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-xs text-slate-700"
                  >
                    <Users className="h-3 w-3 text-slate-500" />
                    {m.display_name} · <strong>{m.contributed_minutes}m</strong>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
