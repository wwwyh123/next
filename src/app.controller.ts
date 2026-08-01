/**
 * app.controller.ts —— 根控制器。
 *
 * 控制器（Controller）负责接收 HTTP 请求并返回响应。
 * - @Controller() 装饰器声明这是一个控制器，括号里可以传入路由前缀；
 * - @Get() / @Post() 等装饰器把类方法映射到具体的 HTTP 方法和路径。
 *
 * 控制器本身不写业务逻辑，而是把工作委托给注入进来的 Service。
 */
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  // 通过构造函数注入 AppService（依赖注入，DI）
  constructor(private readonly appService: AppService) {}

  // 映射到 GET /api （因为全局前缀是 api）
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // 映射到 GET /api/info
  // 它返回的数据同时用到了两个被注入的依赖（自定义配置 + 跨模块的 UsersService）
  @Get('info')
  getInfo() {
    return this.appService.getInfo();
  }
}
