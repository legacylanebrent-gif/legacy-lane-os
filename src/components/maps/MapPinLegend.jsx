import React from 'react';
import { PIN_LEGEND } from './mapPins';

// One line at every width: the labels never wrap, the row scrolls sideways on a
// phone instead of stacking into three tall lines under the map.
export default function MapPinLegend({ className = '' }) {
  return (
    <div
      className={`mt-3 flex flex-nowrap items-center gap-3 overflow-x-auto whitespace-nowrap text-[11px] leading-none text-slate-500 sm:justify-center sm:gap-6 sm:text-xs ${className}`}
    >
      {PIN_LEGEND.map((pin) => (
        <div key={pin.label} className="flex shrink-0 items-center gap-1">
          <img src={pin.img} alt="" className="w-2.5 h-4 object-contain sm:w-3.5 sm:h-5" />
          <span>{pin.label}</span>
        </div>
      ))}
    </div>
  );
}