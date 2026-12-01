import { api } from "./api";
import type {
  AnalyticsSummary,
  Course,
  FocusMode,
  FocusSessionRecord,
  GamificationProfile,
  StudyChallenge,
  StudyTask,
  SubtaskItem,
  TaskPriority,
  TaskStatus,
  TokenResponse,
  User,
  UserPreferences,
} from "../types/focusflow";

export const focusflowService = {
  // Auth
  async register(email: string, full_name: string, password: string): Promise<TokenResponse> {
    const { data } = await api.post<TokenResponse>("/auth/register", { email, full_name, password });
    return data;
  },
  async login(email: string, password: string): Promise<TokenResponse> {
    const { data } = await api.post<TokenResponse>("/auth/login", { email, password });
    return data;
  },
  async demoLogin(): Promise<TokenResponse> {
    const { data } = await api.post<TokenResponse>("/auth/demo");
    return data;
  },
  async getMe(): Promise<User> {
    const { data } = await api.get<User>("/auth/me");
    return data;
  },
  async updatePreferences(prefs: Partial<UserPreferences>): Promise<UserPreferences> {
    const { data } = await api.patch<UserPreferences>("/auth/preferences", prefs);
    return data;
  },

  // Courses & Tasks
  async listCourses(): Promise<Course[]> {
    const { data } = await api.get<Course[]>("/planner/courses");
    return data;
  },
  async createCourse(payload: { name: string; code: string; color: string }): Promise<Course> {
    const { data } = await api.post<Course>("/planner/courses", payload);
    return data;
  },
  async deleteCourse(courseId: string): Promise<void> {
    await api.delete(`/planner/courses/${courseId}`);
  },
  async listTasks(params?: { course_id?: string; status_filter?: string; today_only?: boolean }): Promise<StudyTask[]> {
    const { data } = await api.get<StudyTask[]>("/planner/tasks", { params });
    return data;
  },
  async createTask(payload: {
    title: string;
    description?: string;
    course_id?: string | null;
    due_date?: string | null;
    priority: TaskPriority;
    estimated_blocks: number;
    scheduled_for_today: boolean;
    subtasks?: SubtaskItem[];
  }): Promise<StudyTask> {
    const { data } = await api.post<StudyTask>("/planner/tasks", payload);
    return data;
  },
  async updateTask(
    taskId: string,
    payload: Partial<{
      title: string;
      description: string;
      course_id: string | null;
      due_date: string | null;
      priority: TaskPriority;
      status: TaskStatus;
      estimated_blocks: number;
      completed_blocks: number;
      scheduled_for_today: boolean;
      subtasks: SubtaskItem[];
    }>
  ): Promise<StudyTask> {
    const { data } = await api.patch<StudyTask>(`/planner/tasks/${taskId}`, payload);
    return data;
  },
  async deleteTask(taskId: string): Promise<void> {
    await api.delete(`/planner/tasks/${taskId}`);
  },

  // Focus Sessions & Analytics
  async completeSession(payload: {
    task_id?: string | null;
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
    notes: string;
  }): Promise<FocusSessionRecord> {
    const { data } = await api.post<FocusSessionRecord>("/sessions/complete", payload);
    return data;
  },
  async getAnalytics(): Promise<AnalyticsSummary> {
    const { data } = await api.get<AnalyticsSummary>("/sessions/analytics");
    return data;
  },

  // Gamification & Cooperative Challenges
  async getGamification(): Promise<GamificationProfile> {
    const { data } = await api.get<GamificationProfile>("/gamification/profile");
    return data;
  },
  async listChallenges(): Promise<StudyChallenge[]> {
    const { data } = await api.get<StudyChallenge[]>("/gamification/challenges");
    return data;
  },
  async createChallenge(payload: {
    title: string;
    description: string;
    target_minutes: number;
    days_duration: number;
  }): Promise<StudyChallenge> {
    const { data } = await api.post<StudyChallenge>("/gamification/challenges", payload);
    return data;
  },
  async joinChallenge(invite_code: string): Promise<StudyChallenge> {
    const { data } = await api.post<StudyChallenge>("/gamification/challenges/join", { invite_code });
    return data;
  },
};
