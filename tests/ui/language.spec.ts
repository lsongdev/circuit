import { test, expect } from "@playwright/test";

test("Settings remembers a concrete language and Auto follows browser preferences", async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "languages", { get: () => ["xx-ZZ", "en-GB"] });
    });
    page.on("dialog", dialog => dialog.accept());
    const openSettings = async () => {
        await page.waitForFunction(() => (window as any).__app?.commands != null);
        await page.evaluate(() => (window as any).__app.commands.menuPerformed("options", "other"));
    };
    await page.goto("./?uitest=1&running=false");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("menuitem", { name: "Examples", exact: true })).toBeVisible();
    await openSettings();
    const select = page.locator("dialog.settingsDialog select").first();
    await expect(select).toHaveAccessibleName("Language");
    await expect(select.locator("option:checked")).toHaveText("Auto");
    await expect(select.locator("option").filter({ hasText: /^简体中文$/ })).toHaveCount(1);
    await Promise.all([page.waitForEvent("domcontentloaded"), select.selectOption({ label: "繁體中文" })]);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
    expect(await page.evaluate(() => localStorage.getItem("language"))).toBe("zh-tw");
    await openSettings();
    await expect(select.locator("option:checked")).toHaveText("繁體中文");
    await Promise.all([page.waitForEvent("domcontentloaded"), select.selectOption({ label: "自動" })]);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(await page.evaluate(() => localStorage.getItem("language"))).toBeNull();
});

test("Auto prefers the script on a browser's Chinese language tag", async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, "languages", { get: () => ["zh-Hans-HK"] });
    });
    await page.goto("./?uitest=1&running=false");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
    await expect(page.getByRole("menuitem", { name: "示例", exact: true })).toBeVisible();
    await page.goto("./?uitest=1&running=false&lang=zh-Hant-CN");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
    await expect(page.getByRole("menuitem", { name: "範例", exact: true })).toBeVisible();
});
