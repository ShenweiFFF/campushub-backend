import { expect, type Page, test } from "@playwright/test";

const CONFLICT_ALERT = "This resource is already reserved for the selected time window";

test.beforeEach(async ({ request }) => {
  const response = await request.delete("http://127.0.0.1:3000/api/v1/test/reset");
  expect(response.status()).toBe(204);
});

test("student reserves an available study room", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Study rooms" }).click();
  await page.getByRole("button", { name: /Study Room 302/ }).click();

  const start = localInput(1, 10, 0);
  const end = localInput(1, 11, 0);
  await page.getByLabel("Start").fill(start);
  await page.getByLabel("End").fill(end);
  await page.getByRole("button", { name: "Request reservation" }).click();

  await expect(page.getByRole("status")).toHaveText("Reservation created.");
  await expect(page.getByRole("region", { name: "My bookings" })).toContainText("Study Room 302");
});

test("student sees a conflict alert when the window is already reserved", async ({ page }) => {
  await page.goto("/");
  await book(page, "3D Printer A", localInput(1, 14, 0), localInput(1, 15, 0));
  await expect(page.getByRole("status")).toHaveText("Reservation created.");

  await page.getByLabel("Student id").fill("student-2");
  await page.getByRole("button", { name: "Request reservation" }).click();

  await expect(page.getByRole("alert")).toHaveText(CONFLICT_ALERT);
  await expect(page.getByRole("region", { name: "My bookings" })).toContainText(
    "No active reservations.",
  );
});

async function book(page: Page, resourceName: string, start: string, end: string): Promise<void> {
  await page.getByRole("button", { name: new RegExp(resourceName) }).click();
  await page.getByLabel("Start").fill(start);
  await page.getByLabel("End").fill(end);
  await page.getByRole("button", { name: "Request reservation" }).click();
}

function localInput(dayOffset: number, hours: number, minutes: number): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(hours).padStart(2, "0");
  const minute = String(minutes).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:${minute}`;
}
