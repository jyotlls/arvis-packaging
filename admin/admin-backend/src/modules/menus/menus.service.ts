import { BadRequestException, Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import {
  MenuLocation,
  Prisma,
  PublishStatus,
} from "../../generated/prisma/client";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { MenuNodeInput, parseMenuTree } from "./menu-tree.schema";

const DEFAULT_NAMES: Record<MenuLocation, string> = {
  HEADER: "Header menu",
  FOOTER: "Footer menu",
};

type ItemRow = Prisma.MenuItemGetPayload<{
  include: {
    page: {
      select: { id: true; title: true; slug: true; status: true; isHome: true };
    };
  };
}>;

interface TreeNode {
  id: string;
  label: string;
  type: ItemRow["type"];
  pageId: string | null;
  url: string | null;
  openInNewTab: boolean;
  isVisible: boolean;
  page: ItemRow["page"];
  children: TreeNode[];
}

@Injectable()
export class MenusService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureMenu(location: MenuLocation) {
    return this.prisma.menu.upsert({
      where: { location },
      update: {},
      create: { location, name: DEFAULT_NAMES[location] },
    });
  }

  private async loadTree(menuId: string): Promise<TreeNode[]> {
    const rows = await this.prisma.menuItem.findMany({
      where: { menuId },
      include: {
        page: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            isHome: true,
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }],
    });
    const byId = new Map<string, TreeNode>();
    for (const r of rows) {
      byId.set(r.id, {
        id: r.id,
        label: r.label,
        type: r.type,
        pageId: r.pageId,
        url: r.url,
        openInNewTab: r.openInNewTab,
        isVisible: r.isVisible,
        page: r.page,
        children: [],
      });
    }
    const roots: TreeNode[] = [];
    for (const r of rows) {
      const n = byId.get(r.id)!;
      const parent = r.parentId ? byId.get(r.parentId) : undefined;
      (parent ? parent.children : roots).push(n);
    }
    return roots;
  }

  async get(location: MenuLocation) {
    const menu = await this.ensureMenu(location);
    return {
      id: menu.id,
      location,
      name: menu.name,
      updatedAt: menu.updatedAt,
      items: await this.loadTree(menu.id),
    };
  }

  async getAll() {
    return {
      header: await this.get("HEADER"),
      footer: await this.get("FOOTER"),
    };
  }

  /** Replaces the whole tree atomically; the admin UI edits the tree locally and saves once. */
  async replace(
    location: MenuLocation,
    name: string | undefined,
    rawItems: unknown,
  ) {
    await this.prisma.$transaction(await this.replacement(location, name, rawItems));
    return this.get(location);
  }

  async replaceAll(header?: unknown[], footer?: unknown[]) {
    const operations = [
      ...(header === undefined ? [] : await this.replacement("HEADER", undefined, header)),
      ...(footer === undefined ? [] : await this.replacement("FOOTER", undefined, footer)),
    ];
    if (operations.length) await this.prisma.$transaction(operations);
    return this.getAll();
  }

  private async replacement(location: MenuLocation, name: string | undefined, rawItems: unknown) {
    const items = parseMenuTree(rawItems);
    const menu = await this.ensureMenu(location);

    const pageIds = new Set<string>();
    const collect = (nodes: MenuNodeInput[]) =>
      nodes.forEach((n) => {
        if (n.type === "PAGE" && n.pageId) pageIds.add(n.pageId);
        collect(n.children);
      });
    collect(items);
    if (pageIds.size) {
      const found = await this.prisma.page.count({
        where: { id: { in: [...pageIds] } },
      });
      if (found !== pageIds.size)
        throw new BadRequestException("A selected page no longer exists");
    }

    const rows: Prisma.MenuItemCreateManyInput[] = [];
    const flatten = (nodes: MenuNodeInput[], parentId: string | null) =>
      nodes.forEach((n, sortOrder) => {
        const id = randomUUID();
        rows.push({
          id,
          menuId: menu.id,
          parentId,
          sortOrder,
          label: n.label,
          type: n.type,
          pageId: n.type === "PAGE" ? n.pageId : null,
          url: n.type === "URL" ? n.url : null,
          openInNewTab: n.type === "GROUP" ? false : n.openInNewTab,
          isVisible: n.isVisible,
        });
        flatten(n.children, id);
      });
    flatten(items, null);

    return [
      this.prisma.menuItem.deleteMany({ where: { menuId: menu.id } }),
      this.prisma.menuItem.createMany({ data: rows }),
      this.prisma.menu.update({
        where: { id: menu.id },
        data: { ...(name && { name }), updatedAt: new Date() },
      }),
    ];
  }

  // ---- public (website) ----

  async publicMenu(location: MenuLocation) {
    const menu = await this.ensureMenu(location);
    return { location, items: this.toPublic(await this.loadTree(menu.id)) };
  }

  async publicAll() {
    return {
      header: await this.publicMenu("HEADER"),
      footer: await this.publicMenu("FOOTER"),
    };
  }

  /** Hides invisible items, items whose page is unpublished/deleted, and empty dropdown groups. */
  private toPublic(nodes: TreeNode[]): PublicNode[] {
    const out: PublicNode[] = [];
    for (const n of nodes) {
      if (!n.isVisible) continue;
      const children = this.toPublic(n.children);
      let href: string | null = null;
      if (n.type === "PAGE") {
        if (!n.page || n.page.status !== PublishStatus.PUBLISHED) continue;
        href = n.page.isHome ? "/" : `/${n.page.slug}`;
      } else if (n.type === "URL") {
        href = n.url;
      } else if (!children.length) {
        continue;
      }
      out.push({
        id: n.id,
        label: n.label,
        href,
        openInNewTab: n.openInNewTab,
        children,
      });
    }
    return out;
  }
}

interface PublicNode {
  id: string;
  label: string;
  href: string | null;
  openInNewTab: boolean;
  children: PublicNode[];
}
