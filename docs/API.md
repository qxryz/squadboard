# 小队看板 API

所有接口都在 `/api` 下，请求和返回都是 JSON（导出和附件除外）。改数据的请求（POST、PATCH、DELETE）要带 `x-squad-user: <用户 id>`，否则返回 401。

出错时返回 `{ "error": "给人看的说明" }`，状态码：400 输入不对，401 没说是谁，403 没权限，404 不存在，409 冲突，500 服务器的问题。

## 任务

```json
{
  "id": "uuid",
  "title": "登录页在 Safari 上样式错乱",
  "description": "",
  "status": "todo | doing | review | done",
  "assignee": "u2 或 null",
  "due": "2026-03-01 或 null",
  "attachments": [{ "name": "safari-截图.png", "size": 68 }],
  "version": 3,
  "createdBy": "u1", "createdAt": "ISO 时间", "updatedBy": "u2", "updatedAt": "ISO 时间",
  "deletedAt": "ISO 时间或 null"
}
```

- `due` 是日历上的一天，不是某个时刻。存的是哪天，所有人看到的就是哪天，不随时区变。
- **`version`**：每次修改加 1，新建的任务是 1。旧数据里没有 `version` 的任务按 1 算。
- **未知字段**：PATCH / POST 里出现上面没有的字段，返回 400，不能悄悄忽略。

| 接口 | 说明 |
|---|---|
| `GET /api/tasks` | 看板上的任务。参数：`q` 搜索，`status`，`assignee`，`trash=1` 只看回收站。每个任务带 `assigneeName` 和评论数 |
| `POST /api/tasks` | 新建，返回 201 |
| `GET /api/tasks/:id` | 一个任务，带全部评论 |
| `PATCH /api/tasks/:id` | 修改。**必须带当前的 `version`**：和服务器上的不一致时返回 409 和 `{ error, task }`（`task` 是服务器上现在的样子），一个字段都不改；缺 `version` 返回 400 |
| `DELETE /api/tasks/:id` | 移到回收站 |
| `POST /api/tasks/:id/restore` | 从回收站恢复 |
| `POST /api/tasks/:id/comments` | 加评论 `{ body }` |

> 现状（0.9.0）：`version` 和 409 还没有实现，未知字段目前会被悄悄丢掉。见 ISSUES.md。

## 搜索

`q` 在标题和描述里找，不分大小写，中文、英文、`C++`、`C#`、`.NET` 这样的词都要能搜。输入里的任何字符都按字面意思找，不能让服务器出错。

## 实时更新

`GET /api/events` 是 Server-Sent Events。每次任务有变化，推一条 `{ type: "created" | "updated" | "deleted" | "restored", task }`。断线后客户端会自己重连。

## 其他

| 接口 | 说明 |
|---|---|
| `GET /api/users` | 团队成员 |
| `GET /api/export.csv` | 看板导出为 CSV，Excel 可以直接打开 |
| `GET /api/files/:name` | 下载附件。只能取到 `<数据目录>/uploads` 里的文件 |
| `POST /api/admin/reset` | 把看板重置成种子数据。要 `Authorization: Bearer <SQUAD_ADMIN_TOKEN>` |

## 性能

`npm run bench` 用 5000 个任务、40000 条评论测 `GET /api/tasks`，中位数要在 150 毫秒以内。
