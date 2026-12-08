import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Edit3, Eye, EyeOff, MapPin, DollarSign, Package, Trash2 } from 'lucide-react';

const formatCurrency = (val) => (val ? `$${parseFloat(val).toLocaleString()}` : '—');

/**
 * One item the buyer is hunting for. Collapsed by default — buyers usually keep
 * a long hunt list, so each card shows only its name, status and a one-line
 * summary until the buyer opens it.
 */
export default function WantedItemCard({ item, onToggleVisibility, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);

  const budget = item.budget_min || item.budget_max
    ? `${item.budget_min ? formatCurrency(item.budget_min) : '—'} – ${item.budget_max ? formatCurrency(item.budget_max) : '—'}`
    : '';
  const summary = [item.brand, item.category, budget].filter(Boolean).join(' · ');

  return (
    <div className="bg-white border rounded-lg hover:border-orange-200 transition-colors">
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex-1 min-w-0 text-left"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-semibold text-slate-800 text-sm break-words">{item.title}</h4>
            <Badge className={item.status === 'active' ? 'bg-green-100 text-green-700' : item.status === 'fulfilled' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}>
              {item.status}
            </Badge>
            {!item.public_visibility && (
              <Badge variant="outline" className="text-slate-400 border-slate-300 gap-1">
                <EyeOff className="w-3 h-3" /> Private
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
            {summary || 'Tap for details'}
          </p>
        </button>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          <Button variant="ghost" size="icon" onClick={() => onToggleVisibility(item)} title={item.public_visibility ? 'Make private' : 'Make public'}>
            {item.public_visibility ? <Eye className="w-4 h-4 text-slate-400" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onEdit(item)} title="Edit">
            <Edit3 className="w-4 h-4 text-slate-400" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(item)} title="Remove">
            <Trash2 className="w-4 h-4 text-red-400" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} title={open ? 'Hide details' : 'Show details'}>
            {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="px-3 pb-3 pt-2 border-t border-slate-100 space-y-2">
          {item.image_urls && item.image_urls.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {item.image_urls.map((url, idx) => (
                <img key={idx} src={url} alt={`Item ${idx + 1}`} className="w-16 h-16 object-cover rounded border flex-shrink-0" />
              ))}
            </div>
          )}
          {item.description && (
            <p className="text-sm text-slate-500">{item.description}</p>
          )}
          <div className="flex flex-wrap gap-3 text-xs text-slate-400">
            {item.brand && <span className="flex items-center gap-1"><Package className="w-3 h-3" />{item.brand}</span>}
            {item.category && <span>{item.category}</span>}
            {item.subcategory && <span className="text-amber-600">{item.subcategory}</span>}
            {item.era && <Badge variant="secondary" className="text-xs font-normal">{item.era}</Badge>}
            {item.condition !== 'any' && <span className="capitalize">{item.condition?.replace(/_/g, ' ')}</span>}
            {(item.budget_min || item.budget_max) && (
              <span className="flex items-center gap-1 text-green-600 font-medium">
                <DollarSign className="w-3 h-3" />
                {budget}
              </span>
            )}
            {item.zip_code && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />{item.zip_code} ({item.distance || 50}mi)
              </span>
            )}
            {item.shipping_ok && <Badge variant="secondary" className="text-xs">Shipping OK</Badge>}
            {item.allow_dealer_contact && <Badge className="bg-purple-100 text-purple-700 text-xs">Dealer Contact OK</Badge>}
          </div>
        </div>
      )}
    </div>
  );
}