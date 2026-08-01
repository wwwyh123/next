/**
 * users.controller.ts —— 用户相关的路由。
 *
 * @Controller('users') 表示该控制器下所有路由都以 /users 开头，
 * 再结合 main.ts 里的全局前缀 /api，最终路径形如 /api/users。
 *
 * 说明：用户的“创建”现在由认证模块的 POST /api/auth/register 负责（需要密码），
 * 所以这里不再提供 POST /users，只保留查询/更新/删除。
 *
 * 鉴权：整个控制器用 JwtAuthGuard 保护，必须携带有效 JWT 才能访问。
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /api/users?page=1&pageSize=10&keyword=&sortBy=id&order=ASC
  // @Query() 把整个查询串映射成 QueryUserDto，并经 ValidationPipe 校验+类型转换
  @Get()
  findAll(@Query() query: QueryUserDto) {
    return this.usersService.findAll(query);
  }

  // GET /api/users/:id
  // ParseIntPipe 会把字符串参数转换成 number，转换失败自动返回 400
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  // PATCH /api/users/:id
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  // DELETE /api/users/:id
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}
