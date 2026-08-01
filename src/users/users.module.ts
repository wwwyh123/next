/**
 * users.module.ts —— 用户功能模块。
 *
 * 把 UsersController 和 UsersService 组织在一起，形成一个内聚的功能单元。
 * 这个模块在根模块 app.module.ts 的 imports 中被引入后即可生效。
 *
 * 如果其它模块也需要用到 UsersService，可以通过 exports 把它导出。
 */
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

@Module({
  imports: [
    // forFeature 在“本模块作用域”内注册 User 实体的 Repository，
    // 这样 UsersService 才能通过 DI 注入 Repository<User>。
    // 对比：forRoot 配连接（根模块一次）；forFeature 注册具体实体（各功能模块按需）。
    TypeOrmModule.forFeature([User]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService], // 导出后可供其它模块注入使用
})
export class UsersModule {}
