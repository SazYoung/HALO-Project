import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { randomUUID } from "node:crypto";

type CheckVerdict =
  | "reachable"
  | "blocked-locally"
  | "invalid-input"
  | "upstream-outage"
  | "indeterminate";

type CheckSource = "manual" | "monitor";

interface CheckRequest {
  url: string;
}

interface CheckResult {
  checkedAt: string;
  url: string;
  normalizedUrl?: string;
  hostname?: string;
  isAccessible: boolean;
  verdict: CheckVerdict;
  message: string;
  httpStatus?: number;
  responseTimeMs?: number;
  source: CheckSource;
}

interface MonitoredWebsite {
  id: string;
  url: string;
  normalizedUrl: string;
  hostname: string;
  createdAt: string;
  latestResult: CheckResult;
  recentResults: CheckResult[];
  uptimePercentage: number;
}

interface CreateMonitorRequest {
  url: string;
}

interface ApiError {
  error: string;
}

const port = Number(process.env.PORT ?? 3000);
const monitorIntervalMs = Number(process.env.MONITOR_INTERVAL_MS ?? 30_000);
const monitorWindowMs = Number(process.env.MONITOR_WINDOW_MS ?? 300_000);
const requestTimeoutMs = Number(process.env.REQUEST_TIMEOUT_MS ?? 8_000);

interface MonitorRecord {
  id: string;
  url: string;
  normalizedUrl: string;
  hostname: string;
  createdAt: string;
  recentResults: CheckResult[];
}

const monitors = new Map<string, MonitorRecord>();

const fixtureResults: Record<
  string,
  Omit<
    CheckResult,
    "checkedAt" | "url" | "normalizedUrl" | "hostname" | "source"
  >
> = {
  "reachable.halo.test": {
    isAccessible: true,
    verdict: "reachable",
    message: "Fixture site is reachable.",
    httpStatus: 200,
    responseTimeMs: 42,
  },
  "blocked.halo.test": {
    isAccessible: false,
    verdict: "blocked-locally",
    message: "Fixture indicates the site is blocked from the current network.",
    responseTimeMs: 250,
  },
  "down.halo.test": {
    isAccessible: false,
    verdict: "upstream-outage",
    message: "Fixture indicates the website is down for everyone.",
    httpStatus: 503,
    responseTimeMs: 180,
  },
  "indeterminate.halo.test": {
    isAccessible: false,
    verdict: "indeterminate",
    message: "Fixture could not determine the site status.",
    responseTimeMs: 8_000,
  },
};

function withCorsHeaders(
  headers: Record<string, string> = {},
): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    ...headers,
  };
}

function sendJson(
  response: ServerResponse,
  statusCode: number,
  body: unknown,
): void {
  response.writeHead(
    statusCode,
    withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }),
  );
  response.end(JSON.stringify(body));
}

function sendError(
  response: ServerResponse,
  statusCode: number,
  message: string,
): void {
  const body: ApiError = { error: message };
  sendJson(response, statusCode, body);
}

async function readJsonBody<T>(request: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const rawBody = Buffer.concat(chunks).toString("utf8").trim();

  if (!rawBody) {
    return {} as T;
  }

  return JSON.parse(rawBody) as T;
}

function normalizeUrl(
  rawUrl: string,
): { normalizedUrl: string; hostname: string } | { error: string } {
  const trimmed = rawUrl.trim();

  if (!trimmed) {
    return { error: "Enter a website URL to check." };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return { error: "Only http and https URLs are supported." };
    }

    parsed.hash = "";

    return {
      normalizedUrl: parsed.toString(),
      hostname: parsed.hostname.toLowerCase(),
    };
  } catch {
    return { error: "Enter a valid website URL." };
  }
}

function buildResult(
  inputUrl: string,
  normalizedUrl: string | undefined,
  hostname: string | undefined,
  source: CheckSource,
  partial: Omit<CheckResult, "checkedAt" | "url" | "source">,
): CheckResult {
  return {
    checkedAt: new Date().toISOString(),
    url: inputUrl,
    normalizedUrl,
    hostname,
    source,
    ...partial,
  };
}

function classifyHttpStatus(status: number): {
  isAccessible: boolean;
  verdict: CheckVerdict;
  message: string;
} {
  if (status >= 500) {
    return {
      isAccessible: false,
      verdict: "upstream-outage",
      message: `The website responded with HTTP ${status}, which suggests an upstream outage.`,
    };
  }

  return {
    isAccessible: true,
    verdict: "reachable",
    message: `The website responded with HTTP ${status}.`,
  };
}

async function performCheck(
  inputUrl: string,
  source: CheckSource,
): Promise<CheckResult> {
  const normalized = normalizeUrl(inputUrl);

  if ("error" in normalized) {
    return buildResult(inputUrl, undefined, undefined, source, {
      isAccessible: false,
      verdict: "invalid-input",
      message: normalized.error,
    });
  }

  const { normalizedUrl, hostname } = normalized;
  const fixture = fixtureResults[hostname];

  if (fixture) {
    return buildResult(inputUrl, normalizedUrl, hostname, source, fixture);
  }

  const startedAt = performance.now();

  try {
    const response = await fetch(normalizedUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
    const responseTimeMs = Math.round(performance.now() - startedAt);
    const classified = classifyHttpStatus(response.status);

    return buildResult(inputUrl, normalizedUrl, hostname, source, {
      ...classified,
      httpStatus: response.status,
      responseTimeMs,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown network error";
    const responseTimeMs = Math.round(performance.now() - startedAt);

    return buildResult(inputUrl, normalizedUrl, hostname, source, {
      isAccessible: false,
      verdict: "blocked-locally",
      message: `The website could not be reached from this network: ${message}`,
      responseTimeMs,
    });
  }
}

function trimRecentResults(results: CheckResult[]): CheckResult[] {
  const cutoff = Date.now() - monitorWindowMs;

  return results
    .filter((result) => new Date(result.checkedAt).getTime() >= cutoff)
    .sort((left, right) => right.checkedAt.localeCompare(left.checkedAt));
}

function calculateUptimePercentage(results: CheckResult[]): number {
  if (results.length === 0) {
    return 0;
  }

  const reachableCount = results.filter((result) => result.isAccessible).length;

  return Math.round((reachableCount / results.length) * 1000) / 10;
}

function toMonitoredWebsite(record: MonitorRecord): MonitoredWebsite {
  const recentResults = trimRecentResults(record.recentResults);

  return {
    id: record.id,
    url: record.url,
    normalizedUrl: record.normalizedUrl,
    hostname: record.hostname,
    createdAt: record.createdAt,
    latestResult: recentResults[0],
    recentResults,
    uptimePercentage: calculateUptimePercentage(recentResults),
  };
}

async function addMonitor(url: string): Promise<MonitoredWebsite | ApiError> {
  const initialResult = await performCheck(url, "monitor");

  if (
    initialResult.verdict === "invalid-input" ||
    !initialResult.normalizedUrl ||
    !initialResult.hostname
  ) {
    return { error: initialResult.message };
  }

  const existingMonitor = Array.from(monitors.values()).find(
    (monitor) => monitor.normalizedUrl === initialResult.normalizedUrl,
  );

  if (existingMonitor) {
    existingMonitor.recentResults = trimRecentResults([
      initialResult,
      ...existingMonitor.recentResults,
    ]);
    return toMonitoredWebsite(existingMonitor);
  }

  const record: MonitorRecord = {
    id: randomUUID(),
    url,
    normalizedUrl: initialResult.normalizedUrl,
    hostname: initialResult.hostname,
    createdAt: new Date().toISOString(),
    recentResults: [initialResult],
  };

  monitors.set(record.id, record);

  return toMonitoredWebsite(record);
}

function removeMonitor(id: string): boolean {
  return monitors.delete(id);
}

async function refreshMonitors(): Promise<void> {
  const tasks = Array.from(monitors.values()).map(async (monitor) => {
    const nextResult = await performCheck(monitor.url, "monitor");
    monitor.recentResults = trimRecentResults([
      nextResult,
      ...monitor.recentResults,
    ]);
  });

  await Promise.all(tasks);
}

setInterval(() => {
  void refreshMonitors();
}, monitorIntervalMs);

const server = createServer(async (request, response) => {
  if (!request.url || !request.method) {
    sendError(response, 400, "Malformed request.");
    return;
  }

  if (request.method === "OPTIONS") {
    response.writeHead(204, withCorsHeaders());
    response.end();
    return;
  }

  const url = new URL(
    request.url,
    `http://${request.headers.host ?? "127.0.0.1"}`,
  );

  try {
    if (request.method === "GET" && url.pathname === "/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/monitors") {
      const body = Array.from(monitors.values()).map(toMonitoredWebsite);
      sendJson(response, 200, body);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/checks") {
      const body = await readJsonBody<CheckRequest>(request);
      const result = await performCheck(body.url ?? "", "manual");

      if (result.verdict === "invalid-input") {
        sendError(response, 400, result.message);
        return;
      }

      sendJson(response, 200, result);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/monitors") {
      const body = await readJsonBody<CreateMonitorRequest>(request);
      const monitor = await addMonitor(body.url ?? "");

      if ("error" in monitor) {
        sendError(response, 400, monitor.error);
        return;
      }

      sendJson(response, 201, monitor);
      return;
    }

    if (
      request.method === "DELETE" &&
      url.pathname.startsWith("/api/monitors/")
    ) {
      const monitorId = url.pathname.slice("/api/monitors/".length);

      if (!monitorId) {
        sendError(response, 400, "Monitor id is required.");
        return;
      }

      if (!removeMonitor(monitorId)) {
        sendError(response, 404, "Monitor not found.");
        return;
      }

      response.writeHead(204, withCorsHeaders());
      response.end();
      return;
    }

    sendError(response, 404, "Route not found.");
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected server error";
    sendError(response, 500, message);
  }
});

server.listen(port, () => {
  console.log(`HALO backend listening on http://127.0.0.1:${port}`);
});
