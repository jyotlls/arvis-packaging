/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Field, Select } from "@/components/ui/field";
import { useFeatures } from "@/features/modules/features-context";
import { api } from "@/lib/api";

type Category = { id: string; name: string; parentId: string | null };

function existingPath(categories: Category[], assigned: { id: string }[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const paths = assigned.map(({ id }) => {
    const path: string[] = [];
    let item = byId.get(id);
    while (item && path.length < 3 && !path.includes(item.id)) {
      path.unshift(item.id);
      if (!item.parentId) return path;
      item = byId.get(item.parentId);
    }
    return [];
  });
  return paths.sort((a, b) => b.length - a.length)[0] ?? [];
}

export function useProductCategoryPath(assigned?: { id: string }[]) {
  const enabled = useFeatures().enabled("categories");
  const [chosenPath, setPath] = useState<string[]>();
  const {
    data: categories = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/admin/categories"),
    enabled,
  });
  const original = existingPath(categories, assigned ?? []);
  const path = chosenPath ?? original;
  const levels = [
    categories.filter((c) => c.parentId === null),
    categories.filter((c) => c.parentId === path[0]),
    categories.filter((c) => c.parentId === path[1]),
  ];
  return {
    enabled,
    path,
    levels,
    setPath,
    isLoading,
    error,
    changed: path.join() !== original.join(),
    complete: Boolean(path[0] && path[1] && (!levels[2].length || path[2])),
  };
}

export function ProductCategoryFields({
  value,
  required = false,
}: {
  value: ReturnType<typeof useProductCategoryPath>;
  required?: boolean;
}) {
  const { enabled, path, levels, setPath, isLoading, error } = value;
  if (!enabled)
    return required ? (
      <p role="alert">Enable Categories before creating a product.</p>
    ) : null;
  if (isLoading) return <p role="status">Loading categories…</p>;
  if (error) return <p role="alert">{error.message}</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {["Main Category", "Sub Category", "Sub-Sub Category"].map(
        (label, index) =>
          index === 2 && !levels[index].length ? null : (
            <Field key={label} label={label}>
              <Select
                required={required || value.changed}
                disabled={index > 0 && !path[index - 1]}
                value={path[index] ?? ""}
                onChange={(event) =>
                  setPath([
                    ...path.slice(0, index),
                    ...(event.target.value ? [event.target.value] : []),
                  ])
                }
              >
                <option value="">Select {label.toLowerCase()}</option>
                {levels[index].map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
          ),
      )}
      {!levels[0].length && (
        <p className="text-sm text-slate-600">
          Create a main category and subcategory first.
        </p>
      )}
      {!!path[0] && !levels[1].length && (
        <p className="text-sm text-slate-600">
          This main category needs a subcategory.
        </p>
      )}
    </div>
  );
}
