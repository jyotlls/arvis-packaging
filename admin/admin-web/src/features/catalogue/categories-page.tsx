import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FolderTree,
  ImageIcon,
  Plus,
  } from "lucide-react";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import { Modal } from "@/components/ui/modal";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { mediaSrc } from "@/lib/media";

interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  image: string | null;
  imageAlt: string | null;
  description: string | null;
  thickness: string | null;
  pcsPerBox: string | null;
  coverageArea: string | null;
  technicalSpecification: string | null;
  packingDetails: string | null;
  metaTitle: string | null;
  metaKeywords: string | null;
  metaDescription: string | null;
  sortOrder: number;
  isActive: boolean;
  showInFooter: boolean;
  productCount: number;
}

interface TreeNode extends Category {
  depth: number;
}

/** Flattens the category list into display order: parents first, siblings by sortOrder. */
function flatten(all: Category[], expanded?: ReadonlySet<string>): TreeNode[] {
  const byParent = new Map<string | null, Category[]>();
  for (const c of all)
    byParent.set(c.parentId, [...(byParent.get(c.parentId) ?? []), c]);
  const out: TreeNode[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const c of (byParent.get(parent) ?? []).sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
    )) {
      out.push({ ...c, depth });
      if (!expanded || expanded.has(c.id)) walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

const descendantsOf = (all: Category[], id: string): Set<string> => {
  const found = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of all) {
      if (c.parentId && found.has(c.parentId) && !found.has(c.id)) {
        found.add(c.id);
        grew = true;
      }
    }
  }
  return found;
};

interface FormState {
  name: string;
  slug: string;
  parentId: string;
  image: string;
  imageAlt: string;
  description: string;
  thickness: string;
  pcsPerBox: string;
  coverageArea: string;
  technicalSpecification: string;
  packingDetails: string;
  metaTitle: string;
  metaKeywords: string;
  metaDescription: string;
  sortOrder: string;
  isActive: boolean;
  showInFooter: boolean;
}

const blank = (parentId = ""): FormState => ({
  name: "",
  slug: "",
  parentId,
  image: "",
  imageAlt: "",
  description: "",
  thickness: "",
  pcsPerBox: "",
  coverageArea: "",
  technicalSpecification: "",
  packingDetails: "",
  metaTitle: "",
  metaKeywords: "",
  metaDescription: "",
  sortOrder: "0",
  isActive: true,
  showInFooter: false,
});

const categorySpecifications = [
  ["thickness", "Thickness"],
  ["pcsPerBox", "Pcs / Box"],
  ["coverageArea", "Coverage Area"],
] as const;

const mainCategoryTextFields = [
  ["technicalSpecification", "Technical Specification"],
  ["packingDetails", "Packing Details"],
] as const;

type CategoryTab = "general" | "seo" | (typeof mainCategoryTextFields)[number][0];

const categorySeoFields = [
  ["metaTitle", "SEO title", 200],
  ["metaKeywords", "SEO keywords", 500],
  ["metaDescription", "SEO description", 500],
] as const;

function formatCoverageArea(value: string) {
  const text = value.trim();
  const squareMeters = text.match(/^(\d+(?:[.,]\d+)?)\s*(?:m\s*(?:\^?2|²))?$/i);
  return squareMeters ? `${squareMeters[1]} m²` : text;
}

function isSpecificationHtml(value: string) {
  return /^\s*<(?:p|br|hr|h[1-6]|ul|ol|blockquote|pre|table|img|span|strong|em|u|s|a|code|iframe)\b/i.test(value);
}

function specificationEditorValue(value: string | null | undefined) {
  if (!value || isSpecificationHtml(value)) return value ?? "";
  const escaped = value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<p>${escaped.replace(/\r?\n/g, "<br>")}</p>`;
}

function specificationPreview(value: string) {
  if (!isSpecificationHtml(value)) return value;
  const template = document.createElement("template");
  template.innerHTML = value.replace(/<br\s*\/?>|<\/(?:p|h[1-6]|li|td|th|tr|blockquote|pre)>/gi, " $&");
  return template.content.textContent?.replace(/\s+/g, " ").trim() || "View in editor";
}

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [presetParent, setPresetParent] = useState("");
  const [preview, setPreview] = useState<Category | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const toggleCategory = (id: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandCategory = (id: string) => {
    setExpanded((previous) => new Set([...previous, id]));
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/admin/categories"),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["categories"] });
    void queryClient.invalidateQueries({ queryKey: ["relation"] });
  };

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/categories/${id}`),
    onSuccess: () => {
      toast.success("Category deleted");
      refresh();
    },
    onError: (err) => toast.error(err.message),
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) =>
      api.put("/admin/categories/reorder", { ids }),
    onSuccess: refresh,
    onError: (err) => toast.error(err.message),
  });

  const tree = flatten(data ?? []);

  // Filters: free text over name and slug, and the level (depth in the tree).
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<"" | "0" | "1" | "2">("");
  // The main category dropdown scopes the tree to one branch.
  const [mainId, setMainId] = useState("");
  const mains = tree.filter((n) => n.depth === 0);
  const scoped = mainId !== "" && mains.some((m) => m.id === mainId);
  const inScope = scoped ? descendantsOf(data ?? [], mainId) : null;
  const base = inScope ? tree.filter((n) => inScope.has(n.id)) : tree;

  const q = search.trim().toLowerCase();
  const filtering = q !== "" || level !== "";
  const parents = new Set(tree.map((n) => n.parentId));
  const openRows = filtering ? [] : flatten(data ?? [], expanded);
  const visible = filtering
    ? base.filter(
        (n) =>
          (level === "" ||
            (level === "2" ? n.depth >= 2 : n.depth === Number(level))) &&
          (q === "" ||
            n.name.toLowerCase().includes(q) ||
            n.slug.toLowerCase().includes(q)),
      )
    : openRows.filter((n) => !inScope || inScope.has(n.id));
  // "Main › Sub" breadcrumb of a row's parents, so a match deep in the tree still shows where it lives.
  const byId = new Map(tree.map((n) => [n.id, n]));
  const pathOf = (n: TreeNode) => {
    const parts: string[] = [];
    let p = n.parentId ? byId.get(n.parentId) : undefined;
    while (p) {
      parts.unshift(p.name);
      p = p.parentId ? byId.get(p.parentId) : undefined;
    }
    return parts.join(" › ");
  };
  const levelLabel = (depth: number) =>
    depth === 0 ? "Main" : depth === 1 ? "Sub" : "Sub-sub";

  const move = (node: TreeNode, dir: -1 | 1) => {
    const siblings = tree.filter((n) => n.parentId === node.parentId);
    const i = siblings.findIndex((s) => s.id === node.id);
    const j = i + dir;
    if (j < 0 || j >= siblings.length) return;
    const ids = siblings.map((s) => s.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    reorder.mutate(ids);
  };

  return (
    <>
      <PageHeader
        title="Product categories"
        breadcrumbs={breadcrumbTrail("/categories", "Product categories")}
        description="The website's Collections: top-level categories are the collections in the mega menu, their sub-categories are the sizes. A size opens at /collection-slug/size-slug (e.g. /large-format-porcelain-slabs/1200x2400-mm)."
        actions={
          <Button
            onClick={() => {
              setPresetParent("");
              setEditing("new");
            }}
          >
            <Plus className="h-4 w-4" /> New category
          </Button>
        }
      />
      {tree.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Select
            className="w-64"
            aria-label="Main category"
            value={scoped ? mainId : ""}
            onChange={(e) => {
              const id = e.target.value;
              setMainId(id);
              if (id) expandCategory(id);
            }}
          >
            <option value="">All main categories</option>
            {mains.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          <Input
            className="max-w-xs"
            placeholder="Search name or slug…"
            aria-label="Search categories"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            className="w-48"
            aria-label="Category level"
            value={level}
            onChange={(e) => setLevel(e.target.value as typeof level)}
          >
            <option value="">All levels</option>
            <option value="0">Main categories</option>
            <option value="1">Sub categories</option>
            <option value="2">Sub-sub categories</option>
          </Select>
          {(filtering || scoped) && (
            <>
              <span className="text-sm text-slate-500">
                {visible.length} of {tree.length}
              </span>
              <Button
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setLevel("");
                  setMainId("");
                }}
              >
                Clear filters
              </Button>
            </>
          )}
        </div>
      )}
      <div className="overflow-hidden card">
        {isLoading ? (
          <TableSkeleton rows={5} cols={2} />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error.message}</p>
        ) : tree.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No categories"
            action={{
              label: "Create your first category",
              onClick: () => {
                setPresetParent("");
                setEditing("new");
              },
            }}
          >
            No categories yet.
          </EmptyState>
        ) : visible.length === 0 ? (
          <EmptyState icon={FolderTree} title="No matching categories">
            Nothing matches the current search or level filter.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((n) => {
              const siblings = tree.filter((s) => s.parentId === n.parentId);
              const index = siblings.findIndex((s) => s.id === n.id);
              const path = filtering ? pathOf(n) : "";
              const canExpand = !filtering && parents.has(n.id);
              const isExpanded = expanded.has(n.id);
              const Chevron = isExpanded ? ChevronDown : ChevronRight;
              const specifications = [...categorySpecifications, ...categorySeoFields].flatMap(([key, label]) => {
                const value = n[key]?.trim();
                return value ? [{ label, value }] : [];
              });
              return (
                <li
                  key={n.id}
                  className="flex flex-wrap items-center gap-2 px-4 py-2.5"
                  // A filtered list is flat (no indentation); the parent path is shown instead.
                  style={{ paddingLeft: 16 + (filtering ? 0 : n.depth * 28) }}
                >
                  <div className="min-w-0 flex-[1_1_10rem]">
                    <div
                      className={cn(
                        "truncate",
                        !n.isActive && "text-slate-400",
                      )}
                    >
                      {filtering && (
                        <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
                          {levelLabel(n.depth)}
                        </span>
                      )}
                      {path && (
                        <span className="mr-1 text-xs text-slate-400">
                          {path} ›
                        </span>
                      )}
                      {canExpand ? (
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => toggleCategory(n.id)}
                          className="inline-flex max-w-full items-center gap-1.5 rounded text-left align-middle font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <Chevron aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span className="truncate">{n.name}</span>
                        </button>
                      ) : (
                        <span className={cn("font-medium", !filtering && "ml-[22px]")}>
                          {n.name}
                        </span>
                      )}
                      <span className="ml-2 text-xs text-slate-400">
                        /{n.slug} · {n.productCount} product
                        {n.productCount === 1 ? "" : "s"}
                        {!n.isActive && " · hidden"}
                        {n.depth === 0 && n.showInFooter && " · in footer"}
                      </span>
                    </div>
                    {specifications.length > 0 && (
                      <dl className={cn("mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs", !filtering && "ml-[22px]")}>
                        {specifications.map(({ label, value }) => (
                          <div key={label} className="flex flex-wrap gap-x-1">
                            <dt className="text-slate-500">{label}</dt>
                            <dd className="break-all font-medium text-slate-700">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                  {n.depth === 0 && mainCategoryTextFields.map(([key, label]) => (
                    <dl key={key} className="min-w-0 flex-[1_1_13rem] rounded-lg bg-slate-50 px-3 py-2 text-xs lg:max-w-xs">
                      <dt className="font-semibold text-slate-700">{label}</dt>
                      <dd className="mt-1 line-clamp-2 whitespace-pre-line break-words text-slate-600">
                        {n[key] ? specificationPreview(n[key]) : "—"}
                      </dd>
                    </dl>
                  ))}
                  {n.depth === 0 && n.image?.trim() && (
                    <Button
                      variant="secondary"
                      className="min-h-9 gap-1.5 whitespace-nowrap rounded-lg border-teal-200 bg-teal-50 px-3 font-semibold text-teal-800 shadow-none enabled:cursor-pointer hover:border-teal-400 hover:bg-teal-100 active:bg-teal-100"
                      aria-label={`Preview image for ${n.name}`}
                      title="Preview image"
                      onClick={() => {
                        setPreviewFailed(false);
                        setPreview(n);
                      }}
                    >
                      <ImageIcon className="size-4 shrink-0" aria-hidden="true" />
                      Preview image
                    </Button>
                  )}
                  {/* Reordering only makes sense where siblings sit next to each other: the tree (also when one
                      main category is chosen), but not a flat search result, and not the one main row of a scoped view. */}
                  {!filtering && !(scoped && n.depth === 0) && (
                    <>
                      <Button
                        variant="ghost"
                        disabled={index === 0 || reorder.isPending}
                        onClick={() => move(n, -1)}
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={
                          index === siblings.length - 1 || reorder.isPending
                        }
                        onClick={() => move(n, 1)}
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setPresetParent(n.id);
                      setEditing("new");
                    }}
                  >
                    <Plus className="h-4 w-4" /> Sub
                  </Button>
                  <RecordActionButton
                    action="edit"
                    onClick={() => setEditing(n)}
                    aria-label={`Edit ${n.name}`}
                  />
                  {hasRole("ADMIN") && (
                    <RecordActionButton
                      action="delete"
                      disabled={remove.isPending}
                      aria-label={`Delete ${n.name}`}
                      onClick={() =>
                        confirm(`Delete "${n.name}"?`) && remove.mutate(n.id)
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.name ?? "Image preview"}
        wide
      >
        {previewFailed ? (
          <p role="status" className="rounded-md bg-slate-50 p-4 text-sm text-slate-600">
            The category image could not be loaded.
          </p>
        ) : preview?.image && (
          <img
            src={mediaSrc(preview.image.trim())}
            alt={preview.imageAlt?.trim() || preview.name}
            onError={() => setPreviewFailed(true)}
            className="max-h-[70vh] w-full rounded-md bg-slate-50 object-contain"
          />
        )}
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New category" : "Edit category"}
        className="max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-7xl"
      >
        {editing && (
          <CategoryForm
            key={editing === "new" ? `new-${presetParent}` : editing.id}
            category={editing === "new" ? null : editing}
            all={data ?? []}
            presetParent={presetParent}
            onDone={() => {
              if (editing === "new" && presetParent) expandCategory(presetParent);
              setEditing(null);
              refresh();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function CategoryForm({
  category,
  all,
  presetParent,
  onDone,
}: {
  category: Category | null;
  all: Category[];
  presetParent: string;
  onDone: () => void;
}) {
  const [v, setV] = useState<FormState>(() =>
    category
      ? {
          name: category.name,
          slug: category.slug,
          parentId: category.parentId ?? "",
          image: category.image ?? "",
          imageAlt: category.imageAlt ?? "",
          description: category.description ?? "",
          thickness: category.thickness ?? "",
          pcsPerBox: category.pcsPerBox ?? "",
          coverageArea: category.coverageArea ?? "",
          technicalSpecification: specificationEditorValue(category.technicalSpecification),
          packingDetails: specificationEditorValue(category.packingDetails),
          metaTitle: category.metaTitle ?? "",
          metaKeywords: category.metaKeywords ?? "",
          metaDescription: category.metaDescription ?? "",
          sortOrder: String(category.sortOrder),
          isActive: category.isActive,
          showInFooter: category.showInFooter,
        }
      : blank(presetParent),
  );
  const set = <K extends keyof FormState>(k: K, val: FormState[K]) =>
    setV((p) => ({ ...p, [k]: val }));
  const [tab, setTab] = useState<CategoryTab>("general");
  const tabsId = useId();
  const tabs: ReadonlyArray<readonly [CategoryTab, string]> = [
    ["general", "General"],
    ["seo", "SEO"],
    ...(!v.parentId ? [
      ["technicalSpecification", "Technical Spec"],
      ["packingDetails", "Packing Details"],
    ] as const : []),
  ];
  // A category cannot become its own child or a child of its descendants.
  const blocked = category
    ? descendantsOf(all, category.id)
    : new Set<string>();
  const options = flatten(all).filter((c) => !blocked.has(c.id));

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: v.name,
        slug: v.slug,
        parentId: v.parentId || null,
        image: v.image,
        imageAlt: v.imageAlt,
        description: v.description,
        thickness: v.thickness.trim(),
        pcsPerBox: v.pcsPerBox.trim(),
        coverageArea: formatCoverageArea(v.coverageArea),
        ...(!v.parentId &&
          v.technicalSpecification !== specificationEditorValue(category?.technicalSpecification) && {
            technicalSpecification: v.technicalSpecification.trim(),
          }),
        ...(!v.parentId &&
          v.packingDetails !== specificationEditorValue(category?.packingDetails) && {
            packingDetails: v.packingDetails.trim(),
          }),
        metaTitle: v.metaTitle.trim(),
        metaKeywords: v.metaKeywords.trim(),
        metaDescription: v.metaDescription.trim(),
        sortOrder: Number(v.sortOrder) || 0,
        isActive: v.isActive,
        // Only main categories appear in the footer; a sub-category never does.
        showInFooter: v.parentId ? false : v.showInFooter,
      };
      return category
        ? api.patch(`/admin/categories/${category.id}`, body)
        : api.post("/admin/categories", body);
    },
    onSuccess: () => {
      toast.success("Category saved");
      onDone();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-4"
    >
      {category && (
        <div
          role="tablist"
          aria-label="Category settings"
          className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
          onKeyDown={(event) => {
            const index = tabs.findIndex(([key]) => key === tab);
            const destinations: Partial<Record<string, number>> = {
              ArrowLeft: (index - 1 + tabs.length) % tabs.length,
              ArrowRight: (index + 1) % tabs.length,
              Home: 0,
              End: tabs.length - 1,
            };
            const nextIndex = destinations[event.key];
            if (nextIndex === undefined) return;
            event.preventDefault();
            const [nextTab] = tabs[nextIndex];
            setTab(nextTab);
            document.getElementById(`${tabsId}-tab-${nextTab}`)?.focus();
          }}
        >
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`${tabsId}-tab-${key}`}
              aria-controls={`${tabsId}-panel-${key}`}
              aria-selected={tab === key}
              tabIndex={tab === key ? 0 : -1}
              onClick={() => setTab(key)}
              className="cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600 aria-selected:bg-brand-600 aria-selected:text-white aria-selected:shadow-sm"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className={category ? undefined : "grid gap-6 lg:grid-cols-3"}>
        <div
          role={category ? "tabpanel" : undefined}
          id={category ? `${tabsId}-panel-general` : undefined}
          aria-labelledby={category ? `${tabsId}-tab-general` : undefined}
          hidden={!!category && tab !== "general"}
          className={category ? cn("gap-6 lg:grid-cols-2", tab === "general" && "grid") : "contents"}
        >
          <section aria-label="Category details" className="min-w-0 space-y-3">
            <Field label="Name *">
              <Input
                value={v.name}
                onChange={(e) => set("name", e.target.value)}
                autoFocus
              />
            </Field>
            <Field label="URL slug (blank = generate)">
              <Input value={v.slug} onChange={(e) => set("slug", e.target.value)} />
            </Field>
            <p className="-mt-2 text-xs text-slate-500">
              Collection: <code>/slug</code> · Size: <code>/collection-slug/size-slug</code>, e.g.{" "}
              <code>1200x2400-mm</code>. Slugs must be unique across all categories (add the collection name to a repeated size).
              Changing a slug changes the page address.
            </p>
            <Field label="Parent category">
              <Select
                value={v.parentId}
                onChange={(e) => set("parentId", e.target.value)}
              >
                <option value="">— Top level —</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {"— ".repeat(o.depth)}
                    {o.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              {categorySpecifications.map(([key, label]) => (
                <Field key={key} label={label}>
                  <Input
                    maxLength={200}
                    value={v[key]}
                    onChange={(e) => set(key, e.target.value)}
                    {...(key === "coverageArea" && {
                      placeholder: "e.g. 0.75 (m² added automatically)",
                      onBlur: (event) => set("coverageArea", formatCoverageArea(event.currentTarget.value)),
                    })}
                  />
                </Field>
              ))}
              <Field label="Sort order">
                <Input type="number" value={v.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
              </Field>
            </div>
          </section>
          <section aria-label="Category content" className="min-w-0 space-y-3">
            <ImageField
              label="Image"
              value={v.image}
              onChange={(x) => set("image", x)}
            />
            <Field label="Image alt text">
              <Input
                value={v.imageAlt}
                onChange={(e) => set("imageAlt", e.target.value)}
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={4}
                value={v.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <p className="-mt-2 text-xs text-slate-500">
              For a collection: the first paragraph is the short intro, further paragraphs are the body text (separate
              paragraphs with a blank line), and lines starting with <code>- </code> become the "Published details" list.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={v.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />{" "}
                Active
              </label>
              {!v.parentId && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={v.showInFooter}
                    onChange={(e) => set("showInFooter", e.target.checked)}
                  />{" "}
                  Show in website footer
                </label>
              )}
            </div>
          </section>
        </div>
        <section
          role={category ? "tabpanel" : undefined}
          id={category ? `${tabsId}-panel-seo` : undefined}
          aria-labelledby={category ? `${tabsId}-tab-seo` : undefined}
          hidden={!!category && tab !== "seo"}
          className="min-w-0"
        >
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-medium">Search engine optimization</legend>
            {categorySeoFields.map(([key, label, maxLength]) => (
              <Field key={key} label={label}>
                {key === "metaDescription" ? (
                  <Textarea rows={3} maxLength={maxLength} value={v[key]} onChange={(e) => set(key, e.target.value)} />
                ) : (
                  <Input maxLength={maxLength} value={v[key]} onChange={(e) => set(key, e.target.value)} />
                )}
              </Field>
            ))}
          </fieldset>
        </section>
      </div>
      {!v.parentId && mainCategoryTextFields.map(([key, label]) => (
        <section
          key={key}
          role={category ? "tabpanel" : undefined}
          id={category ? `${tabsId}-panel-${key}` : undefined}
          aria-labelledby={category ? `${tabsId}-tab-${key}` : undefined}
          hidden={!!category && tab !== key}
        >
          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-medium text-slate-700">
              {label}
            </legend>
            <RichTextEditor
              value={v[key]}
              onChange={(html) => set(key, html)}
            />
          </fieldset>
        </section>
      ))}
      <div className="flex justify-end border-t border-slate-200 pt-4">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
