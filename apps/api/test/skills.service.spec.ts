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

  it("returns the four development seed skills from the backend store", () => {
    const result = service.findAll({});

    expect(result.items).toHaveLength(4);
    expect(result.items.map((skill) => skill.name)).toEqual([
      "项目审查",
      "需求拆解",
      "缺陷排查",
      "发布总结"
    ]);
    expect(result.items.every((skill) => skill.source === "seed")).toBe(true);
  });

  it("filters skills by keyword and category slug", () => {
    const result = service.findAll({ keyword: "审查", category: "review" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.slug).toBe("project-review");
  });

  it("returns a detail document with workflow steps and sections", () => {
    const detail = service.findOne("project-review");

    expect(detail.name).toBe("项目审查");
    expect(detail.summary).toContain("未提交代码");
    expect(detail.usageScenarios.length).toBeGreaterThan(0);
    expect(detail.workflowSteps.length).toBeGreaterThan(0);
    expect(detail.workflowSteps.map((step) => step.title)).toContain(
      "审查未提交代码"
    );
    expect(detail.sections.length).toBeGreaterThan(0);
    expect(
      detail.sections.some((section) => section.content.includes("@project-review"))
    ).toBe(true);
  });

  it("shows an empty list after seed data is cleared", () => {
    store.clearSeed();

    expect(service.findAll({}).items).toEqual([]);
  });
});
