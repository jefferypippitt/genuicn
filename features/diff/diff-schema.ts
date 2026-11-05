export type DiffKind = "add" | "remove" | "context" | "pending";

/**
A range of characters inside a line that changed, for the word-level highlight on a line the change only edited.
*/
export interface Emphasis {
  readonly start: number;
  readonly end: number;
}

export interface DiffLine {
  readonly kind: DiffKind;
  readonly text: string;
  /**
  The line's number in the old and the new file; null on the side it isn't in.
  */
  readonly oldNumber: number | null;
  readonly newNumber: number | null;
  /**
  Where the line sits in `before` and `after`, to find its highlighted tokens.
  */
  readonly oldIndex: number | null;
  readonly newIndex: number | null;
  readonly emphasis: Emphasis | null;
}

/**
Past this many cells the middle of the diff is too big to line up exactly, so the card shows it as all removed then all added. Snippets in a chat never get near it.
*/
const MAX_CELLS = 4_000_000;

/**
An edit that rewrites more than this share of a line gets no word-level highlight: the whole line changed, and marking most of it says nothing.
*/
const MAX_EMPHASIS_SHARE = 0.7;

export function splitLines(code: string | null | undefined): string[] {
  return code
    ? code.replaceAll(/\r\n?/gu, "\n").replace(/\n$/u, "").split("\n")
    : [];
}

type Op =
  | {
      readonly kind: "context";
      readonly oldIndex: number;
      readonly newIndex: number;
    }
  | { readonly kind: "remove"; readonly oldIndex: number }
  | { readonly kind: "add"; readonly newIndex: number };

/**
The longest common subsequence of two line lists, as edit operations in order. Each gap lists its removed lines before its added ones, the way git prints them.
*/
function lineUpMiddle(
  before: readonly string[],
  after: readonly string[],
  oldOffset: number,
  newOffset: number
): Op[] {
  const rows = before.length;
  const cols = after.length;
  if (rows * cols > MAX_CELLS) {
    return [
      ...before.map((_, index) => ({
        kind: "remove" as const,
        oldIndex: oldOffset + index,
      })),
      ...after.map((_, index) => ({
        kind: "add" as const,
        newIndex: newOffset + index,
      })),
    ];
  }
  // lengths[i][j]: the LCS of before[i..] and after[j..], one flat array.
  const width = cols + 1;
  const lengths = new Uint32Array((rows + 1) * width);
  for (let row = rows - 1; row >= 0; row -= 1) {
    for (let col = cols - 1; col >= 0; col -= 1) {
      lengths[row * width + col] =
        before[row] === after[col]
          ? lengths[(row + 1) * width + col + 1] + 1
          : Math.max(
              lengths[(row + 1) * width + col],
              lengths[row * width + col + 1]
            );
    }
  }
  const ops: Op[] = [];
  let row = 0;
  let col = 0;
  let removed: Op[] = [];
  let added: Op[] = [];
  const flush = () => {
    ops.push(...removed, ...added);
    removed = [];
    added = [];
  };
  while (row < rows || col < cols) {
    if (row < rows && col < cols && before[row] === after[col]) {
      flush();
      ops.push({
        kind: "context",
        newIndex: newOffset + col,
        oldIndex: oldOffset + row,
      });
      row += 1;
      col += 1;
    } else if (
      col >= cols ||
      (row < rows &&
        lengths[(row + 1) * width + col] >= lengths[row * width + col + 1])
    ) {
      removed.push({ kind: "remove", oldIndex: oldOffset + row });
      row += 1;
    } else {
      added.push({ kind: "add", newIndex: newOffset + col });
      col += 1;
    }
  }
  flush();
  return ops;
}

function lineUp(before: readonly string[], after: readonly string[]): Op[] {
  let prefix = 0;
  while (
    prefix < before.length &&
    prefix < after.length &&
    before[prefix] === after[prefix]
  ) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const same = (count: number, oldStart: number, newStart: number): Op[] =>
    Array.from({ length: count }, (_, index) => ({
      kind: "context" as const,
      newIndex: newStart + index,
      oldIndex: oldStart + index,
    }));
  return [
    ...same(prefix, 0, 0),
    ...lineUpMiddle(
      before.slice(prefix, before.length - suffix),
      after.slice(prefix, after.length - suffix),
      prefix,
      prefix
    ),
    ...same(suffix, before.length - suffix, after.length - suffix),
  ];
}

/**
The part of a line an edit changed: everything between the longest shared start and the longest shared end. Null when the edit rewrote most of the line.
*/
export function changedRange(
  oldText: string,
  newText: string
): { readonly old: Emphasis; readonly new: Emphasis } | null {
  const shortest = Math.min(oldText.length, newText.length);
  let start = 0;
  while (start < shortest && oldText[start] === newText[start]) {
    start += 1;
  }
  let end = 0;
  while (
    end < shortest - start &&
    oldText[oldText.length - 1 - end] === newText[newText.length - 1 - end]
  ) {
    end += 1;
  }
  const oldRange = { end: oldText.length - end, start };
  const newRange = { end: newText.length - end, start };
  const longest = Math.max(oldText.length, newText.length);
  const changed = Math.max(
    oldRange.end - oldRange.start,
    newRange.end - newRange.start
  );
  return longest === 0 ||
    changed === 0 ||
    changed / longest > MAX_EMPHASIS_SHARE
    ? null
    : { new: newRange, old: oldRange };
}

/**
Pairs each run of removed lines with the added run right after it, line by line, and marks what each pair changed.
*/
function emphasize(lines: DiffLine[]): DiffLine[] {
  const result = [...lines];
  let index = 0;
  while (index < result.length) {
    const removeStart = index;
    while (index < result.length && result[index].kind === "remove") {
      index += 1;
    }
    const addStart = index;
    while (index < result.length && result[index].kind === "add") {
      index += 1;
    }
    const pairs = Math.min(addStart - removeStart, index - addStart);
    for (let pair = 0; pair < pairs; pair += 1) {
      const removed = result[removeStart + pair];
      const added = result[addStart + pair];
      const range = changedRange(removed.text, added.text);
      if (!range) {
        continue;
      }

      result[removeStart + pair] = { ...removed, emphasis: range.old };
      result[addStart + pair] = { ...added, emphasis: range.new };
    }
    if (index === removeStart) {
      index += 1;
    }
  }
  return result;
}

/**
The line-by-line diff of two versions of a file, numbered from `startLine` on both sides.

While the model is still writing `after` (`isPartial`), the old lines past the last one it has matched aren't removed yet, just not reached: they come back as `pending`, after everything else, so the new version reads as writing over the old one.
*/
export function diffLines(
  before: readonly string[],
  after: readonly string[],
  { startLine = 1, isPartial = false } = {}
): DiffLine[] {
  const ops = lineUp(before, after);
  const lastContext = ops.findLastIndex((op) => op.kind === "context");
  const lines: DiffLine[] = [];
  const pending: DiffLine[] = [];
  for (const [index, op] of ops.entries()) {
    const oldIndex = op.kind === "add" ? null : op.oldIndex;
    const newIndex = op.kind === "remove" ? null : op.newIndex;
    const line: DiffLine = {
      emphasis: null,
      kind: op.kind,
      newIndex,
      newNumber: newIndex === null ? null : startLine + newIndex,
      oldIndex,
      oldNumber: oldIndex === null ? null : startLine + oldIndex,
      text: op.kind === "add" ? after[op.newIndex] : before[op.oldIndex],
    };
    if (isPartial && op.kind === "remove" && index > lastContext) {
      pending.push({ ...line, kind: "pending" });
    } else {
      lines.push(line);
    }
  }
  return [...emphasize(lines), ...pending];
}

export function countChanges(lines: readonly DiffLine[]): {
  readonly added: number;
  readonly removed: number;
} {
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.kind === "add") {
      added += 1;
    } else if (line.kind === "remove") {
      removed += 1;
    }
  }
  return { added, removed };
}

export type DiffRow =
  | { readonly type: "line"; readonly line: DiffLine }
  | {
      readonly type: "fold";
      /**
      The index of the fold's first line in the diff: stable while the diff is, so it names the fold.
      */
      readonly at: number;
      readonly lines: readonly DiffLine[];
    };

/**
Unchanged lines kept around each change, the way `git diff` shows three.
*/
export const CONTEXT_LINES = 3;

/**
The rows to show: every change with CONTEXT_LINES of unchanged code around it, and each longer unchanged run folded into one row. A fold of a single line would take as much room as the line, so short runs stay open.
*/
export function foldContext(
  lines: readonly DiffLine[],
  expanded: ReadonlySet<number> = new Set()
): DiffRow[] {
  const shown = new Set<number>();
  for (const [index, line] of lines.entries()) {
    if (line.kind === "context") {
      continue;
    }
    const from = Math.max(0, index - CONTEXT_LINES);
    const to = Math.min(lines.length - 1, index + CONTEXT_LINES);
    for (let near = from; near <= to; near += 1) {
      shown.add(near);
    }
  }
  const hasChange = lines.some((line) => line.kind !== "context");
  const rows: DiffRow[] = [];
  let index = 0;
  while (index < lines.length) {
    if (!hasChange || shown.has(index)) {
      rows.push({ line: lines[index], type: "line" });
      index += 1;
      continue;
    }
    const at = index;
    while (index < lines.length && !shown.has(index)) {
      index += 1;
    }
    const run = lines.slice(at, index);
    if (run.length < 2 || expanded.has(at)) {
      rows.push(...run.map((line) => ({ line, type: "line" as const })));
    } else {
      rows.push({ at, lines: run, type: "fold" });
    }
  }
  return rows;
}
