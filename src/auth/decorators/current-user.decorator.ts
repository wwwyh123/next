/**
 * current-user.decorator.ts —— 自定义参数装饰器 @CurrentUser()。
 *
 * 还记得 @Body() @Param() 这些参数装饰器吗？它们都是“从请求里取某部分数据”。
 * 这里我们自己造一个：从 request.user 里取出 JwtAuthGuard 挂上去的当前用户。
 *
 * createParamDecorator 接收一个函数 (data, ctx) => 返回值，
 * 返回的东西就会作为该参数的值注入进控制器方法。
 *
 * 用法：
 *   @Get('profile')
 *   profile(@CurrentUser() user: JwtPayload) { ... }
 */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../auth.service';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): JwtPayload => {
    const request = ctx.switchToHttp().getRequest();
    return request.user; // 由 JwtAuthGuard 在验证通过后挂上去
  },
);
