"use client";

import { useEffect, useState } from "react";
import { CARD_SURFACE } from "@/lib/card-frame";
import { cn } from "@/lib/utils";
import {
  STATUS_LETTER,
  buildTree,
  changeSummary,
  compact,
  treeText,
} from "@/features/file-tree/file-tree-schema";
import type { ReactNode } from "react";
import type {
  FileStatus,
  FileTreeEntry,
  TreeNode,
} from "@/features/file-tree/file-tree-schema";

const COPIED_MS = 1600;

const ICON_BUTTON =
  "focus-visible:ring-ring text-muted-foreground hover:text-foreground hover:bg-background flex size-7 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-40";

/**
Each status in the colors source control uses for it, with a light and a dark shade so the tree follows the page's theme.
*/
const STATUS_TONE: Record<FileStatus, string> = {
  added: "text-emerald-700 dark:text-emerald-400",
  deleted:
    "text-red-700 line-through decoration-red-700/50 dark:text-red-400 dark:decoration-red-400/50",
  modified: "text-amber-700 dark:text-amber-300",
  renamed: "text-sky-700 dark:text-sky-400",
};

const LETTER_TONE: Record<FileStatus, string> = {
  added: "text-emerald-700 dark:text-emerald-400",
  deleted: "text-red-700 dark:text-red-400",
  modified: "text-amber-700 dark:text-amber-300",
  renamed: "text-sky-700 dark:text-sky-400",
};

const ROW = "flex min-w-0 items-start gap-1.5 rounded-md py-1 pr-2 pl-1";

/**
The chevron and icon at the start of a row, centered on the name's line even when a note wraps below it.
*/
const LEAD = "flex h-5 shrink-0 items-center gap-1.5";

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

const ChevronIcon = ({ isOpen }: { readonly isOpen: boolean }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className={cn(
      "text-muted-foreground size-3.5 shrink-0 transition-transform motion-reduce:transition-none",
      isOpen && "rotate-90"
    )}
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const FolderIcon = ({ isOpen }: { readonly isOpen: boolean }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="text-muted-foreground size-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {isOpen ? (
      <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
    ) : (
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
    )}
  </svg>
);

const FileIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="text-muted-foreground size-4 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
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
The model's cursor: a block that blinks where the next entry goes.
*/
const Caret = () => (
  <span
    aria-hidden
    className="bg-foreground/70 ml-px inline-block h-[1.1em] w-[0.55em] animate-pulse align-text-bottom motion-reduce:animate-none"
  />
);

const StatusLetter = ({ status }: { readonly status: FileStatus }) => (
  <span
    className={cn(
      "ml-auto w-3 shrink-0 pl-2 text-center font-mono text-xs",
      LETTER_TONE[status]
    )}
  >
    <span aria-hidden>{STATUS_LETTER[status]}</span>
    <span className="sr-only">{status}</span>
  </span>
);

/**
A row's name with what trails it (a status letter, a closed folder's count) on one line, and its note wrapped under it, so a note can be a whole sentence without crowding the tree.
*/
const RowBody = ({
  name,
  note,
  nameClassName,
  children,
}: {
  readonly name: string;
  readonly note: string | null;
  readonly nameClassName?: string;
  readonly children?: ReactNode;
}) => (
  <span className="flex min-w-0 flex-1 flex-col">
    <span className="flex h-5 min-w-0 items-center gap-2">
      <span className={cn("min-w-0 truncate", nameClassName)}>{name}</span>
      {children}
    </span>
    {note ? (
      <span className="text-muted-foreground pb-0.5 text-xs leading-4">
        {note}
      </span>
    ) : null}
  </span>
);

const FileRow = ({ node }: { readonly node: TreeNode }) => (
  <div className={ROW}>
    <span className={LEAD}>
      <span aria-hidden className="size-3.5 shrink-0" />
      <FileIcon />
    </span>
    <RowBody
      name={node.name}
      note={node.note}
      nameClassName={node.status ? STATUS_TONE[node.status] : undefined}
    >
      {node.status ? <StatusLetter status={node.status} /> : null}
    </RowBody>
  </div>
);

/**
One folder or file, with a folder's contents under it while it's open. A guide line runs down the left of each open folder, the way an editor draws it.
*/
const TreeItem = ({
  node,
  closed,
  onToggle,
}: {
  readonly node: TreeNode;
  readonly closed: ReadonlySet<string>;
  readonly onToggle: (path: string) => void;
}) => {
  if (!node.isFolder) {
    return (
      <li>
        <FileRow node={node} />
      </li>
    );
  }
  const { name, node: shown } = compact(node);
  const isOpen = !closed.has(shown.path);
  const hasChanges = shown.changed > 0;
  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => onToggle(shown.path)}
        className={cn(
          ROW,
          "focus-visible:ring-ring hover:bg-muted/60 w-full text-left transition-colors outline-none focus-visible:ring-2"
        )}
      >
        <span className={LEAD}>
          <ChevronIcon isOpen={isOpen} />
          <FolderIcon isOpen={isOpen} />
        </span>
        <RowBody name={name} note={shown.note}>
          {hasChanges && !isOpen ? (
            <span className="text-muted-foreground ml-auto shrink-0 pl-2 text-xs tabular-nums">
              {shown.changed} changed
            </span>
          ) : null}
          {shown.status ? <StatusLetter status={shown.status} /> : null}
        </RowBody>
      </button>
      {isOpen && shown.children.length > 0 ? (
        <ul className="border-border ml-[0.6875rem] border-l pl-2">
          {shown.children.map((child) => (
            <TreeItem
              key={child.path}
              node={child}
              closed={closed}
              onToggle={onToggle}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
};

const NO_ENTRIES: readonly FileTreeEntry[] = [];

/**
A file tree for chat replies: a project's folders and files as an editor's sidebar shows them, with the files a change touches marked, folders that open and close, and a copy button for the tree as text.
*/
export default function FileTreeCard({
  entries = NO_ENTRIES,
  root,
  streaming = false,
  className,
}: {
  readonly entries?: readonly FileTreeEntry[];
  /**
  The project folder's name, shown in the header.
  */
  readonly root?: string | null;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const nodes = buildTree(entries);
  const rootName = root?.trim() || null;
  const summary = changeSummary(nodes);
  const { copy, isCopied } = useCopy(treeText(rootName, nodes));

  const toggle = (path: string) => {
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  return (
    <figure
      aria-busy={streaming}
      className={cn(
        CARD_SURFACE,
        "col-span-full w-full max-w-xl overflow-hidden rounded-2xl",
        className
      )}
    >
      <figcaption className="bg-muted/50 flex h-10 items-center gap-2 border-b pr-1.5 pl-3">
        <FolderIcon isOpen />
        <span className="min-w-0 truncate font-mono text-xs">
          {rootName ?? "Files"}
        </span>
        <span className="ml-auto" />
        {streaming ? (
          <span className="text-muted-foreground shrink-0 text-xs">
            Writing…
          </span>
        ) : (
          <span className="text-muted-foreground min-w-0 truncate text-xs">
            {summary.join(" · ")}
          </span>
        )}
        <button
          type="button"
          disabled={streaming || nodes.length === 0}
          onClick={copy}
          aria-label={isCopied ? "Copied" : "Copy the tree as text"}
          className={ICON_BUTTON}
        >
          {isCopied ? <CheckIcon /> : <CopyIcon />}
        </button>
        <span className="sr-only" aria-live="polite">
          {isCopied ? "Copied to clipboard" : ""}
        </span>
      </figcaption>

      <div className="max-h-[28rem] overflow-auto p-2 text-[13px]">
        <ul aria-label={rootName ?? "Files"}>
          {nodes.map((node) => (
            <TreeItem
              key={node.path}
              node={node}
              closed={closed}
              onToggle={toggle}
            />
          ))}
        </ul>
        {streaming ? (
          <div className={ROW}>
            <span className={LEAD}>
              <span aria-hidden className="size-3.5 shrink-0" />
              <Caret />
            </span>
          </div>
        ) : null}
      </div>
    </figure>
  );
}
