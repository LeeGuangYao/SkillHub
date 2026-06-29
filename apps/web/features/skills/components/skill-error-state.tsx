export function SkillErrorState() {
  return (
    <div className="skill-state" role="alert">
      <div>
        <h2>数据加载失败</h2>
        <p>请稍后重试，或确认后端接口是否可用。</p>
      </div>
    </div>
  );
}
