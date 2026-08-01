/**
 * user.entity.ts —— 实体（Entity），现在是真正的数据库表映射。
 *
 * 加上 TypeORM 的装饰器后，这个 class 就和数据库里的一张表对应起来了：
 * - @Entity()          声明这是一张表（表名默认取类名小写，即 user）
 * - @PrimaryGeneratedColumn() 主键，且自增（数据库自动生成 id）
 * - @Column()          普通字段，映射成表的一列
 *
 * 还记得之前它只是个普通 class 吗？加几个装饰器，它就“变成”了一张表——
 * 这正是 ORM 的核心：用对象/类来映射关系型数据库的表/列。
 */
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  // unique: true → 该列加唯一约束，邮箱不可重复
  @Column({ unique: true })
  email: string;

  // 密码（加密后存储）。
  // select: false → 默认查询【不】返回这一列，避免密码意外泄露到接口响应里。
  // 登录时需要用到密码做比对，那时要用 addSelect 显式把它查出来（见 UsersService.findByEmail）。
  @Column({ select: false })
  password: string;

  // nullable: true → 该列允许为空（对应实体里的可选字段 age?）
  @Column({ nullable: true })
  age?: number;
}
