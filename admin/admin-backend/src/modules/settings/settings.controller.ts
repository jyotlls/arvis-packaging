import { Body, Controller, ForbiddenException, Get, Param, Put } from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../../common/decorators/current-user.decorator";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { Role } from "../../generated/prisma/client";
import { SettingsService } from "./settings.service";
import { SETTING_KEYS } from "./settings.schemas";

const superAdminKeys = new Set(["seo_defaults", "theme", "website_tags", "sitemap"]);

function canAccessSetting(user: AuthUser, key: string) {
  return user.role === Role.SUPER_ADMIN || !superAdminKeys.has(key);
}

@ApiTags("settings")
@ApiBearerAuth()
@Controller("admin/settings")
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  all(@CurrentUser() user: AuthUser) {
    return this.settings.getMany(SETTING_KEYS.filter((key) => canAccessSetting(user, key)));
  }

  @Get(":key")
  get(@CurrentUser() user: AuthUser, @Param("key") key: string) {
    if (!canAccessSetting(user, key)) throw new ForbiddenException();
    return this.settings.get(key);
  }

  @Roles(Role.ADMIN, Role.EDITOR)
  @Put(":key")
  set(@CurrentUser() user: AuthUser, @Param("key") key: string, @Body() body: unknown) {
    if (!canAccessSetting(user, key)) throw new ForbiddenException();
    return this.settings.set(key, body);
  }
}

/** The website's one-stop call: which modules are on, plus contact/social/SEO defaults. */
@ApiTags("public")
@Public()
@Controller("public/site")
export class SiteController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  site() {
    return this.settings.publicSite();
  }

  @Get("tags")
  tags() {
    return this.settings.publicTags();
  }
}
