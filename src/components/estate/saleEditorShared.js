// Chapter 3 P1 — extracted from SaleEditor to keep the page within maintainable size.
export const SALE_STATUSES = ['draft', 'upcoming', 'active', 'completed', 'archived'];

export const formatTimeAMPM = (timeStr) => {
  if (!timeStr) return '';
  const raw = String(timeStr).trim();
  // Some sales were saved with a clock time that already carries AM/PM ("9:00 AM").
  // Keep it as it is instead of re-parsing the suffix as minutes (which showed NaN).
  const already = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])$/);
  if (already) return `${Number(already[1])}:${already[2]} ${already[3].toUpperCase()}`;
  const [h, m] = raw.split(':').map(Number);
  if (!Number.isFinite(h)) return raw;
  const mins = Number.isFinite(m) ? m : 0;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(mins).padStart(2, '0')} ${ampm}`;
};