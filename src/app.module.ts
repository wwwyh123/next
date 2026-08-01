/**
 * app.module.ts —— 根模块（Root Module）。
 *
 * 模块（Module）是 NestJS 组织代码的基本单位，用 @Module 装饰器描述。
 * 一个模块通过以下四个属性把相关的功能聚合在一起：
 * - imports:      引入其它模块，从而使用它们导出的能力（这里引入了 UsersModule）
 * - controllers:  该模块负责处理请求的控制器
 * - providers:    该模块内可被注入的服务（Service 等）
 * - exports:      把本模块的 provider 暴露给其它模块使用
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { User } from './users/entities/user.entity';

@Module({
  imports: [
    // TypeOrmModule.forRoot 配置整个应用的数据库连接（全局只配一次）。
    // forRoot 一般用在根模块，配置“连接级”的东西；
    // 具体某个实体的 Repository 则在各自模块用 forFeature 注册（见 users.module.ts）。
    TypeOrmModule.forRoot({
      type: 'better-sqlite3', // 数据库类型：SQLite（驱动是 better-sqlite3）
      database: 'db.sqlite', // 数据库文件名，会生成在项目根目录
      entities: [User], // 参与映射的实体列表
      synchronize: true, // 自动根据实体建表/改表。方便学习，但生产环境禁用！
      logging: true, // 打印执行的 SQL，方便观察 ORM 到底做了什么
    }),
    // 引入 UsersModule 后，本模块内就能注入它 export 出来的 UsersService。
    UsersModule,
    // 认证模块（注册/登录/JWT）
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // ↓ 自定义 token 的 provider 演示。
    // 这里的 token 是字符串 'APP_CONFIG'（不是某个 class），
    // useValue 表示：需要这个 token 时，直接把下面这个对象作为实例给出去。
    // 使用方必须用 @Inject('APP_CONFIG') 明确指定 token 才能拿到它。
    {
      provide: 'APP_CONFIG',
      useValue: {
        appName: 'Nest 项目',
        version: '1.0.0',
      },
    },
  ],
})
export class AppModule {}
