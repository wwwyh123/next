/**
 * query-user.dto.ts —— 用户列表查询参数的 DTO。
 *
 * 对应形如 GET /api/users?page=1&pageSize=10&keyword=王&sortBy=id&order=DESC 的查询串。
 *
 * 关键点：查询字符串（query string）里所有值本质都是【字符串】，
 * 比如 ?page=1 里的 "1" 是字符串。要当数字用，得转换类型。
 * - @Type(() => Number) 来自 class-transformer，把字符串转成 number；
 *   （main.ts 里 ValidationPipe 开了 transform:true，才会触发这个转换）
 * - @IsOptional() 让参数可选，不传就用默认值。
 */
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class QueryUserDto {
  // 第几页，默认第 1 页
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  // 每页多少条，默认 10，最多 100（防止一次拉太多）
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 10;

  // 关键字：按用户名模糊搜索，可选
  @IsOptional()
  @IsString()
  keyword?: string;

  // 排序字段，限定只能是这几个，防止乱传字段名（也避免 SQL 注入风险）
  @IsOptional()
  @IsIn(['id', 'name', 'age'])
  sortBy: string = 'id';

  // 排序方向，只能是 ASC 或 DESC
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order: 'ASC' | 'DESC' = 'ASC';
}
