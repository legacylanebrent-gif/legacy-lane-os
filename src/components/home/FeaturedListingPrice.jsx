import React from 'react';
import useListingPrice from '@/hooks/useListingPrice';

/** A home page listing's price, withheld until 24 hours before its sale. */
export default function FeaturedListingPrice({ item, format }) {
  const price = useListingPrice(item);
  if (!price.ready) return <span />;
  return (
    <span className="text-sm font-bold text-slate-900">
      {price.visible ? format(item.price) : 'Ask for price'}
    </span>
  );
}