# AGENTS.md

这是 糖糖毬 的个人博客网站，基于Nuxt4构建

## UX设计规范

严格遵循`UX设计规范.md`要求

## 部分数据内容来源

### CMS数据源

CMS API参考`Public_API.md`！

### ts类型数据

存于data文件夹

## 编码注意

- 如果当前开发环境为Windows，则禁止使用pnpm build测试

## 公共组件库

- 通用 UI 组件来自 `anri-ui` 组件库（通过 `anri-ui/nuxt` 模块注册），本仓库不再新增 `Anri*` 组件；
- 组件内置文案由 `app.vue` 的 `provideAnriLabels` 注入语言包，新增文案先写进 `i18n/locales`；
- 非通用的本站组件不带 `Anri` 前缀（如 `CharCard`、`PageTransition`）。
