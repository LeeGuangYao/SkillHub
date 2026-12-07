import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";

import { SeedStoreService } from "../src/seed/seed-store.service";
import { SkillsService } from "../src/skills/skills.service";

describe("SkillsService", () => {
  let store: SeedStoreService;
  let service: SkillsService;

  beforeEach(() => {
    store = new SeedStoreService();
    service = new SkillsService(store);
  });

  it("returns the local skills from the backend store", () => {
    const result = service.findAll({});

    expect(result.items).toHaveLength(8);
    expect(result.items.map((skill) => skill.name)).toEqual([
      "GY Project Review",
      "GY Code Design",
      "GY 最小改动方案 · gy-minimal-change-plan",
      "GY Prompt Design",
      "GY Test Cases",
      "GY Git",
      "GY Push",
      "GY Weekly Report"
    ]);
    expect(result.items.every((skill) => skill.source === "manual")).toBe(true);
  });

  it("uses the gy namespace for every personal skill", () => {
    const result = service.findAll({ keyword: "gy" });

    expect(result.items.map((skill) => skill.slug)).toEqual([
      "gy-project-review",
      "gy-code-design",
      "gy-minimal-change-plan",
      "gy-prompt-design",
      "gy-test-cases",
      "gy-git",
      "gy-push",
      "gy-weekly-report"
    ]);
  });

  it("keeps website versions aligned with the maintained skill sources", () => {
    for (const item of service.findAll({}).items) {
      const source = readFileSync(
        new URL(`../../../skills/${item.slug}/SKILL.md`, import.meta.url),
        "utf8"
      );
      const version = source.match(/^  version: "([^"]+)"$/m)?.[1];

      expect(version, `${item.slug} source version`).toBe(item.version);
      expect(source).toContain(`name: ${item.slug}`);
      const metadata = readFileSync(
        new URL(`../../../skills/${item.slug}/agents/openai.yaml`, import.meta.url),
        "utf8"
      );
      expect(metadata.match(/^  display_name: "([^"]+)"$/m)?.[1]).toBe(item.name);
    }
  });

  it("serves invocation and semantic change notes for every updated skill", () => {
    for (const item of service.findAll({}).items) {
      const detail = service.findOne(item.slug);
      const invocation = detail.sections.find(
        (section) => section.title === "本地触发方式"
      );
      const update = detail.sections.find(
        (section) => section.title === "本次更新"
      );

      expect(invocation?.content).toContain(`$${item.slug}`);
      expect(update?.content.trim(), `${item.slug} update notes`).toBeTruthy();
    }
  });

  it("filters skills by keyword and category slug", () => {
    const result = service.findAll({ keyword: "未提交", category: "review" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.slug).toBe("gy-project-review");
  });

  it("returns a detail document with workflow steps and sections", () => {
    const detail = service.findOne("gy-project-review");

    expect(detail.name).toBe("GY Project Review");
    expect(detail.summary).toContain("未提交代码");
    expect(detail.usageScenarios.length).toBeGreaterThan(0);
    expect(detail.workflowSteps.length).toBeGreaterThan(0);
    expect(detail.workflowSteps.map((step) => step.title)).toContain(
      "审查未提交代码"
    );
    expect(detail.sections.length).toBeGreaterThan(0);
    expect(
      detail.sections.some((section) =>
        section.content.includes("$gy-project-review")
      )
    ).toBe(true);
    expect(
      detail.sections.some((section) => section.content.includes("输入 @gy"))
    ).toBe(true);
  });

  it("serves local and branch review modes through the retained project review skill", () => {
    const detail = service.findOne("gy-project-review");
    const branch = detail.sections.find((section) => section.title === "分支对比模式");

    expect(detail.summary).toContain("本地改动或分支对比");
    expect(branch?.content).toContain("base、HEAD、merge-base SHA");
    expect(branch?.content).toContain("分支贡献");
    expect(branch?.content).toContain("目标后续交叉影响");
    expect(detail.notes).toContain("指定分支或基准时使用分支对比模式；默认不 fetch、不切换分支");
  });

  it.each([
    ["gy-release-branch-review", "skill_gy_release_branch_review"],
    ["gy-requirement", "skill_gy_requirement"],
    ["gy-codecomment", "skill_gy_codecomment"]
  ])("returns 404 for retired slug %s and its id", (slug, id) => {
    for (const identifier of [slug, id]) {
      expect(() => service.findOne(identifier)).toThrowError(
        expect.objectContaining({ status: 404, message: "技能不存在" })
      );
    }
  });

  it("filters the remaining requirement skills by category", () => {
    const result = service.findAll({ category: "requirement" });

    expect(result.items.map((skill) => skill.slug)).toEqual([
      "gy-code-design",
      "gy-minimal-change-plan",
      "gy-prompt-design",
      "gy-test-cases"
    ]);
  });

  it.each(["Prompt", "提示词", "gy-prompt-design", "  PROMPT  "])(
    "finds prompt design by keyword %s within its category",
    (keyword) => {
      const result = service.findAll({ keyword, category: "requirement" });

      expect(result.items.map((skill) => skill.slug)).toEqual(["gy-prompt-design"]);
      expect(service.findAll({ keyword, category: "review" }).items).toEqual([]);
    }
  );

  it("serves prompt design by both slug and id with complete read-only details", () => {
    const detail = service.findOne("gy-prompt-design");

    expect(service.findOne("skill_gy_prompt_design")).toEqual(detail);
    expect(detail).toMatchObject({
      name: "GY Prompt Design",
      category: { slug: "requirement" },
      version: "1.0.0",
      source: "manual"
    });
    expect(detail.usageScenarios.length).toBeGreaterThan(0);
    expect(detail.outputSummary.length).toBeGreaterThan(0);
    expect(detail.notes.length).toBeGreaterThan(0);
    expect(detail.workflowSteps.length).toBeGreaterThan(0);
    expect(detail.sections.find((section) => section.title === "调用指令")?.content)
      .toContain("$gy-prompt-design");
    expect(() => service.findOne("codex-prompt-engineer")).toThrow("技能不存在");
    expect(() => service.findOne("prompt-design")).toThrow("技能不存在");
  });

  it("returns code design with conditional artifacts and authorization-aware execution", () => {
    const detail = service.findOne("gy-code-design");

    expect(detail.name).toBe("GY Code Design");
    expect(detail.category.slug).toBe("requirement");
    expect(detail.version).toBe("5.0.0");
    expect(detail.summary).toContain("所有改动都先给方案，等用户明确确认后再实施");
    expect(detail.workflowSteps.map((step) => step.title)).toContain(
      "决定设计产物"
    );
    expect(detail.workflowSteps.map((step) => step.title)).toContain(
      "按授权实施或交接"
    );
    expect(
      detail.sections.some((section) =>
        section.content.includes("$gy-code-design")
      )
    ).toBe(true);
    expect(detail.notes).toContain(
      "仅在用户请求新会话交接时生成自包含提示词，不自动创建新聊天"
    );
  });

  it("finds the renamed minimal change plan and serves its invocation", () => {
    const result = service.findAll({ keyword: "minimal-change-plan", category: "requirement" });
    const detail = service.findOne("gy-minimal-change-plan");
    const invocation = detail.sections.find(
      (section) => section.title === "本地触发方式"
    );

    expect(result.items.map((skill) => skill.slug)).toEqual(["gy-minimal-change-plan"]);
    expect(detail.name).toBe("GY 最小改动方案 · gy-minimal-change-plan");
    expect(detail.category.slug).toBe("requirement");
    expect(detail.version).toBe("3.0.0");
    expect(invocation?.content).toContain("$gy-minimal-change-plan");
    expect(invocation?.content).toContain("@gy");
  });

  it("finds both Git workflows by keyword and standard category", () => {
    const result = service.findAll({ keyword: "提交", category: "standard" });

    expect(result.items.map((item) => item.slug)).toEqual(["gy-git", "gy-push"]);
    expect(service.findAll({ keyword: "飞书", category: "standard" }).items.map((item) => item.slug))
      .toEqual(["gy-push"]);
  });

  it("returns the git skill with commit, push, merge and review guidance", () => {
    const detail = service.findOne("gy-git");
    const commands = detail.sections.find(
      (section) => section.title === "调用指令"
    );

    expect(detail.name).toBe("GY Git");
    expect(detail.category.slug).toBe("standard");
    expect(detail.version).toBe("2.1.2");
    expect(detail.summary).toContain("普通模式单次执行");
    expect(detail.usageScenarios).toEqual(
      expect.arrayContaining([
        "$gy-git commit codereview：检查通过后只提交当前改动",
        "$gy-git push codereview：检查通过后提交并推送当前分支",
        "$gy-git push merge develop codereview：检查通过后推送当前分支，再合并并推送 develop，最后切回原分支"
      ])
    );
    expect(detail.workflowSteps.map((step) => step.title)).toContain(
      "可选代码审查"
    );
    expect(detail.workflowSteps.map((step) => step.title)).toContain(
      "更新目标后合并"
    );
    expect(
      detail.sections.some((section) => section.content.includes("$gy-git"))
    ).toBe(true);
    expect(detail.notes).toEqual(
      expect.arrayContaining([
        "普通模式参数解析后只调用一次 run，不执行 preview、语义审查或项目测试",
        "未指定 message 时，执行器根据改动路径和数量生成朴素提交说明",
        "只有 codereview 执行完整代码审查和必要的项目校验",
        "push merge 先 fetch 并以 ff-only 更新目标分支，再合并、推送并切回源分支",
        "不执行强制推送、reset、clean、自动 stash、自动 amend、自动解决冲突或自动删除分支"
      ])
    );
    expect(commands?.content).toContain("$gy-git commit");
    expect(commands?.content).toContain("$gy-git push");
    expect(commands?.content).toContain("$gy-git push merge develop");
    expect(commands?.content).toContain(
      "$gy-git push merge develop codereview"
    );
    expect(commands?.content).toContain(
      "python3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode commit"
    );
    expect(commands?.content).toContain(
      "python3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode push"
    );
    expect(commands?.content).toContain(
      "python3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode push-merge --target develop"
    );
    expect(commands?.content).toContain(
      "python3 <skill-dir>/scripts/gy_git.py preview --review --repo <repo> --mode push-merge --target develop"
    );
    expect(commands?.content).toContain(
      "python3 <skill-dir>/scripts/gy_git.py execute --review --repo <repo> --mode push-merge --target develop --message <提交说明> --expected-snapshot <snapshot>"
    );
    expect(commands?.content).toContain("无待提交改动时省略 --message");
    expect(detail.sections.find((section) => section.title === "本次更新")?.content)
      .toContain("增量安全扫描");
    expect(detail.sections.find((section) => section.title === "执行结果")?.content)
      .toContain("timings");
  });

  it("serves git execution guidance with separate script and task timing", () => {
    const detail = service.findOne("gy-git");
    const execution = detail.sections.find(
      (section) => section.title === "执行与耗时"
    );

    expect(execution?.content).toContain("按需审批");
    expect(execution?.content).toContain("脚本耗时");
    expect(execution?.content).toContain("任务总耗时");
  });

  it("does not keep legacy unprefixed skill aliases", () => {
    expect(() => service.findOne("minimal-change-plan")).toThrow("技能不存在");
    expect(() => service.findOne("requirement")).toThrow("技能不存在");
    expect(() => service.findOne("change-plan")).toThrow("技能不存在");
    expect(() => service.findOne("code-design")).toThrow("技能不存在");
    expect(() => service.findOne("codecomment")).toThrow("技能不存在");
    expect(() => service.findOne("git")).toThrow("技能不存在");
  });

  it("shows an empty list after seed data is cleared", () => {
    store.clearSeed();

    expect(service.findAll({}).items).toEqual([]);
  });
});
