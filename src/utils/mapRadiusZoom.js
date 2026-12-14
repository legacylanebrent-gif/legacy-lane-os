// How far a map looks is decided by the search radius the user picked.
// 25 miles — the app default — sits at zoom 12, and each doubling of the
// radius pulls the map out one step (50 → 11, 100 → 10, 10 → 13, 5 → 14).
export const zoomForRadius = (miles) => {
  const radius = Number(miles) > 0 ? Number(miles) : 25;
  return Math.max(3, Math.min(15, Math.round(12 - Math.log2(radius / 25))));
};

// Zoom-out limit that keeps the chosen radius usable but still lets the
// visitor pull back a couple of steps to see neighbouring areas.
export const minZoomForRadius = (miles) => Math.max(3, zoomForRadius(miles) - 2);

export default zoomForRadius;