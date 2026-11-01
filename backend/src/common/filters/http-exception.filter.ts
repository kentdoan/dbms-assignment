import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { Prisma } from '../../../generated/prisma/client.js';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const res = exceptionResponse as Record<string, any>;
        message = Array.isArray(res.message)
          ? res.message.join(', ')
          : (res.message ?? message);
      }
    } else if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2002' // Unique constraint violation
    ) {
      statusCode = HttpStatus.CONFLICT;
      let targetName = 'Dữ liệu';
      const meta = exception.meta as any;
      const fields = meta?.driverAdapterError?.cause?.constraint?.fields || meta?.target;

      if (Array.isArray(fields)) {
        targetName = fields.join(', ');
      } else if (typeof fields === 'string') {
        targetName = fields;
      }
      message = `${targetName} đã tồn tại trong hệ thống`;
    } else if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2025' // Record not found
    ) {
      statusCode = HttpStatus.NOT_FOUND;
      message = 'Không tìm thấy dữ liệu yêu cầu';
    } else {
      const errName = (exception as any)?.name || 'Error';
      const errMsg = (exception as any)?.message || String(exception);
      if (errName.includes('Neo4jError')) {
        statusCode = HttpStatus.BAD_REQUEST;
        message = `Lỗi truy vấn đồ thị Neo4j: ${errMsg}`;
      } else {
        this.logger.error(
          `Unhandled exception on ${request?.method} ${request?.url}`,
          exception instanceof Error ? exception.stack : String(exception),
        );
      }
    }

    response.status(statusCode).json({
      statusCode,
      message,
      content: null,
      dateTime: new Date().toISOString(),
    });
  }
}
