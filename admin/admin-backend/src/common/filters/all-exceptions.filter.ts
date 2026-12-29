import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import * as Sentry from "@sentry/nestjs";
import { Response } from "express";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = "Internal server error";

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === "string" ? body : ((body as any).message ?? message);
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === "P2002") {
        status = HttpStatus.CONFLICT;
        message = "Resource already exists";
      } else if (exception.code === "P2025") {
        status = HttpStatus.NOT_FOUND;
        message = "Resource not found";
      }
    }

    // Body-parser errors (oversized/malformed JSON) are http-errors, not Nest exceptions.
    const clientStatus = (exception as { status?: unknown } | null)?.status;
    if (
      status === HttpStatus.INTERNAL_SERVER_ERROR &&
      !(exception instanceof HttpException) &&
      typeof clientStatus === "number" &&
      clientStatus >= 400 &&
      clientStatus < 500
    ) {
      status = clientStatus;
      message =
        status === HttpStatus.PAYLOAD_TOO_LARGE
          ? "Request entity too large"
          : "Bad request";
    }

    if (status >= 500) {
      // Readiness probe failures are expected during dependency outages; not Sentry-worthy.
      if (!(exception instanceof ServiceUnavailableException)) {
        Sentry.captureException(exception);
      }
      this.logger.error(exception);
    }

    res.status(status).json({ success: false, statusCode: status, message });
  }
}
