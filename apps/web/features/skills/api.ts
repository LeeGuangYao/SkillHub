import type {
  ListResponse,
  SkillCategoryDto,
  SkillDetailDto,
  SkillListItemDto
} from "@skillhub/shared";

export interface GetSkillsParams {
  keyword?: string;
  category?: string;
}

const DEFAULT_API_BASE_URL = "http://127.0.0.1:3001/api";

export function getCategories(): Promise<ListResponse<SkillCategoryDto>> {
  return requestJson("/categories");
}

export function getSkills(
  params: GetSkillsParams
): Promise<ListResponse<SkillListItemDto>> {
  const searchParams = new URLSearchParams();

  if (params.keyword?.trim()) {
    searchParams.set("keyword", params.keyword.trim());
  }

  if (params.category?.trim()) {
    searchParams.set("category", params.category.trim());
  }

  const query = searchParams.toString();

  return requestJson(`/skills${query ? `?${query}` : ""}`);
}

export function getSkill(skillId: string): Promise<SkillDetailDto> {
  return requestJson(`/skills/${encodeURIComponent(skillId)}`);
}

async function requestJson<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error("API request failed");
  }

  return (await response.json()) as T;
}

function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL;
}
