"use client";

import { useEffect, useState } from "react";
import { CARD_SURFACE } from "@/lib/card-frame";
import { cn } from "@/lib/utils";
import { highlightCode } from "@/features/code-block/code-block-highlight";
import {
  languageFromFilename,
  languageLook,
  normalizeLanguage,
} from "@/features/code-block/code-block-schema";
import {
  countChanges,
  diffLines,
  foldContext,
  splitLines,
} from "@/features/diff/diff-schema";
import type { CSSProperties } from "react";
import type {
  CodeLine,
  CodeToken,
} from "@/features/code-block/code-block-highlight";
import type { DiffKind, DiffLine, Emphasis } from "@/features/diff/diff-schema";

const COPIED_MS = 1600;

const ICON_BUTTON =
  "focus-visible:ring-ring text-muted-foreground hover:text-foreground hover:bg-background flex size-7 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-40";

/**
The diff follows the page's theme, like the code block: green for added lines and red for removed ones, each a little stronger on the words a line's edit changed.
*/
const ROW_TONE: Record<DiffKind, string> = {
  add: "bg-emerald-500/10",
  context: "",
  pending: "opacity-45",
  remove: "bg-red-500/10",
};

const MUTED = "text-muted-foreground/60";

const MARK_TONE: Record<DiffKind, string> = {
  add: "text-emerald-700 dark:text-emerald-400",
  context: MUTED,
  pending: MUTED,
  remove: "text-red-700 dark:text-red-400",
};

const NUMBER_TONE: Record<DiffKind, string> = {
  add: "text-emerald-700/70 dark:text-emerald-400/70",
  context: MUTED,
  pending: MUTED,
  remove: "text-red-700/70 dark:text-red-400/70",
};

const EMPHASIS_TONE: Partial<Record<DiffKind, string>> = {
  add: "rounded-[3px] bg-emerald-500/25",
  remove: "rounded-[3px] bg-red-500/25",
};

const MARK: Record<DiffKind, string> = {
  add: "+",
  context: " ",
  pending: " ",
  remove: "-",
};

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
Shiki's tokens for one side of the diff, once the model has finished writing it. Each side is highlighted whole, so a line's colors match the file it's in.
*/
function useHighlighted(code: string, language: string, isStreaming: boolean) {
  const [result, setResult] = useState<Highlighted | null>(null);
  const key = `${language}\n${code}`;
  useEffect(() => {
    let isCancelled = false;
    const run = async () => {
      let lines: CodeLine[] | null;
      try {
        lines = await highlightCode(splitLines(code).join("\n"), language);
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

interface Segment {
  readonly text: string;
  readonly token: CodeToken | null;
  readonly isEmphasized: boolean;
}

/**
A line's tokens cut at the edges of its changed words, so each piece keeps its color and the changed ones get a background.
*/
function segmentsOf(
  text: string,
  tokens: CodeLine | undefined,
  emphasis: Emphasis | null
): Segment[] {
  const source: readonly (CodeToken | null)[] = tokens ?? [null];
  const segments: Segment[] = [];
  let offset = 0;
  for (const token of source) {
    const tokenText = token ? token.text : text;
    const cuts = [0, tokenText.length];
    if (emphasis) {
      for (const edge of [emphasis.start, emphasis.end]) {
        const at = edge - offset;
        if (at > 0 && at < tokenText.length) {
          cuts.push(at);
        }
      }
    }
    cuts.sort((left, right) => left - right);
    for (let index = 0; index < cuts.length - 1; index += 1) {
      const from = cuts[index];
      const to = cuts[index + 1];
      if (to <= from) {
        continue;
      }
      const start = offset + from;
      segments.push({
        isEmphasized:
          emphasis !== null && start >= emphasis.start && start < emphasis.end,
        text: tokenText.slice(from, to),
        token,
      });
    }
    offset += tokenText.length;
  }
  return segments;
}

const LineText = ({
  line,
  tokens,
}: {
  readonly line: DiffLine;
  readonly tokens: CodeLine | undefined;
}) => (
  <>
    {segmentsOf(line.text, tokens, line.emphasis).map((segment, index) => (
      <span
        key={index}
        style={segment.token ? tokenStyle(segment.token) : undefined}
        className={cn(
          segment.token && "text-(--shiki-light) dark:text-(--shiki-dark)",
          segment.isEmphasized && EMPHASIS_TONE[line.kind]
        )}
      >
        {segment.text}
      </span>
    ))}
  </>
);

/**
The model's cursor: a block that blinks at the end of the code while it is still being written.
*/
const Caret = () => (
  <span
    aria-hidden
    className="bg-foreground/70 ml-px inline-block h-[1.1em] w-[0.55em] animate-pulse align-text-bottom motion-reduce:animate-none"
  />
);

const Row = ({
  line,
  tokens,
  gutter,
  hasCaret,
}: {
  readonly line: DiffLine;
  readonly tokens: CodeLine | undefined;
  readonly gutter: string;
  readonly hasCaret: boolean;
}) => (
  <span className={cn("flex pr-4", ROW_TONE[line.kind])}>
    <span
      aria-hidden
      className={cn(
        "shrink-0 pr-2 text-right tabular-nums select-none",
        NUMBER_TONE[line.kind]
      )}
      style={{ width: gutter }}
    >
      {line.oldNumber ?? ""}
    </span>
    <span
      aria-hidden
      className={cn(
        "shrink-0 pr-2 text-right tabular-nums select-none",
        NUMBER_TONE[line.kind]
      )}
      style={{ width: gutter }}
    >
      {line.newNumber ?? ""}
    </span>
    <span
      className={cn(
        "w-5 shrink-0 text-center select-none",
        MARK_TONE[line.kind]
      )}
    >
      {MARK[line.kind]}
    </span>
    <span className="min-w-0">
      <LineText line={line} tokens={tokens} />
      {hasCaret ? <Caret /> : null}
    </span>
  </span>
);

function foldLabel(lines: readonly DiffLine[]): string {
  const first = lines[0]?.newNumber;
  const last = lines.at(-1)?.newNumber;
  const noun = lines.length === 1 ? "line" : "lines";
  return first && last
    ? `Show ${lines.length} unchanged ${noun}, ${first} to ${last}`
    : `Show ${lines.length} unchanged ${noun}`;
}

/**
The line the model is writing: the end of the new code once it has started, the end of the old code before that.
*/
function caretLine(lines: readonly DiffLine[], updatedCount: number) {
  return updatedCount > 0
    ? lines.findLast((line) => line.newIndex === updatedCount - 1)
    : lines.at(-1);
}

const Stat = ({
  added,
  removed,
}: {
  readonly added: number;
  readonly removed: number;
}) => {
  if (added === 0 && removed === 0) {
    return (
      <span className="text-muted-foreground shrink-0 text-xs">No changes</span>
    );
  }
  return (
    <span className="flex shrink-0 gap-1.5 font-mono text-xs tabular-nums">
      <span className="text-emerald-700 dark:text-emerald-400">
        +{added}
        <span className="sr-only"> added</span>
      </span>
      <span className="text-red-700 dark:text-red-400">
        −{removed}
        <span className="sr-only"> removed</span>
      </span>
    </span>
  );
};

function firstLineOf(firstLine: number | null | undefined): number {
  return typeof firstLine === "number" &&
    Number.isSafeInteger(firstLine) &&
    firstLine > 0
    ? firstLine
    : 1;
}

const BADGE = "shrink-0 rounded-sm px-1.5 py-px text-[11px]";

/**
The file's name, whether the change adds or deletes the whole file, the count of lines added and removed, and the copy button for the new version.
*/
const DiffHeader = ({
  name,
  oldCount,
  newCount,
  added,
  removed,
  copyText,
  streaming,
}: {
  readonly name: string;
  readonly oldCount: number;
  readonly newCount: number;
  readonly added: number;
  readonly removed: number;
  readonly copyText: string;
  readonly streaming: boolean;
}) => {
  const { copy, isCopied } = useCopy(copyText);
  const isNewFile = !streaming && oldCount === 0 && newCount > 0;
  const isDeleted = !streaming && newCount === 0 && oldCount > 0;
  return (
    <figcaption className="bg-muted/50 flex h-10 items-center gap-2 border-b pr-1.5 pl-3">
      <span className="min-w-0 truncate font-mono text-xs">{name}</span>
      {isNewFile ? (
        <span
          className={cn(
            BADGE,
            "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          )}
        >
          New file
        </span>
      ) : null}
      {isDeleted ? (
        <span
          className={cn(BADGE, "bg-red-500/15 text-red-700 dark:text-red-400")}
        >
          Deleted
        </span>
      ) : null}
      <span className="ml-auto" />
      {streaming ? (
        <span className="text-muted-foreground shrink-0 text-xs">Writing…</span>
      ) : (
        <Stat added={added} removed={removed} />
      )}
      <button
        type="button"
        disabled={streaming || newCount === 0}
        onClick={copy}
        aria-label={isCopied ? "Copied" : `Copy the new ${name}`}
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
A run of unchanged lines folded into one row; pressing it shows them.
*/
const FoldButton = ({
  lines,
  gutter,
  onUnfold,
}: {
  readonly lines: readonly DiffLine[];
  readonly gutter: string;
  readonly onUnfold: () => void;
}) => (
  <button
    type="button"
    onClick={onUnfold}
    className="focus-visible:ring-ring text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted/70 my-1 flex w-full items-center gap-2 py-1 text-left font-sans text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
  >
    <span
      className="flex shrink-0 justify-center"
      style={{ width: `calc(${gutter} * 2)` }}
    >
      <UnfoldIcon />
    </span>
    {foldLabel(lines)}
  </button>
);

/**
A diff for chat replies: one file's change, the lines added and removed with the words that changed marked, unchanged code folded, and a copy button for the new version.
*/
export default function DiffCard({
  filename,
  language,
  original = "",
  updated = "",
  firstLine,
  streaming = false,
  className,
}: {
  readonly filename?: string | null;
  readonly language?: string | null;
  /**
  The code as it is now.
  */
  readonly original?: string;
  /**
  The same code after the change.
  */
  readonly updated?: string;
  /**
  The line number where `original` starts in the file; 1 when left out.
  */
  readonly firstLine?: number | null;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  const [unfolded, setUnfolded] = useState<ReadonlySet<number>>(
    () => new Set()
  );
  const lang = normalizeLanguage(language ?? languageFromFilename(filename));
  const oldLines = splitLines(original);
  const newLines = splitLines(updated);
  const start = firstLineOf(firstLine);

  const lines = diffLines(oldLines, newLines, {
    isPartial: streaming,
    startLine: start,
  });
  const rows = streaming
    ? lines.map((line) => ({ line, type: "line" as const }))
    : foldContext(lines, unfolded);
  const { added, removed } = countChanges(lines);
  const oldTokens = useHighlighted(original, lang, streaming);
  const newTokens = useHighlighted(updated, lang, streaming);

  const caret = streaming ? caretLine(lines, newLines.length) : undefined;
  const largest = start + Math.max(oldLines.length, newLines.length);
  const gutter = `calc(${String(largest).length}ch + 1rem)`;
  const name = filename?.trim() || `Untitled ${languageLook(lang).label} file`;
  const unfold = (at: number) =>
    setUnfolded((current) => {
      const next = new Set(current);
      next.add(at);
      return next;
    });

  return (
    <figure
      aria-busy={streaming}
      className={cn(
        CARD_SURFACE,
        "col-span-full w-full max-w-2xl overflow-hidden rounded-2xl",
        className
      )}
    >
      <DiffHeader
        name={name}
        oldCount={oldLines.length}
        newCount={newLines.length}
        added={added}
        removed={removed}
        copyText={newLines.join("\n")}
        streaming={streaming}
      />
      <pre className="overflow-x-auto py-2 font-mono text-[13px] leading-5">
        <code className="block w-max min-w-full">
          {streaming && rows.length === 0 ? (
            <span className="flex pr-4">
              <span style={{ width: `calc(${gutter} * 2 + 1.25rem)` }} />
              <Caret />
            </span>
          ) : null}
          {rows.map((row) => {
            if (row.type === "fold") {
              return (
                <FoldButton
                  key={`fold-${row.at}`}
                  lines={row.lines}
                  gutter={gutter}
                  onUnfold={() => unfold(row.at)}
                />
              );
            }
            const { line } = row;
            const tokens =
              line.newIndex === null
                ? oldTokens?.[line.oldIndex ?? -1]
                : newTokens?.[line.newIndex];
            return (
              <Row
                key={`${line.kind}-${line.oldIndex}-${line.newIndex}`}
                line={line}
                tokens={tokens}
                gutter={gutter}
                hasCaret={line === caret}
              />
            );
          })}
        </code>
      </pre>
    </figure>
  );
}
