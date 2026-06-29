interface SkillEmptyStateProps {
  title: string;
  description: string;
}

export function SkillEmptyState({ title, description }: SkillEmptyStateProps) {
  return (
    <div className="skill-state">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}
