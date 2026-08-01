/**
 * update-user.dto.ts —— 更新用户的 DTO。
 *
 * PartialType 会基于 CreateUserDto 生成一个「所有字段都变为可选」的新类型，
 * 同时保留原有的校验规则。这样更新时可以只传部分字段。
 *
 * 注意：PartialType 来自 @nestjs/mapped-types，它已内置在 @nestjs/common 中，
 * 这里为了零额外依赖，手动用 class-validator 声明可选字段，效果一致、更直观。
 */
import { IsEmail, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  age?: number;
}
