/**
 * main.ts —— 整个应用的入口文件。
 *
 * NestJS 应用的启动流程：
 * 1. 通过 NestFactory 基于「根模块」AppModule 创建一个应用实例；
 * 2. 做一些全局配置（这里注册了全局校验管道）；
 * 3. 监听端口，开始接收 HTTP 请求。
 */
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { QueryFailedExceptionFilter } from './common/filters/query-failed.filter';

async function bootstrap() {
  // 基于根模块创建应用实例
  const app = await NestFactory.create(AppModule);

  // 全局管道：自动根据 DTO 上的 class-validator 装饰器校验请求数据
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 自动剔除 DTO 中未声明的字段
      forbidNonWhitelisted: true, // 出现未声明字段时直接报错
      transform: true, // 自动把请求负载转换成 DTO 类型（如 string -> number）
    }),
  );

  // 全局拦截器：把所有成功响应统一包装成 { code, message, data }
  app.useGlobalInterceptors(new TransformInterceptor());

  // 全局异常过滤器：可以注册多个，各自 @Catch 不同的异常类型。
  // - HttpExceptionFilter        接住 HttpException（404/400/401 等）
  // - QueryFailedExceptionFilter 接住 TypeORM 的数据库错误（唯一约束冲突等）
  app.useGlobalFilters(
    new HttpExceptionFilter(),
    new QueryFailedExceptionFilter(),
  );

  // 统一给所有路由加上 /api 前缀，例如 GET /api/users
  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`应用已启动: http://localhost:${port}/api`);
}

bootstrap();
