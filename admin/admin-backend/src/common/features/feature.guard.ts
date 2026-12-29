import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { FeaturesService } from "../../modules/features/features.service";
import type { FeatureKey } from "./feature-defs";
import { FEATURE_KEY } from "./feature.decorator";

@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly features: FeaturesService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const key = this.reflector.getAllAndOverride<FeatureKey | undefined>(
      FEATURE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!key) return true;
    // A disabled module behaves as if it does not exist.
    if (!(await this.features.isEnabled(key)))
      throw new NotFoundException("Module is disabled");
    return true;
  }
}
