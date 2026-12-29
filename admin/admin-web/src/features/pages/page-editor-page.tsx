import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { FormActionBar } from "@/components/layout/form-action-bar";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import { LeaveGuardDialog } from "@/components/ui/leave-guard-dialog";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useUnsavedGuard } from "@/lib/use-unsaved-guard";
import type { Block, Page } from "@/types/cms";
import { BlockEditor } from "./block-editor";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

const schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z
    .string()
    .regex(SLUG_RE, "Lower-case words joined by - (use / for nesting)"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  isHome: z.boolean(),
  seoTitle: z.string().max(200),
  seoDesc: z.string().max(400),
});
type FormValues = z.infer<typeof schema>;

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function PageEditorPage() {
  const { id } = useParams();
  const isNew = id === "new";
  const { data, isLoading, error } = useQuery({
    queryKey: ["page", id],
    queryFn: () => api.get<Page>(`/admin/pages/${id}`),
    enabled: !isNew,
  });

  if (!isNew && isLoading) return <PageSkeleton />;
  if (!isNew && error)
    return <p className="text-sm text-red-600">{error.message}</p>;
  // Keyed by updatedAt so the form re-initialises after each save.
  return <PageForm key={data?.updatedAt ?? "new"} page={data} />;
}

function PageForm({ page }: { page?: Page }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [blocks, setBlocks] = useState<Block[]>(page?.blocks ?? []);
  const [ogImage, setOgImage] = useState(page?.ogImage ?? "");
  const [blocksDirty, setBlocksDirty] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: page?.title ?? "",
      slug: page?.slug ?? "",
      status: page?.status ?? "DRAFT",
      isHome: page?.isHome ?? false,
      seoTitle: page?.seoTitle ?? "",
      seoDesc: page?.seoDesc ?? "",
    },
  });

  const dirty = isDirty || blocksDirty || ogImage !== (page?.ogImage ?? "");
  const { blocker, allowNext } = useUnsavedGuard(dirty);

  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const body = {
        title: v.title,
        slug: v.slug,
        status: v.status,
        seoTitle: v.seoTitle,
        seoDesc: v.seoDesc,
        ogImage,
        blocks,
        // Only send isHome when promoting; demotion happens by promoting another page.
        ...(v.isHome && !page?.isHome && { isHome: true }),
      };
      return page
        ? api.patch<Page>(`/admin/pages/${page.id}`, body)
        : api.post<Page>("/admin/pages", body);
    },
    onSuccess: (saved) => {
      toast.success("Page saved");
      void queryClient.invalidateQueries({ queryKey: ["pages"] });
      void queryClient.invalidateQueries({ queryKey: ["page-options"] });
      void queryClient.invalidateQueries({ queryKey: ["menu"] });
      void queryClient.invalidateQueries({ queryKey: ["page", saved.id] });
      if (!page) {
        allowNext();
        navigate(`/pages/${saved.id}`, { replace: true });
      }
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <form
      data-testid="page-editor-form"
      onSubmit={handleSubmit((v) => save.mutate(v))}
      className="mx-auto w-full max-w-[1760px]"
    >
      <FormActionBar
        title={page ? `Edit: ${page.title}` : "New page"}
        backTo="/pages"
        backLabel="All pages"
        breadcrumbs={breadcrumbTrail(
          "/pages",
          "Pages",
          page ? "Edit page" : "New page",
        )}
        dirty={dirty}
        saving={save.isPending}
        saveLabel="Save page"
        saveDisabled={!!page && !dirty}
      />

      {/* Wide screens: the content takes the full width, page details and SEO sit in a side panel. */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <section className="min-w-0 xl:col-start-1 xl:row-start-1" data-testid="page-blocks">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Content</h2>
            <p className="hidden text-xs text-slate-500 sm:block">
              Ctrl/Cmd + S saves
            </p>
          </div>
          <BlockEditor
            blocks={blocks}
            onChange={(b) => {
              setBlocks(b);
              setBlocksDirty(true);
            }}
          />
        </section>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:col-start-2 xl:row-start-1">
          <section className="grid gap-4 card p-5">
            <h2 className="text-lg font-semibold">Page details</h2>
            <Field label="Title" error={errors.title?.message}>
              <Input
                data-testid="page-title-input"
                {...register("title", {
                  // Suggest a URL from the title until the editor types their own.
                  onChange: (e) =>
                    !page &&
                    !dirtyFields.slug &&
                    setValue("slug", slugify(e.target.value)),
                })}
              />
            </Field>
            <Field label="URL (slug)" error={errors.slug?.message}>
              <Input placeholder="about-us" data-testid="page-slug-input" {...register("slug")} />
            </Field>
            <Field label="Status" error={errors.status?.message}>
              <Select {...register("status")} data-testid="page-status-input">
                <option value="DRAFT">Draft (hidden from the website)</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </Select>
            </Field>
            {page?.isHome ? (
              <p className="self-end pb-2 text-sm text-slate-500">
                This is the home page (/). It must stay published; make another
                page the home page to change it.
              </p>
            ) : (
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <input type="checkbox" data-testid="page-is-home" {...register("isHome")} /> Use as the
                home page (/)
              </label>
            )}
          </section>

          <section className="space-y-4 card p-5">
            <h2 className="text-lg font-semibold">
              Search engines &amp; sharing
            </h2>
            <Field label="SEO title" error={errors.seoTitle?.message}>
              <Input {...register("seoTitle")} data-testid="page-seo-title" />
            </Field>
            <Field label="SEO description" error={errors.seoDesc?.message}>
              <Textarea {...register("seoDesc")} data-testid="page-seo-desc" />
            </Field>
            <ImageField
              label="Share image"
              value={ogImage}
              onChange={setOgImage}
            />
          </section>
        </aside>
      </div>
      <LeaveGuardDialog blocker={blocker} />
    </form>
  );
}
