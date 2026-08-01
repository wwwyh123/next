/**
 * query-failed.filter.ts —— 数据库查询异常过滤器。
 *
 * 背景：TypeORM 执行 SQL 出错（比如违反唯一约束）时，抛出的是 QueryFailedError，
 * 它【不是】HttpException 的子类，所以之前那个 @Catch(HttpException) 的过滤器接不住，
 * 结果 Nest 兜底返回了 500。
 *
 * 这里专门 @Catch(QueryFailedError)，把数据库层面的错误翻译成合适的 HTTP 响应：
 * - 唯一约束冲突（邮箱重复等）→ 409 Conflict
 * - 其它数据库错误            → 400 Bad Request
 *
 * 要点：@Catch 可以针对任意异常类型，不局限于 HttpException。
 * 多个全局过滤器可以共存，Nest 会根据 @Catch 的类型把异常派发给匹配的那个。
 */
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch(QueryFailedError)
export class QueryFailedExceptionFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // 默认当作 400；如果是唯一约束冲突，改成 409
    let status = HttpStatus.BAD_REQUEST;
    let message = '数据库操作失败';

    // SQLite 的唯一约束错误信息形如：
    // "SQLITE_CONSTRAINT_UNIQUE: UNIQUE constraint failed: user.email"
    if (exception.message.includes('UNIQUE constraint failed')) {
      status = HttpStatus.CONFLICT; // 409
      message = '数据已存在（唯一字段冲突）';
    }

    // 保持和其它响应一致的统一格式
    response.status(status).json({
      code: status,
      message,
      data: null,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
