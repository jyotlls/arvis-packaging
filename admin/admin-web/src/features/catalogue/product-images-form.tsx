import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, LoaderCircle } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { FormActionBar } from "@/components/layout/form-action-bar";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";
import { LeaveGuardDialog } from "@/components/ui/leave-guard-dialog";
import { api } from "@/lib/api";
import { mediaPath } from "@/lib/media";
import { imageAltFromFilename, uploadFile } from "@/lib/upload";
import { useUnsavedGuard } from "@/lib/use-unsaved-guard";
import { ProductAttributeFields, useProductAttributes, type ProductAttributeValue } from "./product-attribute-fields";
import {
  ProductCategoryFields,
  useProductCategoryPath,
} from "./product-category-fields";
import {
  MainProductImagesField,
  useMainProductImages,
} from "./product-main-images";
import { ProductImageDropZone } from "./product-image-drop-zone";

type ProductImage = { url: string; alt?: string | null };

export interface ProductImages {
  id: string;
  name: string;
  slug: string;
  coverImage: string;
  mainImages: string[];
  previewImage: string | null;
  galleryImages: ProductImage[];
  categories?: { id: string }[];
  attributeValues?: ProductAttributeValue[];
}

export function ProductImagesForm({ product }: { product?: ProductImages }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const category = useProductCategoryPath(product?.categories);
  const attributes = useProductAttributes(product?.attributeValues);
  const main = useMainProductImages(product);
  const [uploading, setUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [preview, setPreview] = useState(product?.previewImage ?? "");
  const [related, setRelated] = useState(product?.galleryImages ?? []);
  const dirty =
    main.dirty ||
    category.changed ||
    attributes.changed ||
    JSON.stringify([name, slug, preview, related]) !==
      JSON.stringify([
        product?.name ?? "",
        product?.slug ?? "",
        product?.previewImage ?? "",
        product?.galleryImages ?? [],
      ]);
  const { blocker, allowNext } = useUnsavedGuard(dirty || uploading);
  const title = product ? "Edit Main Images" : "New product";
  const needsPath = !product || category.changed;
  const productCount = main.images.length;
  const createLabel = productCount > 1 ? "Create products" : "Create product";

  const save = useMutation({
    mutationFn: async () => {
      if (product) {
        if (!slug.trim()) throw new Error("Enter a product slug");
        await api.patch(`/admin/products/${product.id}`, {
          name,
          slug,
          previewImage: preview,
          ...(main.dirty && (await main.save())),
          galleryImages: related.filter((image) => image.url.trim()),
          ...(category.changed && { categoryPath: category.path }),
          ...attributes.payload,
        });
        return null;
      }
      const { mainImages } = await main.save(setUploadedCount);
      const created = await api.post<{ id: string }[]>("/admin/products/from-images", {
        images: main.images.map((image, index) => ({
          filename: image.file!.name,
          url: mainImages[index],
        })),
        categoryPath: category.path,
        ...attributes.payload,
      });
      return created.length;
    },
    onSuccess: (created) => {
      toast.success(
        created === null
          ? "Product images saved"
          : `${created} ${created === 1 ? "product" : "products"} created`,
      );
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      allowNext();
      navigate("/products");
    },
    onError: (err) => toast.error(err.message),
  });

  const addRelatedImages = async (files: File[]) => {
    if (related.length + files.length > 30) {
      toast.error("Choose up to 30 gallery images");
      return;
    }
    setUploading(true);
    try {
      for (const file of files) {
        const url = mediaPath(await uploadFile(file, "products"));
        setRelated((images) => [...images, { url, alt: imageAltFromFilename(file.name) }]);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const saveDisabled =
    uploading ||
    (!product && productCount === 0) ||
    (needsPath &&
      (!category.enabled || category.isLoading || !!category.error));
  const imagesReady = save.isPending && uploadedCount === productCount;
  const uploadPercent = productCount ? Math.floor(100 * uploadedCount / productCount) : 0;
  return (
    <form
      className="mx-auto max-w-4xl"
      onSubmit={(event) => {
        event.preventDefault();
        if (saveDisabled || save.isPending) return;
        if (needsPath && !category.complete) {
          toast.error("Select all available category levels");
          return;
        }
        if (!product) setUploadedCount(0);
        save.mutate();
      }}
    >
      <FormActionBar
        title={title}
        backTo="/products"
        backLabel="Products"
        breadcrumbs={breadcrumbTrail("/products", "Products", title)}
        dirty={dirty}
        saving={save.isPending}
        saveDisabled={saveDisabled}
        saveLabel={product ? "Save product" : createLabel}
      />
      {!product && productCount > 0 && (
        <section
          aria-label="Batch progress"
          className={`card mb-4 space-y-3 p-4 ${save.isPending ? "sticky top-20 z-[9] bg-white" : ""}`}
        >
          {save.isPending ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 text-sm font-medium" role="status">
                  {imagesReady
                    ? <Check className="h-4 w-4 text-green-700" aria-hidden="true" />
                    : <LoaderCircle className="h-4 w-4 text-brand-600 motion-safe:animate-spin" aria-hidden="true" />}
                  {uploadedCount} of {productCount} images uploaded
                </p>
                <span className="text-sm font-medium tabular-nums" aria-hidden="true">{uploadPercent}%</span>
              </div>
              <progress
                aria-label="Images uploaded"
                className="block h-2 w-full accent-brand-600"
                max={productCount}
                value={uploadedCount}
              />
              {imagesReady && (
                <p className="text-sm text-slate-600" role="status">
                  Creating {productCount} {productCount === 1 ? "product" : "products"}…
                </p>
              )}
            </>
          ) : (
            <p className="text-sm font-medium">
              {productCount} {productCount === 1 ? "product" : "products"} ready to create
            </p>
          )}
        </section>
      )}
      <fieldset
        disabled={uploading || save.isPending}
        className="card min-w-0 space-y-5 p-5"
      >
        {product && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Main Product Name">
              <Input
                required
                maxLength={200}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field label="Product Slug">
              <Input
                required
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
              />
            </Field>
          </div>
        )}
        <ProductCategoryFields value={category} required={!product} />
        <ProductAttributeFields value={attributes} batch={!product && productCount > 1} />
        <MainProductImagesField value={main} disabled={uploading || save.isPending} />
        {!product && (
          <p className="text-sm text-slate-500">
            Each image creates a separate product in the selected category.
          </p>
        )}
        {product && (
          <>
            <ImageField
              label="Preview Image"
              value={preview}
              onChange={setPreview}
              folder="products"
              onUploading={setUploading}
            />
            <section className="space-y-3">
              <ProductImageDropZone
                label="Gallery"
                disabled={uploading || save.isPending}
                onSelect={(files) => void addRelatedImages(files)}
              />
              {related.map((image, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-md border border-slate-200 p-3"
                >
                  <ImageField
                    label={`Image ${index + 1}`}
                    value={image.url}
                    folder="products"
                    onUploading={setUploading}
                    onChange={(url) =>
                      setRelated((items) =>
                        items.map((item, i) =>
                          i === index ? { ...item, url } : item,
                        ),
                      )
                    }
                  />
                  <Input
                    aria-label={`Alt text for image ${index + 1}`}
                    placeholder="Alt text"
                    value={image.alt ?? ""}
                    onChange={(event) => {
                      const alt = event.currentTarget.value;
                      setRelated((items) =>
                        items.map((item, i) => i === index ? { ...item, alt } : item),
                      );
                    }}
                  />
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setRelated((items) => items.filter((_, i) => i !== index))
                    }
                  >
                    Remove image {index + 1}
                  </Button>
                </div>
              ))}
            </section>
          </>
        )}
      </fieldset>
      {uploading && (
        <p role="status" className="mt-3 text-sm">
          Uploading product images...
        </p>
      )}
      <LeaveGuardDialog blocker={blocker} />
    </form>
  );
}
