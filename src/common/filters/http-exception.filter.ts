/**
 * http-exception.filter.ts —— 全局异常过滤器（Exception Filter）。
 *
 * 过滤器专门负责「处理抛出的异常」，把错误统一成想要的响应格式。
 * 没有它时，NestJS 有默认的错误格式；有了它，我们就能自定义。
 *
 * 关键点：
 * - @Catch(HttpException) 表示这个过滤器捕获 HttpException 及其子类
 *   （NotFoundException、BadRequestException 等都是它的子类）；
 * - 实现 ExceptionFilter 接口的 catch(exception, host) 方法；
 * - 通过 host 拿到底层的 request / response 对象，手动构造并发送响应。
 */
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    // 从执行上下文里切换到 HTTP 场景，拿到 request / response
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus(); // HTTP 状态码，如 404 / 400

    // getResponse() 可能是字符串，也可能是对象（比如校验失败时是 { message: [...] }）
    const errorResponse = exception.getResponse();
    const message =
      typeof errorResponse === 'string'
        ? errorResponse
        : (errorResponse as any).message;

    // 统一的错误响应结构，和成功响应保持风格一致
    response.status(status).json({
      code: status, // 用 HTTP 状态码作为错误码
      message,
      data: null,
      path: request.url, // 出错的请求路径，方便排查
      timestamp: new Date().toISOString(),
    });
  }
}
