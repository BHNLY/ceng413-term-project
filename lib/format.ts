// Bütün saatler, bilgisayarın saat diliminden bağımsız olarak İstanbul saatiyle yazılır.
const zone = { timeZone: 'Europe/Istanbul' } as const;
const clock = new Intl.DateTimeFormat('tr-TR', { ...zone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const shortClock = new Intl.DateTimeFormat('tr-TR', { ...zone, hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat('tr-TR', { ...zone, day: 'numeric', month: 'long' });
const dayClock = new Intl.DateTimeFormat('tr-TR', {
  ...zone, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

export const formatClock = (time: number) => clock.format(time);
export const formatShortClock = (time: number) => shortClock.format(time);
export const formatDay = (time: number) => day.format(time);
export const formatDayClock = (time: number) => dayClock.format(time);

// 22.4 -> "22,4"; ölçüm yoksa "–"
export const formatNumber = (value: number | null | undefined) =>
  value == null ? '–' : value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
