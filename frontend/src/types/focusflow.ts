export type ReminderTone = "gentle" | "coach" | "minimal";
export type ReminderSensitivity = "relaxed" | "balanced" | "proactive";
export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "todo" | "in_progress" | "done";
export type FocusMode = "adaptive" | "flow" | "manual";

export interface UserPreferences {
  default_focus_minutes: number;
  default_break_minutes: number;
  reminder_tone: ReminderTone;
  reminder_sensitivity: ReminderSensitivity;
  detect_tab_switch: boolean;
  detect_idle: boolean;
  detect_typing_rhythm: boolean;
  detect_webcam_opt_in: boolean;
  manual_timer_only: boolean;
  minimalist_mode: boolean;
  daily_goal_minutes: number;
  rest_days_per_week: number;
  personal_motivation_goal: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
  preferences: UserPreferences;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  color: string;
  created_at: string;
}

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface StudyTask {
  id: string;
  course_id: string | null;
  course_name: string | null;
  course_color: string | null;
  title: string;
  description: string;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  estimated_blocks: number;
  completed_blocks: number;
  scheduled_for_today: boolean;
  subtasks: SubtaskItem[];
  created_at: string;
  completed_at: string | null;
}

export interface FocusSessionRecord {
  id: string;
  task_id: string | null;
  task_title: string | null;
  mode: FocusMode;
  planned_minutes: number;
  actual_minutes: number;
  break_minutes: number;
  tab_switches: number;
  idle_events: number;
  typing_drift_events: number;
  break_prompts_shown: number;
  break_prompts_accepted: number;
  break_prompts_snoozed: number;
  attention_score: number;
  xp_earned: number;
  notes: string;
  started_at: string;
  ended_at: string | null;
}

export interface DailyStatItem {
  date: string;
  label: string;
  focus_minutes: number;
  break_minutes: number;
  sessions_count: number;
  avg_attention_score: number;
}

export interface AnalyticsSummary {
  today_focus_minutes: number;
  daily_goal_minutes: number;
  week_focus_minutes: number;
  total_sessions: number;
  avg_attention_score: number;
  total_breaks_taken: number;
  total_tab_switches: number;
  total_idle_events: number;
  total_typing_drift_events: number;
  daily_breakdown: DailyStatItem[];
  recent_sessions: FocusSessionRecord[];
}

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface GamificationProfile {
  total_xp: number;
  level: number;
  xp_for_next_level: number;
  xp_in_current_level: number;
  current_streak: number;
  longest_streak: number;
  rest_days_remaining: number;
  rest_days_per_week: number;
  last_study_date: string | null;
  badges: BadgeInfo[];
}

export interface ChallengeMember {
  user_id: string;
  display_name: string;
  contributed_minutes: number;
}

export interface StudyChallenge {
  id: string;
  title: string;
  description: string;
  invite_code: string;
  target_minutes: number;
  current_minutes: number;
  progress_percent: number;
  start_date: string;
  end_date: string;
  members: ChallengeMember[];
  created_at: string;
}
