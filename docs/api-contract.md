# Skill Hub MVP API Contract

第一版只提供 5 个 REST 接口，统一使用 `/api` 前缀。

## GET /api/categories

返回技能分类列表，按 `sortOrder` 升序排列。

```json
{
  "items": [
    {
      "id": "cat_review",
      "name": "审查",
      "slug": "review",
      "sortOrder": 10
    }
  ]
}
```

## GET /api/skills

返回技能列表。支持查询参数：

```text
keyword=审查
category=review
```

响应中的技能项只包含列表和预览入口所需字段，不包含长正文。

## GET /api/skills/:id

返回技能详情。`:id` 可以是技能 `id` 或 `slug`。

详情包含：

- 基础信息。
- 适用场景。
- 工作流程。
- 输出结构。
- 注意事项。
- 后端 sections。

找不到技能时返回 404。

## POST /api/dev/seed

仅开发环境可用，用于恢复开发 seed 数据。

```json
{
  "ok": true,
  "result": {
    "categories": 3,
    "skills": 4
  }
}
```

## DELETE /api/dev/seed

仅开发环境可用，用于清空开发 seed 数据。清空后 `/skills` 应展示空状态。

```json
{
  "ok": true,
  "result": {
    "categories": 3,
    "skills": 4
  }
}
```
