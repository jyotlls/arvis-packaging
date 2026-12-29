import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import type { Block, BlockType } from "@/types/cms";
import { BlockCard } from "./block-card";
import { BlockForm } from "./block-forms";
import { BLOCK_LABELS, newBlock } from "./block-utils";

interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
}

export function BlockEditor({ blocks, onChange }: BlockEditorProps) {
  const [adding, setAdding] = useState<BlockType>("richText");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const update = (index: number, block: Block) =>
    onChange(blocks.map((b, i) => (i === index ? block : b)));
  const move = (index: number, dir: -1 | 1) => {
    const next = [...blocks];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    onChange(next);
  };
  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="space-y-4" data-testid="block-list">
      {blocks.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          This page has no content yet. Add your first block below.
        </p>
      )}

      {blocks.map((block, i) =>
        block.type === "homePage" ? (
          // The home page's block lists its own sections, each as a block of this same kind.
          <BlockForm
            key={block.id}
            block={block}
            onChange={(b) => update(i, b)}
          />
        ) : (
          <BlockCard
            key={block.id}
            data-block-id={block.id}
            n={i + 1}
            title={BLOCK_LABELS[block.type]}
            open={!collapsed.has(block.id)}
            onToggle={() => toggle(block.id)}
            actions={
              <>
                <Button
                  variant="ghost"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  aria-label="Move block up"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  disabled={i === blocks.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label="Move block down"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  className="text-red-600"
                  data-testid={`block-remove-${block.id}`}
                  onClick={() =>
                    confirm("Remove this block?") &&
                    onChange(blocks.filter((_, j) => j !== i))
                  }
                  aria-label="Remove block"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            }
          >
            <div className="max-w-4xl">
              <BlockForm block={block} onChange={(b) => update(i, b)} />
            </div>
          </BlockCard>
        ),
      )}

      {!blocks.some((b) => b.type === "homePage") && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-100 p-3">
          <Select
            className="w-52"
            value={adding}
            data-testid="block-type-select"
            onChange={(e) => setAdding(e.target.value as BlockType)}
            aria-label="Block type"
          >
            {(Object.keys(BLOCK_LABELS) as BlockType[])
              .filter((t) => t !== "homePage")
              .map((t) => (
                <option key={t} value={t}>
                  {BLOCK_LABELS[t]}
                </option>
              ))}
          </Select>
          <Button onClick={() => onChange([...blocks, newBlock(adding)])} data-testid="block-add">
            <Plus className="h-4 w-4" /> Add block
          </Button>
        </div>
      )}
    </div>
  );
}
