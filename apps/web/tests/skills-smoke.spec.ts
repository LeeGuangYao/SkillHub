import { expect, test } from "@playwright/test";

test("打开技能列表，搜索项目审查并进入详情页", async ({ page }) => {
  await page.goto("/skills");

  await expect(page.getByRole("heading", { name: "技能管理" })).toBeVisible();
  await expect(page.getByText("项目审查").first()).toBeVisible();

  await page.getByPlaceholder("搜索技能").fill("审查");
  await expect(page.getByText("项目审查").first()).toBeVisible();

  await page.getByRole("button", { name: /选择技能 项目审查/ }).click();
  await page.getByRole("link", { name: /查看详情/ }).click();

  await expect(page).toHaveURL(/\/skills\/project-review$/);
  await expect(page.getByRole("heading", { name: "项目审查" })).toBeVisible();
});
