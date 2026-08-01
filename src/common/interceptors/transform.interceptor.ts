/**
 * transform.interceptor.ts —— 统一响应格式拦截器（Interceptor）。
 *
 * 拦截器能在「控制器方法执行前后」插入逻辑。
 * 这里的用途：控制器方法返回的原始数据（比如一个 User 对象、一个数组），
 * 会被这个拦截器统一包装成 { code, message, data } 的结构后再发给前端。
 *
 * 关键点：
 * - 实现 NestInterceptor 接口，写 intercept(context, next) 方法；
 * - next.handle() 返回一个 RxJS 的 Observable，代表「控制器方法的返回值流」；
 * - 用 map 操作符把原始返回值 data 包一层，再往下游发出去。
 *   （NestJS 的拦截器天然基于 RxJS，所以这里用到了 Observable / map）
 */
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// 统一响应结构的类型定义
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    // next.handle() 执行后续流程（最终会调用控制器方法），返回值经过 map 被包装
    return next.handle().pipe(
      map((data) => ({
        code: 0, // 0 约定为「业务成功」
        message: 'success',
        data, // 控制器方法原本返回的数据放到 data 字段里
      })),
    );
  }
}
