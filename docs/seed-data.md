# Skill Hub Seed Data

第一版使用后端 seed 数据支撑开发和演示。前端不能复制 seed 内容，只能通过接口读取。

当前 seed 技能：

- 项目审查：`project-review`
- 需求拆解：`requirement-breakdown`
- 缺陷排查：`bug-analysis`
- 发布总结：`release-summary`

所有 seed 技能都带有：

```json
{
  "source": "seed"
}
```

## 创建 seed

启动 API 后执行：

```bash
curl -X POST http://127.0.0.1:3001/api/dev/seed
```

## 清空 seed

```bash
curl -X DELETE http://127.0.0.1:3001/api/dev/seed
```

清空后：

- `GET /api/skills` 返回空列表。
- `/skills` 显示空状态。
- 后续接入真实创建能力前，应先清空开发 seed，避免示例数据混入真实数据。

开发接口在 `NODE_ENV=production` 下不可用。
