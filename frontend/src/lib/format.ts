// SQLite stores UTC as "YYYY-MM-DD HH:MM:SS.fff" with no timezone marker, so add one.
export function formatDate(sqliteTimestamp: string) {
  const date = new Date(`${sqliteTimestamp.replace(" ", "T")}Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
