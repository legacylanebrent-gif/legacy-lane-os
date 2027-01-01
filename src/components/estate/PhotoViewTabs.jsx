import React from 'react';
import { Images, Tag } from 'lucide-react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';

const VIEWS = [
  { value: 'thumbnails', label: 'Thumbnails', icon: Images },
  { value: 'descriptions', label: 'Descriptions & Pricing', icon: Tag },
];

/** Folder-style tabs for the two photo views, tinted so both read as clickable. */
export default function PhotoViewTabs() {
  return (
    <TabsList className="flex w-full h-auto items-end gap-1.5 rounded-none border-b-2 border-orange-600 bg-transparent p-0">
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <TabsTrigger
          key={value}
          value={value}
          className="flex-1 min-h-11 gap-1.5 whitespace-normal rounded-b-none rounded-t-xl border border-b-0 border-orange-300 bg-orange-100 px-2 py-2.5 text-xs sm:text-sm font-semibold leading-tight text-orange-800 hover:bg-orange-200 data-[state=active]:border-orange-600 data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-md"
        >
          <Icon className="w-4 h-4 flex-shrink-0" />
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}