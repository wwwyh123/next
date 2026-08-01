# NestJS 学习笔记

> 本文对应当前项目的真实实现。建议一边阅读，一边打开文中提到的文件和接口。

## 1. 项目结构与请求流

```text
HTTP 请求
  → Guard（是否允许访问）
  → Interceptor 前置逻辑
  → Pipe（校验、转换输入）
  → Controller（接收路由和参数）
  → Service（业务逻辑）
  → Repository / TypeORM（数据库）
  → Interceptor 后置逻辑（包装成功响应）
  → HTTP 响应

任意步骤抛出异常
  → Exception Filter（统一错误响应）
```

当前入口是 `src/main.ts`：它创建 Nest 应用，并注册全局的 `ValidationPipe`、响应拦截器和异常过滤器。

## 2. NestJS 的核心构件

### Module：功能边界与组装单元

Module 不是微服务。所有模块仍在同一个 NestJS 进程中运行、直接调用；它的作用是组织代码、控制可见性和组装功能。

- `src/app.module.ts`：根模块，配置 TypeORM，并引入 `UsersModule`、`AuthModule`。
- `src/users/users.module.ts`：用户模块。
- `src/auth/auth.module.ts`：认证模块。

```ts
@Module({
  imports: [UsersModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

- `imports`：使用其他模块导出的能力。
- `controllers`：本模块的路由入口。
- `providers`：可由 Nest DI 容器创建、注入的对象。
- `exports`：允许其他模块使用的 provider；provider 默认只在当前模块可见。

### Controller：路由与请求入口

Controller 负责将 HTTP 路由映射到方法、取得请求中的参数，并把业务工作交给 Service。

文件：`src/users/users.controller.ts`

```ts
@Controller('users')
export class UsersController {
  @Get()
  findAll(@Query() query: QueryUserDto) {
    return this.usersService.findAll(query);
  }
}
```

`@Controller('users')` 配合 `main.ts` 中的 `app.setGlobalPrefix('api')`，路由会变成 `/api/users`。

### Service：业务逻辑

Service 放业务规则、数据处理和数据库调用；Controller 尽量不要堆业务逻辑。

文件：`src/users/users.service.ts`、`src/auth/auth.service.ts`

`UsersService` 负责用户 CRUD、分页和查询；`AuthService` 负责注册时加密密码、登录校验密码、签发 JWT。

### DTO：接口数据约定与校验

DTO（Data Transfer Object，数据传输对象）描述接口接收的数据形状和校验规则。

例如 `src/auth/dto/register.dto.ts`：

```ts
export class RegisterDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}
```

DTO 与 Entity 不同：DTO 表示“接口允许传入什么”，Entity 表示“系统/数据库中实际保存什么”。创建用户时客户端不该指定 `id`，因此注册 DTO 没有 `id`，而 Entity 有。

### Entity：数据库表映射

Entity 用 class 描述数据库表。文件：`src/users/entities/user.entity.ts`。

```ts
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;
}
```

- `@Entity()`：声明一张数据库表。
- `@PrimaryGeneratedColumn()`：自增主键。
- `@Column()`：普通列。
- `unique: true`：数据库唯一约束。
- `select: false`：默认查询不返回密码，防止接口意外泄露密码。

## 3. 装饰器（Decorator）

`@Xxx()` 是装饰器：给类、方法、属性或参数附加元数据/行为，让 NestJS 在启动或处理请求时理解你的意图。

不需要死记所有名称，记住用途分类即可：

| 用途 | 常见装饰器 |
|---|---|
| 声明类角色 | `@Module()`、`@Controller()`、`@Injectable()`、`@Entity()`、`@Catch()` |
| 定义 HTTP 路由 | `@Get()`、`@Post()`、`@Patch()`、`@Delete()` |
| 获取请求数据 | `@Body()`、`@Param()`、`@Query()`、`@Headers()` |
| 挂请求管线构件 | `@UseGuards()`、`@UseInterceptors()`、`@UseFilters()`、`@UsePipes()` |
| 依赖注入 | `@Inject()`、`@InjectRepository()` |
| 字段校验与表映射 | `@IsEmail()`、`@MinLength()`、`@Column()` |

装饰器大多带 `()`，因为它们本质是函数调用；括号中可传配置，例如 `@Controller('users')`、`@Get(':id')`。

## 4. 依赖注入（DI）与 Token

NestJS 有一个 IoC/DI 容器。类不用自己 `new` 依赖，而是在构造函数中声明需要什么，Nest 负责创建和传入。

```ts
constructor(private readonly usersService: UsersService) {}
```

这能注入的前提：

1. `UsersService` 被某个 Module 注册在 `providers` 中；
2. 如果它在别的模块中，还要由提供方 `exports`，使用方 `imports`；
3. 默认以 class 本身作为注入 token。

### 自定义 token

非 class 的值（配置对象、字符串等）没有可自动识别的 class token，需要显式指定：

```ts
providers: [
  {
    provide: 'APP_CONFIG',
    useValue: { appName: 'Nest 项目', version: '1.0.0' },
  },
]

constructor(@Inject('APP_CONFIG') private readonly config: AppConfig) {}
```

TypeScript interface 在运行时会消失，不能直接用来当 DI token。

### Repository 注入

TypeORM Repository 也通过 token 注入：

```ts
constructor(
  @InjectRepository(User)
  private readonly userRepository: Repository<User>,
) {}
```

`TypeOrmModule.forFeature([User])` 会在当前模块注册该 Entity 对应的 Repository。

## 5. 请求管线的四类构件

### Guard：能不能进入

Guard 用于认证和授权。当前项目的 `src/auth/jwt-auth.guard.ts`：

1. 读取 `Authorization: Bearer <token>`；
2. 验证 JWT 签名和过期时间；
3. 成功则将 payload 放入 `request.user`，返回 `true`；
4. 失败则抛 `UnauthorizedException`，返回 401。

```ts
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {}
```

`app.use()` 是 Express Middleware 的注册方式；Guard 应使用 `app.useGlobalGuards()` 或 `@UseGuards()`。

### Pipe：处理输入

Pipe 在 Controller 收到参数前执行，用于校验和转换。

- 全局 `ValidationPipe`：`src/main.ts`。配合 DTO 的 `class-validator` 装饰器校验请求。
- `ParseIntPipe`：将 `/users/:id` 的字符串参数转成数字，失败自动报 400。
- `@Type(() => Number)`：将 query string 的字符串转换成数字。

```ts
@Type(() => Number)
@IsInt()
@Min(1)
page: number = 1;
```

### Interceptor：包裹执行前后

拦截器可以在控制器方法执行前后插入通用逻辑。当前项目的 `src/common/interceptors/transform.interceptor.ts` 在成功响应返回前统一包装：

```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

Service 和 Controller 无需关心这个外层格式，这种与业务无关的通用处理称为横切关注点。

### Exception Filter：处理异常

异常过滤器捕获异常并转为统一的 HTTP 响应。

- `src/common/filters/http-exception.filter.ts`：处理 `HttpException`，如 400、401、404。
- `src/common/filters/query-failed.filter.ts`：处理 TypeORM 的 `QueryFailedError`，例如邮箱唯一约束冲突，转为 409。

```ts
@Catch(QueryFailedError)
export class QueryFailedExceptionFilter implements ExceptionFilter {}
```

`@Catch()` 可以捕获任意异常类型，并不限于 `HttpException`。

## 6. 自定义参数装饰器：@CurrentUser()

文件：`src/auth/decorators/current-user.decorator.ts`。

JWT Guard 验证令牌后，把用户 payload 放进同一个请求对象：

```ts
request.user = payload;
```

不用自定义装饰器时，每个 Controller 方法都要手动取：

```ts
profile(@Req() request: Request) {
  return (request as any).user;
}
```

自定义 `@CurrentUser()` 的作用是把“从 `request.user` 取当前用户”封装成可复用语义：

```ts
export const CurrentUser = createParamDecorator((data, ctx) => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});

profile(@CurrentUser() user: JwtPayload) {
  return user;
}
```

守卫负责“写入 `request.user`”，装饰器负责“读取 `request.user`”。它和内置 `@Body()`、`@Param()` 的思路相同，都是从请求对象的某处取数据。

## 7. TypeORM 与 SQLite

当前项目使用 SQLite，数据库文件为根目录的 `db.sqlite`（已在 `.gitignore` 中忽略）。

根模块中的连接配置：

```ts
TypeOrmModule.forRoot({
  type: 'better-sqlite3',
  database: 'db.sqlite',
  entities: [User],
  synchronize: true,
})
```

- `forRoot()`：全应用数据库连接配置，只在根模块配一次。
- `forFeature([User])`：在业务模块中注册对应 Entity 的 Repository。
- `synchronize: true`：根据 Entity 自动改表，适合本地学习；生产环境必须关闭，改用 migration。

### 常用 Repository 方法

| 方法 | 作用 |
|---|---|
| `find()` | 查询多条 |
| `findOneBy()` | 按条件查询一条 |
| `create()` | 在内存中创建实体，还未写库 |
| `save()` | 插入或更新，真正写数据库 |
| `remove()` | 删除实体 |
| `count()` | 统计数量 |
| `findAndCount()` | 同时获取分页数据和总数 |

## 8. 分页、搜索与排序

接口：

```text
GET /api/users?page=1&pageSize=10&keyword=Wang&sortBy=age&order=DESC
```

DTO：`src/users/dto/query-user.dto.ts`；查询实现：`src/users/users.service.ts`。

```ts
const [list, total] = await this.userRepository.findAndCount({
  where: keyword ? { name: Like(`%${keyword}%`) } : {},
  order: { [sortBy]: order },
  skip: (page - 1) * pageSize,
  take: pageSize,
});
```

- `skip`：跳过前面的记录，相当于 SQL 的 `OFFSET`。
- `take`：取多少条，相当于 SQL 的 `LIMIT`。
- `findAndCount()`：返回 `[当前页列表, 总数]`。
- `totalPages = Math.ceil(total / pageSize)`。
- `sortBy` 使用 `@IsIn(['id', 'name', 'age'])` 限制白名单，避免任意字段进入查询。

响应的实际分页数据位于统一响应格式的 `data` 中：

```json
{
  "list": [],
  "total": 13,
  "page": 1,
  "pageSize": 10,
  "totalPages": 2
}
```

## 9. JWT 认证

### 当前项目的流程

```text
注册
  明文密码 → bcrypt.hash → 哈希密码写入数据库 → JWT access token

登录
  按邮箱查用户（显式查出 password）
  → bcrypt.compare(明文, 哈希)
  → 正确则签发 JWT

访问受保护接口
  Authorization: Bearer <JWT>
  → JwtAuthGuard.verify
  → 解析 payload 并挂到 request.user
  → 放行
```

相关文件：

- `src/auth/auth.controller.ts`：注册、登录、查看当前用户。
- `src/auth/auth.service.ts`：bcrypt 加密/校验、签发 JWT。
- `src/auth/jwt-auth.guard.ts`：验证 JWT。
- `src/auth/auth.module.ts`：配置 `JwtModule`。

当前接口：

| 接口 | 是否需要 JWT | 作用 |
|---|---:|---|
| `POST /api/auth/register` | 否 | 注册并返回 token |
| `POST /api/auth/login` | 否 | 登录并返回 token |
| `GET /api/auth/profile` | 是 | 返回 JWT payload |
| `GET /api/users` | 是 | 分页查询用户 |

### 为什么密码不返回

`User.password` 配置了 `select: false`，因此普通查询不会带密码。登录时才用 QueryBuilder 的 `addSelect('user.password')` 显式查询密码哈希，用于 bcrypt 比对。

### JWT 的生产级演进

当前项目用于学习，JWT 密钥仍写在代码中。生产需要：

1. 用 `.env` 和 `@nestjs/config` 保存密钥、数据库配置；密钥必须随机且可轮换。
2. Access Token 短时有效（通常 5～15 分钟）。
3. Refresh Token 长时有效（通常 7～30 天），其哈希存数据库。
4. 使用 Refresh Token Rotation：每次刷新都废弃旧 refresh token、签发新的；旧 token 被重复使用时，撤销整个 token 链以检测重放攻击。
5. Refresh Token 放 `HttpOnly + Secure + SameSite` Cookie；Access Token 可放前端内存。
6. 登录接口限流、异常登录记录、登出时撤销 refresh token。

### 无感刷新（Silent Refresh）

无感刷新需要前后端配合：

```text
请求携带 access token
  → access token 过期，接口返回 401
  → 前端 HTTP 拦截器捕获 401
  → 前端拿 refresh token 请求 /auth/refresh
  → 后端校验 refresh token，返回新 access token
  → 前端用新 token 重发原来失败的请求
  → 用户无感知
```

实际前端要处理并发：多个请求同时返回 401 时，只允许一个刷新操作执行，其他请求排队等待刷新结果，避免同时刷新导致 token 轮换冲突。

## 10. 目前已掌握与下一步建议

已完成：

- Module、Controller、Service、DTO、Entity
- 装饰器与 DI（普通 token、跨模块、Repository）
- Guard、Pipe、Interceptor、Exception Filter
- 自定义参数装饰器
- TypeORM + SQLite、CRUD、异常转换
- JWT + bcrypt 认证
- 分页、关键字搜索、排序

推荐继续学习：

1. **表关系**：`@OneToMany`、`@ManyToOne`、`@ManyToMany`，例如用户与文章。
2. **授权（RBAC）**：角色、`@Roles()`、`RolesGuard`，区分“你是谁”和“你能做什么”。
3. **环境配置**：`@nestjs/config`、`.env`、不同环境配置。
4. **测试**：Service 单元测试、接口 e2e 测试。
5. **数据库迁移**：生产环境使用 migration，而不是 `synchronize: true`。
6. **Swagger**：自动生成和调试 API 文档。
7. **工程能力**：日志、限流、缓存、上传、队列、健康检查。

## 11. 常用命令

```powershell
# 安装依赖
npm install

# 编译
npm run build

# 本地开发（监听修改）
npm run start:dev

# 正常启动
npm run start
```

启动后访问基础地址：`http://localhost:3000/api`。
