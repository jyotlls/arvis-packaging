import type { MenuItemDto, MenuItemType } from "@/types/cms";

/** Keep in sync with MAX_MENU_DEPTH in the backend's menu-tree.schema.ts. */
export const MAX_DEPTH = 4;

export interface MenuNode {
  key: string;
  label: string;
  type: MenuItemType;
  pageId: string;
  url: string;
  openInNewTab: boolean;
  isVisible: boolean;
  children: MenuNode[];
}

/** Position of a node: indices from the root list down, e.g. [2, 0] = first child of the third item. */
export type Path = number[];

export const blankNode = (): MenuNode => ({
  key: crypto.randomUUID(),
  label: "New item",
  type: "PAGE",
  pageId: "",
  url: "",
  openInNewTab: false,
  isVisible: true,
  children: [],
});

export const fromDto = (items: MenuItemDto[]): MenuNode[] =>
  items.map((i) => ({
    key: i.id,
    label: i.label,
    type: i.type,
    pageId: i.pageId ?? "",
    url: i.url ?? "",
    openInNewTab: i.openInNewTab,
    isVisible: i.isVisible,
    children: fromDto(i.children),
  }));

interface MenuPayloadNode {
  label: string;
  type: MenuItemType;
  pageId?: string;
  url?: string;
  openInNewTab: boolean;
  isVisible: boolean;
  children: MenuPayloadNode[];
}

export const toPayload = (nodes: MenuNode[]): MenuPayloadNode[] =>
  nodes.map((n) => ({
    label: n.label.trim(),
    type: n.type,
    ...(n.type === "PAGE" && { pageId: n.pageId }),
    ...(n.type === "URL" && { url: n.url.trim() }),
    openInNewTab: n.type === "GROUP" ? false : n.openInNewTab,
    isVisible: n.isVisible,
    children: toPayload(n.children),
  }));

const editList = (
  nodes: MenuNode[],
  parentPath: Path,
  fn: (list: MenuNode[]) => MenuNode[],
): MenuNode[] =>
  parentPath.length === 0
    ? fn(nodes)
    : nodes.map((n, i) =>
        i === parentPath[0]
          ? { ...n, children: editList(n.children, parentPath.slice(1), fn) }
          : n,
      );

const parentOf = (path: Path) => path.slice(0, -1);
const indexOf = (path: Path) => path[path.length - 1];

export const getNode = (nodes: MenuNode[], path: Path): MenuNode =>
  path.reduce<{ children: MenuNode[] } & Partial<MenuNode>>(
    (acc, i) => acc.children[i],
    { children: nodes },
  ) as MenuNode;

export const height = (n: MenuNode): number =>
  1 + Math.max(0, ...n.children.map(height));

export const updateNode = (
  nodes: MenuNode[],
  path: Path,
  patch: Partial<MenuNode>,
) =>
  editList(nodes, parentOf(path), (list) =>
    list.map((n, i) => (i === indexOf(path) ? { ...n, ...patch } : n)),
  );

export const removeNode = (nodes: MenuNode[], path: Path) =>
  editList(nodes, parentOf(path), (list) =>
    list.filter((_, i) => i !== indexOf(path)),
  );

export const addChild = (nodes: MenuNode[], path: Path) =>
  updateNode(nodes, path, {
    children: [...getNode(nodes, path).children, blankNode()],
  });

export const move = (nodes: MenuNode[], path: Path, dir: -1 | 1) =>
  editList(nodes, parentOf(path), (list) => {
    const from = indexOf(path);
    const to = from + dir;
    if (to < 0 || to >= list.length) return list;
    const next = [...list];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  });

/** Makes the node a child of its previous sibling. */
export const indent = (nodes: MenuNode[], path: Path) => {
  const index = indexOf(path);
  if (index === 0) return nodes;
  const node = getNode(nodes, path);
  const without = removeNode(nodes, path);
  return updateNode(without, [...parentOf(path), index - 1], {
    children: [
      ...getNode(without, [...parentOf(path), index - 1]).children,
      node,
    ],
  });
};

/** Moves the node out to sit right after its parent. */
export const outdent = (nodes: MenuNode[], path: Path) => {
  if (path.length < 2) return nodes;
  const node = getNode(nodes, path);
  const parentPath = parentOf(path);
  const without = removeNode(nodes, path);
  return editList(without, parentOf(parentPath), (list) => {
    const next = [...list];
    next.splice(indexOf(parentPath) + 1, 0, node);
    return next;
  });
};

export const canIndent = (nodes: MenuNode[], path: Path) =>
  indexOf(path) > 0 && path.length + height(getNode(nodes, path)) <= MAX_DEPTH;

/** First problem found, as text, or null when the menu can be saved. */
export function validate(nodes: MenuNode[]): string | null {
  for (const n of nodes) {
    if (!n.label.trim()) return "Every item needs a label.";
    if (n.type === "PAGE" && !n.pageId) return `"${n.label}": choose a page.`;
    if (n.type === "URL" && !n.url.trim()) return `"${n.label}": enter a URL.`;
    const nested = validate(n.children);
    if (nested) return nested;
  }
  return null;
}
