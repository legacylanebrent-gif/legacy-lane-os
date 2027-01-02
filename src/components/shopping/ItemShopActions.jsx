import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { addItemToCart, addItemToWishlist } from '@/lib/buyerCart';
import { cartClosedReason } from '@/lib/saleItemAccess';

/** Wishlist and cart buttons shown on an item's page (where its QR code leads). */
export default function ItemShopActions({ item, sale, user }) {
  const [wished, setWished] = useState(false);
  const [inCart, setInCart] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const closedReason = cartClosedReason(item, sale);

  useEffect(() => {
    if (!user) return;
    base44.entities.SaleWishlistItem.filter({ user_id: user.id, item_id: item.id })
      .then((rows) => setWished(rows.length > 0));
    base44.entities.Cart.filter({ user_id: user.id })
      .then(([cart]) => setInCart(!!cart?.items?.some((line) => line.item_id === item.id)));
  }, [user?.id, item.id]);

  const run = async (action, done) => {
    if (!user) return base44.auth.redirectToLogin(window.location.href);
    setBusy(true);
    setError('');
    try {
      await action(user.id, item);
      done(true);
    } catch {
      setError('That did not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Button variant="outline" className="h-12 gap-2" disabled={busy || wished} onClick={() => run(addItemToWishlist, setWished)}>
          <Heart className={`w-5 h-5 ${wished ? 'fill-current text-orange-600' : ''}`} />
          {wished ? 'In Your Wishlist' : 'Add to Wishlist'}
        </Button>
        <Button className="h-12 gap-2 bg-cyan-600 hover:bg-cyan-700" disabled={busy || inCart || !!closedReason} onClick={() => run(addItemToCart, setInCart)}>
          <ShoppingCart className="w-5 h-5" />
          {inCart ? 'In Your Cart' : 'Add to Cart'}
        </Button>
      </div>
      {closedReason && <p className="text-sm text-slate-500">{closedReason}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {user && (
        <div className="flex gap-4 text-sm text-cyan-700 underline">
          <Link to="/MyWishlist">View my wishlist</Link>
          <Link to="/ScanAndCart">View my cart</Link>
        </div>
      )}
    </div>
  );
}