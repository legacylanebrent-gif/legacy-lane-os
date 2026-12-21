import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, BarChart3, ListChecks, Package, Receipt, FileText, Trash } from 'lucide-react';

const FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800';

// A sale is finished once its closeout has been approved, or it was archived.
function isFinished(sale) {
  return sale.status === 'archived' || !!sale.transition?.transition_completed_at;
}

function photoUrl(sale) {
  const first = sale.images?.[0];
  if (!first) return FALLBACK_PHOTO;
  return typeof first === 'string' ? first : first.url || FALLBACK_PHOTO;
}

function fullAddress(sale) {
  const a = sale.property_address;
  if (!a) return '—';
  const cityLine = [a.city, a.state].filter(Boolean).join(', ');
  return [a.street, cityLine, a.zip].filter(Boolean).join(' · ') || '—';
}

function dateRange(sale) {
  const dates = (sale.sale_dates || []).filter((d) => d?.date).sort((a, b) => a.date.localeCompare(b.date));
  if (!dates.length) return '—';
  const first = format(new Date(`${dates[0].date}T00:00:00`), 'MMM d, yyyy');
  if (dates.length === 1) return first;
  return `${first} – ${format(new Date(`${dates[dates.length - 1].date}T00:00:00`), 'MMM d, yyyy')}`;
}

function SalesTable({ sales, onDelete, onExpenses }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2 font-semibold">Photo</th>
            <th className="px-3 py-2 font-semibold">Sale</th>
            <th className="px-3 py-2 font-semibold">Address</th>
            <th className="px-3 py-2 font-semibold">Dates</th>
            <th className="px-3 py-2 font-semibold text-right">Revenue</th>
            <th className="px-3 py-2 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sales.map((sale) => (
            <tr key={sale.id} className="hover:bg-slate-50 align-middle">
              <td className="px-3 py-2">
                <img
                  src={photoUrl(sale)}
                  alt={sale.title || 'Sale photo'}
                  className="h-12 w-12 rounded object-cover"
                  style={{ transform: `rotate(${typeof sale.images?.[0]?.rotation === 'number' ? sale.images[0].rotation : 0}deg)` }}
                />
              </td>
              <td className="px-3 py-2">
                <div className="font-semibold text-slate-800">{sale.title || 'Untitled sale'}</div>
                <div className="text-xs text-slate-500">{sale.operator_name || ''}</div>
              </td>
              <td className="px-3 py-2 text-xs text-slate-600">{fullAddress(sale)}</td>
              <td className="px-3 py-2 text-xs text-slate-600">{dateRange(sale)}</td>
              <td className="px-3 py-2 text-right text-xs font-semibold text-emerald-700">
                ${(sale.actual_revenue || 0).toLocaleString()}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                    <Link to={createPageUrl('EstateSaleDetail') + '?id=' + sale.id} title="View sale info and photos">
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                    <Link to={createPageUrl('SaleStatistics') + '?saleId=' + sale.id} title="Statistics">
                      <BarChart3 className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                    <Link to={createPageUrl('SaleCloseout') + '?saleId=' + sale.id} title="Closeout">
                      <ListChecks className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                    <Link to={createPageUrl('SaleInventory') + '?id=' + sale.id} title="Inventory">
                      <Package className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                    <Link to={createPageUrl('SaleContracts') + '?saleId=' + sale.id} title="Contracts">
                      <FileText className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onExpenses(sale)} title="Expenses">
                    <Receipt className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:bg-red-50" onClick={() => onDelete(sale.id)} title="Delete">
                    <Trash className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function CompletedSalesSection({ sales, onDelete, onExpenses }) {
  const finished = sales.filter(isFinished);
  const open = sales.filter((sale) => !isFinished(sale));

  return (
    <div className="mt-6 space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <h2 className="font-semibold text-purple-800">Completed ({finished.length})</h2>
          <Badge className="bg-purple-100 text-purple-700">Closed out</Badge>
        </div>
        {finished.length > 0 ? (
          <SalesTable sales={finished} onDelete={onDelete} onExpenses={onExpenses} />
        ) : (
          <p className="text-sm text-slate-500">No sales have been closed out yet.</p>
        )}
      </div>

      <div>
        <div className="flex items-center gap-2 mb-2">
          <h2 className="font-semibold text-amber-800">Not completed ({open.length})</h2>
          <Badge className="bg-amber-100 text-amber-700">Closeout still open</Badge>
        </div>
        {open.length > 0 ? (
          <SalesTable sales={open} onDelete={onDelete} onExpenses={onExpenses} />
        ) : (
          <p className="text-sm text-slate-500">Every completed sale is closed out.</p>
        )}
      </div>
    </div>
  );
}