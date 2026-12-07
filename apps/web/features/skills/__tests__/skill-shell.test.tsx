import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type {
  ListResponse,
  SkillCategoryDto,
  SkillDetailDto,
  SkillListItemDto
} from "@skillhub/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { seedCategories, seedSkills } from "../../../../api/src/seed/seed-data";
import { SkillShell } from "../components/skill-shell";
import { SkillDetail } from "../components/skill-detail";

const categories: ListResponse<SkillCategoryDto> = { items: seedCategories };

// 使用真实目录保持名称、版本和流程一致；覆盖服务端字段验证页面没有硬编码说明。
const details: SkillDetailDto[] = seedSkills.map((skill) => {
  if (skill.slug === "gy-project-review") {
    return {
        ...skill,
        sections: skill.sections.map((section) => {
          if (section.title === "本地触发方式") {
            return { ...section, content: "后端返回的调用提示：$gy-project-review 指定文件" };
          }
          if (section.title === "本次更新") {
            return { ...section, content: "后端返回的更新说明：补充新文件审查，保留只读用途。" };
          }
          return section;
        })
      };
  }

  if (skill.slug === "gy-minimal-change-plan") {
    return {
      ...skill,
      sections: skill.sections.map((section) =>
        section.title === "本地触发方式"
          ? { ...section, content: "后端返回的调用提示：$gy-minimal-change-plan，输入 @gy 选择 GY 最小改动方案。" }
          : section
      )
    };
  }

  if (skill.slug === "gy-prompt-design") {
    return {
      ...skill,
      sections: skill.sections.map((section) => {
        if (section.title === "本地触发方式") {
          return { ...section, content: "后端返回的提示词用法：$gy-prompt-design，只评审原文。" };
        }
        if (section.title === "调用指令") {
          return { ...section, content: "$gy-prompt-design 后端提供的提示词示例" };
        }
        return section;
      })
    };
  }

  if (skill.slug === "gy-git") {
    return {
      ...skill,
      sections: skill.sections.map((section) => {
        if (section.title === "调用指令") {
          return {
            ...section,
            content:
              "$gy-git push merge develop\npython3 /backend-skill/scripts/gy_git.py run --repo /backend-repo --mode push-merge --target develop\npython3 /backend-skill/scripts/gy_git.py execute --review --repo /backend-repo --mode push-merge --target develop --message backend-message --expected-snapshot backend-snapshot"
          };
        }
        if (section.title === "执行与耗时") {
          return {
            ...section,
            content: "后端返回的执行说明：按需审批，脚本耗时与任务总耗时分别理解。"
          };
        }
        return section;
      })
    };
  }

  return skill;
});

describe("SkillShell", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockFetch();
  });

  it("loads the local gy-project-review skill from the API", async () => {
    render(<SkillShell />);

    expect(await screen.findByText("GY Project Review")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^选择技能 / })).toHaveLength(8);

    const preview = screen.getByTestId("skill-preview");
    expect(
      within(preview).getByRole("heading", { name: "GY Project Review" })
    ).toBeInTheDocument();
  });

  it("shows backend invocation and update notes in the skill preview", async () => {
    render(<SkillShell />);

    const preview = screen.getByTestId("skill-preview");
    expect(
      await within(preview).findByText("后端返回的调用提示：$gy-project-review 指定文件")
    ).toBeInTheDocument();
    expect(
      within(preview).getByText("后端返回的更新说明：补充新文件审查，保留只读用途。")
    ).toBeInTheDocument();
  });

  it("places backend usage and update notes before detailed workflow without duplicates", async () => {
    render(<SkillDetail skillId="gy-project-review" />);

    const update = await screen.findByRole("heading", { name: "本次更新" });
    const workflow = screen.getByRole("heading", { name: "工作流程" });
    expect(update.compareDocumentPosition(workflow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getAllByRole("heading", { name: "本地触发方式" })).toHaveLength(1);
    expect(screen.getAllByText("后端返回的更新说明：补充新文件审查，保留只读用途。")).toHaveLength(1);
  });

  it("requests filtered data when keyword and category change", async () => {
    const fetchMock = vi.mocked(global.fetch);

    render(<SkillShell />);

    fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
      target: { value: "GY" }
    });
    fireEvent.click(screen.getByRole("button", { name: "审查" }));

    await waitFor(() => {
      expect(screen.getByText("GY Project Review")).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("keyword=GY"),
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("category=review"),
      expect.any(Object)
    );
  });

  it("shows the four requirement skills from the API", async () => {
    render(<SkillShell />);

    fireEvent.click(await screen.findByRole("button", { name: "需求" }));

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /^选择技能 / })).toHaveLength(4);
    });
    expect(screen.getByRole("button", { name: "选择技能 GY Code Design" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "选择技能 GY 最小改动方案 · gy-minimal-change-plan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "选择技能 GY Prompt Design" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "选择技能 GY Test Cases" })).toBeInTheDocument();
  });

  it("finds manual test cases and shows both example requests in the preview and detail", async () => {
    const { unmount } = render(<SkillShell />);
    fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
      target: { value: "手工测试用例" }
    });
    const row = await screen.findByRole("button", { name: "选择技能 GY Test Cases" });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /^选择技能 / })).toHaveLength(1));
    fireEvent.click(row);

    const preview = within(screen.getByTestId("skill-preview"));
    const link = await preview.findByRole("link", { name: "查看详情" });
    expect(link).toHaveAttribute("href", "/skills/gy-test-cases");
    const commands = await preview.findByText(/\$gy-test-cases 针对买新退旧/, { selector: "code" });
    expect(commands).toHaveTextContent("$gy-test-cases 针对当前改动");

    unmount();
    render(<SkillDetail skillId="gy-test-cases" />);
    expect(await screen.findByRole("heading", { level: 1, name: "GY Test Cases" })).toBeInTheDocument();
    const detailCommands = screen.getByText(/\$gy-test-cases 针对买新退旧/, { selector: "code" });
    expect(detailCommands.textContent).toBe(commands.textContent);
  });

  it.each(["Prompt", "提示词", "gy-prompt-design"])(
    "searches prompt design by %s and shows backend preview content",
    async (keyword) => {
      render(<SkillShell />);

      fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
        target: { value: keyword }
      });
      fireEvent.click(screen.getByRole("button", { name: "需求" }));
      fireEvent.click(await screen.findByRole("button", { name: "选择技能 GY Prompt Design" }));

      await waitFor(() => {
        expect(screen.getAllByRole("button", { name: /^选择技能 / })).toHaveLength(1);
      });
      const preview = screen.getByTestId("skill-preview");
      expect(
        await within(preview).findByText("后端返回的提示词用法：$gy-prompt-design，只评审原文。")
      ).toBeInTheDocument();
      expect(within(preview).getByText("$gy-prompt-design 后端提供的提示词示例").tagName).toBe("CODE");
      expect(within(preview).getByRole("link", { name: "查看详情" })).toHaveAttribute(
        "href", "/skills/gy-prompt-design"
      );
    }
  );

  it("loads prompt design directly by slug and renders backend usage once", async () => {
    render(<SkillDetail skillId="gy-prompt-design" />);

    expect(await screen.findByRole("heading", { level: 1, name: "GY Prompt Design" }))
      .toBeInTheDocument();
    expect(screen.getAllByText("后端返回的提示词用法：$gy-prompt-design，只评审原文。"))
      .toHaveLength(1);
    expect(screen.getByText("$gy-prompt-design 后端提供的提示词示例").tagName).toBe("CODE");
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      expect.stringContaining("/skills/gy-prompt-design"),
      expect.any(Object)
    );
  });

  it("filters the backend-provided GY Code Design skill", async () => {
    const fetchMock = vi.mocked(global.fetch);

    render(<SkillShell />);

    fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
      target: { value: "Code Design" }
    });
    fireEvent.click(screen.getByRole("button", { name: "需求" }));

    expect(
      await screen.findByRole("button", { name: "选择技能 GY Code Design" })
    ).toBeInTheDocument();
    expect(
      await screen.findByText("设计文档、Mermaid 图和执行计划分别按业务复杂度与表达需要决定")
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("keyword=Code+Design"),
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("category=requirement"),
      expect.any(Object)
    );
  });

  it("searches the renamed minimal change plan and links its new detail route", async () => {
    render(<SkillShell />);

    fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
      target: { value: "gy-minimal-change-plan" }
    });
    fireEvent.click(screen.getByRole("button", { name: "需求" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "选择技能 GY 最小改动方案 · gy-minimal-change-plan"
      })
    );

    const preview = screen.getByTestId("skill-preview");
    expect(
      await within(preview).findByRole("heading", {
        name: "GY 最小改动方案 · gy-minimal-change-plan"
      })
    ).toBeInTheDocument();
    expect(
      await within(preview).findByText("后端返回的调用提示：$gy-minimal-change-plan，输入 @gy 选择 GY 最小改动方案。")
    ).toBeInTheDocument();
    expect(within(preview).getByRole("link", { name: "查看详情" })).toHaveAttribute(
      "href", "/skills/gy-minimal-change-plan"
    );
  });

  it("loads the minimal change plan detail using its new slug and backend invocation", async () => {
    render(<SkillDetail skillId="gy-minimal-change-plan" />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "GY 最小改动方案 · gy-minimal-change-plan"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText("后端返回的调用提示：$gy-minimal-change-plan，输入 @gy 选择 GY 最小改动方案。")
    ).toBeInTheDocument();
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      expect.stringContaining("/skills/gy-minimal-change-plan"),
      expect.any(Object)
    );
  });

  it("filters the backend-provided GY Git skill", async () => {
    const fetchMock = vi.mocked(global.fetch);

    render(<SkillShell />);

    fireEvent.change(await screen.findByPlaceholderText("搜索技能"), {
      target: { value: "Git" }
    });
    fireEvent.click(screen.getByRole("button", { name: "规范" }));

    expect(
      await screen.findByRole("button", { name: "选择技能 GY Git" })
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "普通模式参数解析后只调用一次 run，不执行 preview、语义审查或项目测试"
      )
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("keyword=Git"),
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("category=standard"),
      expect.any(Object)
    );
  });

  it("shows backend command sections as highlighted code in the preview", async () => {
    render(<SkillShell />);

    fireEvent.click(
      await screen.findByRole("button", { name: "选择技能 GY Git" })
    );

    const preview = screen.getByTestId("skill-preview");
    expect(
      await within(preview).findByRole("heading", { name: "调用指令" })
    ).toBeInTheDocument();
    expect(
      within(preview).getByText(
        /python3 \/backend-skill\/scripts\/gy_git\.py run --repo \/backend-repo --mode push-merge --target develop/
      ).tagName
    ).toBe("CODE");
  });

  it("shows a backend command section once before workflow in the detail", async () => {
    render(<SkillDetail skillId="gy-git" />);

    const commandHeading = await screen.findByRole("heading", {
      name: "调用指令"
    });
    const workflow = screen.getByRole("heading", { name: "工作流程" });

    expect(
      commandHeading.compareDocumentPosition(workflow) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getAllByRole("heading", { name: "调用指令" })).toHaveLength(1);
    expect(
      screen.getByText(
        /python3 \/backend-skill\/scripts\/gy_git\.py execute --review --repo \/backend-repo --mode push-merge.*--message backend-message/
      ).tagName
    ).toBe("CODE");
  });

  it("shows backend execution timing guidance as text in the preview", async () => {
    render(<SkillShell />);

    fireEvent.click(
      await screen.findByRole("button", { name: "选择技能 GY Git" })
    );

    const preview = screen.getByTestId("skill-preview");
    expect(
      await within(preview).findByRole("heading", { name: "执行与耗时" })
    ).toBeInTheDocument();
    expect(
      within(preview).getAllByRole("heading", { name: "执行与耗时" })
    ).toHaveLength(1);
    const content = within(preview).getAllByText(
      "后端返回的执行说明：按需审批，脚本耗时与任务总耗时分别理解。"
    );
    expect(content).toHaveLength(1);
    expect(content[0]?.tagName).toBe("P");
  });

  it("shows backend execution timing guidance once before workflow in the detail", async () => {
    render(<SkillDetail skillId="gy-git" />);

    const execution = await screen.findByRole("heading", { name: "执行与耗时" });
    const workflow = screen.getByRole("heading", { name: "工作流程" });

    expect(
      execution.compareDocumentPosition(workflow) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getAllByRole("heading", { name: "执行与耗时" })).toHaveLength(1);
    const content = screen.getAllByText(
      "后端返回的执行说明：按需审批，脚本耗时与任务总耗时分别理解。"
    );
    expect(content).toHaveLength(1);
    expect(content[0]?.tagName).toBe("P");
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

        const keyword = url.searchParams.get("keyword")?.trim().toLowerCase() ?? "";
        const category = url.searchParams.get("category")?.trim().toLowerCase() ?? "";
        const items = skills
          .filter((skill) => !keyword || [
            skill.name, skill.slug, skill.summary, skill.category.name, skill.category.slug
          ].some((value) => value.toLowerCase().includes(keyword)))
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
