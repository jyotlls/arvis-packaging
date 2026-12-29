import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { safeUrl } from "../../common/zod";

/** Deepest allowed nesting: top item (1) > dropdown (2) > sub-dropdown (3) > sub-sub (4). */
export const MAX_MENU_DEPTH = 4;
export const MAX_MENU_ITEMS = 150;

export interface MenuNodeInput {
  label: string;
  type: "PAGE" | "URL" | "GROUP";
  pageId?: string;
  url?: string;
  openInNewTab: boolean;
  isVisible: boolean;
  children: MenuNodeInput[];
}

const node: z.ZodType<MenuNodeInput, unknown> = z.lazy(() =>
  z
    .object({
      label: z.string().trim().min(1, "label is required").max(80),
      type: z.enum(["PAGE", "URL", "GROUP"]),
      pageId: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        z.uuid().optional(),
      ),
      url: z.preprocess(
        (v) => (v === "" || v === null ? undefined : v),
        safeUrl.optional(),
      ),
      openInNewTab: z.boolean().default(false),
      isVisible: z.boolean().default(true),
      children: z.array(node).default([]),
    })
    .superRefine((n, ctx) => {
      if (n.type === "PAGE" && !n.pageId)
        ctx.addIssue({
          code: "custom",
          message: `"${n.label}": choose a page`,
          path: ["pageId"],
        });
      if (n.type === "URL" && !n.url)
        ctx.addIssue({
          code: "custom",
          message: `"${n.label}": enter a URL`,
          path: ["url"],
        });
    }),
);

const tree = z.array(node).max(MAX_MENU_ITEMS);

export function parseMenuTree(input: unknown): MenuNodeInput[] {
  const result = tree.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(
      result.error.issues
        .map((i) => `items.${i.path.join(".")}: ${i.message}`)
        .slice(0, 10),
    );
  }
  const items = result.data;

  let count = 0;
  const walk = (nodes: MenuNodeInput[], depth: number) => {
    for (const n of nodes) {
      count++;
      if (depth > MAX_MENU_DEPTH)
        throw new BadRequestException(
          `Menus can be at most ${MAX_MENU_DEPTH} levels deep`,
        );
      walk(n.children, depth + 1);
    }
  };
  walk(items, 1);
  if (count > MAX_MENU_ITEMS)
    throw new BadRequestException(
      `A menu can have at most ${MAX_MENU_ITEMS} items`,
    );
  return items;
}
