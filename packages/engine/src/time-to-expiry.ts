const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parses an expiry date string (YYYY-MM-DD) into a UTC timestamp
 * corresponding to 15:30:00 IST on that date, independent of local timezone.
 */
export function parseExpiry1530IstUtcMs(expiryDateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expiryDateStr.trim());
  if (!match) {
    throw new Error(
      `Invalid expiry date format "${expiryDateStr}". Expected YYYY-MM-DD.`,
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  // 15:30 IST = 10:00 UTC
  const utcMs = Date.UTC(year, month - 1, day, 15, 30, 0, 0) - IST_OFFSET_MS;
  if (!Number.isFinite(utcMs)) {
    throw new Error(`Invalid expiry date "${expiryDateStr}".`);
  }
  return utcMs;
}

/**
 * Calculates time to expiry T = (Calendar days remaining) / 365
 * from snapshotTime to 15:30 IST on the expiry date.
 * Rejects snapshots at or after expiry.
 */
export function calculateTimeToExpiry(
  snapshotTime: Date | string,
  expiryDateStr: string,
): number {
  const snapshotMs =
    snapshotTime instanceof Date
      ? snapshotTime.getTime()
      : new Date(snapshotTime).getTime();

  if (!Number.isFinite(snapshotMs)) {
    throw new Error('Invalid snapshotTime provided.');
  }

  const expiryMs = parseExpiry1530IstUtcMs(expiryDateStr);
  const diffMs = expiryMs - snapshotMs;

  if (diffMs <= 0) {
    throw new Error(
      `Snapshot time is at or after expiry (${expiryDateStr} 15:30 IST).`,
    );
  }

  const calendarDaysRemaining = diffMs / MS_PER_DAY;
  return calendarDaysRemaining / 365;
}
