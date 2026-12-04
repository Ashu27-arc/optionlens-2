/**
 * Parses an expiry date string (YYYY-MM-DD) into a UTC timestamp
 * corresponding to 15:30:00 IST on that date, independent of local timezone.
 */
export declare function parseExpiry1530IstUtcMs(expiryDateStr: string): number;
/**
 * Calculates time to expiry T = (Calendar days remaining) / 365
 * from snapshotTime to 15:30 IST on the expiry date.
 * Rejects snapshots at or after expiry.
 */
export declare function calculateTimeToExpiry(snapshotTime: Date | string, expiryDateStr: string): number;
