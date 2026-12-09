import { test, expect } from "@playwright/test";

for (const entry of ["./", "index.html", "circuitjs.html"]) {
    test(`simulator starts at the canonical entry from ${entry}`, async ({ page }) => {
        const query = "?uitest=1&running=false&startCircuit=blank.txt";
        await page.goto(entry + query + "#entry-test");
        await page.waitForFunction(() => (window as any).__app?.mouse != null);
        await expect(page.locator(".canvasWrapper > canvas")).toBeVisible();
        const url = new URL(page.url());
        expect(url.pathname).toBe(entry === "./" ? "/" : "/index.html");
        expect(url.search).toBe(query);
        expect(url.hash).toBe("#entry-test");
    });
}
