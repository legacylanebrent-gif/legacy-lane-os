// The check-in types a customer can record, and the points each one earns.
// Points are fixed per type: the customer never types a number, and the server
// awards the same value from the saved record's type (see completeRewardAction).
export const CHECK_IN_TYPES = [
  {
    value: 'sale_visit',
    label: 'Estate Sale Visit',
    points: 10,
    hint: 'A sale listed on EstateSalen.',
  },
  {
    value: 'event_attendance',
    label: 'Event Attendance',
    points: 15,
    hint: 'Trade show, flea market, or VIP event.',
  },
  {
    value: 'shop_visit',
    label: 'Antique or Retail Shop Visit',
    points: 5,
    hint: 'An antique mall, thrift store, or retail shop.',
  },
];

export function pointsForCheckInType(type) {
  const match = CHECK_IN_TYPES.find((entry) => entry.value === type);
  return match ? match.points : 0;
}