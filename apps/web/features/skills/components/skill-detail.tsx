"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { getSkill } from "../api";
import { SkillErrorState } from "./skill-error-state";
import { SkillQueryProvider } from "./skill-query-provider";
import { SkillStatusBadge, formatUpdatedAt } from "./skill-status";
import { isSkillHighlight, SkillHighlights } from "./skill-highlights";

export function SkillDetail({ skillId }: { skillId: string }) {
  return (
    <SkillQueryProvider>
      <SkillDetailContent skillId={skillId} />
    </SkillQueryProvider>
  );
}

function SkillDetailContent({ skillId }: { skillId: string }) {
  const skillQuery = useQuery({
    queryKey: ["skill", skillId],
    queryFn: () => getSkill(skillId)
  });

  if (skillQuery.isLoading) {
    return (
      <div className="skill-detail-page">
        <div className="skill-detail-main">
          <div className="skill-loading">正在加载技能详情...</div>
        </div>
      </div>
    );
  }

  if (skillQuery.isError || !skillQuery.data) {
    return (
      <div className="skill-detail-page">
        <div className="skill-detail-main">
          <SkillErrorState />
        </div>
      </div>
    );
  }

  const skill = skillQuery.data;

  return (
    <div className="skill-detail-page">
      <header className="skill-detail-header">
        <Link className="skill-back-link" href="/skills">
          <ArrowLeft size={16} aria-hidden="true" />
          技能管理
        </Link>
      </header>

      <main className="skill-detail-main">
        <h1>{skill.name}</h1>
        <div className="skill-meta">
          <SkillStatusBadge status={skill.status} />
          <span>{skill.category.name}</span>
          <span>版本 {skill.version}</span>
          <span>更新时间 {formatUpdatedAt(skill.updatedAt)}</span>
        </div>

        <div className="skill-detail-grid">
          <section className="skill-section">
            <h2>概览</h2>
            <p>{skill.summary}</p>
          </section>

          <SkillHighlights sections={skill.sections} headingLevel={2} />
          <DetailList title="适用场景" items={skill.usageScenarios} />

          <section className="skill-section">
            <h2>工作流程</h2>
            <ol>
              {skill.workflowSteps.map((step) => (
                <li key={step.id}>
                  <strong>{step.title}</strong>：{step.description}
                </li>
              ))}
            </ol>
          </section>

          <DetailList title="输出结构" items={skill.outputSummary} />
          <DetailList title="注意事项" items={skill.notes} />

          {skill.sections.filter((section) => !isSkillHighlight(section)).map((section) => (
            <section key={section.id} className="skill-section">
              <h2>{section.title}</h2>
              <p className="skill-section-text">{section.content}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

function DetailList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="skill-section">
      <h2>{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
