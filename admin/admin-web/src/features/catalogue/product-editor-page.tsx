import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { FormActionBar } from "@/components/layout/form-action-bar";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FileField } from "@/components/ui/file-field";
import { ImageField } from "@/components/ui/image-field";
import { LeaveGuardDialog } from "@/components/ui/leave-guard-dialog";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useFeatures } from "@/features/modules/features-context";
import { api } from "@/lib/api";
import { mediaPath } from "@/lib/media";
import { imageAltFromFilename, uploadFile } from "@/lib/upload";
import { useUnsavedGuard } from "@/lib/use-unsaved-guard";
import type { Attribute } from "./attributes-page";
import { ProductAttributeFields, useProductAttributes } from "./product-attribute-fields";
import { ProductImagesForm, type ProductImages } from "./product-images-form";
import { ProductCategoryFields, useProductCategoryPath } from "./product-category-fields";
import { MainProductImagesField, useMainProductImages } from "./product-main-images";
import { ProductImageDropZone } from "./product-image-drop-zone";

interface VariantRow {
  key: string;
  id?: string;
  sku: string;
  title: string;
  price: string;
  isActive: boolean;
  attributeValueIds: string[];
  label: string;
}
interface ApiProduct extends ProductImages {
  shortDescription: string | null;
  description: string | null;
  coverAlt: string | null;
  videoType?: "NONE" | "EMBED_URL" | "DIRECT_UPLOAD";
  videoSource?: string | null;
  pdfCatalogue?: string | null;
  hasVariants: boolean;
  metaTitle: string | null;
  metaKeywords: string | null;
  metaDescription: string | null;
  isActive: boolean;
  sortOrder: number;
  variants?: {
    id: string;
    sku: string;
    title: string | null;
    price: number | null;
    isActive: boolean;
    attributeValueIds: string[];
    values: { attributeValue: { value: string } }[];
  }[];
}

export function ProductEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isNew = id === "new";
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", "one", id],
    queryFn: () => api.get<ApiProduct>(`/admin/products/${id}`),
    enabled: !isNew,
  });
  if (!isNew && isLoading) return <PageSkeleton />;
  if (!isNew && error)
    return <p className="text-sm text-red-600">{error.message}</p>;
  if (isNew || params.get("edit") === "images")
    return <ProductImagesForm key={data?.id ?? "new"} product={data} />;
  return <ProductForm key={data?.id ?? "new"} product={data} />;
}

const card = "card space-y-4 p-5";

function ProductForm({ product }: { product?: ApiProduct }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { enabled } = useFeatures();
  const category = useProductCategoryPath(product?.categories);
  const attributes = useProductAttributes(product?.attributeValues);
  const main = useMainProductImages(product);
  const showVariants = enabled("variants");

  const [v, setV] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    shortDescription: product?.shortDescription ?? "",
    description: product?.description ?? "",
    coverAlt: product?.coverAlt ?? "",
    previewImage: product?.previewImage ?? "",
    videoType: product?.videoType ?? "NONE",
    videoSource: product?.videoSource ?? "",
    pdfCatalogue: product?.pdfCatalogue ?? "",
    hasVariants: product?.hasVariants ?? false,
    metaTitle: product?.metaTitle ?? "",
    metaKeywords: product?.metaKeywords ?? "",
    metaDescription: product?.metaDescription ?? "",
    isActive: product?.isActive ?? true,
    sortOrder: String(product?.sortOrder ?? 0),
  });
  const [gallery, setGallery] = useState(product?.galleryImages ?? []);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants?.map((x) => ({
      key: x.id,
      id: x.id,
      sku: x.sku,
      title: x.title ?? "",
      price: x.price == null ? "" : String(x.price),
      isActive: x.isActive,
      attributeValueIds: x.attributeValueIds,
      label: x.values.map((y) => y.attributeValue.value).join(" / "),
    })) ?? [],
  );
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) =>
    setV((p) => ({ ...p, [k]: val }));

  // Snapshot of the starting state: the form is "dirty" whenever anything differs from it.
  const [baseline] = useState(() => JSON.stringify([v, gallery]));
  const [initialVariants] = useState(() => JSON.stringify(variants));
  const variantsChanged = JSON.stringify(variants) !== initialVariants;
  const dirty =
    main.dirty || category.changed || attributes.changed || variantsChanged ||
    JSON.stringify([v, gallery]) !== baseline;
  const { blocker, allowNext } = useUnsavedGuard(dirty || uploadingImages);

  const addGalleryImages = async (files: File[]) => {
    if (gallery.length + files.length > 30) {
      toast.error("Choose up to 30 gallery images");
      return;
    }
    setUploadingImages(true);
    try {
      for (const file of files) {
        try {
          const media = await uploadFile(file, "products");
          setGallery((images) => [
            ...images,
            { url: mediaPath(media), alt: imageAltFromFilename(file.name) },
          ]);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upload failed";
          toast.error(`${file.name}: ${message}`);
        }
      }
    } finally {
      setUploadingImages(false);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: v.name,
        slug: v.slug,
        shortDescription: v.shortDescription,
        description: v.description,
        ...(main.dirty && await main.save()),
        coverAlt: v.coverAlt,
        previewImage: v.previewImage,
        galleryImages: gallery.filter((g) => g.url.trim()),
        videoType: v.videoType,
        videoSource: v.videoType === "NONE" ? "" : v.videoSource,
        pdfCatalogue: v.pdfCatalogue,
        hasVariants: showVariants ? v.hasVariants : false,
        metaTitle: v.metaTitle,
        metaKeywords: v.metaKeywords,
        metaDescription: v.metaDescription,
        isActive: v.isActive,
        sortOrder: Number(v.sortOrder) || 0,
        ...(category.changed && { categoryPath: category.path }),
        ...attributes.payload,
      };
      const saved = product
        ? await api.patch<ApiProduct>(`/admin/products/${product.id}`, body)
        : await api.post<ApiProduct>("/admin/products", body);
      if (showVariants && v.hasVariants && variantsChanged) {
        await api.put(`/admin/products/${saved.id}/variants`, {
          variants: variants.map((x) => ({
            id: x.id,
            sku: x.sku.trim(),
            title: x.title,
            price: x.price === "" ? null : Number(x.price),
            isActive: x.isActive,
            attributeValueIds: x.attributeValueIds,
          })),
        });
      }
      return saved;
    },
    onSuccess: () => {
      toast.success("Product saved");
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["attributes"] });
      allowNext();
      navigate("/products");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (save.isPending || uploadingImages) return;
        if (category.changed && !category.complete) {
          toast.error("Select all available category levels");
          return;
        }
        save.mutate();
      }}
      className="mx-auto max-w-4xl"
    >
      <FormActionBar
        title={product ? `Edit ${product.name}` : "New product"}
        backTo="/products"
        backLabel="Products"
        breadcrumbs={breadcrumbTrail(
          "/products",
          "Products",
          product ? "Edit product" : "New product",
        )}
        dirty={dirty}
        saving={save.isPending}
        saveDisabled={uploadingImages}
        saveLabel="Save product"
      />

      <div className="space-y-6">
        <section className={card}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name *">
              <Input
                value={v.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
            <Field label="URL slug (blank = generate)">
              <Input
                value={v.slug}
                onChange={(e) => set("slug", e.target.value)}
              />
            </Field>
          </div>
          <Field label="Short description">
            <Textarea
              value={v.shortDescription}
              onChange={(e) => set("shortDescription", e.target.value)}
            />
          </Field>
          <div className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700">
              Description
            </span>
            <RichTextEditor
              value={v.description}
              onChange={(h) => set("description", h)}
            />
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <Field label="Sort order">
              <Input
                type="number"
                className="w-28"
                value={v.sortOrder}
                onChange={(e) => set("sortOrder", e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 pb-2 text-sm">
              <input
                type="checkbox"
                checked={v.isActive}
                onChange={(e) => set("isActive", e.target.checked)}
              />{" "}
              Active (visible on the website)
            </label>
            {showVariants && (
              <label className="flex items-center gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={v.hasVariants}
                  onChange={(e) => set("hasVariants", e.target.checked)}
                />{" "}
                Has variants (sizes, colours… each with its own SKU)
              </label>
            )}
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold">Media</h2>
          <fieldset disabled={save.isPending} className="min-w-0">
            <MainProductImagesField value={main} disabled={save.isPending} />
          </fieldset>
          <Field label="Cover alt text">
            <Input
              value={v.coverAlt}
              onChange={(e) => set("coverAlt", e.target.value)}
            />
          </Field>
          <fieldset disabled={uploadingImages || save.isPending} className="min-w-0">
            <ImageField
              label="Preview Image"
              value={v.previewImage}
              onChange={(url) => set("previewImage", url)}
              folder="products"
              onUploading={setUploadingImages}
            />
          </fieldset>
          <fieldset
            disabled={uploadingImages || save.isPending}
            className="min-w-0 space-y-3"
          >
            <ProductImageDropZone
              label="Gallery"
              disabled={uploadingImages || save.isPending}
              onSelect={(files) => void addGalleryImages(files)}
            />
            {uploadingImages && (
              <p role="status" className="text-sm">Uploading product images…</p>
            )}
            {gallery.map((g, i) => (
              <div
                key={i}
                className="relative space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <RecordActionButton
                  action="remove"
                  type="button"
                  aria-label="Remove image"
                  onClick={() => setGallery((images) => images.filter((_, j) => j !== i))}
                />
                <ImageField
                  label={`Image ${i + 1}`}
                  folder="products"
                  onUploading={setUploadingImages}
                  value={g.url}
                  onChange={(url) =>
                    setGallery((images) =>
                      images.map((image, j) => (j === i ? { ...image, url } : image)),
                    )
                  }
                  onAlt={(alt) =>
                    setGallery((images) =>
                      images.map((image, j) =>
                        j === i && !image.alt ? { ...image, alt } : image,
                      ),
                    )
                  }
                />
                <Input
                  placeholder="Alt text"
                  value={g.alt ?? ""}
                  onChange={(e) =>
                    setGallery(
                      gallery.map((x, j) =>
                        j === i ? { ...x, alt: e.target.value } : x,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <Button
              variant="secondary"
              disabled={gallery.length >= 30}
              onClick={() => setGallery([...gallery, { url: "", alt: "" }])}
            >
              <Plus className="h-4 w-4" /> Add image
            </Button>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Video">
              <Select
                value={v.videoType}
                onChange={(e) =>
                  set("videoType", e.target.value as typeof v.videoType)
                }
              >
                <option value="NONE">No video</option>
                <option value="EMBED_URL">
                  Embed (YouTube / Vimeo / Bunny)
                </option>
                <option value="DIRECT_UPLOAD">Direct video file URL</option>
              </Select>
            </Field>
            {v.videoType !== "NONE" && (
              <Field
                label={
                  v.videoType === "EMBED_URL"
                    ? "Video page URL"
                    : "Video file URL"
                }
              >
                <Input
                  value={v.videoSource}
                  onChange={(e) => set("videoSource", e.target.value)}
                  placeholder="https://…"
                />
              </Field>
            )}
          </div>
          <FileField
            label="PDF catalogue"
            value={v.pdfCatalogue}
            onChange={(x) => set("pdfCatalogue", x)}
          />
        </section>

        {category.enabled && (
          <section className={card}>
            <ProductCategoryFields value={category} />
          </section>
        )}

        {attributes.enabled && (
          <fieldset disabled={save.isPending} className={card}>
            <ProductAttributeFields value={attributes} />
          </fieldset>
        )}

        {showVariants && (
          <VariantsSection
            attributes={attributes.attributes}
            variants={variants}
            onChange={setVariants}
            slug={v.slug || v.name}
          />
        )}

        <section className={card}>
          <h2 className="text-lg font-semibold">Search engines</h2>
          <Field label="Meta title">
            <Input
              value={v.metaTitle}
              onChange={(e) => set("metaTitle", e.target.value)}
            />
          </Field>
          <Field label="Meta keywords (comma separated)">
            <Input
              value={v.metaKeywords}
              onChange={(e) => set("metaKeywords", e.target.value)}
            />
          </Field>
          <Field label="Meta description">
            <Textarea
              value={v.metaDescription}
              onChange={(e) => set("metaDescription", e.target.value)}
            />
          </Field>
        </section>
      </div>
      <LeaveGuardDialog blocker={blocker} />
    </form>
  );
}

/** Builds the SKU matrix from the attribute values the editor ticks, then lets them tweak each row. */
function VariantsSection({
  attributes,
  variants,
  onChange,
  slug,
}: {
  attributes: Attribute[];
  variants: VariantRow[];
  onChange: (v: VariantRow[]) => void;
  slug: string;
}) {
  const options = attributes.filter(
    (a) => a.isVariantOption && a.values.length > 0,
  );
  const [picked, setPicked] = useState<Record<string, string[]>>({});

  const generate = () => {
    const dims = options
      .map((a) => ({ a, ids: picked[a.id] ?? [] }))
      .filter((d) => d.ids.length);
    if (!dims.length)
      return toast.error("Tick at least one value to generate variants");
    let combos: string[][] = [[]];
    for (const d of dims)
      combos = combos.flatMap((c) => d.ids.map((id) => [...c, id]));
    const known = new Set(
      variants.map((x) => [...x.attributeValueIds].sort().join("|")),
    );
    const base = (slug || "sku")
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .slice(0, 20);
    const fresh = combos
      .filter((c) => !known.has([...c].sort().join("|")))
      .map((c, i) => {
        const label = c
          .map(
            (id) =>
              options.flatMap((a) => a.values).find((x) => x.id === id)
                ?.value ?? "",
          )
          .join(" / ");
        return {
          key: crypto.randomUUID(),
          sku: `${base}-${variants.length + i + 1}`,
          title: label,
          price: "",
          isActive: true,
          attributeValueIds: c,
          label,
        };
      });
    onChange([...variants, ...fresh]);
    toast.success(
      `${fresh.length} variant${fresh.length === 1 ? "" : "s"} added`,
    );
  };

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Variants</h2>
      {options.length === 0 ? (
        <p className="text-sm text-amber-700">
          Mark some attributes as “Can define product variants” first
          (Attributes page).
        </p>
      ) : (
        <div className="space-y-3 rounded-lg bg-slate-50 p-3">
          <p className="text-sm text-slate-600">
            Tick the values to combine, then generate the combinations.
          </p>
          {options.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"
            >
              <span className="w-24 font-medium">{a.name}</span>
              {a.values.map((x) => (
                <label key={x.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={(picked[a.id] ?? []).includes(x.id!)}
                    onChange={(e) =>
                      setPicked({
                        ...picked,
                        [a.id]: e.target.checked
                          ? [...(picked[a.id] ?? []), x.id!]
                          : (picked[a.id] ?? []).filter((y) => y !== x.id),
                      })
                    }
                  />
                  {x.value}
                </label>
              ))}
            </div>
          ))}
          <Button variant="secondary" onClick={generate}>
            <Plus className="h-4 w-4" /> Generate variants
          </Button>
        </div>
      )}
      {variants.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Combination</th>
                <th className="px-2">SKU</th>
                <th className="px-2">Price</th>
                <th className="px-2">Active</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {variants.map((x, i) => {
                const up = (patch: Partial<VariantRow>) =>
                  onChange(
                    variants.map((y, j) => (j === i ? { ...y, ...patch } : y)),
                  );
                return (
                  <tr key={x.key}>
                    <td className="py-2 pr-2 text-slate-600">
                      {x.label || x.title}
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        aria-label="SKU"
                        value={x.sku}
                        onChange={(e) => up({ sku: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        aria-label="Price"
                        type="number"
                        step="0.01"
                        className="w-28"
                        value={x.price}
                        onChange={(e) => up({ price: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="checkbox"
                        aria-label="Active"
                        checked={x.isActive}
                        onChange={(e) => up({ isActive: e.target.checked })}
                      />
                    </td>
                    <td>
                      <RecordActionButton
                        action="remove"
                        aria-label="Remove variant"
                        onClick={() =>
                          onChange(variants.filter((_, j) => j !== i))
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
