# Skill Hub Local Skill Data

当前 Skill Hub 展示本机真实 skill 的只读说明：

- `GY Project Review`：`gy-project-review`
- `GY Code Design`：`gy-code-design`
- `GY 最小改动方案 · gy-minimal-change-plan`：`gy-minimal-change-plan`
- `GY Prompt Design`：`gy-prompt-design`
- `GY Test Cases`（`gy-test-cases`）
- `GY Git`：`gy-git`
- `GY Push`：`gy-push`
- `GY Weekly Report`（`gy-weekly-report`）

真实 skill 源码位置：

```text
skills/gy-project-review
skills/gy-code-design
skills/gy-minimal-change-plan
skills/gy-prompt-design
skills/gy-test-cases
skills/gy-git
skills/gy-push
skills/gy-weekly-report
```

本机 Codex 发现入口（均为指向上方仓库源目录的符号链接）：

```text
~/.agents/skills/gy-project-review
~/.agents/skills/gy-code-design
~/.agents/skills/gy-minimal-change-plan
~/.agents/skills/gy-prompt-design
~/.agents/skills/gy-test-cases
~/.agents/skills/gy-git
~/.agents/skills/gy-push
~/.agents/skills/gy-weekly-report
```

Codex CLI 或 IDE 在技能内部名前加 `$` 显式调用。Codex 桌面端输入 `@gy` 后选择对应的 `GY ...` skill。

`GY Git` 只注册一个候选项。选择或调用后手动追加 `commit`、`push`、`push merge <分支>`，并可在任一提交型模式末尾追加 `codereview`。其中 `push` 已包含提交当前改动。

页面优先展示可直接输入 Codex 的公开命令：

```text
$gy-git commit
$gy-git push
$gy-git push merge develop
$gy-git push merge develop codereview
```

`GY Git` 2.1.2 的普通模式在参数解析后只调用一次确定性执行器。以下是 Codex 内部 helper 模板，`--repo <repo>` 必须指向目标仓库：

```text
python3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode commit
python3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode push
python3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode push-merge --target develop
```

普通模式不调用 `preview`，不执行语义审查或项目测试；未指定 message 时，执行器根据改动路径和数量生成朴素说明。只有显式 `codereview` 才使用 `preview --review`，并在审查通过后使用 `execute --review --expected-snapshot`。review execute 存在待提交改动时必须传 `--message <提交说明>`，无待提交改动时省略该参数。

`push merge` 固定先推送源分支，再 fetch 最新目标、切换目标并以 ff-only 更新，随后合并、推送目标并切回源分支。安全扫描只读取新增对象和变化文件，逐个检查待推送提交路径；冲突、敏感新增内容或不明确远端会停止。执行结果包含各阶段 timings。

当前八项均保持 `allow_implicit_invocation: false`，不因关键词自动触发，不绑定固定模型或自动切换模型。升级模型先验证代表场景。
版本、职责承接、维护与备份回退见 [本次整合指南](08-gy-skills-consolidation.md)。
后端每个 skill 的 sections 均提供“本地触发方式”和“本次更新”；需要展示 helper 命令时可提供“调用指令”。前端预览和详情优先展示这些通用分区，命令以只读代码块呈现。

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

## GY Git 2.1.2 调用与耗时说明

后端 GY Git 的版本与真实 skill 保持 2.1.2。保留 sections 条目“执行与耗时”，通过通用 highlights 同时出现在只读预览和详情一次，内容仍由 API 提供。

普通 Git 首次按已知权限选择默认或平台审批执行，工具等待窗口为 30 秒；长任务等待同一次执行。脚本耗时不含模型处理和审批，不能代替任务总时间。页面不承诺固定 15 秒完成，也不提供执行、授权或模型切换按钮。工具内部参数留在 skill 主入口/执行参考，不混入可复制的公开 shell 用法。

## 技能职责与刷新方式

- `GY Project Review` 2.0.0：本地/分支审查，承接 release 分支取证和目标侧关联影响。
- `GY Code Design` 5.0.0：承接需求澄清与验收。所有改动先给具体方案，等用户明确确认后实施，局部小改也适用。
- `GY 最小改动方案 · gy-minimal-change-plan` 3.0.0：显式调用，先展示改动文件和关键代码，等待用户后续回复“同意”“执行”或“按这个方案实现”后再实施；首次要求“直接改”仍保持只读，超出已确认范围先补充方案再等待确认。
- `GY Git` 2.1.2：仅整理说明和共用审查标准，执行器、公开参数和安全边界保持不变。
- `GY Test Cases` 1.0.0 归入需求分类，在当前对话展示手工测试用例。详情见 `/skills/gy-test-cases`。
- `GY Weekly Report` 1.0.0 归入规范分类，支持初稿、手改稿定稿和富文本复制。详情见 `/skills/gy-weekly-report`。
- `GY Push` 1.0.0 归入规范分类。输入 `$gy-push` 即推送当前分支已有的提交，打开飞书和 Jenkins 选择页。详情见 `/skills/gy-push`。
- `GY Prompt Design` 1.0.0：归入需求分类，生成、优化、评审提示词，或按要求提供模板和多个版本。详情路由为 `/skills/gy-prompt-design`，支持按名称、slug 和“提示词”搜索；说明与调用示例均来自 API。

三个退役项不再返回列表或详情，不保留调用别名；历史规格保留退役提示。前端列表、预览和详情继续直接使用后端字段。

`apps/api/src/seed/seed-store.service.ts` 当前是内存 Map，构造时加载 `seed-data.ts`。更新数据后重启后端即可，不需要调用清空接口，不新增数据库迁移。仍保留 `review`（审查）、`requirement`（需求）、`standard`（规范）三个分类；技能数量变化不要求改分类 slug。
