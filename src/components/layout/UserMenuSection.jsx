import React from 'react';
import { DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

/**
 * One labeled group inside the account menu: a divider, a small uppercase
 * category name, then the menu items that belong to it.
 */
export default function UserMenuSection({ label, children }) {
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="px-2 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </DropdownMenuLabel>
      {children}
    </>
  );
}