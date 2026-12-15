import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { api, ApiError, type Answer } from "@/lib/api";

/*
 * Keeps a student's answers safe when the network or the server has trouble:
 * a copy on this device, and retries that back off instead of hammering the
 * server when hundreds of students lose the connection at once.
 */

const PREFIX = "bilim:answers:";
/** Copies of attempts nobody came back to are removed after this long. */
const KEEP_MS = 3 * 24 * 60 * 60 * 1000;

type LocalCopy = { rev: number; answers: Answer[]; savedAt: number };

/**
 * Number for each change and save, so the server can drop a save that arrives
 * after a newer one. Based on the clock so it keeps growing across page reloads.
 */
let lastRev = 0;
export const nextRev = () => (lastRev = Math.max(Date.now(), lastRev + 1));

/** Stores the answers on this device; false if storage is blocked or full. */
export function saveLocal(attemptId: string, rev: number, answers: Answer[]) {
  try {
    const copy: LocalCopy = { rev, answers, savedAt: Date.now() };
    localStorage.setItem(PREFIX + attemptId, JSON.stringify(copy));
    return true;
  } catch {
    return false;
  }
}

export function loadLocal(attemptId: string): LocalCopy | null {
  try {
    const raw = localStorage.getItem(PREFIX + attemptId);
    const copy = raw ? (JSON.parse(raw) as LocalCopy) : null;
    return copy && typeof copy.rev === "number" && Array.isArray(copy.answers) ? copy : null;
  } catch {
    return null;
  }
}

export function clearLocal(attemptId: string) {
  try {
    localStorage.removeItem(PREFIX + attemptId);
  } catch {
    // Storage blocked: nothing was kept
  }
}

/** Removes copies of old attempts. */
export function pruneLocal(now = Date.now()) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(PREFIX)) continue;
      const savedAt = (JSON.parse(localStorage.getItem(key) ?? "null") as LocalCopy | null)?.savedAt ?? 0;
      if (now - savedAt > KEEP_MS) localStorage.removeItem(key);
    }
  } catch {
    // Storage blocked or a broken entry: try again next time
  }
}

/**
 * The answers to show when an attempt is opened: this device's copy if it has
 * changes the server never got (a newer revision), otherwise the server's.
 * With per-question timing earlier answers are locked, so only the current
 * question's answer can come from the copy.
 */
export function restoreAnswers(
  attemptId: string,
  server: { answers: Answer[]; answersRev?: number; perQuestionTiming?: boolean; currentQuestion?: number },
): { answers: Answer[]; restored: boolean } {
  const copy = loadLocal(attemptId);
  if (!copy || copy.rev <= (server.answersRev ?? 0)) return { answers: server.answers, restored: false };
  if (!server.perQuestionTiming) return { answers: copy.answers, restored: true };
  const current = server.currentQuestion ?? 0;
  const mine = copy.answers.find(a => a.questionIndex === current);
  if (!mine) return { answers: server.answers, restored: false };
  return { answers: [...server.answers.filter(a => a.questionIndex !== current), mine], restored: true };
}

/** Worth trying again: no connection, timeouts, rate limits and server errors. Other 4xx won't change. */
export const isRetryable = (err: unknown) =>
  !(err instanceof ApiError) || err.status === 0 || err.status === 408 || err.status === 429 || err.status >= 500;

/**
 * Wait before retry number `failures` (1, 2, …): doubles from 1 s up to 30 s,
 * then a random part of it, so students who failed together don't retry together.
 */
export function retryDelay(failures: number, random = Math.random) {
  const cap = Math.min(30_000, 1000 * 2 ** Math.max(0, failures - 1));
  return Math.round(cap / 2 + random() * (cap / 2));
}

/** Failures in a row, and when the next try is allowed. */
export class Backoff {
  failures = 0;
  until = 0;
  get waiting() {
    return Date.now() < this.until;
  }
  /** Records a failure; returns how long to wait. */
  fail() {
    const wait = retryDelay(++this.failures);
    this.until = Date.now() + wait;
    return wait;
  }
  reset() {
    this.failures = 0;
    this.until = 0;
  }
}

/** "local": the server didn't get it yet, but this device has a copy. */
export type SaveState = "idle" | "saving" | "saved" | "error" | "local";

/** Saves soon after a change; also how often a failed save is looked at again. */
const DEBOUNCE_MS = 1200;
const CHECK_MS = 2000;

/**
 * Autosave for the exam room. Each change is kept on this device right away and
 * sent to the server shortly after. Failed saves are retried with backoff (and at
 * once when the browser comes back online). `dirtyRef` is set by the page when the
 * student changes an answer; `onEnded` runs if the server says the attempt is over.
 */
export function useAnswerSync({
  attemptId,
  answers,
  dirtyRef,
  submittedRef,
  onEnded,
}: {
  attemptId: string | undefined;
  answers: Record<number, Answer>;
  dirtyRef: RefObject<boolean>;
  submittedRef: RefObject<boolean>;
  onEnded: () => void;
}) {
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [backoff] = useState(() => new Backoff());
  const answersRef = useRef(answers);
  const kept = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  /** Saves unsaved answers now, unless a retry is still waiting. */
  const flushSave = useCallback(async () => {
    if (!attemptId || !dirtyRef.current || submittedRef.current || backoff.waiting) return;
    dirtyRef.current = false;
    setSaveState("saving");
    try {
      await api.attempts.saveAnswers(attemptId, Object.values(answersRef.current), nextRev());
      backoff.reset();
      setSaveState("saved");
    } catch (err) {
      dirtyRef.current = true;
      if (err instanceof ApiError && err.status === 409) {
        // Already submitted (time ran out, or from another tab)
        submittedRef.current = true;
        onEnded();
        return;
      }
      backoff.fail();
      setSaveState(kept.current ? "local" : "error");
    }
  }, [attemptId, dirtyRef, submittedRef, backoff, onEnded]);

  // Each change: keep a copy here at once, send it shortly
  useEffect(() => {
    if (!dirtyRef.current || !attemptId) return;
    kept.current = saveLocal(attemptId, nextRev(), Object.values(answers));
    const t = setTimeout(flushSave, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [answers, attemptId, dirtyRef, flushSave]);

  // Retries (flushSave does nothing until the backoff allows it), and right away when back online
  useEffect(() => {
    const t = setInterval(flushSave, CHECK_MS);
    const online = () => {
      backoff.reset();
      flushSave();
    };
    window.addEventListener("online", online);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", online);
    };
  }, [flushSave, backoff]);

  return { saveState, flushSave };
}
