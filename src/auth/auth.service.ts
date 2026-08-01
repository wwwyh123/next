/**
 * auth.service.ts —— 认证业务逻辑。
 *
 * 职责：
 * - register：把明文密码用 bcrypt 加密后，交给 UsersService 存库，然后签发 JWT。
 * - login：按邮箱查出用户（带密码），用 bcrypt 比对密码，通过则签发 JWT。
 *
 * 依赖注入：
 * - UsersService：来自 UsersModule（AuthModule 需要 import UsersModule）。
 * - JwtService：来自 @nestjs/jwt 的 JwtModule，用来签发/解析 JWT。
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { User } from '../users/entities/user.entity';

// JWT 里存放的数据（payload）。sub 是 JWT 约定俗成的“主体/用户 id”字段。
export interface JwtPayload {
  sub: number;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // 注册：加密密码 → 存库 → 签发令牌
  async register(dto: RegisterDto) {
    // bcrypt.hash(明文, salt轮数)。10 是常用的成本因子。
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword, // 存的是加密后的哈希，不是明文
      age: dto.age,
    });

    // save 返回的对象带有 password 字段，返回给前端前手动去掉
    delete (user as Partial<User>).password;

    return {
      user,
      accessToken: this.signToken(user.id, user.email),
    };
  }

  // 登录：查用户 → 比对密码 → 签发令牌
  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    // 用户不存在，或密码不匹配，都返回同样的错误（不泄露“是哪一步错”）
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    return {
      accessToken: this.signToken(user.id, user.email),
    };
  }

  // 把用户信息签进 JWT，生成令牌字符串
  private signToken(userId: number, email: string): string {
    const payload: JwtPayload = { sub: userId, email };
    return this.jwtService.sign(payload);
  }
}
