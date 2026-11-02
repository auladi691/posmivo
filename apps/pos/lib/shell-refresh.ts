/** Refresh UI independently of catalog/transaction revisions. Never block an
 * offline cold start indefinitely or reload a working screen automatically. */
export async function waitForStartupShell(
  refresh: Promise<unknown>,
  deadlineMs = 2000,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      refresh.catch(() => undefined),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, deadlineMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
