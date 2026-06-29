import type { SkillStatus } from "@skillhub/shared";

const statusLabel: Record<SkillStatus, string> = {
  draft: "草稿",
  ready: "可使用说明",
  archived: "已归档"
};

export function SkillStatusBadge({ status }: { status: SkillStatus }) {
  return <span className={`skill-badge ${status}`}>{statusLabel[status]}</span>;
}

export function formatUpdatedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  })
    .format(date)
    .replaceAll("/", "-");
}
