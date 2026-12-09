/** Browser-side helpers shared by the interactive components. */

export function timeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** POSTs JSON and returns the parsed body, or throws an Error carrying the server's message. */
export async function postJson<T>(url: string, body: Record<string, unknown> = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, timeZone: timeZone() }),
    });
  } catch {
    throw new Error("Can't reach Date Night. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? "Something went wrong. Try again.");
  }
  return data as T;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}
