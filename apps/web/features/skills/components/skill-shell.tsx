"use client";

import { ListChecks, PlugZap } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getCategories, getSkill, getSkills } from "../api";
import { SkillEmptyState } from "./skill-empty-state";
import { SkillErrorState } from "./skill-error-state";
import { SkillFilters } from "./skill-filters";
import { SkillList } from "./skill-list";
import { SkillPreview } from "./skill-preview";
import { SkillQueryProvider } from "./skill-query-provider";

export function SkillShell() {
  return (
    <SkillQueryProvider>
      <SkillShellContent />
    </SkillQueryProvider>
  );
}

function SkillShellContent() {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories
  });
  const skillsQuery = useQuery({
    queryKey: ["skills", keyword, category],
    queryFn: () => getSkills({ keyword, category })
  });

  const skills = skillsQuery.data?.items ?? [];

  useEffect(() => {
    if (!skillsQuery.isSuccess) {
      return;
    }

    if (skills.length === 0) {
      setSelectedSkillId(null);
      return;
    }

    if (!selectedSkillId || !skills.some((skill) => skill.id === selectedSkillId)) {
      setSelectedSkillId(skills[0]?.id ?? null);
    }
  }, [selectedSkillId, skills, skillsQuery.isSuccess]);

  const selectedSkill = skills.find((skill) => skill.id === selectedSkillId);
  const detailQuery = useQuery({
    queryKey: ["skill", selectedSkillId],
    queryFn: () => getSkill(selectedSkillId ?? ""),
    enabled: Boolean(selectedSkillId)
  });

  const hasError = skillsQuery.isError || categoriesQuery.isError;
  const isEmpty = skillsQuery.isSuccess && skills.length === 0;
  const categories = categoriesQuery.data?.items ?? [];

  return (
    <div className="skill-layout">
      <aside className="skill-sidebar">
        <div className="skill-brand">
          <span className="skill-brand-mark">S</span>
          <span>Skill Hub</span>
        </div>
        <nav className="skill-nav" aria-label="主导航">
          <Link className="skill-nav-item active" href="/skills">
            <ListChecks size={18} aria-hidden="true" />
            技能
          </Link>
          <Link className="skill-nav-item" href="/mcp">
            <PlugZap size={18} aria-hidden="true" />
            MCP
          </Link>
        </nav>
        <div className="skill-workspace">个人工作区</div>
      </aside>

      <main className="skill-main">
        <header className="skill-main-header">
          <div>
            <h1 className="skill-title">技能管理</h1>
            <p className="skill-subtitle">管理个人沉淀的 Codex 工作流说明</p>
          </div>
        </header>

        <SkillFilters
          categories={categories}
          keyword={keyword}
          selectedCategory={category}
          onCategoryChange={setCategory}
          onKeywordChange={setKeyword}
        />

        {hasError ? (
          <SkillErrorState />
        ) : skillsQuery.isLoading ? (
          <div className="skill-loading">正在加载技能数据...</div>
        ) : isEmpty ? (
          <SkillEmptyState
            title={keyword || category ? "没有找到匹配的 skill" : "暂无数据"}
            description={
              keyword || category
                ? "请调整搜索词或分类筛选。"
                : "当前没有可展示的技能说明。"
            }
          />
        ) : (
          <SkillList
            selectedSkillId={selectedSkillId}
            skills={skills}
            onSelectSkill={setSelectedSkillId}
          />
        )}
      </main>

      <SkillPreview
        isLoading={skillsQuery.isLoading || (Boolean(selectedSkillId) && detailQuery.isLoading)}
        skill={detailQuery.data}
        fallbackSkill={selectedSkill}
      />
    </div>
  );
}
