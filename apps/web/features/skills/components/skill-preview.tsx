import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { SkillDetailDto, SkillListItemDto } from "@skillhub/shared";

import { SkillStatusBadge } from "./skill-status";
import { SkillHighlights } from "./skill-highlights";

interface SkillPreviewProps {
  skill: SkillDetailDto | undefined;
  fallbackSkill: SkillListItemDto | undefined;
  isLoading: boolean;
}

export function SkillPreview({
  skill,
  fallbackSkill,
  isLoading
}: SkillPreviewProps) {
  const title = skill?.name ?? fallbackSkill?.name;

  return (
    <aside className="skill-preview-panel" data-testid="skill-preview">
      {isLoading && !title ? (
        <div className="skill-loading">正在加载预览...</div>
      ) : !title ? (
        <div className="skill-state">
          <div>
            <h2>未选择技能</h2>
            <p>选择一个技能后查看只读预览。</p>
          </div>
        </div>
      ) : (
        <div className="skill-preview-content">
          <div className="skill-preview-title-row">
            <h2>{title}</h2>
          </div>

          <div className="skill-meta">
            {skill ? <SkillStatusBadge status={skill.status} /> : null}
            <span>版本 {skill?.version ?? fallbackSkill?.version}</span>
          </div>

          {isLoading && !skill ? (
            <div className="skill-loading">正在加载预览...</div>
          ) : skill ? (
            <>
              <section className="skill-section">
                <h3>摘要</h3>
                <p>{skill.summary}</p>
              </section>

              <SkillHighlights sections={skill.sections} />
              <PreviewList title="适用场景" items={skill.usageScenarios} />
              <PreviewWorkflow skill={skill} />
              <PreviewList title="输出结构" items={skill.outputSummary} />
              <PreviewList title="注意事项" items={skill.notes} />

              <Link className="skill-detail-link" href={`/skills/${skill.slug}`}>
                查看详情
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </>
          ) : null}
        </div>
      )}
    </aside>
  );
}

function PreviewList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="skill-section">
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function PreviewWorkflow({ skill }: { skill: SkillDetailDto }) {
  return (
    <section className="skill-section">
      <h3>工作流程</h3>
      <ol>
        {skill.workflowSteps.map((step) => (
          <li key={step.id}>
            {step.title}：{step.description}
          </li>
        ))}
      </ol>
    </section>
  );
}
