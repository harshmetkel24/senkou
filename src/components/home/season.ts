const events = [
  { theme: "newYear", start: 1230, end: 103 },
  { theme: "christmas", start: 1224, end: 1226 },
] as const;

export function seasonOn(date: Date) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  const event = events.find(({ start, end }) =>
    start > end ? day >= start || day <= end : day >= start && day <= end,
  );
  if (!event) return;
  const year =
    date.getFullYear() + Number(event.start > event.end && day >= event.start);
  return { theme: event.theme, year, key: event.theme + year };
}
