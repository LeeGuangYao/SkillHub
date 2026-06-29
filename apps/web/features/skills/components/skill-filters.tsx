import { Search } from "lucide-react";
import type { SkillCategoryDto } from "@skillhub/shared";

interface SkillFiltersProps {
  categories: SkillCategoryDto[];
  keyword: string;
  selectedCategory: string;
  onKeywordChange: (keyword: string) => void;
  onCategoryChange: (category: string) => void;
}

export function SkillFilters({
  categories,
  keyword,
  selectedCategory,
  onKeywordChange,
  onCategoryChange
}: SkillFiltersProps) {
  return (
    <div className="skill-toolbar">
      <label className="skill-search">
        <Search aria-hidden="true" />
        <input
          value={keyword}
          placeholder="搜索技能"
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </label>

      <div className="skill-category-tabs" aria-label="分类筛选">
        <button
          type="button"
          aria-pressed={selectedCategory === ""}
          onClick={() => onCategoryChange("")}
        >
          全部
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={selectedCategory === category.slug}
            onClick={() => onCategoryChange(category.slug)}
          >
            {category.name}
          </button>
        ))}
      </div>
    </div>
  );
}
