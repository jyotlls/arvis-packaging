import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { MenuDto, PageOption } from "@/types/cms";
import { MenuTreeEditor } from "./menu-tree-editor";
import { fromDto, toPayload, validate, type MenuNode } from "./tree";

type Menus = { header: MenuDto; footer: MenuDto };
const locations = ["header", "footer"] as const;
const titles = { header: "Header menu", footer: "Footer menu" };

export function MenusPage() {
  const menus = useQuery({
    queryKey: ["menus"],
    queryFn: () => api.get<Menus>("/admin/menus"),
  });
  const pages = useQuery({
    queryKey: ["page-options"],
    queryFn: () => api.get<PageOption[]>("/admin/pages/options"),
  });
  const menuData = menus.data;

  return (
    <>
      <PageHeader
        title="Menus"
        description="Manage the header and footer together. Update a shared URL once to change it in both menus."
        breadcrumbs={breadcrumbTrail("/menus", "Menus")}
      />
      {menus.isLoading || pages.isLoading ? (
        <PageSkeleton />
      ) : menuData && pages.data ? (
        <MenuEditor
          key={locations.map((location) => menuData[location].updatedAt).join("-")}
          menus={menuData}
          pages={pages.data}
        />
      ) : (
        <p className="text-sm text-red-600">
          {(menus.error ?? pages.error)?.message ?? "Failed to load menus"}
        </p>
      )}
    </>
  );
}

function links(nodes: MenuNode[]): MenuNode[] {
  return nodes.flatMap((node) => [
    ...(node.type === "URL" && node.label.trim() ? [node] : []),
    ...links(node.children),
  ]);
}

function replaceUrl(nodes: MenuNode[], key: string, url: string): MenuNode[] {
  return nodes.map((node) => ({
    ...node,
    url: node.key === key ? url : node.url,
    children: replaceUrl(node.children, key, url),
  }));
}

const linkLabel = (node: MenuNode) => node.label.trim().toLowerCase();

function SharedLink({ header, footer, onChange }: { header: MenuNode; footer: MenuNode; onChange: (value: string) => void }) {
  const [value, setValue] = useState(header.url);
  return (
    <form className="flex items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      if (value.trim()) onChange(value.trim());
    }}>
      <div className="min-w-0 flex-1">
        {header.url !== footer.url && (
          <p className="mb-1 break-all text-xs text-slate-500">Header {header.url} · Footer {footer.url}</p>
        )}
        <Field label={header.label}>
          <Input value={value} required onChange={(event) => setValue(event.target.value)} />
        </Field>
      </div>
      <Button type="submit" variant="secondary" disabled={!value.trim() || (value.trim() === header.url && value.trim() === footer.url)}>
        Update both
      </Button>
    </form>
  );
}

function MenuEditor({ menus, pages }: { menus: Menus; pages: PageOption[] }) {
  const queryClient = useQueryClient();
  const initial = { header: fromDto(menus.header.items), footer: fromDto(menus.footer.items) };
  const [nodes, setNodes] = useState(initial);
  const strip = (items: MenuNode[]) => JSON.stringify(toPayload(items));
  const changed = locations.filter((location) => strip(nodes[location]) !== strip(initial[location]));
  const problem = locations.map((location) => validate(nodes[location])).find(Boolean);
  const headerLinks = links(nodes.header);
  const footerLinks = links(nodes.footer);
  const shared = headerLinks.flatMap((header) => {
    const label = linkLabel(header);
    if (headerLinks.filter((node) => linkLabel(node) === label).length !== 1) return [];
    const matches = footerLinks.filter((node) => linkLabel(node) === label);
    return matches.length === 1 ? [{ header, footer: matches[0] }] : [];
  });

  const save = useMutation({
    mutationFn: () => api.put<Menus>("/admin/menus", Object.fromEntries(
      changed.map((location) => [location, toPayload(nodes[location])]),
    )),
    onSuccess: (result) => {
      queryClient.setQueryData(["menus"], result);
      toast.success("Menus saved");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="max-w-4xl space-y-6" data-testid="menus-page">
      <fieldset disabled={save.isPending} className="space-y-6">
        {shared.length > 0 && (
          <details open className="card space-y-3 p-4">
            <summary className="cursor-pointer font-semibold">Shared URLs</summary>
            {shared.map(({ header, footer }) => (
              <SharedLink key={JSON.stringify([header.key, footer.key, header.url, footer.url])} header={header} footer={footer} onChange={(to) => setNodes((current) => ({
                header: replaceUrl(current.header, header.key, to),
                footer: replaceUrl(current.footer, footer.key, to),
              }))} />
            ))}
          </details>
        )}
        {locations.map((location) => (
          <section key={location} className="space-y-3" data-testid={`menu-section-${location.toUpperCase()}`}>
            <h2 className="font-semibold">{titles[location]}</h2>
            <MenuTreeEditor
              nodes={nodes[location]}
              pages={pages}
              onChange={(items) => setNodes((current) => ({ ...current, [location]: items }))}
            />
          </section>
        ))}
      </fieldset>
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-slate-50/95 py-3 backdrop-blur">
        <Button onClick={() => save.mutate()} data-testid="menu-save" disabled={!changed.length || !!problem || save.isPending}>
          {save.isPending ? "Saving…" : "Save menus"}
        </Button>
        {problem && <span className="text-sm text-red-600">{problem}</span>}
        {!!changed.length && (
          <Button variant="ghost" data-testid="menu-discard" disabled={save.isPending} onClick={() => setNodes(initial)}>
            Discard changes
          </Button>
        )}
      </div>
    </div>
  );
}
