/**
 * login.dto.ts —— 登录请求的数据形状与校验规则。
 */
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: '邮箱格式不正确' })
  email: string;

  @IsString()
  password: string;
}
