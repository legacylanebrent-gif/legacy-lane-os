import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import WishlistSaleGroup from '@/components/shopping/WishlistSaleGroup';
import { addItemToCart } from '@/lib/buyerCart';
import { withPriceSettings } from '@/lib/saleItemAccess';

export default function MyWishlist() {
  const [data, setData] = useState(null);

  const load = async () => {
    const user = await base44.auth.me();
    const [entries, [cart]] = await Promise.all([
      base44.entities.SaleWishlistItem.filter({ user_id: user.id }, '-created_date', 200),
      base44.entities.Cart.filter({ user_id: user.id }),
    ]);
    const items = entries.length
      ? await base44.entities.Item.filter({ id: { $in: entries.map((e) => e.item_id) } }, '-created_date', 200)
      : [];
    const saleIds = [...new Set(entries.map((e) => e.sale_id).filter(Boolean))];
    const sales = await withPriceSettings(saleIds.length ? await base44.entities.EstateSale.filter({ id: { $in: saleIds } }) : []);
    setData({ user, entries, items, sales, cartIds: new Set((cart?.items || []).map((l) => l.item_id)) });
  };

  useEffect(() => { load(); }, []);

  if (!data) {
    return (
      <div className="flex justify-center p-16">
        <div className="animate-spin w-8 h-8 border-4 border-slate-200 border-t-orange-600 rounded-full" />
      </div>
    );
  }

  const groups = {};
  data.entries.forEach((entry) => {
    const item = data.items.find((i) => i.id === entry.item_id);
    (groups[entry.sale_id || ''] ||= []).push({ entry, item });
  });

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-serif font-bold text-slate-900">My Wishlist</h1>
        <Button variant="outline" asChild><Link to="/ScanAndCart">View my cart</Link></Button>
      </div>
      {data.entries.length === 0 && (
        <p className="text-slate-600 py-8 text-center">Nothing saved yet. Scan an item's QR code and tap Add to Wishlist.</p>
      )}
      {Object.entries(groups).map(([saleId, rows]) => (
        <WishlistSaleGroup
          key={saleId}
          sale={data.sales.find((s) => s.id === saleId) || null}
          rows={rows}
          user={data.user}
          cartIds={data.cartIds}
          onAddToCart={async (item) => { await addItemToCart(data.user.id, item); await load(); }}
          onRemove={async (entry) => { await base44.entities.SaleWishlistItem.delete(entry.id); await load(); }}
        />
      ))}
    </div>
  );
}