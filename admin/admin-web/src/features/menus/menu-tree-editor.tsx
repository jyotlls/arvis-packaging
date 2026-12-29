import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { MenuItemType, PageOption } from "@/types/cms";
import {
  MAX_DEPTH,
  addChild,
  blankNode,
  canIndent,
  indent,
  move,
  outdent,
  removeNode,
  updateNode,
  type MenuNode,
  type Path,
} from "./tree";

interface MenuTreeEditorProps {
  nodes: MenuNode[];
  pages: PageOption[];
  onChange: (nodes: MenuNode[]) => void;
}

const TYPE_LABEL: Record<MenuItemType, string> = {
  PAGE: "Page",
  URL: "Custom link",
  GROUP: "Dropdown title (no link)",
};

export function MenuTreeEditor({
  nodes,
  pages,
  onChange,
}: MenuTreeEditorProps) {
  return (
    <div className="space-y-2">
      {nodes.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          This menu is empty.
        </p>
      )}
      <Level
        nodes={nodes}
        root={nodes}
        base={[]}
        pages={pages}
        onChange={onChange}
      />
      <Button
        variant="secondary"
        onClick={() => onChange([...nodes, blankNode()])}
        data-testid="menu-add-top"
      >
        <Plus className="h-4 w-4" /> Add top-level item
      </Button>
    </div>
  );
}

interface LevelProps {
  nodes: MenuNode[];
  root: MenuNode[];
  base: Path;
  pages: PageOption[];
  onChange: (nodes: MenuNode[]) => void;
}

function Level({ nodes, root, base, pages, onChange }: LevelProps) {
  return (
    <ul
      className={cn(
        "space-y-2",
        base.length > 0 && "ml-6 border-l-2 border-slate-200 pl-4",
      )}
    >
      {nodes.map((node, i) => {
        const path = [...base, i];
        return (
          <li key={node.key} className="space-y-2">
            <Row
              node={node}
              path={path}
              first={i === 0}
              last={i === nodes.length - 1}
              root={root}
              pages={pages}
              onChange={onChange}
            />
            {node.children.length > 0 && (
              <Level
                nodes={node.children}
                root={root}
                base={path}
                pages={pages}
                onChange={onChange}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface RowProps {
  node: MenuNode;
  path: Path;
  first: boolean;
  last: boolean;
  root: MenuNode[];
  pages: PageOption[];
  onChange: (nodes: MenuNode[]) => void;
}

function Row({ node, path, first, last, root, pages, onChange }: RowProps) {
  const set = (patch: Partial<MenuNode>) =>
    onChange(updateNode(root, path, patch));
  const depth = path.length;
  const selectedPage = pages.find((p) => p.id === node.pageId);

  return (
    <div
      data-testid={`menu-item-${node.key}`}
      className={cn(
        "rounded-lg border bg-white p-3",
        node.isVisible
          ? "border-slate-200"
          : "border-dashed border-slate-300 opacity-70",
      )}
    >
      <div className="flex flex-wrap items-start gap-2">
        <Input
          className="min-w-40 flex-1"
          value={node.label}
          data-testid={`menu-item-label-${node.key}`}
          onChange={(e) => set({ label: e.target.value })}
          placeholder="Label"
          aria-label="Menu label"
        />
        <Select
          className="w-48"
          value={node.type}
          data-testid={`menu-item-type-${node.key}`}
          onChange={(e) => set({ type: e.target.value as MenuItemType })}
          aria-label="Item type"
        >
          {(Object.keys(TYPE_LABEL) as MenuItemType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </Select>

        {node.type === "PAGE" && (
          <Select
            className="w-56"
            value={node.pageId}
            data-testid={`menu-item-page-${node.key}`}
            onChange={(e) => set({ pageId: e.target.value })}
            aria-label="Linked page"
          >
            <option value="">Choose a page…</option>
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} {p.isHome ? "(home)" : `(/${p.slug})`}
                {p.status !== "PUBLISHED" ? ` – ${p.status.toLowerCase()}` : ""}
              </option>
            ))}
          </Select>
        )}
        {node.type === "URL" && (
          <Input
            className="w-64"
            value={node.url}
            data-testid={`menu-item-url-${node.key}`}
            onChange={(e) => set({ url: e.target.value })}
            placeholder="/path or https://…"
            aria-label="Link URL"
          />
        )}
      </div>

      {selectedPage && selectedPage.status !== "PUBLISHED" && (
        <p className="mt-2 text-xs text-amber-700">
          This page is {selectedPage.status.toLowerCase()}, so the item stays
          hidden on the website until it is published.
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1">
        {node.type !== "GROUP" && (
          <label className="mr-2 flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={node.openInNewTab}
              onChange={(e) => set({ openInNewTab: e.target.checked })}
            />
            <ExternalLink className="h-3.5 w-3.5" /> New tab
          </label>
        )}
        <Button
          variant="ghost"
          onClick={() => set({ isVisible: !node.isVisible })}
          aria-label={node.isVisible ? "Hide item" : "Show item"}
        >
          {node.isVisible ? (
            <Eye className="h-4 w-4" />
          ) : (
            <EyeOff className="h-4 w-4" />
          )}
        </Button>
        <Button
          variant="ghost"
          disabled={first}
          onClick={() => onChange(move(root, path, -1))}
          aria-label="Move up"
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          disabled={last}
          onClick={() => onChange(move(root, path, 1))}
          aria-label="Move down"
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          disabled={depth < 2}
          onClick={() => onChange(outdent(root, path))}
          aria-label="Move out one level"
          title="Move out one level"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          disabled={!canIndent(root, path)}
          onClick={() => onChange(indent(root, path))}
          aria-label="Nest under previous item"
          title="Nest under previous item"
        >
          <ArrowRight className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          disabled={depth >= MAX_DEPTH}
          onClick={() => onChange(addChild(root, path))}
        >
          <Plus className="h-4 w-4" /> Sub-item
        </Button>
        <Button
          variant="ghost"
          className="ml-auto text-red-600"
          data-testid={`menu-item-delete-${node.key}`}
          onClick={() =>
            (node.children.length === 0 ||
              confirm("Delete this item and its sub-items?")) &&
            onChange(removeNode(root, path))
          }
          aria-label="Delete item"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
