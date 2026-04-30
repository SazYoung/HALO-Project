import { expect, test } from "@playwright/test";

test("returns a reachable fixture result for a manual check", async ({
  request,
}) => {
  const response = await request.post("/api/checks", {
    data: { url: "reachable.halo.test" },
  });

  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body.verdict).toBe("reachable");
  expect(body.isAccessible).toBe(true);
});

test("stores monitored websites and accumulates history for uptime", async ({
  request,
}) => {
  const createResponse = await request.post("/api/monitors", {
    data: { url: "down.halo.test" },
  });

  expect(createResponse.status()).toBe(201);

  await expect
    .poll(async () => {
      const response = await request.get("/api/monitors");
      const body = (await response.json()) as Array<{
        recentResults: unknown[];
        uptimePercentage: number;
        hostname: string;
      }>;
      const monitor = body.find((item) => item.hostname === "down.halo.test");

      return monitor ? monitor.recentResults.length : 0;
    })
    .toBeGreaterThan(1);

  const listResponse = await request.get("/api/monitors");
  const monitors = (await listResponse.json()) as Array<{
    hostname: string;
    latestResult: { verdict: string };
    recentResults: unknown[];
    uptimePercentage: number;
  }>;
  const monitor = monitors.find((item) => item.hostname === "down.halo.test");

  expect(monitor).toBeTruthy();
  expect(monitor?.latestResult.verdict).toBe("upstream-outage");
  expect(monitor?.recentResults.length).toBeGreaterThan(1);
  expect(monitor?.uptimePercentage).toBe(0);
});

test("removes a monitored website", async ({ request }) => {
  const createResponse = await request.post("/api/monitors", {
    data: { url: "reachable.halo.test" },
  });

  expect(createResponse.status()).toBe(201);

  const createdMonitor = (await createResponse.json()) as { id: string };
  const deleteResponse = await request.delete(
    `/api/monitors/${createdMonitor.id}`,
  );

  expect(deleteResponse.status()).toBe(204);

  const listResponse = await request.get("/api/monitors");
  const monitors = (await listResponse.json()) as Array<{ id: string }>;

  expect(
    monitors.some((monitor) => monitor.id === createdMonitor.id),
  ).toBeFalsy();
});
