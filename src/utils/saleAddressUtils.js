/**
 * Returns true if the sale address should be visible to consumers/guests.
 * Address is revealed 24 hours before the first sale date/start time, and is
 * hidden again as soon as the sale has ended — only the operator, their team
 * and admins keep seeing it (pass canSeePrivate).
 */
export function isSaleAddressVisible(sale, { canSeePrivate = false } = {}) {
  if (canSeePrivate) return true;
  if (hasSaleEnded(sale)) return false;

  // No scheduled start date means there is nothing to open the window against,
  // so the street stays private rather than being shown by default.
  const startDateTime = firstSaleStart(sale);
  if (!startDateTime) return false;

  const now = new Date();
  const twentyFourHoursBefore = new Date(startDateTime.getTime() - 24 * 60 * 60 * 1000);
  return now >= twentyFourHoursBefore;
}

/** Item prices open 24 hours before the sale's first start, and stay open afterwards. */
export function isSalePriceVisible(sale) {
  if (sale?.show_prices_before_sale || hasSaleEnded(sale)) return true;
  const start = firstSaleStart(sale);
  return !!start && Date.now() >= start.getTime() - 24 * 60 * 60 * 1000;
}

/** True once the sale's first scheduled start time has passed. */
export function hasSaleStarted(sale) {
  const start = firstSaleStart(sale);
  return !!start && Date.now() >= start.getTime();
}

/**
 * The moment the sale opens: its earliest scheduled date, at that day's start
 * time (midnight when no time was entered). Null when no usable date exists.
 */
function firstSaleStart(sale) {
  const dated = (sale?.sale_dates || []).filter(d => d?.date).sort((a, b) => a.date.localeCompare(b.date));
  const first = dated[0];
  if (!first) return null;

  // Parse date as local time to avoid UTC offset issues
  const [year, month, day] = first.date.split('-').map(Number);
  if (!year || !month || !day) return null;

  if (first.start_time) {
    const [hours, minutes] = convertTo24Hour(first.start_time).split(':').map(Number);
    return new Date(year, month - 1, day, hours || 0, minutes || 0, 0);
  }
  return new Date(year, month - 1, day, 0, 0, 0);
}

/**
 * True once the sale is over: every sale date has passed, or the sale is
 * marked completed/archived. The address stops being public at that moment.
 */
export function hasSaleEnded(sale) {
  if (sale?.status === 'completed' || sale?.status === 'archived') return true;
  const dates = sale?.sale_dates || [];
  if (dates.length === 0) return false;
  const now = new Date();
  return dates.every(saleDate => {
    if (!saleDate?.date) return false;
    const [year, month, day] = saleDate.date.split('-').map(Number);
    const [hours, minutes] = (saleDate.end_time ? convertTo24Hour(saleDate.end_time) : '23:59').split(':').map(Number);
    return now > new Date(year, month - 1, day, hours, minutes, 0);
  });
}

function convertTo24Hour(time) {
  if (!time) return '00:00';
  if (!time.includes('AM') && !time.includes('PM') && !time.includes('am') && !time.includes('pm')) {
    return time.length >= 4 ? time : time.padStart(5, '0');
  }
  const [t, modifier] = time.split(' ');
  let [hours, minutes] = t.split(':');
  if (modifier?.toUpperCase() === 'PM' && hours !== '12') hours = String(parseInt(hours) + 12);
  if (modifier?.toUpperCase() === 'AM' && hours === '12') hours = '00';
  return `${hours.padStart(2, '0')}:${(minutes || '00').padStart(2, '0')}`;
}