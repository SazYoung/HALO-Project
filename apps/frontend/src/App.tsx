import type { FormEvent, ReactElement } from "react";
import { useEffect, useMemo, useState } from "react";

type CheckVerdict =
  | "reachable"
  | "blocked-locally"
  | "invalid-input"
  | "upstream-outage"
  | "indeterminate";

type CheckSource = "manual" | "monitor";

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

const apiBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  "http://127.0.0.1:3000";

const verdictCopy: Record<CheckResult["verdict"], string> = {
  reachable: "Reachable from the current network",
  "blocked-locally": "Blocked locally or unavailable from this network",
  "invalid-input": "Invalid website input",
  "upstream-outage": "Unavailable for everyone",
  indeterminate: "Status could not be confirmed",
};

const verdictTone: Record<CheckResult["verdict"], string> = {
  reachable: "success",
  "blocked-locally": "warning",
  "invalid-input": "warning",
  "upstream-outage": "danger",
  indeterminate: "muted",
};

function stripWwwPrefix(value: string): string {
  return value.replace(/^www\./i, "");
}

function formatDisplayUrl(value: string): string {
  return value.replace(/^(https?:\/\/)(www\.)/i, "$1");
}

function formatTimestamp(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

async function requestJson<T extends object>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const body = (await response.json()) as T | { error: string };

  if (!response.ok) {
    throw new Error("error" in body ? body.error : "Unexpected API error");
  }

  return body as T;
}

function HistoryBar({ results }: { results: CheckResult[] }): ReactElement {
  const items = results.slice(0, 10);

  return (
    <div className="history-bar" aria-label="Recent status checks">
      {items.map((result) => (
        <span
          key={`${result.checkedAt}-${result.source}`}
          className={`history-chip history-chip--${verdictTone[result.verdict]}`}
          title={`${formatTimestamp(result.checkedAt)} - ${result.message}`}
        />
      ))}
    </div>
  );
}

export function App(): ReactElement {
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [manualResult, setManualResult] = useState<CheckResult | null>(null);
  const [monitors, setMonitors] = useState<MonitoredWebsite[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [isAddingMonitor, setIsAddingMonitor] = useState(false);
  const [removingMonitorId, setRemovingMonitorId] = useState<string | null>(
    null,
  );
  const [pageError, setPageError] = useState<string | null>(null);

  async function loadMonitors(): Promise<void> {
    try {
      const nextMonitors =
        await requestJson<MonitoredWebsite[]>("/api/monitors");
      setMonitors(nextMonitors);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to load monitored websites.",
      );
    }
  }

  useEffect(() => {
    void loadMonitors();

    const timer = window.setInterval(() => {
      void loadMonitors();
    }, 30_000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const monitoredNormalizedUrls = useMemo(
    () => new Set(monitors.map((monitor) => monitor.normalizedUrl)),
    [monitors],
  );

  const canAddCheckedWebsite =
    manualResult?.normalizedUrl !== undefined &&
    !monitoredNormalizedUrls.has(manualResult.normalizedUrl);

  async function handleCheck(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setPageError(null);
    setIsChecking(true);

    try {
      const result = await requestJson<CheckResult>("/api/checks", {
        method: "POST",
        body: JSON.stringify({ url: websiteUrl }),
      });

      setManualResult(result);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to check the website.",
      );
      setManualResult(null);
    } finally {
      setIsChecking(false);
    }
  }

  async function handleAddMonitor(): Promise<void> {
    if (!manualResult) {
      return;
    }

    setPageError(null);
    setIsAddingMonitor(true);

    try {
      await requestJson<MonitoredWebsite>("/api/monitors", {
        method: "POST",
        body: JSON.stringify({ url: manualResult.url }),
      });

      await loadMonitors();
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to add monitor.",
      );
    } finally {
      setIsAddingMonitor(false);
    }
  }

  async function handleRemoveMonitor(monitorId: string): Promise<void> {
    setPageError(null);
    setRemovingMonitorId(monitorId);

    try {
      const response = await fetch(`${apiBaseUrl}/api/monitors/${monitorId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Unable to remove monitor.");
      }

      setMonitors((currentMonitors) =>
        currentMonitors.filter((monitor) => monitor.id !== monitorId),
      );
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to remove monitor.",
      );
    } finally {
      setRemovingMonitorId(null);
    }
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">Humara TechOps</p>
        <h1>Down for everyone or just me?</h1>
        <p className="hero-copy">
          Check whether a website is reachable right now, then keep it on the
          monitoring board to track the last five minutes of status and uptime.
        </p>
      </section>

      <section className="panel panel--form">
        <form className="check-form" onSubmit={handleCheck}>
          <label className="field-label" htmlFor="website-url">
            Website to check
          </label>
          <div className="field-row">
            <input
              id="website-url"
              name="website-url"
              type="text"
              placeholder="example.com"
              value={websiteUrl}
              onChange={(event) => setWebsiteUrl(event.target.value)}
            />
            <button type="submit" disabled={isChecking}>
              {isChecking ? "Checking..." : "Check website"}
            </button>
          </div>
        </form>

        {pageError ? <p className="error-banner">{pageError}</p> : null}

        {manualResult ? (
          <article
            className={`result-card result-card--${verdictTone[manualResult.verdict]}`}
          >
            <div>
              <p className="result-label">Current result</p>
              <h2>{verdictCopy[manualResult.verdict]}</h2>
              <p>{manualResult.message}</p>
            </div>
            <dl className="result-meta">
              <div>
                <dt>Website</dt>
                <dd>
                  {manualResult.normalizedUrl
                    ? formatDisplayUrl(manualResult.normalizedUrl)
                    : stripWwwPrefix(manualResult.url)}
                </dd>
              </div>
              <div>
                <dt>Checked at</dt>
                <dd>{formatTimestamp(manualResult.checkedAt)}</dd>
              </div>
              <div>
                <dt>Response time</dt>
                <dd>
                  {manualResult.responseTimeMs
                    ? `${manualResult.responseTimeMs} ms`
                    : "N/A"}
                </dd>
              </div>
            </dl>
            {canAddCheckedWebsite ? (
              <button
                className="secondary-button"
                type="button"
                onClick={handleAddMonitor}
                disabled={isAddingMonitor}
              >
                {isAddingMonitor ? "Adding..." : "Add to monitored websites"}
              </button>
            ) : null}
          </article>
        ) : null}
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Monitoring board</p>
            <h2>Monitored websites</h2>
          </div>
          <p className="section-copy">
            Each website is rechecked every 30 seconds and keeps a rolling
            5-minute history.
          </p>
        </div>

        {monitors.length === 0 ? (
          <p className="empty-state">
            No monitored websites yet. Check a website above and add it to start
            tracking uptime.
          </p>
        ) : (
          <div className="monitor-grid">
            {monitors.map((monitor) => (
              <article key={monitor.id} className="monitor-card">
                <div className="monitor-header">
                  <div>
                    <h3>{stripWwwPrefix(monitor.hostname)}</h3>
                    <p>{formatDisplayUrl(monitor.normalizedUrl)}</p>
                  </div>
                  <div className="monitor-actions">
                    <span
                      className={`pill pill--${verdictTone[monitor.latestResult.verdict]}`}
                    >
                      {verdictCopy[monitor.latestResult.verdict]}
                    </span>
                    <button
                      className="tertiary-button"
                      type="button"
                      onClick={() => void handleRemoveMonitor(monitor.id)}
                      disabled={removingMonitorId === monitor.id}
                    >
                      {removingMonitorId === monitor.id
                        ? "Removing..."
                        : "Remove"}
                    </button>
                  </div>
                </div>

                <div className="metric-row">
                  <div>
                    <p className="metric-label">Uptime</p>
                    <p className="metric-value">
                      {monitor.uptimePercentage.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="metric-label">Latest check</p>
                    <p className="metric-value metric-value--small">
                      {formatTimestamp(monitor.latestResult.checkedAt)}
                    </p>
                  </div>
                </div>

                <p className="monitor-message">
                  {monitor.latestResult.message}
                </p>
                <HistoryBar results={monitor.recentResults} />
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
