import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, ShoppingCart, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import MessageModal from '@/components/messaging/MessageModal';
import { itemPageImages } from '@/lib/itemPageImages';
import { canSeeItemPrice, cartClosedReason, sellerIdFor } from '@/lib/saleItemAccess';

/** One sale's wishlist items, with one message to the seller covering all of them. */
export default function WishlistSaleGroup({ sale, rows, user, cartIds, onAddToCart, onRemove }) {
  const [messaging, setMessaging] = useState(false);
  const first = rows.find((row) => row.item)?.item;
  const sellerId = sellerIdFor(first, sale);
  const title = sale?.title || (first?.estate_sale_id ? 'Upcoming sale' : 'Other items');
  const list = rows
    .map((row) => `- ${row.entry.item_title}: ${window.location.origin}/ItemDetail?itemId=${row.entry.item_id}`)
    .join('\n');

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {rows.map(({ entry, item }) => (
          <div key={entry.id} className="flex items-center gap-3 border-t border-slate-200 pt-3">
            {item && itemPageImages(item)[0] && (
              <img src={itemPageImages(item)[0]} alt="" className="w-16 h-16 rounded object-cover flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <Link to={`/ItemDetail?itemId=${entry.item_id}`} className="font-medium text-slate-900 line-clamp-2">
                {entry.item_title}
              </Link>
              <p className="text-sm text-slate-600">
                {!item ? 'No longer listed' : canSeeItemPrice(item, sale, user) ? `$${item.price?.toLocaleString()}` : 'Contact seller for price'}
              </p>
            </div>
            {item && !cartClosedReason(item, sale) && (
              <Button size="sm" variant="outline" disabled={cartIds.has(item.id)} onClick={() => onAddToCart(item)}>
                <ShoppingCart className="w-4 h-4" /> {cartIds.has(item.id) ? 'In cart' : 'Add'}
              </Button>
            )}
            <Button size="icon" variant="ghost" aria-label="Remove from wishlist" onClick={() => onRemove(entry)}>
              <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
          </div>
        ))}
        {sellerId && (
          <Button onClick={() => setMessaging(true)} className="w-full gap-2 bg-orange-600 hover:bg-orange-700">
            <MessageSquare className="w-4 h-4" /> Ask Seller About This Whole List
          </Button>
        )}
        {messaging && (
          <MessageModal
            open
            onClose={() => setMessaging(false)}
            recipient={{ id: sellerId, full_name: sale?.operator_name || first?.seller_name || 'Seller' }}
            relatedEntity={sale ? { type: 'EstateSale', id: sale.id, title: `Wishlist for ${title}` } : undefined}
            initialMessage={`Hello, could you send me details and pricing for these items on my wishlist?\n${list}`}
          />
        )}
      </CardContent>
    </Card>
  );
}