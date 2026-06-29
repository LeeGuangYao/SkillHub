import type { SkillListItemDto } from "@skillhub/shared";

import { SkillStatusBadge, formatUpdatedAt } from "./skill-status";

interface SkillListProps {
  skills: SkillListItemDto[];
  selectedSkillId: string | null;
  onSelectSkill: (skillId: string) => void;
}

export function SkillList({
  skills,
  selectedSkillId,
  onSelectSkill
}: SkillListProps) {
  return (
    <div className="skill-table-wrap">
      <table className="skill-table">
        <colgroup>
          <col style={{ width: "30%" }} />
          <col style={{ width: "16%" }} />
          <col style={{ width: "17%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "23%" }} />
        </colgroup>
        <thead>
          <tr>
            <th>名称</th>
            <th>分类</th>
            <th>状态</th>
            <th>版本</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {skills.map((skill) => (
            <tr key={skill.id} data-selected={selectedSkillId === skill.id}>
              <td>
                <button
                  type="button"
                  className="skill-row-button"
                  aria-label={`选择技能 ${skill.name}`}
                  onClick={() => onSelectSkill(skill.id)}
                >
                  <span className="skill-row-name">{skill.name}</span>
                  <span className="skill-row-summary">{skill.summary}</span>
                </button>
              </td>
              <td>{skill.category.name}</td>
              <td>
                <SkillStatusBadge status={skill.status} />
              </td>
              <td>{skill.version}</td>
              <td>{formatUpdatedAt(skill.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
