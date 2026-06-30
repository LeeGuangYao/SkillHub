# Skill Hub Local Skill Data

当前 Skill Hub 只展示本机真实 skill：

- 项目审查：`project-review`

真实 skill 源码位置：

```text
skills/project-review
```

本机 Codex 安装位置：

```text
~/.codex/skills/project-review
```

后端接口仍然负责向前端返回列表和详情，前端不能硬编码展示内容。

当前返回数据带有：

```json
{
  "source": "manual"
}
```

## 开发接口

开发接口保留用于本地调试：

```bash
curl -X POST http://127.0.0.1:3001/api/dev/seed
curl -X DELETE http://127.0.0.1:3001/api/dev/seed
```

说明：

- `POST /api/dev/seed` 恢复当前本地 skill 展示数据。
- `DELETE /api/dev/seed` 清空当前本地 skill 展示数据，用于验证空状态。
- 开发接口在 `NODE_ENV=production` 下不可用。
