import type { SkillSectionDto } from "@skillhub/shared";

// 用法、调用命令、版本变化与执行说明优先展示，正文仍由接口提供，避免前端维护另一份技能说明。
export function isSkillHighlight(section: SkillSectionDto): boolean {
  return (
    section.title === "本地触发方式" ||
    section.title === "本次更新" ||
    section.title === "调用指令" ||
    section.title === "执行与耗时"
  );
}

export function SkillHighlights({
  sections,
  headingLevel = 3
}: {
  sections: SkillSectionDto[];
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <>
      {sections.filter(isSkillHighlight).map((section) => (
        <section key={section.id} className="skill-section">
          <Heading>{section.title}</Heading>
          {section.title === "调用指令" ? (
            <pre className="skill-command-block">
              <code>{section.content}</code>
            </pre>
          ) : (
            <p className="skill-section-text">{section.content}</p>
          )}
        </section>
      ))}
    </>
  );
}
