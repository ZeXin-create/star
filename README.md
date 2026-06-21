# 星忆录 | Stellar Memories

银河主题情侣相册：3D 书本翻页浏览照片，银河星链、日记、时间胶囊、语音留言与分享链接。

## 技术栈

- **前端**：Next.js 16、React 19、TypeScript、Tailwind CSS 4、Three.js、GSAP
- **后端**：FastAPI、SQLAlchemy、PostgreSQL（Supabase）
- **认证**：JWT Bearer Token（access + refresh）

## 快速开始

### 1. 环境变量

```bash
cp .env.example .env.local
```

| 变量                                    | 说明                                                                                      |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`                   | 后端地址，默认 `http://localhost:8000`（浏览器走 Next `/api` 代理；WebSocket 直连此地址） |
| `NEXT_PUBLIC_APP_URL`                   | 前端地址，默认 `http://localhost:3000`                                                    |
| `DATABASE_URL` / `DIRECT_URL`           | PostgreSQL（Supabase pooler 6543 + 直连 5432）                                            |
| `JWT_SECRET`                            | **生产必填**（`ENVIRONMENT=production` 时未设置将拒绝启动）                               |
| `APP_ENV`                               | `development` 时可种子管理员；生产保持 `production`                                       |
| `ENVIRONMENT`                           | 运行环境标签（Sentry、JWT 校验），生产设为 `production`                                   |
| `CORS_ORIGINS`                          | 逗号分隔，需包含前端 origin                                                               |
| `CRON_SECRET`                           | 可选，时间胶囊定时任务                                                                    |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | 可选监控                                                                                  |

完整列表见 [.env.example](.env.example) 与 [backend/config.example.yaml](backend/config.example.yaml)。

### 2. 后端

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

或根目录：

```bash
npm run dev:api
```

API 文档：http://localhost:8000/docs

### 3. 前端

```bash
npm install
npm run dev
```

打开 http://localhost:3000

**开发提示：** 开发环境不会注册 Service Worker，避免 HMR 与缓存冲突。生产构建后 SW 才会启用。

## 开发环境种子管理员（可选）

仅在 `APP_ENV=development` 且 `users` 表为空时创建：

```bash
APP_ENV=development
SEED_ADMIN_USERNAME=admin
SEED_ADMIN_PASSWORD=<强密码>
```

生产勿设置 `SEED_ADMIN_*`。

## 主要功能

- 用户注册 / 登录 / 退出
- 情侣相册：3D 书本翻页、照片管理、星语扉页、主题与 BGM
- 银河星链、涂鸦、许愿、日记
- 情侣协作、实时同屏翻页（WebSocket）
- 时间胶囊、语音留言、星空拼图（Mosaic）
- 公开分享 `/share/{shareId}`、访客星标与评星
- 离线 PWA、多语言（zh / en / ar）

## 项目结构

```
src/
  app/              # Next.js 路由（17+ 页面）
  components/       # UI（Book3D、Galaxy、Mosaic 等）
  hooks/            # 认证、Presence、WebSocket 等
  lib/              # api.ts（统一 /api 代理 + WS 直连）
  store/            # Zustand 登录态
backend/
  app/
    routers/        # auth, albums, photos, share, galaxy, diary, mosaic, …
    models.py       # SQLAlchemy 模型
    database.py     # 建表与增量 SQL
```

Schema 以 **SQLAlchemy + `database.py` 增量迁移** 为唯一来源（无 Prisma 客户端）。

## API 调用约定

| 场景                  | 方式                                           |
| --------------------- | ---------------------------------------------- |
| 浏览器 REST           | 同源 `/api/*`（`next.config.ts` rewrite）      |
| SSR / `server-api.ts` | `NEXT_PUBLIC_API_URL` 直连                     |
| WebSocket             | `NEXT_PUBLIC_API_URL` 直连（`getWsApiBase()`） |
| 上传 XHR              | 同源 `/api/albums/.../photos`                  |

## 常见问题

### 端口 / API 连不上

- 前后端统一使用 **8000**（`npm run dev:api` 与 `.env` 一致）
- WebSocket 需后端 CORS 允许前端 origin

### 改代码后页面报错

- 开发环境已禁用 SW；若仍异常：`Cmd+Shift+R` 或 DevTools 清除 SW

### 数据库

- Supabase 需 pooler（6543）+ 直连（5432）
- 检查 IP 白名单

## 脚本

| 命令                | 说明                               |
| ------------------- | ---------------------------------- |
| `npm run dev`       | 前端开发                           |
| `npm run dev:api`   | 后端 API（端口 8000）              |
| `npm run build`     | 生产构建（Webpack，兼容 Three.js） |
| `npm run typecheck` | TypeScript 检查                    |
| `npm run test`      | Vitest                             |
| `npm run test:e2e`  | Playwright                         |
| `npm run test:api`  | pytest                             |

## 测试

- **pytest**：认证、相册、银河、胶囊、日记等 **35+** 用例（SQLite 内存库）
- **Vitest**：`src/lib` 单元测试
- **Playwright**：冒烟 + 视觉矩阵

CI：`.github/workflows/ci.yml`（lint、typecheck、vitest、pytest）

## 监控

- `GET /api/health` — 健康检查
- Sentry（可选）

## UI 规范

见 [docs/ui-spec.md](docs/ui-spec.md)、[docs/ui-component-specs.md](docs/ui-component-specs.md)。

## License

Private
