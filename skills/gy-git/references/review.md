# codereview 模式

只有用户在 `commit`、`push` 或 `push merge <target>` 后显式追加 `codereview` 才加载本参考。普通模式不做语义审查，也不先 preview。

## 证据与执行契约

1. 使用 `preview --review` 获取完整审查证据。
2. 按下表审查同一 mode、target、path 和 remote 对应的状态。
3. 只有没有阻塞问题且必要验证通过时，才使用 `execute --review --expected-snapshot <snapshot>`。
4. execute 的 mode、target、path、remote 和 `--review` 必须与 preview 一致。
5. 写入执行阶段复用主入口的按需权限与 30 秒工具等待策略；只读 preview 不无故申请写入权限。长任务等待同一 session/cell，不能重启执行或省略审查。

| 操作 | 必须审查的范围 |
| --- | --- |
| commit | 将被提交的 staged、unstaged、相关 untracked 的最终内容 |
| push | 提交范围，以及即将推送的全部本地提交 |
| push merge target | 从共同祖先起最终进入目标的完整源分支差异、未提交内容，以及目标变化的交叉影响 |

push-merge 必须检查 `review_evidence.merge_evidence_available`、`effective_target_oid`、`merge_base_oid`、`merge_diff`、`target_diff` / `target_commits_diff` 和 `target_unpublished_commits_diff`。证据不完整时按 `merge_evidence_reason` 阻塞，不把落后的本地 target 当作实时远端。

在最终 preview 前，可以只 fetch 用户指定的 remote/target 以建立审查基准。preview 后若 source、target、范围、相关内容或目标远端版本变化，旧 snapshot 和审查结论一起失效；重新 preview 并补审后才能 execute。不能改用普通 `run` 绕过补审。

## 审查方法

读取适用 `AGENTS.md` 和直接项目规则，复用 [共用审查标准](../../gy-project-review/references/criteria.md)。该文件随同一套 GY 技能维护；缺失时报告所需参考不可用，不声称已完成该审查。只读取判断标准，不调用另一个 skill 重新取证或重复审查；本文件的操作范围与 snapshot 契约始终有效。

可以使用已验证 SHA 的只读 `git show`、`git log`、`git diff`、`git merge-base` 及文件读取补足证据；不得绕过脚本的敏感内容拦截。

只有具体可执行的阻塞问题、证据缺失或必要验证失败才阻止执行；依据共用标准按风险验证，不重复扩大范围。

发现阻塞问题时报告严重度、真实文件行号、触发条件、影响和建议，不自行修复或执行。审查通过后直接使用对应 snapshot 执行，并依据实际 JSON 报告结果，不重复扩大验证。
