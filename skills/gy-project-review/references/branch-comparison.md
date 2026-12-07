# 分支比较取证

默认只读，不 fetch、切分支或修改 Git 状态；用户明确授权的额外操作按其范围执行。当前分支默认包含 HEAD、staged、unstaged 和相关 untracked，用户限定已提交或其他范围时遵从限定。

## 固定可复核基准

记录当前分支及 `git status --short --branch`。基准按用户指定、项目明确约定、本地 `refs/heads/release`、`refs/remotes/origin/release` 的顺序选择；验证 ref 指向 commit，记录完整 ref、base SHA、HEAD SHA 和 merge-base SHA。

```text
git rev-parse --verify <base-ref>^{commit}
git rev-parse --verify HEAD^{commit}
git merge-base <base-sha> <head-sha>
```

占位符替换为已验证引用，参数正确转义。本地 release 和 origin/release 都存在时比较 SHA 并解释选用依据；任何本地 ref 都不自动代表最新远端。说明是否 fetch，未 fetch 时结论仅针对本地快照。

没有可用基准时先完成本地改动清点，再询问基准。初始仓库、浅克隆或无共同祖先时说明缺失证据，不伪造 merge-base 或悄悄换分支。

## 分开检查两侧变化

- 分支贡献：`git log --oneline <merge-base>..<head-sha>` 与该范围的 diff、stat、name-status。
- 本地增量：`git diff --cached`、`git diff` 与相关 untracked 内容。生成物不冒充已审查源码。
- 最终工作区：按需查看 `git diff <merge-base> -- <相关路径>` 及实际文件，区分已提交与尚未提交部分。
- 目标侧变化：base SHA 不等于 merge-base 时，检查 `<merge-base>..<base-sha>` 中交叉影响的接口、状态、路由、数据契约和调用方。分支贡献 diff 本身不能证明合入当前 base 后兼容。

HEAD、base 或关键工作区内容变化后，更新受影响证据和结论。用户限定模块时，目标侧也只追踪交叉影响路径。未执行真实合并时，不能声称真实合并验证通过。

## 解释业务

按能力组织新增、变更、删除/弱化、仅测试/文档/重构。说明有意义变化的用途、入口、数据/状态、与旧行为关系及证据，不逐文件翻译 diff；目的仅能推断时明确标注。再检查具体旧流程和已有防护，按共用标准报告回归。
