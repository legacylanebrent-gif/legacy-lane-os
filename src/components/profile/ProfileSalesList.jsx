import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { createPageUrl } from '@/utils';
import { Badge } from '@/components/ui/badge';
import { getSaleDisplayStatus } from '@/components/estate/getSaleDisplayStatus';
import { ChevronDown, ChevronUp, MapPin, Calendar, Eye } from 'lucide-react';

const FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800';

function photoUrl(sale) {
  const first = sale.images?.[0];
  if (!first) return FALLBACK_PHOTO;
  return typeof first === 'string' ? first : first.url || FALLBACK_PHOTO;
}

function addressLine(sale) {
  const a = sale.property_address;
  if (!a) return null;
  const cityLine = [a.city, a.state].filter(Boolean).join(', ');
  return [a.street, cityLine, a.zip].filter(Boolean).join(', ');
}

function statusBadge(sale) {
  const status = getSaleDisplayStatus(sale);
  const label = status.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const color = status === 'active'
    ? 'bg-green-100 text-green-700'
    : status === 'upcoming'
      ? 'bg-blue-100 text-blue-700'
      : status === 'completed'
        ? 'bg-purple-100 text-purple-700'
        : 'bg-slate-100 text-slate-700';
  return <Badge className={color}>{label}</Badge>;
}

function SaleRow({ sale }) {
  const address = addressLine(sale);
  return (
    <Link
      to={createPageUrl('MySales')}
      className="flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 transition-colors"
    >
      <img
        src={photoUrl(sale)}
        alt={sale.title || 'Sale photo'}
        className="h-14 w-14 rounded object-cover flex-shrink-0"
        style={{ transform: `rotate(${typeof sale.images?.[0]?.rotation === 'number' ? sale.images[0].rotation : 0}deg)` }}
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-sm truncate">{sale.title || 'Untitled sale'}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-0.5">
          {address && (
            <span className="inline-flex items-center gap-1 min-w-0">
              <MapPin className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{address}</span>
            </span>
          )}
          {sale.sale_dates?.[0]?.date && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {format(new Date(`${sale.sale_dates[0].date}T00:00:00`), 'MMM d, yyyy')}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {sale.views || 0}
          </span>
        </div>
      </div>
      <div className="flex-shrink-0">{statusBadge(sale)}</div>
    </Link>
  );
}

export default function ProfileSalesList({ sales }) {
  const [showCompleted, setShowCompleted] = useState(false);

  const current = sales.filter((sale) => getSaleDisplayStatus(sale) !== 'completed');
  const completed = sales.filter((sale) => getSaleDisplayStatus(sale) === 'completed');

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-2">Not completed ({current.length})</h3>
        {current.length > 0 ? (
          <div className="space-y-2">
            {current.map((sale) => <SaleRow key={sale.id} sale={sale} />)}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No open sales right now.</p>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowCompleted((v) => !v)}
          className="flex items-center gap-2 w-full text-left py-2.5 px-3 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-colors"
        >
          {showCompleted ? <ChevronUp className="w-4 h-4 text-purple-600" /> : <ChevronDown className="w-4 h-4 text-purple-600" />}
          <span className="text-sm font-semibold text-purple-800">Completed ({completed.length})</span>
          <span className="text-xs text-purple-500 ml-1">— click to {showCompleted ? 'collapse' : 'expand'}</span>
        </button>
        {showCompleted && (
          <div className="space-y-2 mt-2">
            {completed.length > 0
              ? completed.map((sale) => <SaleRow key={sale.id} sale={sale} />)
              : <p className="text-xs text-slate-500">No completed sales yet.</p>}
          </div>
        )}
      </div>
    </div>
  );
}