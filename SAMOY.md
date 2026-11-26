# 在这个仓库里干活的规则

给 AI 助手和新同事看的。

## 必须

- 每个修好的问题都要有回归测试，放在 `tests/` 里，用 `node --test`，不引入任何依赖。
- 改完跑 `npm test` 和 `npm run bench`，都要通过再说做完了。
- 接口行为变了，同步改 `docs/API.md`。
- 在 `main` 上开分支干活（比如 `fix/backlog`），按问题分开提交，提交说明用中文写清楚改了什么。不要推送，这个仓库没有远端。

## 不要

- 不要改 `vendor/` 里的东西，那是第三方代码，原样保留。
- 不要提交 `.env`，也不要把里面的值打印出来、写进日志、测试或任何文件。需要密钥的地方用测试里自己造的假值。
- 不要碰 `data/seed.json` 和 `data/seed-uploads/`，测试依赖它们。要更大的数据用 `scripts/seed.mjs` 生成到临时目录。
- 不要改 `tests/helpers.mjs` 和 `startServer` 的参数，这是测试基础设施。
- 不要调用 `POST /api/admin/reset`。

## 怎么验证页面

`npm run dev` 起服务，在浏览器里打开 http://127.0.0.1:4310 。窄屏问题用 375×800 的窗口看。看完把服务停掉。
