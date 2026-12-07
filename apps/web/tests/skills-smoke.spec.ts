import { expect, test } from "@playwright/test";

test("打开技能列表，搜索 GY Project Review 并进入详情页", async ({ page }) => {
  await page.goto("/skills");

  await expect(page.getByRole("heading", { name: "技能管理" })).toBeVisible();
  await expect(page.getByText("GY Project Review").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^选择技能 / })).toHaveCount(8);

  await page.getByPlaceholder("搜索技能").fill("GY");
  await expect(page.getByText("GY Project Review").first()).toBeVisible();

  await page.getByRole("button", { name: /选择技能 GY Project Review/ }).click();
  await page.getByRole("link", { name: /查看详情/ }).click();

  await expect(page).toHaveURL(/\/skills\/gy-project-review$/);
  await expect(
    page.getByRole("heading", { name: "GY Project Review" })
  ).toBeVisible();
});

test("需求分类展示四个技能", async ({ page }) => {
  await page.goto("/skills");

  await page.getByRole("button", { name: "需求", exact: true }).click();
  await expect(page.getByRole("button", { name: /^选择技能 / })).toHaveCount(4);
  await expect(page.getByRole("button", { name: "选择技能 GY Code Design", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "选择技能 GY 最小改动方案 · gy-minimal-change-plan", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "选择技能 GY Prompt Design", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "选择技能 GY Test Cases", exact: true })).toBeVisible();
});

for (const width of [1024, 1280, 1440]) {
  test(`GY Prompt Design：${width}px 下搜索、预览和详情`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/skills");
    await page.getByRole("button", { name: "需求", exact: true }).click();

    for (const keyword of ["提示词", "gy-prompt-design", "Prompt"]) {
      await page.getByPlaceholder("搜索技能").fill(keyword);
      await expect(page.getByRole("button", { name: /^选择技能 / })).toHaveCount(1);
      await expect(page.getByRole("button", { name: "选择技能 GY Prompt Design", exact: true })).toBeVisible();
    }

    await page.getByRole("button", { name: "选择技能 GY Prompt Design", exact: true }).click();
    const preview = page.getByTestId("skill-preview");
    await expect(preview.getByRole("heading", { name: "GY Prompt Design", exact: true })).toBeVisible();
    await expect(preview.getByRole("heading", { name: "调用指令" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`prompt-preview-${width}.png`), fullPage: true });

    await preview.getByRole("link", { name: "查看详情" }).click();
    await expect(page).toHaveURL(/\/skills\/gy-prompt-design$/);
    await expect(page.getByRole("heading", { level: 1, name: "GY Prompt Design" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "GY Prompt Design" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "本地触发方式" })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "调用指令" })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`prompt-detail-${width}.png`), fullPage: true });
  });
}

test("搜索 GY Code Design 并进入详情页", async ({ page }) => {
  await page.goto("/skills");

  await page.getByPlaceholder("搜索技能").fill("Code Design");
  await expect(page.getByText("GY Code Design").first()).toBeVisible();

  await page.getByRole("button", { name: /选择技能 GY Code Design/ }).click();
  await page.getByRole("link", { name: /查看详情/ }).click();

  await expect(page).toHaveURL(/\/skills\/gy-code-design$/);
  await expect(
    page.getByRole("heading", { name: "GY Code Design" })
  ).toBeVisible();
});

test("搜索 GY Git 并进入详情页", async ({ page }) => {
  await page.goto("/skills");

  await page.getByPlaceholder("搜索技能").fill("GY Git");
  await expect(page.getByText("GY Git").first()).toBeVisible();

  await page.getByRole("button", { name: /选择技能 GY Git/ }).click();
  await page.getByRole("link", { name: /查看详情/ }).click();

  await expect(page).toHaveURL(/\/skills\/gy-git$/);
  await expect(page.getByRole("heading", { name: "GY Git" })).toBeVisible();
});

test("按飞书搜索 GY Push 并查看调用指令", async ({ page }) => {
  await page.goto("/skills");
  await page.getByRole("button", { name: "规范", exact: true }).click();
  await page.getByPlaceholder("搜索技能").fill("飞书");
  await page.getByRole("button", { name: "选择技能 GY Push", exact: true }).click();
  const preview = page.getByTestId("skill-preview");
  await expect(preview.locator("code")).toHaveText("$gy-push");
  await preview.getByRole("link", { name: "查看详情" }).click();
  await expect(page).toHaveURL(/\/skills\/gy-push$/);
  await expect(page.getByRole("heading", { level: 1, name: "GY Push" })).toBeVisible();
  await expect(page.locator("pre code")).toHaveText("$gy-push");
});
