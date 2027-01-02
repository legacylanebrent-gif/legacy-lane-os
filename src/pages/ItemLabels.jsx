import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import PrintLabelsButton from '@/components/inventory/PrintLabelsButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, QrCode } from 'lucide-react';
import { asList } from '@/components/equipment/equipmentModel';
import BulkPriceChange from '@/components/inventory/BulkPriceChange';
import LaptopPrintTip from '@/components/inventory/LaptopPrintTip';
import sortByPhotoOrder from '@/lib/sortByPhotoOrder';

// Chapter 8 P1 — ITEM QR LABEL GENERATOR. Closes the loop the scanners already
// support: the QR payload is the SAME format Scan & Cart / signs already use
// (<origin>/ItemDetail?itemId=<id>). Labels encode ONLY the stable public item
// id — no seller info, research flags, display attention, security or cost.
export default function ItemLabels() {
  const navigate = useNavigate();
  const [sale, setSale] = useState(null);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState({});
  const [includePrice, setIncludePrice] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const saleId = params.get('saleId');
      if (!saleId) { navigate(createPageUrl('MySales')); return; }
      const saleData = asList(await base44.entities.EstateSale.filter({ id: saleId }));
      if (saleData.length === 0) { navigate(createPageUrl('MySales')); return; }
      setSale(saleData[0]);
      const itemData = sortByPhotoOrder(asList(await base44.entities.Item.filter({ estate_sale_id: saleId })), saleData[0].images);
      setItems(itemData);
      // "Select tags to print" starts with nothing ticked.
      const pick = params.get('pick') === '1';
      setSelected(Object.fromEntries(itemData.map(i => [i.id, !pick])));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Refreshes the list without resetting which items are ticked.
  const reloadPrices = async () => {
    setItems(sortByPhotoOrder(asList(await base44.entities.Item.filter({ estate_sale_id: sale.id })), sale.images));
  };

  if (loading) {
    return <div className="p-8 animate-pulse"><div className="h-8 bg-slate-200 rounded w-1/4 mb-4"></div><div className="h-64 bg-slate-200 rounded"></div></div>;
  }
  if (!sale) return <div className="p-8 text-slate-500">Sale not found.</div>;

  const selectedCount = Object.values(selected).filter(Boolean).length;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <Button variant="ghost" onClick={() => navigate(createPageUrl('MySales'))} className="text-slate-600 hover:text-slate-900 -ml-2">
            <ArrowLeft className="w-4 h-4 mr-2" />Back to Sales
          </Button>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 break-words">{sale.title}</h1>
          <p className="text-slate-600">Item QR labels — 2″ × 3-1/8″ labels</p>
        </div>
        <div className="flex flex-col items-stretch sm:items-end gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <Checkbox checked={includePrice} onCheckedChange={v => setIncludePrice(!!v)} />Include price on labels
          </label>
          <PrintLabelsButton
            key={JSON.stringify([includePrice, items.filter(i => selected[i.id]).map(i => i.id)])}
            items={items.filter(i => selected[i.id])}
            zones={sale.prep_zones}
            includePrice={includePrice}
          />
        </div>
      </div>

      <LaptopPrintTip />

      <Card>
        <CardContent className="p-4 space-y-2">
          <p className="text-xs text-slate-500">
            Each label encodes only the item's public page link (the same format the Scan &amp; Cart scanner reads). No seller information, research flags, display attention, security notes, or costs are encoded.
          </p>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Checkbox
              checked={selectedCount === items.length && items.length > 0}
              onCheckedChange={v => setSelected(Object.fromEntries(items.map(i => [i.id, !!v])))}
            />Select all ({items.length})
          </label>
        </CardContent>
      </Card>

      <BulkPriceChange saleId={sale.id} itemIds={items.filter(i => selected[i.id]).map(i => i.id)} onChanged={reloadPrices} />

      {items.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-slate-500">No items on this sale yet.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <label key={item.id} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg">
              <Checkbox checked={!!selected[item.id]} onCheckedChange={v => setSelected(s => ({ ...s, [item.id]: !!v }))} />
              <QrCode className="w-4 h-4 text-slate-400" />
              <span className="flex-1 min-w-0 text-sm font-medium text-slate-900 break-words">{item.title}</span>
              {item.price != null && <Badge variant="outline">${Number(item.price).toFixed(2)}</Badge>}
              <Badge className={item.status === 'sold' ? 'bg-slate-200 text-slate-600' : 'bg-green-100 text-green-700'}>{item.status}</Badge>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}