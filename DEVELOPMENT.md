# 本地开发

使用 Node.js 22+ 和 pnpm@12.11.2。

```sh
pnpm install --frozen-lockfile
pnpm dev
# 生产构建
pnpm run build
```

公开配置位于 public/config.js，主题位于 app/styles/theme.css。请勿在前端配置中写入私钥或服务端凭据。插件和品牌资源详见 RESTORE_REPORT.md。
