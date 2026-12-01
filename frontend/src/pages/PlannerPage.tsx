import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Circle,
  Play,
  Plus,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { extractApiError } from "../services/api";
import { focusflowService } from "../services/focusflowService";
import type { Course, StudyTask, SubtaskItem, TaskPriority } from "../types/focusflow";

const COURSE_COLORS = ["#4F46E5", "#0D9488", "#D97706", "#2563EB", "#7C3AED", "#E11D48"];

export function PlannerPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [filter, setFilter] = useState<"all" | "today" | "done">("all");
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Course form state
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseName, setCourseName] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseColor, setCourseColor] = useState(COURSE_COLORS[0]);

  // Task form state
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskCourseId, setTaskCourseId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskBlocks, setTaskBlocks] = useState(2);
  const [taskToday, setTaskToday] = useState(true);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [draftSubtasks, setDraftSubtasks] = useState<SubtaskItem[]>([]);

  const loadData = async () => {
    try {
      const [c, t] = await Promise.all([focusflowService.listCourses(), focusflowService.listTasks()]);
      setCourses(c);
      setTasks(t);
    } catch (err) {
      setError(extractApiError(err, "Failed to load study planner."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const created = await focusflowService.createCourse({
        name: courseName,
        code: courseCode,
        color: courseColor,
      });
      setCourses((prev) => [...prev, created]);
      setCourseName("");
      setCourseCode("");
      setShowCourseForm(false);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleAddDraftSubtask = () => {
    const trimmed = subtaskInput.trim();
    if (!trimmed) return;
    setDraftSubtasks((prev) => [...prev, { id: crypto.randomUUID(), title: trimmed, done: false }]);
    setSubtaskInput("");
  };

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const created = await focusflowService.createTask({
        title: taskTitle,
        description: taskDesc,
        course_id: taskCourseId || null,
        due_date: taskDueDate || null,
        priority: taskPriority,
        estimated_blocks: taskBlocks,
        scheduled_for_today: taskToday,
        subtasks: draftSubtasks,
      });
      setTasks((prev) => [created, ...prev]);
      setTaskTitle("");
      setTaskDesc("");
      setTaskDueDate("");
      setDraftSubtasks([]);
      setShowTaskForm(false);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleToggleTaskDone = async (task: StudyTask) => {
    const nextStatus = task.status === "done" ? "todo" : "done";
    const updated = await focusflowService.updateTask(task.id, { status: nextStatus });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  const handleToggleToday = async (task: StudyTask) => {
    const updated = await focusflowService.updateTask(task.id, {
      scheduled_for_today: !task.scheduled_for_today,
    });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  const handleToggleSubtask = async (task: StudyTask, subId: string) => {
    const nextSubs = task.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
    const updated = await focusflowService.updateTask(task.id, { subtasks: nextSubs });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  const handleDeleteTask = async (taskId: string) => {
    await focusflowService.deleteTask(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const filteredTasks = tasks.filter((t) => {
    if (selectedCourse && t.course_id !== selectedCourse) return false;
    if (filter === "today") return t.scheduled_for_today && t.status !== "done";
    if (filter === "done") return t.status === "done";
    return true;
  });

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading study planner...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Study Planner</h1>
          <p className="text-sm text-slate-600 mt-1">
            Break large thesis chapters or exams into calm sub-tasks and flexibly schedule your day.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCourseForm((v) => !v)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
          >
            + Add Course
          </button>
          <button
            onClick={() => setShowTaskForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer shadow-sm"
          >
            <Plus className="h-4 w-4" /> New Study Task
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Course Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedCourse("")}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            selectedCourse === ""
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
          }`}
        >
          All Courses ({courses.length})
        </button>
        {courses.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCourse(selectedCourse === c.id ? "" : c.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              selectedCourse === c.id
                ? "text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
            style={selectedCourse === c.id ? { backgroundColor: c.color } : undefined}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: selectedCourse === c.id ? "#ffffff" : c.color }}
            />
            {c.code} · {c.name}
          </button>
        ))}
      </div>

      {/* Add Course Inline Panel */}
      {showCourseForm && (
        <form onSubmit={handleCreateCourse} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">Add a Course or Subject</h2>
            <button type="button" onClick={() => setShowCourseForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Course name (e.g., Operating Systems)"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Code (e.g., CS-304)"
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex items-center gap-2">
              {COURSE_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setCourseColor(col)}
                  className={`h-7 w-7 rounded-full cursor-pointer ${
                    courseColor === col ? "ring-2 ring-offset-2 ring-slate-900" : ""
                  }`}
                  style={{ backgroundColor: col }}
                  aria-label={`Select color ${col}`}
                />
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            Save Course
          </button>
        </form>
      )}

      {/* Add Task Inline Panel */}
      {showTaskForm && (
        <form onSubmit={handleCreateTask} className="bg-white rounded-xl border border-indigo-200 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">Create Study Task (with optional sub-tasks)</h2>
            <button type="button" onClick={() => setShowTaskForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Task title (e.g., Revise Chapter 4 Lecture Slides)"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
            />
            <textarea
              rows={2}
              placeholder="Optional notes or goal for this task..."
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
            />
            <select
              value={taskCourseId}
              onChange={(e) => setTaskCourseId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">No specific course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-600">Est. Focus Blocks:</label>
              <input
                type="number"
                min={1}
                max={12}
                value={taskBlocks}
                onChange={(e) => setTaskBlocks(Number(e.target.value))}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Subtasks builder (solves 40% overwhelm finding) */}
          <div className="bg-slate-50 rounded-lg p-3 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Break into smaller sub-tasks (reduces overwhelm)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a bite-sized step..."
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddDraftSubtask();
                  }
                }}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
              />
              <button
                type="button"
                onClick={handleAddDraftSubtask}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Add Step
              </button>
            </div>
            {draftSubtasks.length > 0 && (
              <ul className="space-y-1 pt-1">
                {draftSubtasks.map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-xs text-slate-700 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                    <span>{s.title}</span>
                    <button
                      type="button"
                      onClick={() => setDraftSubtasks((prev) => prev.filter((x) => x.id !== s.id))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={taskToday}
                onChange={(e) => setTaskToday(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Include in Today's Flexible Plan
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              Create Task
            </button>
          </div>
        </form>
      )}

      {/* View Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {(
          [
            { key: "all", label: `All Tasks (${tasks.length})` },
            { key: "today", label: `Today's Plan (${tasks.filter((t) => t.scheduled_for_today && t.status !== "done").length})` },
            { key: "done", label: `Completed (${tasks.filter((t) => t.status === "done").length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              filter === tab.key ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No study tasks match this filter yet. Click <strong>+ New Study Task</strong> to plan your next block.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <div key={task.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    onClick={() => handleToggleTaskDone(task)}
                    className="mt-0.5 text-slate-400 hover:text-teal-600 cursor-pointer"
                    aria-label={task.status === "done" ? "Mark incomplete" : "Mark task done"}
                  >
                    {task.status === "done" ? (
                      <CheckCircle2 className="h-5 w-5 text-teal-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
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
                      {task.due_date && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Calendar className="h-3.5 w-3.5" /> Due {task.due_date}
                        </span>
                      )}
                    </div>
                    <h3
                      className={`mt-1 text-base font-semibold ${
                        task.status === "done" ? "line-through text-slate-400" : "text-slate-900"
                      }`}
                    >
                      {task.title}
                    </h3>
                    {task.description && <p className="text-xs text-slate-600 mt-1">{task.description}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleToggleToday(task)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      task.scheduled_for_today
                        ? "bg-amber-50 border-amber-200 text-amber-800"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                    title="Toggle in Today's Flexible Plan"
                  >
                    <Sun className="h-3.5 w-3.5" />
                    {task.scheduled_for_today ? "Today" : "Add Today"}
                  </button>
                  {task.status !== "done" && (
                    <button
                      onClick={() => navigate(`/focus?taskId=${task.id}`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" /> Focus
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Subtasks Checklist */}
              {task.subtasks.length > 0 && (
                <div className="pl-8 pt-1 space-y-1.5">
                  {task.subtasks.map((sub) => (
                    <label key={sub.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sub.done}
                        onChange={() => handleToggleSubtask(task, sub.id)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span className={sub.done ? "line-through text-slate-400" : ""}>{sub.title}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
