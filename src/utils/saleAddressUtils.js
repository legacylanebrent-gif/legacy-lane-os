/**
 * Returns true if the sale address should be visible to consumers/guests.
 * Address is revealed 24 hours before the first sale date/start time, and is
 * hidden again as soon as the sale has ended — only the operator, their team
 * and admins keep seeing it (pass canSeePrivate).
 */
export function isSaleAddressVisible(sale, { canSeePrivate = false } = {}) {
  if (canSeePrivate) return true;
  if (hasSaleEnded(sale)) return false;
  if (!sale?.sale_dates || sale.sale_dates.length === 0) return true;

  // Use the earliest sale date
  const firstDate = sale.sale_dates[0];
  if (!firstDate?.date) return true;

  // Parse date as local time to avoid UTC offset issues
  const [year, month, day] = firstDate.date.split('-').map(Number);
  let startDateTime;
  if (firstDate.start_time) {
    const [hours, minutes] = convertTo24Hour(firstDate.start_time).split(':').map(Number);
    startDateTime = new Date(year, month - 1, day, hours, minutes, 0);
  } else {
    startDateTime = new Date(year, month - 1, day, 0, 0, 0);
  }

  const now = new Date();
  const twentyFourHoursBefore = new Date(startDateTime.getTime() - 24 * 60 * 60 * 1000);
  return now >= twentyFourHoursBefore;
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