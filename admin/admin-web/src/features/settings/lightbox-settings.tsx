import type { Dispatch, SetStateAction } from "react";
import { ImagePlus, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { Field, Input, Select } from "@/components/ui/field";
import { ImageField } from "@/components/ui/image-field";

type LightboxItem =
  | { id: string; type: "image"; url: string; alt: string }
  | { id: string; type: "youtube"; url: string };

export interface LightboxSettingsValue {
  enabled: boolean;
  frequency?: "daily" | "always";
  items: LightboxItem[];
}

export function LightboxSettings({ value, set }: {
  value: LightboxSettingsValue;
  set: Dispatch<SetStateAction<LightboxSettingsValue>>;
}) {
  const add = (type: LightboxItem["type"]) => {
    const id = crypto.randomUUID();
    const item: LightboxItem = type === "image"
      ? { id, type, url: "", alt: "" }
      : { id, type, url: "" };
    set((current) => ({ ...current, items: [...current.items, item] }));
  };

  function updateItem(id: string, update: (item: LightboxItem) => LightboxItem) {
    set((current) => ({
      ...current,
      items: current.items.map((item) => item.id === id ? update(item) : item),
    }));
  }

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={value.enabled} onChange={(event) => {
          const enabled = event.target.checked;
          set((current) => ({ ...current, enabled }));
        }} />
        Enable homepage lightbox
      </label>
      <Field label="Display frequency">
        <Select value={value.frequency ?? "daily"} onChange={(event) => {
          const frequency = event.target.value === "always" ? "always" : "daily";
          set((current) => ({ ...current, frequency }));
        }}>
          <option value="daily">Once every 24 hours</option>
          <option value="always">Every homepage visit</option>
        </Select>
      </Field>
      <p className="text-sm text-slate-500">
        Add images and YouTube videos in the order visitors should see them.
      </p>
      {value.items.map((item, index) => (
        <fieldset key={item.id} className="min-w-0 space-y-3 rounded-lg border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium">{item.type === "image" ? "Image" : "YouTube video"} {index + 1}</legend>
          <div className="flex justify-end">
            <RecordActionButton
              action="remove" type="button" aria-label={`Remove item ${index + 1}`} onClick={() => set((current) => ({
              ...current,
              items: current.items.filter(({ id }) => id !== item.id),
            }))} />
          </div>
          {item.type === "image" ? (
            <>
              <ImageField
                label="Image"
                value={item.url}
                onChange={(url) => updateItem(item.id, (entry) => ({ ...entry, url }))}
                onAlt={(alt) => updateItem(item.id, (entry) => entry.type === "image" ? { ...entry, alt: entry.alt || alt.slice(0, 200) } : entry)}
              />
              <Field label="Image description">
                <Input value={item.alt} maxLength={200} onChange={(event) => {
                  const alt = event.target.value;
                  updateItem(item.id, (entry) => entry.type === "image" ? { ...entry, alt } : entry);
                }} />
              </Field>
            </>
          ) : (
            <Field label="YouTube URL">
              <Input required type="url" value={item.url} placeholder="https://www.youtube.com/watch?v=…" onChange={(event) => {
                const url = event.target.value;
                updateItem(item.id, (entry) => ({ ...entry, url }));
              }} />
            </Field>
          )}
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => add("image")}><ImagePlus className="h-4 w-4" /> Add image</Button>
        <Button type="button" variant="secondary" onClick={() => add("youtube")}><Video className="h-4 w-4" /> Add YouTube video</Button>
      </div>
    </div>
  );
}
