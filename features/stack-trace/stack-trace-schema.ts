import { languageFromFilename } from "@/features/code-block/code-block-schema";

export interface StackFrame {
  readonly column?: number | null;
  readonly file?: string;
  readonly function?: string | null;
  readonly line?: number | null;
}

export interface StackSource {
  readonly code?: string;
  readonly firstLine?: number | null;
}

export interface ErrorHeadline {
  /**
  The error's type, like TypeError or KeyError; null when the first line doesn't start with one.
  */
  readonly name: string | null;
  readonly message: string;
}

const ERROR_NAME = /^[\w$.]{1,60}$/u;

/**
The trace's first line split into its type and its message, the way a terminal prints them: `TypeError: x is undefined`.
*/
export function splitError(error: string | null | undefined): ErrorHeadline {
  const text = error?.trim() ?? "";
  const colon = text.indexOf(":");
  const name = colon > 0 ? text.slice(0, colon) : "";
  const rest = text.slice(colon + 1);
  const isNamed = ERROR_NAME.test(name) && /^\s/u.test(rest);
  return isNamed
    ? { message: rest.trim(), name }
    : { message: text, name: null };
}

const PATH_PREFIX = /^(?:file:\/\/|webpack-internal:\/\/\/(?:\([^)]*\)\/)?)?/u;

/**
A frame's path the way the user would type it: without `file://`, a bundler's `webpack-internal:///(rsc)/` or a leading `./`.
*/
export function cleanPath(file: string | null | undefined): string {
  const path = (file?.trim() ?? "").replace(PATH_PREFIX, "");
  return path.startsWith("./") ? path.slice(2) : path;
}

/**
Folders that hold a dependency or the language's own code, anywhere in a path.
*/
const LIBRARY_FOLDERS: ReadonlySet<string> = new Set([
  ".cargo",
  ".pnpm",
  "dist-packages",
  "node_modules",
  "rustc",
  "site-packages",
  "vendor",
]);

/**
How a runtime's own frames start: `node:internal/…`, `/usr/lib/python3.12/…`, `java.util.…`, `<anonymous>`.
*/
const LIBRARY_STARTS = [
  /^(?:node|bun|deno):/iu,
  /^internal\//u,
  /^<[^>]*>$/u,
  /^\/usr\/(?:local\/)?(?:lib|go)\//u,
  /^(?:java|javax|jdk|sun|kotlin|scala)\./u,
  /\/go\/pkg\/mod\//u,
] as const;

/**
Whether a frame runs in the language, the runtime or a dependency, which the card folds away so the user's own frames stand out.
*/
export function isLibraryFrame(frame: StackFrame): boolean {
  const file = cleanPath(frame.file).replaceAll("\\", "/");
  if (file === "" || file === "native") {
    return true;
  }
  const folders = file.toLowerCase().split("/");
  return (
    folders.some((folder) => LIBRARY_FOLDERS.has(folder)) ||
    LIBRARY_STARTS.some((pattern) => pattern.test(file))
  );
}

/**
The first frame in the user's own code: where to look first, and the line the source shows.
*/
export function failingFrameIndex(frames: readonly StackFrame[]): number {
  return frames.findIndex((frame) => !isLibraryFrame(frame));
}

function positiveLine(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : null;
}

/**
`app/page.tsx:12:5`, or as much of it as the frame has.
*/
export function frameLocation(frame: StackFrame): string {
  const line = positiveLine(frame.line);
  const column = positiveLine(frame.column);
  const parts = [cleanPath(frame.file) || "unknown"];
  if (line !== null) {
    parts.push(String(line));
    if (column !== null) {
      parts.push(String(column));
    }
  }
  return parts.join(":");
}

export type FrameRow =
  | {
      readonly type: "frame";
      readonly frame: StackFrame;
      readonly index: number;
    }
  | {
      readonly type: "fold";
      readonly at: number;
      readonly frames: readonly StackFrame[];
    };

/**
The frames as rows, with each run of library frames folded into one row unless the user opened it (keyed by the run's first index).
*/
export function foldLibraryFrames(
  frames: readonly StackFrame[],
  unfolded: ReadonlySet<number>
): FrameRow[] {
  const rows: FrameRow[] = [];
  let index = 0;
  while (index < frames.length) {
    if (!isLibraryFrame(frames[index])) {
      rows.push({ frame: frames[index], index, type: "frame" });
      index += 1;
      continue;
    }
    const start = index;
    while (index < frames.length && isLibraryFrame(frames[index])) {
      index += 1;
    }
    if (unfolded.has(start)) {
      for (let at = start; at < index; at += 1) {
        rows.push({ frame: frames[at], index: at, type: "frame" });
      }
    } else {
      rows.push({
        at: start,
        frames: frames.slice(start, index),
        type: "fold",
      });
    }
  }
  return rows;
}

/**
The language to highlight the source in: the model's, or the failing file's.
*/
export function sourceLanguage(
  language: string | null | undefined,
  frame: StackFrame | undefined
): string | null {
  return language?.trim() || languageFromFilename(cleanPath(frame?.file));
}

/**
The languages whose traces print the newest call last, like Python's "most recent call last".
*/
const NEWEST_LAST: ReadonlySet<string> = new Set(["python"]);

/**
The frames newest first, whichever way the language prints them, so the card always reads from where it failed.
*/
export function newestFirst(
  frames: readonly StackFrame[],
  language: string
): readonly StackFrame[] {
  return NEWEST_LAST.has(language) ? frames.toReversed() : frames;
}

/**
The trace as text for the copy button, in the language's own shape: Python's traceback with the newest call last, everything else with the newest call first.
*/
export function traceText(
  error: string,
  frames: readonly StackFrame[],
  language: string | null
): string {
  if (language !== null && NEWEST_LAST.has(language)) {
    const calls = frames.toReversed().map((frame) => {
      const line = positiveLine(frame.line);
      const where = line === null ? "" : `, line ${line}`;
      const name = frame.function ? `, in ${frame.function}` : "";
      return `  File "${cleanPath(frame.file)}"${where}${name}`;
    });
    return ["Traceback (most recent call last):", ...calls, error].join("\n");
  }
  const calls = frames.map((frame) =>
    frame.function
      ? `    at ${frame.function} (${frameLocation(frame)})`
      : `    at ${frameLocation(frame)}`
  );
  return [error, ...calls].join("\n");
}

export interface FixPart {
  readonly text: string;
  readonly isCode: boolean;
}

/**
The fix's text cut at its backticks, so names and short code in it show as code.
*/
export function fixParts(fix: string): FixPart[] {
  return fix
    .split("`")
    .map((text, index) => ({ isCode: index % 2 === 1, text }))
    .filter((part) => part.text !== "");
}

/**
The source's first line number: the model's when it's a real line, otherwise 1.
*/
export function sourceStart(source: StackSource | null | undefined): number {
  return positiveLine(source?.firstLine) ?? 1;
}

export function frameLine(frame: StackFrame | undefined): number | null {
  return positiveLine(frame?.line);
}
