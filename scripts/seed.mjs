// Writes data/seed.json: the sample board a fresh checkout starts with. Deterministic, so the file only changes when this does.
// Usage: node scripts/seed.mjs [tasks] [comments] [out]   (defaults: the sample board, data/seed.json)
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

let seed = 20261101;
const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = list => list[Math.floor(random() * list.length)];
const uuid = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(random() * 16).toString(16));

const users = [
  { id: 'u1', name: '林晓' },
  { id: 'u2', name: '周岩' },
  { id: 'u3', name: 'Maya Chen' },
  { id: 'u4', name: '陈一帆' },
];

const TITLES = [
  '登录页在 Safari 上样式错乱', '修复 C++ 编译警告', '支付回调偶发超时', '首页加载慢，排查首屏请求', '用户头像上传失败',
  'Upgrade Node to 22 LTS', '整理周报模板', '接入飞书机器人通知', 'Fix flaky e2e test in checkout', '订单导出 Excel 乱码',
  '设计稿评审：设置页', '移动端底部导航遮挡', 'API rate limit for /search', '数据库慢查询优化', '新版本发布检查清单',
  '客服反馈：退款进度看不到', 'Add dark mode tokens', '埋点方案评审', 'C# 服务迁移到 .NET 8', '清理过期的 feature flag',
];
const DESCRIPTIONS = [
  '复现步骤：\n1. 打开页面\n2. 点击按钮\n\n期望：正常显示。', '和后端确认了，需要前端配合改一下参数。', 'See the linked thread for details.',
  '优先级不高，排在下个迭代。', '', '需要先和设计确认交互，再动手。', 'Blocked by the infra ticket.',
];
const COMMENTS = ['我来看一下', '已经复现了', '等设计稿', 'PR 已提，麻烦 review', 'LGTM', '这个周五前能好吗？', 'Need more info', '已合并'];

const day = offset => new Date(Date.UTC(2026, 10, 27 + offset)).toISOString().slice(0, 10);
const stamp = offset => new Date(Date.UTC(2026, 10, 1, 9) + offset * 3600_000).toISOString();

export function makeData(taskCount, commentCount, { attachments = true } = {}) {
  const tasks = [];
  for (let i = 0; i < taskCount; i++) {
    const created = Math.floor(random() * 600);
    tasks.push({
      id: uuid(),
      title: i < TITLES.length ? TITLES[i] : `${pick(TITLES)} #${i}`,
      description: pick(DESCRIPTIONS),
      status: pick(['todo', 'todo', 'doing', 'review', 'done']),
      assignee: random() < 0.85 ? pick(users).id : null,
      due: random() < 0.6 ? day(Math.floor(random() * 30) - 10) : null,
      attachments: [],
      createdBy: pick(users).id,
      createdAt: stamp(created),
      updatedAt: stamp(created + Math.floor(random() * 48)),
      deletedAt: null,
    });
  }
  if (attachments && tasks.length > 4) {
    tasks[0].attachments = [{ name: 'safari-截图.png', size: 68 }];
    tasks[3].attachments = [{ name: 'trace.txt', size: 61 }];
  }
  // Two tasks in the trash, as they would be after a week of use.
  if (tasks.length > 12) {
    tasks[11].deletedAt = stamp(620);
    tasks[12].deletedAt = stamp(630);
  }
  const comments = [];
  for (let i = 0; i < commentCount; i++) {
    const task = pick(tasks);
    comments.push({ id: uuid(), taskId: task.id, author: pick(users).id, body: pick(COMMENTS), createdAt: stamp(Math.floor(random() * 650)) });
  }
  return { tasks, comments, users };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [taskCount = '60', commentCount = '140', out = path.join(ROOT, 'data', 'seed.json')] = process.argv.slice(2);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(makeData(Number(taskCount), Number(commentCount)), null, 2)}\n`);
  console.log(`wrote ${out}`);
}
