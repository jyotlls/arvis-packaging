import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, map } from "rxjs";

/** Wraps every successful response as { success: true, data, meta? }. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((result) => {
        if (
          result &&
          typeof result === "object" &&
          "items" in result &&
          "meta" in result
        ) {
          const { items, meta } = result as { items: unknown; meta: unknown };
          return { success: true, data: items, meta };
        }
        return { success: true, data: result ?? null };
      }),
    );
  }
}
