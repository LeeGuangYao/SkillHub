import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type {
  ListResponse,
  SkillCategoryDto,
  SkillDetailDto,
  SkillListItemDto
} from "@skillhub/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SkillShell } from "../components/skill-shell";

const categories: ListResponse<SkillCategoryDto> = {
  items: [
    { id: "cat_review", name: "审查", slug: "review", sortOrder: 10 },
    { id: "cat_requirement", name: "需求", slug: "requirement", sortOrder: 20 }
  ]
};

const details: SkillDetailDto[] = [
  {
    id: "skill_project_review",
    name: "项目审查",
    slug: "project-review",
    summary: "按固定链路辅助分析项目改动风险。",
    category: categories.items[0]!,
    status: "ready",
    version: "1.2.0",
    source: "seed",
    updatedAt: "2026-06-12T09:41:00.000Z",
    usageScenarios: ["代码变更需要全面审查"],
    outputSummary: ["变更概览"],
    notes: ["确保上下文信息完整"],
    workflowSteps: [
      {
        id: "step-review",
        sortOrder: 1,
        title: "收集上下文",
        description: "理解变更范围与背景信息"
      }
    ],
    sections: []
  },
  {
    id: "skill_requirement_breakdown",
    name: "需求拆解",
    slug: "requirement-breakdown",
    summary: "把模糊需求拆成可执行任务。",
    category: categories.items[1]!,
    status: "draft",
    version: "0.9.1",
    source: "seed",
    updatedAt: "2026-06-09T14:18:00.000Z",
    usageScenarios: ["需求描述较大或不够清晰"],
    outputSummary: ["MVP 范围"],
    notes: ["先确认用户价值"],
    workflowSteps: [
      {
        id: "step-requirement",
        sortOrder: 1,
        title: "澄清目标",
        description: "确认使用场景和成功标准"
      }
    ],
    sections: []
  }
];

describe("SkillShell", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockFetch();
  });

  it("loads skills from the API and updates the readonly preview when a row is selected", async () => {
    render(<SkillShell />);

    expect(await screen.findByText("项目审查")).toBeInTheDocument();
    expect(screen.getByText("需求拆解")).toBeInTheDocument();

    const preview = screen.getByTestId("skill-preview");
    expect(within(preview).getByRole("heading", { name: "项目审查" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /选择技能 需求拆解/ }));

    await waitFor(() => {
      expect(
        within(screen.getByTestId("skill-preview")).getByRole("heading", {
          name: "需求拆解"
        })
      ).toBeInTheDocument();
    });
  });

  it("requests filtered data when keyword and category change", async () => {
    const fetchMock = vi.mocked(global.fetch);

    render(<SkillShell />);

    fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
      target: { value: "审查" }
    });
    fireEvent.click(screen.getByRole("button", { name: "审查" }));

    await waitFor(() => {
      expect(screen.queryByText("需求拆解")).not.toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("keyword=%E5%AE%A1%E6%9F%A5"),
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("category=review"),
      expect.any(Object)
    );
  });

  it("shows an empty state when the API returns no skills", async () => {
    mockFetch({ skills: [] });

    render(<SkillShell />);

    expect(await screen.findByText("暂无数据")).toBeInTheDocument();
    expect(screen.getByText("当前没有可展示的技能说明。")).toBeInTheDocument();
  });

  it("shows an error state when the skills request fails", async () => {
    mockFetch({ failSkills: true });

    render(<SkillShell />);

    expect(await screen.findByText("数据加载失败")).toBeInTheDocument();
    expect(screen.getByText("请稍后重试，或确认后端接口是否可用。")).toBeInTheDocument();
  });
});

function mockFetch(options: { skills?: SkillDetailDto[]; failSkills?: boolean } = {}) {
  const skills = options.skills ?? details;

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(input.toString());

      if (url.pathname.endsWith("/categories")) {
        return jsonResponse(categories);
      }

      if (url.pathname.endsWith("/skills")) {
        if (options.failSkills) {
          return jsonResponse({ message: "failed" }, false);
        }

        const keyword = url.searchParams.get("keyword")?.trim() ?? "";
        const category = url.searchParams.get("category")?.trim() ?? "";
        const items = skills
          .filter((skill) => !keyword || skill.name.includes(keyword))
          .filter((skill) => !category || skill.category.slug === category)
          .map(toListItem);

        return jsonResponse({ items });
      }

      const id = url.pathname.split("/").at(-1);
      const detail = skills.find((skill) => skill.id === id || skill.slug === id);

      if (detail) {
        return jsonResponse(detail);
      }

      return jsonResponse({ message: "not found" }, false);
    })
  );
}

function jsonResponse(data: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => data
  } as Response;
}

function toListItem(skill: SkillDetailDto): SkillListItemDto {
  const {
    usageScenarios: _usageScenarios,
    outputSummary: _outputSummary,
    notes: _notes,
    workflowSteps: _workflowSteps,
    sections: _sections,
    ...item
  } = skill;

  return item;
}
