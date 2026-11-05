export const FILE_STATUSES = [
  "added",
  "modified",
  "deleted",
  "renamed",
] as const;
export type FileStatus = (typeof FILE_STATUSES)[number];

export interface FileTreeEntry {
  readonly path?: string;
  readonly status?: FileStatus | null;
  readonly note?: string | null;
}

export interface TreeNode {
  readonly name: string;
  /**
  The node's full path from the root, which names it for the open and closed state.
  */
  readonly path: string;
  readonly isFolder: boolean;
  readonly status: FileStatus | null;
  readonly note: string | null;
  readonly children: readonly TreeNode[];
  /**
  How many files under a folder the change touches, so a closed folder still says it holds changes.
  */
  readonly changed: number;
}

/**
The letter source control shows next to a changed file, the way VS Code and `git status --short` mark it.
*/
export const STATUS_LETTER: Record<FileStatus, string> = {
  added: "A",
  deleted: "D",
  modified: "M",
  renamed: "R",
};

interface Draft {
  name: string;
  path: string;
  isFolder: boolean;
  status: FileStatus | null;
  note: string | null;
  children: Map<string, Draft>;
}

function draft(name: string, path: string, isFolder: boolean): Draft {
  return {
    children: new Map(),
    isFolder,
    name,
    note: null,
    path,
    status: null,
  };
}

/**
A path's parts, with `./`, a leading slash, backslashes and empty parts cleaned away. A trailing slash marks a folder.
*/
function partsOf(path: string): { parts: string[]; isFolder: boolean } {
  const clean = path.trim().replaceAll("\\", "/");
  return {
    isFolder: clean.endsWith("/"),
    parts: clean.split("/").filter((part) => part !== "" && part !== "."),
  };
}

const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function finish(node: Draft): TreeNode {
  const children = Array.from(node.children.values(), finish).toSorted(
    (left, right) =>
      left.isFolder === right.isFolder
        ? byName.compare(left.name, right.name)
        : Number(right.isFolder) - Number(left.isFolder)
  );
  const changed = node.isFolder
    ? children.reduce((total, child) => total + child.changed, 0)
    : Number(node.status !== null);
  return { ...node, changed, children };
}

/**
The folders and files the model listed, as a tree: folders first, then files, each by name the way an editor sorts them. Folders nobody listed but a path runs through are filled in.
*/
export function buildTree(
  entries: readonly FileTreeEntry[]
): readonly TreeNode[] {
  const root = draft("", "", true);
  for (const entry of entries) {
    const { parts, isFolder } = partsOf(entry.path ?? "");
    let parent = root;
    for (const [index, name] of parts.entries()) {
      const isLast = index === parts.length - 1;
      const path = parts.slice(0, index + 1).join("/");
      let node = parent.children.get(name);
      if (!node) {
        node = draft(name, path, !isLast || isFolder);
        parent.children.set(name, node);
      }
      if (isLast) {
        node.status = entry.status ?? node.status;
        node.note = entry.note?.trim() || node.note;
      } else {
        node.isFolder = true;
      }
      parent = node;
    }
  }
  return finish(root).children;
}

/**
The one folder inside a plain folder that holds nothing else, which compact folds into its parent's row. A folder with a status or a note keeps its own row.
*/
function onlySubfolder(node: TreeNode): TreeNode | null {
  const isPlainFolder =
    node.isFolder && node.status === null && node.note === null;
  const [only, ...rest] = node.children;
  return isPlainFolder && only?.isFolder && rest.length === 0 ? only : null;
}

/**
How many files the change adds, changes, renames and deletes, in that order, leaving out the kinds it doesn't.
*/
export function changeSummary(nodes: readonly TreeNode[]): string[] {
  const counts: Record<FileStatus, number> = {
    added: 0,
    deleted: 0,
    modified: 0,
    renamed: 0,
  };
  const visit = (node: TreeNode) => {
    if (!node.isFolder && node.status) {
      counts[node.status] += 1;
    }
    for (const child of node.children) {
      visit(child);
    }
  };
  for (const node of nodes) {
    visit(node);
  }
  const order: FileStatus[] = ["added", "modified", "renamed", "deleted"];
  return order
    .filter((status) => counts[status] > 0)
    .map((status) => `${counts[status]} ${status}`);
}

/**
The tree as plain text, the way the `tree` command prints it, for pasting into a README or an issue. Folders end in a slash.
*/
export function treeText(
  root: string | null,
  nodes: readonly TreeNode[]
): string {
  const lines = root ? [`${root}/`] : [];
  const walk = (children: readonly TreeNode[], prefix: string) => {
    for (const [index, node] of children.entries()) {
      const isLast = index === children.length - 1;
      lines.push(
        `${prefix}${isLast ? "└── " : "├── "}${node.name}${node.isFolder ? "/" : ""}`
      );
      walk(node.children, `${prefix}${isLast ? " ".repeat(4) : "│   "}`);
    }
  };
  walk(nodes, "");
  return lines.join("\n");
}

/**
A folder whose only child is another folder shows as one row, `src/components/ui`, the way VS Code's compact folders do. Returns the row's name and the folder whose children show under it.
*/
export function compact(node: TreeNode): { name: string; node: TreeNode } {
  let current = node;
  let { name } = node;
  let next = onlySubfolder(current);
  while (next) {
    current = next;
    name += `/${current.name}`;
    next = onlySubfolder(current);
  }
  return { name, node: current };
}
