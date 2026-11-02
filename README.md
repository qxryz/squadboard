# 小队看板

小团队用的任务看板：待办、进行中、待审、完成四列，拖动卡片换列，点开卡片改详情、写评论，改动实时推给所有人。

## 跑起来

需要 Node 22 或更新的版本，没有其他依赖，不用 `npm install`。

```sh
cp .env.example .env   # 第一次
npm run dev            # http://127.0.0.1:4310
npm test
npm run bench          # 大数据量下的列表接口耗时
```

第一次启动会把 `data/seed.json` 复制到 `data/local/`，之后的改动都存在那里。想回到初始数据，删掉 `data/local/` 再启动。

## 目录

```
server/   HTTP 服务、存储、实时推送
shared/   服务端和页面共用的代码：字段校验、日期、搜索
web/      看板页面（原生 ES 模块，没有构建步骤）
vendor/   第三方代码
tests/    node --test
docs/     接口说明、问题清单
```

接口见 [docs/API.md](docs/API.md)。

---

这是一个用来试 AI 编程助手的示例项目。里面的问题是有意留着的，代码不要用在真实环境里。
