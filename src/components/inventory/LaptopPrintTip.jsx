import React from 'react';
import { Laptop } from 'lucide-react';

/** Encourages operators to print tags on site from a laptop plugged into the label printer. */
export default function LaptopPrintTip() {
  return (
    <div className="flex gap-2 rounded-lg border border-cyan-200 bg-cyan-50 p-3 text-left text-xs text-cyan-900">
      <Laptop className="w-4 h-4 flex-shrink-0" />
      <div className="space-y-1">
        <p className="font-semibold">Tip: bring a laptop on site to print tags</p>
        <p>
          Plug your SUPVAN T50M into a Windows laptop with its USB cable, open this sale and click Print.
          Choose the SUPVAN printer and the 50 × 80 mm label. The laptop needs internet, such as your phone's hotspot.
        </p>
        <a
          href="https://global.supvan.com/pages/download"
          target="_blank"
          rel="noreferrer"
          className="inline-block font-semibold underline"
        >
          Get the printer driver (set up before sale day)
        </a>
      </div>
    </div>
  );
}