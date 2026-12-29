// User journey: open the IBM fundamentals page and confirm the API-backed
// hero, statements, and accordion render against the MOCK fixtures.

export default async function run({ page, expect, shoot, snapshot }) {
  const posts = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/pages/")) {
      posts.push(new URL(request.url()).pathname);
    }
  });

  await page.goto("/overview/IBM");

  await expect(page.getByText("Loading company name...")).toHaveCount(0);
  await expect(page.getByText("INTERNATIONAL BUSINESS MACHINES CORP")).toBeVisible();
  await expect(page.getByRole("heading", { name: "About", exact: true })).toBeVisible();
  await expect(page.getByText("NYSE")).toBeVisible();
  await expect(page.getByText("TECHNOLOGY")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Revenue", exact: true })).toBeVisible();
  await expect.poll(() => posts.length).toBe(15);

  await snapshot("01-overview-aria");
  await shoot("01-overview");

  await page.getByRole("button", { name: "Quarterly" }).click();
  await expect(page.getByRole("button", { name: "Quarterly" })).toHaveClass(
    /main-dry-sage/,
  );
  await snapshot("02-quarterly-aria");
  await shoot("02-quarterly");

  return { posts: posts.length, name: "INTERNATIONAL BUSINESS MACHINES CORP" };
}
