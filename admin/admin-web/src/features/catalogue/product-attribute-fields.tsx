/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFeatures } from "@/features/modules/features-context";
import { api } from "@/lib/api";
import type { Attribute, AttributeValue } from "./attributes-page";

export interface ProductAttributeValue {
  attributeId: string;
  attributeValueId: string | null;
  customValue: string | null;
  attributeValue?: { value: string } | null;
}

const entryKey = (entry: ProductAttributeValue) =>
  `${entry.attributeId}:${entry.attributeValueId ?? `custom:${entry.customValue}`}`;

/**
 * Order-independent signature of a selection, so ticking a box and unticking it again counts as
 * no change (a plain JSON compare would see the reordered array as dirty).
 */
const signature = (entries: ProductAttributeValue[]) =>
  entries.map(entryKey).sort().join("|");

export function useProductAttributes(initial: ProductAttributeValue[] = []) {
  const enabled = useFeatures().enabled("attributes");
  const { data, isLoading, error } = useQuery({
    queryKey: ["attributes"],
    queryFn: () => api.get<Attribute[]>("/admin/attributes"),
    enabled,
  });
  const [values, setValues] = useState(initial);
  const changed = signature(values) !== signature(initial);
  const payload = enabled && changed ? {
    specs: values.map(({ attributeId, attributeValueId, customValue }) => ({
      attributeId, attributeValueId, customValue,
    })),
  } : {};

  return {
    enabled, isLoading, error, changed, payload,
    attributes: data ?? [],
    values,
    /**
     * Adds or removes a single value. One product may hold several values of the same attribute
     * (e.g. a design sold in both the Carving and Glossy series), which the API already accepts:
     * `specs` is a list and only an identical attribute+value pair is rejected as a duplicate.
     */
    toggle(attributeId: string, valueId: string, on: boolean) {
      setValues((previous) => {
        const without = previous.filter(
          (entry) => !(entry.attributeId === attributeId && entry.attributeValueId === valueId),
        );
        return on
          ? [...without, { attributeId, attributeValueId: valueId, customValue: null }]
          : without;
      });
    },
    /** Drops every value of one attribute, including free-text ones with no matching option. */
    clear(attributeId: string) {
      setValues((previous) => previous.filter((entry) => entry.attributeId !== attributeId));
    },
  };
}

export function ProductAttributeFields({ value, batch = false }: {
  value: ReturnType<typeof useProductAttributes>;
  batch?: boolean;
}) {
  if (!value.enabled) return null;
  if (value.isLoading) return <p role="status">Loading attributes…</p>;
  if (value.error) return <p role="alert">{value.error.message}</p>;
  const attributes = value.attributes.filter((attribute) => attribute.isActive);
  if (!attributes.length) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Attributes</h2>
      {batch && <p className="text-sm text-slate-600">Selections apply to every product in this batch.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {attributes.map((attribute) => {
          // The type guard keeps `id` a string below: AttributeValue.id is optional for unsaved rows.
          const options = attribute.values.filter(
            (entry): entry is AttributeValue & { id: string } => !!entry.id && entry.isActive !== false,
          );
          const selected = value.values.filter((entry) => entry.attributeId === attribute.id);
          const selectedIds = new Set(
            selected.flatMap((entry) => (entry.attributeValueId ? [entry.attributeValueId] : [])),
          );
          // Values saved against this product that no active option matches: free text, or an option
          // since deactivated. Shown read-only so saving the form cannot silently discard them.
          const extras = selected.filter(
            (entry) => !entry.attributeValueId || !options.some(({ id }) => id === entry.attributeValueId),
          );
          return (
            // A fieldset, not <Field>: that wraps its children in one <label>, which would make a
            // click anywhere in the group toggle the first checkbox.
            <fieldset key={attribute.id} className="space-y-1.5">
              <legend className="block text-sm font-medium text-slate-700">
                {attribute.name}
                {selectedIds.size + extras.length > 1 && (
                  <span className="ml-1 font-normal text-slate-500">
                    ({selectedIds.size + extras.length} selected)
                  </span>
                )}
              </legend>
              {!options.length && !selected.length ? (
                <p className="text-sm text-slate-500">No active values</p>
              ) : (
                <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-slate-300 bg-white p-2 shadow-sm">
                  {options.map((option) => (
                    <label key={option.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300"
                        checked={selectedIds.has(option.id)}
                        onChange={(event) => value.toggle(attribute.id, option.id, event.target.checked)}
                      />
                      <span className="truncate">{option.value}</span>
                    </label>
                  ))}
                  {extras.map((entry) => (
                    <p key={entryKey(entry)} className="truncate pl-6 text-sm text-slate-500">
                      {entry.attributeValue?.value ?? entry.customValue ?? "Saved value"} (saved)
                    </p>
                  ))}
                </div>
              )}
              {selected.length > 0 && (
                <button
                  type="button"
                  className="text-xs text-slate-600 underline hover:text-slate-900"
                  onClick={() => value.clear(attribute.id)}
                >
                  Clear {attribute.name}
                </button>
              )}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}
