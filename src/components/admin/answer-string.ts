import type { Answer, QuestionType } from "@/lib/api";

const LETTERS = "ABCDEF";
const BLANK = new Set(["-", ".", "_", "0"]);
// Cyrillic letters that look like Latin ones, for teachers typing on a Russian/Kyrgyz layout
const LOOKALIKES: Record<string, string> = { "А": "A", "В": "B", "С": "C", "Е": "E" };

interface SheetQuestion {
  type: QuestionType;
  options: string[];
}

/** A problem with the typed answers; the form words it in the page's language. */
export type AnswerError =
  | { kind: "tooMany"; entered: number; total: number }
  | { kind: "notOption"; question: number; letters: string; last: string }
  | { kind: "oneOnly"; question: number };

export interface ParsedAnswers {
  answers: Answer[];
  /** Per question: the letters recognised, "" for blank */
  letters: string[];
  errors: AnswerError[];
}

/**
 * "BADC-A" (one letter per question), or "B AC D - A" with separators when a question
 * has several answers. "-" (or "." "_" "0") leaves a question blank.
 */
export function parseAnswerString(input: string, questions: SheetQuestion[]): ParsedAnswers {
  const normalised = [...input.toUpperCase()].map(ch => LOOKALIKES[ch] ?? ch).join("").trim();
  const tokens = !normalised ? [] : /[\s,;]/.test(normalised) ? normalised.split(/[\s,;]+/).filter(Boolean) : [...normalised];

  const errors: AnswerError[] = [];
  if (tokens.length > questions.length) {
    errors.push({ kind: "tooMany", entered: tokens.length, total: questions.length });
  }

  const answers: Answer[] = [];
  const letters = questions.map((q, i) => {
    const token = tokens[i];
    if (token === undefined || BLANK.has(token)) return "";
    const picked = [...new Set(token)].sort();
    const bad = picked.filter(l => {
      const idx = LETTERS.indexOf(l);
      return idx < 0 || idx >= q.options.length;
    });
    if (bad.length) {
      errors.push({ kind: "notOption", question: i + 1, letters: bad.join(""), last: LETTERS[q.options.length - 1] });
      return token;
    }
    if (q.type === "single" && picked.length > 1) {
      errors.push({ kind: "oneOnly", question: i + 1 });
      return token;
    }
    const idx = picked.map(l => LETTERS.indexOf(l));
    answers.push(q.type === "multiple" ? { questionIndex: i, selectedIndexes: idx } : { questionIndex: i, selectedIndex: idx[0] });
    return picked.join("");
  });

  return { answers, letters, errors };
}

/** The reverse, for editing a saved sheet. */
export function answersToString(answers: Answer[], questions: SheetQuestion[]): string {
  const byIndex = new Map(answers.map(a => [a.questionIndex, a]));
  return questions
    .map((q, i) => {
      const a = byIndex.get(i);
      const idx = q.type === "multiple" ? a?.selectedIndexes ?? [] : a?.selectedIndex != null ? [a.selectedIndex] : [];
      return idx.length ? idx.map(n => LETTERS[n]).join("") : "-";
    })
    .join(" ");
}
