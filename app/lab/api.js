// Shared helper for calling a demo's API.
//
// - Times out after `timeoutMs` so a stuck request never hangs the page.
// - Calls `onSlow()` after `slowMs` so the demo can say it's waking up
//   (a serverless function that hasn't run recently takes a few seconds).
// - Turns errors into friendly messages; the API's own `message` is used
//   when it sends one (for example "There aren't enough seats").

export class DemoError extends Error {}

export async function callDemoApi(url, body, { timeoutMs = 30000, slowMs = 2500, onSlow, signal } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort("timeout"), timeoutMs);
  const slow = onSlow ? setTimeout(onSlow, slowMs) : null;
  if (signal) signal.addEventListener("abort", () => controller.abort("cancelled"));

  const started = performance.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      /* not JSON */
    }
    if (!res.ok) {
      if (res.status === 429) throw new DemoError("Too many runs in a short time. Wait a minute and try again.");
      throw new DemoError((data && data.message) || `The demo couldn't finish (error ${res.status}).`);
    }
    return { data, ms: Math.round(performance.now() - started) };
  } catch (e) {
    if (e instanceof DemoError) throw e;
    if (controller.signal.aborted && controller.signal.reason === "timeout") {
      throw new DemoError("The demo took too long to answer. Try again in a moment.");
    }
    if (controller.signal.aborted) throw new DemoError("Cancelled.");
    throw new DemoError("Couldn't reach the demo. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
    if (slow) clearTimeout(slow);
  }
}
