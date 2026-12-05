import { describe, expect, it } from "vitest";
import {
  cleanPath,
  failingFrameIndex,
  fixParts,
  foldLibraryFrames,
  frameLocation,
  isLibraryFrame,
  newestFirst,
  sourceLanguage,
  splitError,
  traceText,
} from "@/features/stack-trace/stack-trace-schema";

describe(splitError, () => {
  it("splits the type from the message", () => {
    expect(
      splitError(
        "TypeError: Cannot read properties of undefined (reading 'map')"
      )
    ).toStrictEqual({
      message: "Cannot read properties of undefined (reading 'map')",
      name: "TypeError",
    });
  });

  it("keeps a first line with no type whole", () => {
    expect(
      splitError("thread 'main' panicked at src/main.rs:5:10")
    ).toStrictEqual({
      message: "thread 'main' panicked at src/main.rs:5:10",
      name: null,
    });
  });

  it("keeps dotted Java types", () => {
    expect(
      splitError("java.lang.NullPointerException: name is null").name
    ).toBe("java.lang.NullPointerException");
  });
});

describe(isLibraryFrame, () => {
  it.each([
    "node_modules/react-dom/cjs/react-dom.development.js",
    "/usr/lib/python3.12/json/decoder.py",
    "/home/me/.venv/lib/python3.12/site-packages/flask/app.py",
    "node:internal/process/task_queues",
    "<anonymous>",
    "java.base/java.util.ArrayList.get",
  ])("folds %s", (file) => {
    expect(isLibraryFrame({ file })).toBeTruthy();
  });

  it.each([
    "app/users/page.tsx",
    "src/main.py",
    "webpack-internal:///(rsc)/./app/page.tsx",
  ])("keeps %s", (file) => {
    expect(isLibraryFrame({ file })).toBeFalsy();
  });
});

describe(cleanPath, () => {
  it("drops bundler and file prefixes", () => {
    expect(cleanPath("webpack-internal:///(rsc)/./app/page.tsx")).toBe(
      "app/page.tsx"
    );
    expect(cleanPath("file:///Users/me/app/main.ts")).toBe(
      "/Users/me/app/main.ts"
    );
  });
});

const FRAMES = [
  { file: "node_modules/react/index.js", function: "map", line: 1 },
  { column: 22, file: "app/users/page.tsx", function: "UserList", line: 8 },
  { file: "node_modules/react-dom/a.js", function: "renderWithHooks", line: 2 },
  { file: "node_modules/react-dom/b.js", function: "beginWork", line: 3 },
  { file: "app/layout.tsx", function: "RootLayout", line: 4 },
];

describe(failingFrameIndex, () => {
  it("picks the first frame in the user's own code", () => {
    expect(failingFrameIndex(FRAMES)).toBe(1);
  });

  it("is -1 when every frame is a library's", () => {
    expect(failingFrameIndex([FRAMES[0]])).toBe(-1);
  });
});

describe(foldLibraryFrames, () => {
  it("folds each run of library frames into one row", () => {
    expect(
      foldLibraryFrames(FRAMES, new Set()).map((row) =>
        row.type === "fold" ? `fold ${row.frames.length}` : row.frame.function
      )
    ).toStrictEqual(["fold 1", "UserList", "fold 2", "RootLayout"]);
  });

  it("opens a run the user unfolded", () => {
    expect(foldLibraryFrames(FRAMES, new Set([2]))).toHaveLength(5);
  });
});

describe(newestFirst, () => {
  const printed = [{ file: "main.py" }, { file: "reports.py" }];

  it("reverses Python's most-recent-call-last traceback", () => {
    expect(
      newestFirst(printed, "python").map((frame) => frame.file)
    ).toStrictEqual(["reports.py", "main.py"]);
  });

  it("keeps other languages as printed", () => {
    expect(newestFirst(printed, "typescript")).toBe(printed);
  });
});

describe(frameLocation, () => {
  it("joins the file, line and column it has", () => {
    expect(frameLocation(FRAMES[1])).toBe("app/users/page.tsx:8:22");
    expect(frameLocation({ column: 3, file: "a.py", line: null })).toBe("a.py");
  });
});

describe(sourceLanguage, () => {
  it("goes by the failing file's name when the model gives none", () => {
    expect(sourceLanguage(null, FRAMES[1])).toBe("tsx");
    expect(sourceLanguage("python", FRAMES[1])).toBe("python");
  });
});

describe(traceText, () => {
  it("prints newest first, the way JavaScript does", () => {
    expect(traceText("TypeError: x", FRAMES.slice(1, 2), "tsx")).toBe(
      "TypeError: x\n    at UserList (app/users/page.tsx:8:22)"
    );
  });

  it("prints Python's traceback newest last", () => {
    expect(
      traceText(
        "KeyError: 'id'",
        [
          { file: "app/db.py", function: "load", line: 9 },
          { file: "main.py", function: "<module>", line: 3 },
        ],
        "python"
      )
    ).toBe(
      [
        "Traceback (most recent call last):",
        '  File "main.py", line 3, in <module>',
        '  File "app/db.py", line 9, in load',
        "KeyError: 'id'",
      ].join("\n")
    );
  });
});

describe(fixParts, () => {
  it("marks the text in backticks as code", () => {
    expect(fixParts("Use `items ?? []` before mapping.")).toStrictEqual([
      { isCode: false, text: "Use " },
      { isCode: true, text: "items ?? []" },
      { isCode: false, text: " before mapping." },
    ]);
  });
});
