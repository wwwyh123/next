/**
 * app.service.ts —— 根服务。
 *
 * 这里演示两种依赖注入：
 * 1. 注入另一个模块的 Service（UsersService）——「跨模块 DI」
 *    能成立的前提是：UsersModule 把 UsersService 写进了 exports，
 *    并且 AppModule 在 imports 里引入了 UsersModule。
 *
 * 2. 注入一个自定义 token 的 provider（'APP_CONFIG'）——「基于 token 的 DI」
 *    因为它不是 class，无法靠反射的类型元数据自动识别，
 *    所以必须用 @Inject('APP_CONFIG') 显式指定 token。
 */
import { Inject, Injectable } from '@nestjs/common';
import { UsersService } from './users/users.service';

// 配置对象的形状，纯粹为了类型提示，运行时不参与注入判断
interface AppConfig {
  appName: string;
  version: string;
}

@Injectable()
export class AppService {
  constructor(
    // 情况 1：class 作为 token，Nest 靠反射元数据自动匹配，无需 @Inject
    private readonly usersService: UsersService,
    // 情况 2：非 class，必须用 @Inject 指定字符串 token
    @Inject('APP_CONFIG') private readonly config: AppConfig,
  ) {}

  getHello(): string {
    return 'Hello NestJS! 项目已经跑起来了。';
  }

  // 组合使用两个注入进来的依赖，返回应用信息 + 当前用户数量
  async getInfo() {
    return {
      appName: this.config.appName, // 来自 @Inject('APP_CONFIG')
      version: this.config.version,
      userCount: await this.usersService.count(), // 来自跨模块注入的 UsersService（查数据库计数）
    };
  }
}
