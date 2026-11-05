import { describe, expect, it } from "vitest";
import {
  changedRange,
  countChanges,
  diffLines,
  foldContext,
  splitLines,
} from "@/features/diff/diff-schema";

const kinds = (before: string, after: string, isPartial = false) =>
  diffLines(splitLines(before), splitLines(after), { isPartial }).map(
    (line) => `${line.kind[0]} ${line.text}`
  );

describe(diffLines, () => {
  it("lists a gap's removed lines before its added ones", () => {
    expect(kinds("a\nb\nc", "a\nx\ny\nc")).toStrictEqual([
      "c a",
      "r b",
      "a x",
      "a y",
      "c c",
    ]);
  });

  it("numbers each side from the first line", () => {
    const lines = diffLines(["a", "b"], ["a", "c", "b"], { startLine: 10 });

    expect(lines.map((line) => [line.oldNumber, line.newNumber])).toStrictEqual(
      [
        [10, 10],
        [null, 11],
        [11, 12],
      ]
    );
  });

  it("treats a missing original as a new file", () => {
    expect(countChanges(diffLines([], ["a", "b"]))).toStrictEqual({
      added: 2,
      removed: 0,
    });
  });

  it("holds the old lines past the last match as pending while streaming", () => {
    expect(kinds("a\nb\nc\nd", "a\nB", true)).toStrictEqual([
      "c a",
      "a B",
      "p b",
      "p c",
      "p d",
    ]);
  });

  it("marks the words an edit changed", () => {
    const [removed, added] = diffLines(
      ["const total = sum(items);"],
      ["const total = sumBy(items);"]
    );

    // Nothing was taken out of the old line, so its mark is empty.
    expect(removed.emphasis).toStrictEqual({ end: 17, start: 17 });
    expect(added.emphasis).toStrictEqual({ end: 19, start: 17 });
  });

  it("matches lines the same way across Windows line endings", () => {
    expect(kinds("a\r\nb\r\n", "a\nb")).toStrictEqual(["c a", "c b"]);
  });
});

describe(changedRange, () => {
  it("skips a line that was rewritten", () => {
    expect(changedRange("return a;", "throw new Error();")).toBeNull();
  });
});

describe(foldContext, () => {
  const long = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`);

  it("folds unchanged code more than three lines from a change", () => {
    const changed = long.with(9, "changed");
    const rows = foldContext(diffLines(long, changed));

    expect(rows.map((row) => row.type)).toStrictEqual([
      "fold",
      ...Array.from({ length: 8 }, () => "line"),
      "fold",
    ]);
  });

  it("opens a fold it's told to", () => {
    const changed = long.with(9, "changed");
    const lines = diffLines(long, changed);
    const rows = foldContext(lines, new Set([0]));

    expect(rows[0]).toMatchObject({ type: "line" });
  });
});
