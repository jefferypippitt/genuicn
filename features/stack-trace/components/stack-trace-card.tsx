"use client";

import { useEffect, useState } from "react";
import { CARD_SURFACE } from "@/lib/card-frame";
import { cn } from "@/lib/utils";
import { highlightCode } from "@/features/code-block/code-block-highlight";
import { normalizeLanguage } from "@/features/code-block/code-block-schema";
import {
  cleanPath,
  failingFrameIndex,
  fixParts,
  foldLibraryFrames,
  frameLine,
  frameLocation,
  isLibraryFrame,
  newestFirst,
  sourceLanguage,
  sourceStart,
  splitError,
  traceText,
} from "@/features/stack-trace/stack-trace-schema";
import type { CSSProperties } from "react";
import type {
  CodeLine,
  CodeToken,
} from "@/features/code-block/code-block-highlight";
import type {
  StackFrame,
  StackSource,
} from "@/features/stack-trace/stack-trace-schema";

const COPIED_MS = 1600;

const ICON_BUTTON =
  "focus-visible:ring-ring text-muted-foreground hover:text-foreground hover:bg-background flex size-7 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-40";

const ERROR_TEXT = "text-red-700 dark:text-red-400";

const SECTION_LABEL = "text-muted-foreground px-4 pb-1.5 text-xs";

interface Highlighted {
  readonly key: string;
  readonly lines: CodeLine[] | null;
}

type TokenStyle = CSSProperties & {
  "--shiki-light"?: string;
  "--shiki-dark"?: string;
};

function tokenStyle(token: CodeToken): TokenStyle {
  return { "--shiki-dark": token.dark, "--shiki-light": token.light };
}

// Inline icons, so the card installs without an icon library.
const ErrorIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className={cn("size-4 shrink-0", ERROR_TEXT)}
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4" />
    <path d="M12 16h.01" />
  </svg>
);

const CopyIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="size-3.5"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="14" height="14" x="8" y="8" rx="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

const CheckIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="size-3.5 text-emerald-600 dark:text-emerald-400"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const UnfoldIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="size-3.5"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m7 15 5 5 5-5" />
    <path d="m7 9 5-5 5 5" />
  </svg>
);

const BulbIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="size-4 shrink-0 text-amber-600 dark:text-amber-300"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </svg>
);

function useCopy(text: string) {
  const [isCopied, setIsCopied] = useState(false);
  useEffect(() => {
    // Runs on every change; resetting an already-false flag is a no-op.
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
    } catch {
      setIsCopied(false);
    }
  };
  return { copy, isCopied };
}

/**
Shiki's tokens for the source, once the model has finished writing it.
*/
function useHighlighted(code: string, language: string, isStreaming: boolean) {
  const [result, setResult] = useState<Highlighted | null>(null);
  const key = `${language}\n${code}`;
  useEffect(() => {
    let isCancelled = false;
    const run = async () => {
      let lines: CodeLine[] | null;
      try {
        lines = await highlightCode(code, language);
      } catch {
        lines = null;
      }
      if (!isCancelled) {
        setResult({ key, lines });
      }
    };
    if (!isStreaming && code) {
      run();
    }
    return () => {
      isCancelled = true;
    };
  }, [key, code, language, isStreaming]);
  return result?.key === key ? result.lines : null;
}

/**
The error's type, the Writing… note while the model writes, and the copy button for the whole trace.
*/
const TraceHeader = ({
  name,
  copyText,
  streaming,
}: {
  readonly name: string;
  readonly copyText: string;
  readonly streaming: boolean;
}) => {
  const { copy, isCopied } = useCopy(copyText);
  return (
    <figcaption className="bg-muted/50 flex h-10 items-center gap-2 pr-1.5 pl-3">
      <ErrorIcon />
      <span className={cn("min-w-0 truncate font-mono text-xs", ERROR_TEXT)}>
        {name}
      </span>
      <span className="ml-auto" />
      {streaming ? (
        <span className="text-muted-foreground shrink-0 text-xs">Writing…</span>
      ) : null}
      <button
        type="button"
        disabled={streaming || copyText === ""}
        onClick={copy}
        aria-label={isCopied ? "Copied" : "Copy the stack trace"}
        className={ICON_BUTTON}
      >
        {isCopied ? <CheckIcon /> : <CopyIcon />}
      </button>
      <span className="sr-only" aria-live="polite">
        {isCopied ? "Copied to clipboard" : ""}
      </span>
    </figcaption>
  );
};

/**
The code around the failing line, highlighted for its language, with the failing line marked.
*/
const SourceView = ({
  source,
  frame,
  language,
  streaming,
}: {
  readonly source: StackSource;
  readonly frame: StackFrame | undefined;
  readonly language: string;
  readonly streaming: boolean;
}) => {
  const code = source.code?.trimEnd() ?? "";
  const tokens = useHighlighted(code, language, streaming);
  const lines = code.split("\n");
  const start = sourceStart(source);
  const failing = frameLine(frame);
  const gutter = `calc(${String(start + lines.length).length}ch + 1rem)`;
  const file = cleanPath(frame?.file);
  return (
    <div className="py-3">
      <p className={cn(SECTION_LABEL, "truncate font-mono")}>
        {file ? frameLocation(frame ?? {}) : "Source"}
      </p>
      <pre className="overflow-x-auto font-mono text-[13px] leading-5">
        <code className="block w-max min-w-full">
          {lines.map((text, index) => {
            const number = start + index;
            const isFailing = number === failing;
            const lineTokens = tokens?.[index];
            return (
              <span
                key={number}
                className={cn("flex pr-4", isFailing && "bg-red-500/10")}
              >
                <span
                  aria-hidden
                  className={cn(
                    "shrink-0 pr-3 text-right tabular-nums select-none",
                    isFailing ? ERROR_TEXT : "text-muted-foreground/60"
                  )}
                  style={{ width: gutter }}
                >
                  {number}
                </span>
                <span className="min-w-0">
                  {lineTokens
                    ? lineTokens.map((token, at) => (
                        <span
                          key={at}
                          style={tokenStyle(token)}
                          className="text-(--shiki-light) dark:text-(--shiki-dark)"
                        >
                          {token.text}
                        </span>
                      ))
                    : text}
                  {isFailing ? (
                    <span className="sr-only"> (the line that failed)</span>
                  ) : null}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
};

const FrameRowView = ({
  frame,
  isFailing,
}: {
  readonly frame: StackFrame;
  readonly isFailing: boolean;
}) => {
  const isLibrary = isLibraryFrame(frame);
  return (
    <li
      className={cn(
        "flex min-w-0 items-baseline gap-2 px-4 py-1",
        isFailing && "bg-red-500/10"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 shrink-0 -translate-y-px rounded-full",
          isFailing ? "bg-red-500" : "bg-transparent"
        )}
      />
      <span
        className={cn(
          "shrink-0 font-mono text-[13px]",
          isLibrary && "text-muted-foreground"
        )}
      >
        {frame.function || "<anonymous>"}
      </span>
      <span className="text-muted-foreground min-w-0 truncate font-mono text-xs">
        {frameLocation(frame)}
      </span>
      {isFailing ? <span className="sr-only">(where it failed)</span> : null}
    </li>
  );
};

function foldLabel(count: number): string {
  return count === 1 ? "Show 1 library frame" : `Show ${count} library frames`;
}

/**
The calls that led to the error, newest first, with library frames folded so the user's own code stands out.
*/
const FrameList = ({
  frames,
  failingIndex,
}: {
  readonly frames: readonly StackFrame[];
  readonly failingIndex: number;
}) => {
  const [unfolded, setUnfolded] = useState<ReadonlySet<number>>(
    () => new Set()
  );
  const unfold = (at: number) =>
    setUnfolded((current) => {
      const next = new Set(current);
      next.add(at);
      return next;
    });
  return (
    <div className="py-3">
      <p className={SECTION_LABEL}>
        {frames.length === 1 ? "1 call" : `${frames.length} calls`}, newest
        first
      </p>
      <ol>
        {foldLibraryFrames(frames, unfolded).map((row) =>
          row.type === "fold" ? (
            <li key={`fold-${row.at}`}>
              <button
                type="button"
                onClick={() => unfold(row.at)}
                className="focus-visible:ring-ring text-muted-foreground hover:text-foreground hover:bg-muted/50 flex w-full items-center gap-2 px-4 py-1 text-left text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
              >
                <UnfoldIcon />
                {foldLabel(row.frames.length)}
              </button>
            </li>
          ) : (
            <FrameRowView
              key={`frame-${row.index}`}
              frame={row.frame}
              isFailing={row.index === failingIndex}
            />
          )
        )}
      </ol>
    </div>
  );
};

const FixView = ({ fix }: { readonly fix: string }) => (
  <div className="flex gap-2.5 px-4 py-3">
    <BulbIcon />
    <div className="flex min-w-0 flex-col gap-0.5 text-sm">
      <p className="text-muted-foreground text-xs">Likely fix</p>
      <p className="text-pretty">
        {fixParts(fix).map((part, index) =>
          part.isCode ? (
            <code
              key={index}
              className="bg-muted rounded-[4px] px-1 py-px font-mono text-[12.5px]"
            >
              {part.text}
            </code>
          ) : (
            <span key={index}>{part.text}</span>
          )
        )}
      </p>
    </div>
  </div>
);

/**
A stack trace for chat replies: the error, the line that failed, the calls that led to it with library frames folded, and a likely fix.
*/
export default function StackTraceCard({
  error,
  frames,
  language,
  source,
  suggestedFix,
  streaming = false,
  className,
}: {
  /**
  The error's first line, like `TypeError: x is undefined`.
  */
  readonly error?: string;
  /**
  The calls, newest first.
  */
  readonly frames?: readonly StackFrame[] | null;
  readonly language?: string | null;
  /**
  The code around the failing line, when the user shared it.
  */
  readonly source?: StackSource | null;
  readonly suggestedFix?: string | null;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  const printed = (frames ?? []).filter(Boolean);
  const headline = splitError(error);
  const ownFrame = printed.find((frame) => !isLibraryFrame(frame));
  const lang = normalizeLanguage(sourceLanguage(language, ownFrame));
  const calls = newestFirst(printed, lang);
  const failingIndex = failingFrameIndex(calls);
  const failingFrame = failingIndex === -1 ? undefined : calls[failingIndex];
  const fix = suggestedFix?.trim() ?? "";
  const hasSource = Boolean(source?.code?.trim());
  const copyText = error?.trim() ? traceText(error.trim(), calls, lang) : "";

  return (
    <figure
      aria-busy={streaming}
      className={cn(
        CARD_SURFACE,
        "col-span-full w-full max-w-2xl divide-y overflow-hidden rounded-2xl",
        className
      )}
    >
      <TraceHeader
        name={headline.name ?? "Error"}
        copyText={copyText}
        streaming={streaming}
      />
      <p className="px-4 py-3 font-mono text-[13px] leading-5 break-words whitespace-pre-wrap">
        {headline.message || (streaming ? "…" : "")}
      </p>
      {hasSource && source ? (
        <SourceView
          source={source}
          frame={failingFrame}
          language={lang}
          streaming={streaming}
        />
      ) : null}
      {calls.length > 0 ? (
        <FrameList frames={calls} failingIndex={failingIndex} />
      ) : null}
      {fix ? <FixView fix={fix} /> : null}
    </figure>
  );
}
