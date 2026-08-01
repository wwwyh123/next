/**
 * users.service.ts —— 用户业务逻辑（已改为使用数据库）。
 *
 * 核心变化：不再用内存数组，而是注入 TypeORM 的 Repository<User> 来操作数据库。
 *
 * Repository 是 TypeORM 提供的“操作某张表的工具对象”，常用方法：
 * - find()      查全部
 * - findOneBy() 按条件查一条
 * - create()    用普通对象造一个实体实例（还没入库）
 * - save()      插入或更新（真正写库）
 * - remove()    删除
 *
 * 注意注入方式：@InjectRepository(User) 是 @nestjs/typeorm 提供的参数装饰器，
 * 作用和之前的 @Inject('token') 一样——因为 Repository<User> 需要一个特定 token，
 * 这个装饰器帮你指定“我要的是 User 这张表的 Repository”。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { User } from './entities/user.entity';

// 创建用户时需要的数据形状（密码为“已加密”后的字符串，加密在 AuthService 里做）
export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  age?: number;
}

@Injectable()
export class UsersService {
  constructor(
    // 注入 User 表的 Repository
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // 分页查询：支持按用户名模糊搜索 + 排序 + 分页。
  async findAll(query: QueryUserDto) {
    const { page, pageSize, keyword, sortBy, order } = query;

    // findAndCount 一次返回两样东西：当前页的数据 + 满足条件的【总条数】。
    // 总条数用来让前端算出总页数，是分页接口的标配。
    const [list, total] = await this.userRepository.findAndCount({
      // where：有 keyword 就按 name 模糊匹配（Like + % 通配符），否则不加条件
      where: keyword ? { name: Like(`%${keyword}%`) } : {},
      // order：按指定字段和方向排序，如 { name: 'DESC' }
      order: { [sortBy]: order },
      // 分页核心：skip 跳过前面几条，take 取几条
      // 第 page 页、每页 pageSize 条 → 跳过 (page-1)*pageSize 条
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    // 返回标准分页结构，把分页元信息一并给前端
    return {
      list,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  // 统计用户总数（供 /api/info 等场景用）
  async count(): Promise<number> {
    return this.userRepository.count();
  }

  // 按 id 查询，找不到抛 404
  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`未找到 id 为 ${id} 的用户`);
    }
    return user;
  }

  // 新建：create 造实例（内存），save 才真正写库并回填自增 id。
  // 传入的 password 应当已经是加密后的（哈希），本方法只负责持久化。
  async create(data: CreateUserData): Promise<User> {
    const user = this.userRepository.create(data);
    return this.userRepository.save(user);
  }

  // 按邮箱查用户，并【显式带上 password 列】——供登录时比对密码用。
  // 因为实体里 password 设了 select:false，普通 find 查不到它，
  // 这里用 QueryBuilder 的 addSelect 把它额外查出来。
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password') // 额外把默认隐藏的 password 查出来
      .where('user.email = :email', { email })
      .getOne();
  }

  // 更新：先查出来（顺带做存在性校验），合并新字段后保存
  async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, dto);
    return this.userRepository.save(user);
  }

  // 删除
  async remove(id: number): Promise<{ deleted: true; id: number }> {
    const user = await this.findOne(id); // 不存在会抛 404
    await this.userRepository.remove(user);
    return { deleted: true, id };
  }
}
