// Relative by default: Next rewrites /api/* to the backend (see next.config.ts).
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/$/, "");

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (err) {
    // Technical detail for developers only; the UI shows a friendly message for status 0
    console.error(`[api] ${path} failed:`, err);
    throw new ApiError("Network error", 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status >= 500) console.error(`[api] ${path} → ${res.status}`, data);
    throw new ApiError(data.message || "Request failed", res.status);
  }
  return data;
}

/** Multipart POST (file uploads): the browser sets the Content-Type with its boundary. */
export async function upload<T>(path: string, form: FormData): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      body: form,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch (err) {
    // Technical detail for developers only; the UI shows a friendly message for status 0
    console.error(`[api] ${path} failed:`, err);
    throw new ApiError("Network error", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status >= 500) console.error(`[api] ${path} → ${res.status}`, data);
    throw new ApiError(data.message || "Request failed", res.status);
  }
  return data;
}

/** status 0 = network failure. 4xx messages come from the API and are meant for users; 0 and 5xx are not. */
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/**
 * POST that survives the page being closed (keepalive). Used instead of
 * navigator.sendBeacon, which can't send the Authorization header. Falls back to a
 * normal request in browsers that refuse keepalive with a CORS preflight.
 */
async function keepalive<T>(path: string, body: unknown): Promise<T> {
  try {
    return await request<T>(path, { ...json("POST", body), keepalive: true });
  } catch (err) {
    if (err instanceof ApiError && err.status === 0) return request<T>(path, json("POST", body));
    throw err;
  }
}

export const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body !== undefined && { body: JSON.stringify(body) }),
});

export type Res<T> = { success: boolean; data: T };

export const api = {
  auth: {
    register: (body: RegisterInput) =>
      request<Res<{ user: User }> & { token: string }>("/auth/register", json("POST", body)),
    /** A new token carrying the user's current role (e.g. after a school approved them as a teacher). */
    refresh: () => request<Res<{ user: User }> & { token: string }>("/auth/refresh", json("POST", {})),

    login: (body: { email: string; password: string }) =>
      request<Res<{ user: User }> & { token: string }>("/auth/login", json("POST", body)),

    /** clientId is null when Google sign-in isn't configured on the server. */
    googleConfig: () => request<Res<{ clientId: string | null }>>("/auth/google/config"),
    /** credential = the ID token from Google Identity Services. role only applies to new accounts. */
    google: (body: { credential: string; role?: string }) =>
      request<Res<{ user: User }> & { token: string }>("/auth/google", json("POST", body)),
    /** Emails a new confirmation code (429 during the one-minute wait). */
    sendConfirmation: () => request<Res<{ email: string; emailVerified: boolean }>>("/auth/email/send", json("POST", {})),
    confirmEmail: (code: string) => request<Res<{ user: User }>>("/auth/email/confirm", json("POST", { code })),
    /** Always succeeds, whether or not the email has an account. */
    forgotPassword: (email: string) => request<Res<{ sent: boolean }>>("/auth/password/forgot", json("POST", { email })),
    resetPassword: (body: { email: string; code: string; password: string }) =>
      request<Res<{ user: User }> & { token: string }>("/auth/password/reset", json("POST", body)),
    getMe: () => request<Res<{ user: User; account: SignInMethods }>>("/auth/me"),

    updateProfile: (body: Partial<Pick<User, "firstName" | "lastName" | "bio" | "avatar">>) =>
      request<Res<{ user: User }>>("/auth/me", json("PATCH", body)),
    /** currentPassword is required once the account has a password; Google-only accounts set their first without it. */
    changePassword: (body: { currentPassword?: string; newPassword: string }) =>
      request<Res<{ user: User; account: SignInMethods }>>("/auth/password/change", json("POST", body)),
  },

  categories: {
    list: () => request<Res<{ categories: Category[] }>>("/categories"),
    create: (body: CategoryInput) => request<Res<{ category: Category }>>("/categories", json("POST", body)),
    update: (id: string, body: Partial<CategoryInput>) =>
      request<Res<{ category: Category }>>(`/categories/${id}`, json("PATCH", body)),
    remove: (id: string) => request<Res<object>>(`/categories/${id}`, json("DELETE")),
  },

  exams: {
    list: (params?: { category?: string; difficulty?: string; search?: string; page?: number }) => {
      const q = new URLSearchParams(
        Object.entries(params ?? {}).map(([k, v]) => [k, String(v)]),
      ).toString();
      return request<Res<{ exams: Exam[]; total: number; pages: number; page: number }>>(`/exams${q ? `?${q}` : ""}`);
    },
    get: (id: string) => request<Res<{ exam: Exam }>>(`/exams/${id}`),
    /** A published exam by the short code a teacher shared (case and dash don't matter). */
    byCode: (code: string) =>
      request<Res<{ exam: { _id: string; title: string; requiresPassword: boolean } }>>(`/exams/by-code/${encodeURIComponent(code)}`),
    /** A new code for the exam; the old one stops working. */
    newCode: (id: string) => request<Res<{ code: string }>>(`/exams/${id}/code`, json("POST")),
    start: (examId: string, password?: string) =>
      request<Res<TakingView>>(`/exams/${examId}/start`, json("POST", password ? { password } : {})),
    /** Guests: enter a password-protected exam with a name. Returns a token valid for this exam only. */
    join: (examId: string, body: { firstName: string; lastName: string; password: string }) =>
      request<Res<{ user: User }> & { token: string }>(`/exams/${examId}/join`, json("POST", body)),

    // Instructor / admin
    create: (body: ExamInput) => request<Res<{ exam: InstructorExam }>>("/exams", json("POST", body)),
    update: (id: string, body: Partial<ExamInput>) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${id}`, json("PATCH", body)),
    remove: (id: string) => request<Res<object>>(`/exams/${id}`, json("DELETE")),
    /** An unpublished copy owned by the caller (their school by default). */
    duplicate: (id: string, owner?: ExamOwner) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${id}/duplicate`, json("POST", owner ? { owner } : {})),
    publish: (id: string) => request<Res<{ exam: InstructorExam }>>(`/exams/${id}/publish`, json("POST")),
    unpublish: (id: string) => request<Res<{ exam: InstructorExam }>>(`/exams/${id}/unpublish`, json("POST")),
  },

  instructor: {
    exams: {
      list: () => request<Res<{ exams: Exam[] }>>("/instructor/exams"),
      /** Every exam of the caller's school; canEdit marks the ones they may change. */
      school: () => request<Res<{ exams: SchoolExam[] }>>("/instructor/school-exams"),
      /** Read-only, answers included: colleagues' school exams. */
      viewSchool: (id: string) =>
        request<Res<{ exam: InstructorExam & { instructor: User | string }; canEdit: boolean }>>(`/instructor/school-exams/${id}`),
      get: (id: string) => request<Res<{ exam: InstructorExam }>>(`/instructor/exams/${id}`),
      attempts: (id: string) => request<Res<{ attempts: InstructorAttempt[] }>>(`/instructor/exams/${id}/attempts`),
      resultsSummary: (id: string) => request<Res<ResultsSummary>>(`/instructor/exams/${id}/results/summary`),
      results: (id: string, p: { page: number; limit?: number; search?: string; sort?: ResultSort }) => {
        const q = new URLSearchParams({ page: String(p.page) });
        if (p.limit) q.set("limit", String(p.limit));
        if (p.search) q.set("search", p.search);
        if (p.sort) q.set("sort", p.sort);
        return request<Res<ResultsPage>>(`/instructor/exams/${id}/results?${q}`);
      },
      /** For download(); tz makes the times in the file match this browser's clock. */
      resultsXlsxPath: (id: string) => `/instructor/exams/${id}/results.xlsx?tz=${new Date().getTimezoneOffset()}`,
    },
    attempts: {
      violations: (attemptId: string) =>
        request<Res<{ attempt: InstructorAttempt; violations: Violation[] }>>(`/instructor/attempts/${attemptId}/violations`),
    },
  },

  proctoring: {
    report: (body: ViolationReport) => keepalive<Res<ProctorState>>("/exam/violation", body),
    heartbeat: (attemptId: string) => keepalive<Res<ProctorState>>("/exam/heartbeat", { attemptId }),
  },

  questions: {
    add: (examId: string, body: QuestionInput) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${examId}/questions`, json("POST", body)),
    update: (examId: string, qid: string, body: Partial<QuestionInput>) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${examId}/questions/${qid}`, json("PATCH", body)),
    remove: (examId: string, qid: string) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${examId}/questions/${qid}`, json("DELETE")),
    reorder: (examId: string, order: string[]) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${examId}/questions/reorder`, json("PUT", { order })),
    bulk: (examId: string, questions: QuestionInput[]) =>
      request<Res<{ exam: InstructorExam }>>(`/exams/${examId}/questions/bulk`, json("POST", { questions })),
    /** Parses a Word file into questions; nothing is saved until bulk is called. */
    parseDocx: (examId: string, file: File) => {
      const form = new FormData();
      form.append("file", file);
      return upload<Res<DocxImport>>(`/exams/${examId}/questions/import-docx`, form);
    },
  },

  attempts: {
    list: () => request<Res<{ attempts: Attempt[] }>>("/attempts"),
    /** In-progress attempts return the taking view; finished ones return the result view. */
    get: (attemptId: string) => request<Res<TakingView | ResultView>>(`/attempts/${attemptId}`),
    /** `rev` grows with every save, so the server can drop a save that arrives after a newer one. */
    saveAnswers: (attemptId: string, answers: Answer[], rev?: number) =>
      request<Res<{ savedAt: string; currentQuestion: number; proctoring?: ProctorState }>>(`/attempts/${attemptId}/answers`, json("PATCH", { answers, rev })),
    /** Per-question timing: finish question `index` and move on. Returns the result view after the last one. */
    next: (attemptId: string, index: number, answers: Answer[]) =>
      request<Res<TakingView | ResultView>>(`/attempts/${attemptId}/next`, json("POST", { index, answers })),
    submit: (attemptId: string, body: { answers: Answer[]; timedOut?: boolean; rev?: number }) =>
      request<Res<ResultView>>(`/attempts/${attemptId}/submit`, json("POST", body)),
  },

  offline: {
    list: (exam?: string) =>
      request<Res<{ sessions: OfflineSession[] }>>(`/offline-sessions${exam ? `?exam=${exam}` : ""}`),
    create: (body: { exam: string; name: string; date?: string; variants: number }) =>
      request<Res<{ session: OfflineSession }>>("/offline-sessions", json("POST", body)),
    get: (id: string) => request<Res<{ session: OfflineSessionFull }>>(`/offline-sessions/${id}`),
    remove: (id: string) => request<Res<object>>(`/offline-sessions/${id}`, json("DELETE")),
    sheets: (id: string) => request<Res<{ sheets: OfflineSheet[] }>>(`/offline-sessions/${id}/sheets`),
    addSheet: (id: string, body: SheetInput) =>
      request<Res<{ sheet: OfflineSheet }>>(`/offline-sessions/${id}/sheets`, json("POST", body)),
    updateSheet: (id: string, sheetId: string, body: Partial<SheetInput>) =>
      request<Res<{ sheet: OfflineSheet }>>(`/offline-sessions/${id}/sheets/${sheetId}`, json("PATCH", body)),
    removeSheet: (id: string, sheetId: string) =>
      request<Res<object>>(`/offline-sessions/${id}/sheets/${sheetId}`, json("DELETE")),
    pdfPath: (id: string, kind: PdfKind, variant?: string) =>
      `/offline-sessions/${id}/pdf/${kind}${variant ? `?variant=${variant}` : ""}`,
    csvPath: (id: string) => `/offline-sessions/${id}/results.csv`,
  },

  /** Split a school's students (Excel file) into exam rooms. Nothing is saved. */
  seating: {
    students: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return upload<Res<SeatingStudents>>("/seating/students", form);
    },
    plan: (file: File, rooms: SeatingRoom[]) => {
      const form = new FormData();
      form.append("rooms", JSON.stringify(rooms));
      form.append("file", file);
      return upload<Res<{ total: number; rooms: RoomList[] }>>("/seating/plan", form);
    },
  },


  schools: {
    checkSubdomain: (name: string) =>
      request<Res<SubdomainCheck>>(`/schools/check-subdomain?name=${encodeURIComponent(name)}`),
    create: (body: SchoolInput) =>
      request<Res<{ school: School; user: User }> & { token: string }>("/schools", json("POST", body)),
    /** The caller's school and role, or their pending request. */
    mine: () => request<Res<MySchool>>("/schools/me"),
    update: (body: SchoolUpdate) => request<Res<{ school: School }>>("/schools/me", json("PATCH", body)),
    /** Uploads and replaces the logo or cover. */
    setImage: (field: SchoolImageField, image: Blob) => {
      const form = new FormData();
      form.append("file", image, `${field}.jpg`);
      return upload<Res<{ school: School }>>(`/schools/me/images/${field}`, form);
    },
    removeImage: (field: SchoolImageField) =>
      request<Res<{ school: School }>>(`/schools/me/images/${field}`, json("DELETE")),
    /** Bytes of images stored, and the school's limit. */
    storage: () => request<Res<{ used: number; quota: number }>>("/schools/me/storage"),
    joinCode: () => request<Res<{ joinCode: JoinCode }>>("/schools/me/join-code"),
    regenerateJoinCode: () => request<Res<{ joinCode: JoinCode }>>("/schools/me/join-code/regenerate", json("POST")),
    updateJoinCode: (body: { enabled?: boolean; expiresAt?: string | null; maxUses?: number }) =>
      request<Res<{ joinCode: JoinCode }>>("/schools/me/join-code", json("PATCH", body)),
    join: (code: string) => request<Res<{ request: PendingRequest }>>("/schools/join", json("POST", { code })),
    cancelJoin: () => request<Res<object>>("/schools/join", json("DELETE")),
    leave: () => request<Res<object>>("/schools/leave", json("POST")),
    members: (status?: MemberStatus) =>
      request<Res<{ members: SchoolMember[] }>>(`/schools/me/members${status ? `?status=${status}` : ""}`),
    approve: (id: string) => request<Res<object>>(`/schools/me/members/${id}/approve`, json("POST")),
    reject: (id: string) => request<Res<object>>(`/schools/me/members/${id}/reject`, json("POST")),
    removeMember: (id: string) => request<Res<object>>(`/schools/me/members/${id}`, json("DELETE")),
    invite: (email: string) => request<Res<{ invite: SchoolInvite }>>("/schools/me/invites", json("POST", { email })),
    invites: () => request<Res<{ invites: SchoolInvite[] }>>("/schools/me/invites"),
    revokeInvite: (id: string) => request<Res<object>>(`/schools/me/invites/${id}`, json("DELETE")),
    previewInvite: (token: string) => request<Res<InvitePreview>>(`/schools/invites/${encodeURIComponent(token)}`),
    acceptInvite: (token: string) =>
      request<Res<{ user: User; school: SchoolBrief }> & { token: string }>(
        `/schools/invites/${encodeURIComponent(token)}/accept`, json("POST"),
      ),
  },

  admin: {
    schools: (p: { status?: SchoolStatus; search?: string; page?: number }) => {
      const q = new URLSearchParams(Object.entries(p).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]));
      return request<Res<{ schools: AdminSchool[]; total: number; page: number; pages: number }>>(`/admin/schools?${q}`);
    },
    setSchoolStatus: (id: string, status: SchoolStatus) =>
      request<Res<{ school: School }>>(`/admin/schools/${id}`, json("PATCH", { status })),
  },

  dashboard: {
    get: () =>
      request<Res<{ stats: DashboardStats; recentAttempts: RecentAttempt[]; scoreHistory: number[] }>>("/dashboard"),
  },
};

/** Downloads an authenticated file (PDF, CSV) and saves it in the browser. */
export async function download(path: string, filename: string) {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch (err) {
    // Technical detail for developers only; the UI shows a friendly message for status 0
    console.error(`[api] ${path} failed:`, err);
    throw new ApiError("Network error", 0);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.message || "Download failed", res.status);
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const isResultView = (v: TakingView | ResultView): v is ResultView => "review" in v;

export const categoryName = (c: Category | string | undefined) => (typeof c === "object" ? c.name : "");

// Types
export type Role = "student" | "instructor" | "admin";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type QuestionType = "single" | "multiple";

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  bio?: string;
  avatar?: string;
  /** Joined a password-protected exam by link, without an account. */
  isGuest?: boolean;
  /** Proved they own the email (code from email, or Google sign-in). */
  emailVerified?: boolean;
  /** Id of the school they are an active member of. */
  school?: string | null;
  createdAt: string;
}

/** How a user can sign in (from /auth/me). */
export interface SignInMethods {
  hasPassword: boolean;
  google: boolean;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: string;
  /** Registers a school owned by this user; pending until an admin approves it. */
  school?: SchoolInput;
  /** A school's join code: asks to join, the owner approves. */
  joinCode?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  emoji?: string;
  examCount?: number;
}

export type CategoryInput = Pick<Category, "name" | "description" | "emoji">;

export interface Exam {
  _id: string;
  title: string;
  /** Short code students can type to find the exam, stored without the dash (K7M2QX). */
  code?: string;
  description: string;
  category: Category | string;
  difficulty: Difficulty;
  duration: number;
  passingScore: number;
  /** Questions one student gets (fewer than poolSize when questionsPerAttempt is set). */
  questionCount: number;
  /** All questions in the exam. */
  poolSize?: number;
  instructor: User | string;
  emoji: string;
  enrolledCount: number;
  rating: number;
  tags: string[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  /** Question bank: each student gets this many random questions. 0 = all. */
  questionsPerAttempt?: number;
  maxAttempts: number;
  perQuestionTiming?: boolean;
  /** Link-only exam: students need the password to start. */
  requiresPassword?: boolean;
  /** Missing on exams created before proctoring existed. */
  proctoring?: ProctoringSettings;
  /** Availability window; null or missing = no limit. */
  startsAt?: string | null;
  endsAt?: string | null;
  showScore?: boolean;
  showAnswers?: ShowAnswers;
  /** The school that owns the exam; null for personal exams. */
  school?: string | null;
  /** Listed on the school's public page. */
  showOnProfile?: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExamInput {
  title: string;
  description?: string;
  category: string;
  difficulty: Difficulty;
  duration: number;
  passingScore: number;
  emoji?: string;
  tags?: string[];
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  questionsPerAttempt?: number;
  maxAttempts?: number;
  perQuestionTiming?: boolean;
  /** Empty = no password. */
  accessPassword?: string;
  proctoring?: ProctoringSettings;
  /** ISO date, or null to remove the limit. */
  startsAt?: string | null;
  endsAt?: string | null;
  showScore?: boolean;
  showAnswers?: ShowAnswers;
  /** Defaults to the school for its members. A school exam can't be made personal. */
  owner?: ExamOwner;
  showOnProfile?: boolean;
}

export type ExamOwner = "personal" | "school";

export type SchoolExam = Exam & { canEdit: boolean; instructor: Pick<User, "_id" | "firstName" | "lastName"> | null };

export type ShowAnswers = "never" | "after_submit" | "after_end";

export const SHOW_ANSWERS_LABELS: Record<ShowAnswers, string> = {
  never: "Never",
  after_submit: "Right after they submit",
  after_end: "After the exam's end date",
};

/** Why the exam can't be started right now, or null. Mirrors the server. */
export function examWindowState(exam: Pick<Exam, "startsAt" | "endsAt">, now = Date.now()): "upcoming" | "closed" | null {
  if (exam.startsAt && now < new Date(exam.startsAt).getTime()) return "upcoming";
  if (exam.endsAt && now >= new Date(exam.endsAt).getTime()) return "closed";
  return null;
}

export interface ProctoringSettings {
  enabled: boolean;
  maxViolations: number;
  requireFullscreen: boolean;
}

export const DEFAULT_PROCTORING: ProctoringSettings = { enabled: false, maxViolations: 3, requireFullscreen: true };

/** Mirrors the server. Counted ones are "left the exam"; the rest were blocked, so only logged. */
export const COUNTED_VIOLATIONS = [
  "tab_hidden", "window_blur", "fullscreen_exit", "multiple_monitors", "print_screen", "heartbeat_missed",
] as const;
export const BLOCKED_VIOLATIONS = [
  "copy", "cut", "paste", "context_menu", "blocked_shortcut", "devtools_shortcut",
] as const;
export type ViolationType = (typeof COUNTED_VIOLATIONS)[number] | (typeof BLOCKED_VIOLATIONS)[number];
export type ClientViolationType = Exclude<ViolationType, "heartbeat_missed">;

export const isCountedViolation = (t: ViolationType) => (COUNTED_VIOLATIONS as readonly string[]).includes(t);

export const VIOLATION_LABELS: Record<ViolationType, string> = {
  tab_hidden: "Switched tab or minimized",
  window_blur: "Left the exam window",
  fullscreen_exit: "Exited fullscreen",
  multiple_monitors: "Extra monitor connected",
  print_screen: "Pressed Print Screen",
  heartbeat_missed: "Page stopped responding",
  copy: "Tried to copy",
  cut: "Tried to cut",
  paste: "Tried to paste",
  context_menu: "Opened the right-click menu",
  blocked_shortcut: "Used a blocked shortcut",
  devtools_shortcut: "Tried to open developer tools",
};

export interface ViolationReport {
  attemptId: string;
  type: ClientViolationType;
  at: string;
  durationMs?: number;
}

export interface ProctorState {
  status: AttemptStatus;
  violationCount: number;
  maxViolations: number;
}

export interface Violation {
  _id: string;
  type: ViolationType;
  counted: boolean;
  clientAt: string;
  serverAt: string;
  durationMs?: number;
  ip?: string;
  userAgent?: string;
}

/** Question as a student sees it while taking an exam (no answers). */
export interface Question {
  _id: string;
  index: number;
  type: QuestionType;
  text: string;
  options: string[];
  points: number;
  /** Seconds; only enforced with per-question timing. */
  timeLimit: number;
}

export interface QuestionInput {
  type?: QuestionType;
  text: string;
  options: string[];
  correctIndex?: number;
  correctIndexes?: number[];
  points?: number;
  explanation?: string;
  timeLimit?: number;
}

export type InstructorQuestion = QuestionInput & { _id: string; type: QuestionType; points: number };

export type InstructorExam = Omit<Exam, "questionCount" | "poolSize" | "requiresPassword"> & {
  questions: InstructorQuestion[];
  accessPassword?: string;
};

export const DEFAULT_TIME_LIMIT = 60;

export interface Answer {
  questionIndex: number;
  selectedIndex?: number | null;
  selectedIndexes?: number[];
  isFlagged?: boolean;
}

export type AttemptStatus = "in_progress" | "submitted" | "timed_out" | "auto_submitted";

export interface Attempt {
  _id: string;
  exam: string;
  examTitle: string;
  examEmoji?: string;
  passingScore: number;
  duration: number;
  /** Missing (with scoreHidden) when the exam hides scores from students. */
  score?: number;
  correctCount?: number;
  totalQuestions: number;
  passed?: boolean;
  scoreHidden?: boolean;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  timeTakenSeconds: number;
  status: AttemptStatus;
  violationCount?: number;
}

export interface InstructorAttempt extends Attempt {
  score: number;
  correctCount: number;
  passed: boolean;
  user: Pick<User, "_id" | "firstName" | "lastName" | "email" | "isGuest"> | null;
  violationCount: number;
  loggedEvents?: number;
}

export interface TakingView {
  attempt: Pick<Attempt, "_id" | "exam" | "status" | "startedAt" | "expiresAt" | "totalQuestions"> & {
    answers: Answer[];
    /** Revision of the stored answers (see saveAnswers); missing from older servers. */
    answersRev?: number;
    /** Snapshot taken when the attempt started; missing on older attempts. */
    proctoring?: ProctoringSettings;
    violationCount?: number;
    perQuestionTiming?: boolean;
    currentQuestion?: number;
    /** Per-question timing: when the current question's time runs out. */
    questionDeadline?: string | null;
  };
  exam: { _id: string; title: string; emoji?: string; duration: number; passingScore: number; questions: Question[] };
  serverNow: string;
}

export interface ResultView {
  attempt: Attempt;
  /** retakeAllowed: missing from older servers, so treat undefined as allowed. */
  exam: { _id: string; title: string; emoji?: string; passingScore: number; retakeAllowed?: boolean };
  /** What the exam lets the student see. Missing from older servers (everything visible). */
  visibility?: { score: boolean; answers: boolean; answersFrom: string | null };
  review: ReviewQuestion[];
}

export interface ReviewQuestion {
  index: number;
  type: QuestionType;
  text: string;
  options: string[];
  points: number;
  correctIndex?: number;
  correctIndexes?: number[];
  explanation?: string;
  selectedIndex: number | null;
  selectedIndexes: number[];
  /** Missing when the answers are hidden. */
  isCorrect?: boolean;
  isFlagged: boolean;
}

export interface DashboardStats {
  examsTaken: number;
  avgScore: number;
  passed: number;
  studyHours: number;
}

export interface RecentAttempt {
  _id: string;
  exam: string | null; // null if the exam was deleted
  examTitle: string;
  category: string;
  emoji: string;
  /** Missing (with scoreHidden) when the exam hides scores. */
  score?: number;
  passed?: boolean;
  scoreHidden?: boolean;
  submittedAt: string;
  timeTakenSeconds: number;
}

export type PdfKind = "answer-sheet" | "booklet" | "answer-key";

export interface OfflineSession {
  _id: string;
  exam: string;
  name: string;
  date?: string;
  examTitle: string;
  examEmoji?: string;
  passingScore: number;
  duration: number;
  versions: string[];
  questionCount: number;
  createdAt: string;
  sheetCount: number;
  avgScore: number;
  passedCount: number;
  reviewCount: number;
}

export interface OfflineSessionFull extends OfflineSession {
  variants: { letter: string; questions: InstructorQuestion[] }[];
}

export interface SheetInput {
  variant: string;
  studentName?: string;
  answers: Answer[];
}

export interface OfflineSheet {
  _id: string;
  number: number;
  variant: string;
  studentName: string;
  answers: Answer[];
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  source: "manual" | "scan";
  status: "graded" | "needs_review";
  createdAt: string;
}

/** How a student did on one question; null = not in that attempt (added later). */
export type Mark = "correct" | "wrong" | "blank" | null;

export interface ResultRow {
  attemptId: string;
  attemptNumber: number;
  student: { name: string; email: string; isGuest: boolean };
  status: AttemptStatus;
  startedAt: string;
  submittedAt?: string;
  timeTakenSeconds: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  violationCount: number;
  /** One per exam question, in exam order; empty while in progress. */
  marks: Mark[];
}

export type ResultSort = "recent" | "name" | "score";

/** Exam-wide stats: loaded once, while the rows are paged. */
export interface ResultsSummary {
  exam: { _id: string; title: string; passingScore: number };
  questions: (InstructorQuestion & { _id: string })[];
  students: number;
  attempts: number;
  finished: number;
  passed: number;
  averageScore: number | null;
  /** Per question: % of finished attempts that got it right. */
  pctCorrect: (number | null)[];
}

export interface ResultsPage {
  rows: ResultRow[];
  total: number;
  page: number;
  pages: number;
}

export interface DocxIssue {
  /** 1-based question position in the document; 0 = not tied to a question. */
  question: number;
  message: string;
}

export interface DocxImport {
  questions: QuestionInput[];
  errors: DocxIssue[];
  warnings: DocxIssue[];
}

export interface SeatingRoom {
  name: string;
  capacity: number;
}

export interface SeatingStudent {
  lastName: string;
  firstName: string;
  className: string;
}

export interface SeatingStudents {
  total: number;
  classes: { name: string; count: number }[];
  issues: { sheet: string; row?: number; message: string }[];
}

export interface RoomList extends SeatingRoom {
  students: SeatingStudent[];
}

export type SchoolStatus = "pending" | "active" | "suspended";
export type SchoolRole = "owner" | "teacher";
export type MemberStatus = "pending" | "active" | "rejected" | "removed";

export interface SchoolSocials {
  instagram?: string;
  telegram?: string;
  facebook?: string;
  website?: string;
}

/** An uploaded image: a large copy and a 480px one. URLs are relative (/uploads/...). */
export interface ImageRef {
  url: string;
  smallUrl: string;
  width: number;
  height: number;
}

export type SchoolImageField = "logo" | "cover";

/** The look of a school's public site. Every template shows the same pages. */
export const SCHOOL_TEMPLATES = ["classic", "smart", "prestige", "playful"] as const;
export type SchoolTemplate = (typeof SCHOOL_TEMPLATES)[number];

/** A school's public profile. */
export interface School {
  _id: string;
  name: string;
  subdomain: string;
  status?: SchoolStatus;
  description: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  socials: SchoolSocials;
  /** Shown where there is no logo. */
  emoji: string;
  logo?: ImageRef | null;
  cover?: ImageRef | null;
  primaryColor: string;
  /** Missing on schools saved before templates existed: they use "classic". */
  template?: SchoolTemplate;
  createdAt: string;
  /** e.g. https://lyceum12.bilim.biz (on /schools/me). */
  url?: string;
}

export type SchoolBrief = Pick<School, "name" | "subdomain" | "emoji" | "logo">;

export interface SchoolInput {
  name: string;
  subdomain: string;
  city?: string;
}

export type SchoolUpdate = Partial<
  Pick<School, "name" | "description" | "city" | "address" | "phone" | "email" | "socials" | "emoji" | "primaryColor" | "template">
>;

export interface SubdomainCheck {
  subdomain: string;
  available: boolean;
  reason: "format" | "reserved" | "taken" | null;
  message: string | null;
}

export interface PendingRequest {
  _id: string;
  requestedAt: string;
  school: SchoolBrief;
}

export interface MySchool {
  school: School | null;
  membership: { _id: string; role: SchoolRole; joinedVia: "owner" | "code" | "invite" } | null;
  pendingRequest: PendingRequest | null;
}

export interface JoinCode {
  code: string;
  enabled: boolean;
  expiresAt: string | null;
  /** 0 = unlimited. */
  maxUses: number;
  uses: number;
}

export interface SchoolMember {
  _id: string;
  role: SchoolRole;
  status: MemberStatus;
  joinedVia: "owner" | "code" | "invite";
  requestedAt: string;
  decidedAt: string | null;
  user: Pick<User, "_id" | "firstName" | "lastName" | "email" | "avatar" | "role"> | null;
}

export interface SchoolInvite {
  _id: string;
  email: string;
  expiresAt: string;
  createdAt: string;
}

export interface InvitePreview {
  school: SchoolBrief;
  /** Partly hidden, e.g. a***@mail.com */
  email: string;
  expiresAt: string;
}

export interface AdminSchool extends School {
  status: SchoolStatus;
  owner: Pick<User, "_id" | "firstName" | "lastName" | "email"> | null;
  memberCount: number;
  url: string;
}

/** What /public/schools/:subdomain returns. */
export interface PublicSchool {
  school: School;
  teacherCount: number;
  exams: Exam[];
}
