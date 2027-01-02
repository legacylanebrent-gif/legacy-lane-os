import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { formatPhone } from '@/utils/formatPhone';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import NotificationsDropdown from '@/components/notifications/NotificationsDropdown';
import { 
  ArrowLeft, Heart, Share2, MapPin, Calendar, Tag, Package, Award,
  Image as ImageIcon, ShoppingBag, Phone, Mail, ExternalLink, Edit, Save, X, MessageSquare, LogIn, LogOut, LayoutDashboard
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MessageModal from '@/components/messaging/MessageModal';
import UniversalHeader from '@/components/layout/UniversalHeader';
import SharedFooter from '@/components/layout/SharedFooter';
import { isSaleAddressVisible, hasSaleEnded } from '@/utils/saleAddressUtils';
import { itemPageImages } from '@/lib/itemPageImages';
import { canSeeItemPrice, sellerIdFor, withPriceSettings } from '@/lib/saleItemAccess';
import ItemShopActions from '@/components/shopping/ItemShopActions';
import ContactForPrice from '@/components/shopping/ContactForPrice';
import { format } from 'date-fns';

export default function ItemDetail() {
  const [item, setItem] = useState(null);
  const [sale, setSale] = useState(null);
  const [operator, setOperator] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [relatedItems, setRelatedItems] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', price: 0 });
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
    loadData();
  }, []);

  const checkAuth = async () => {
    try {
      const authenticated = await base44.auth.isAuthenticated();
      setIsAuthenticated(authenticated);
    } catch (error) {
      console.log('Auth check error:', error);
    }
  };

  const loadData = async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const itemId = params.get('itemId');
      
      console.log('ItemDetail - Loading item:', itemId);
      
      if (!itemId) {
        console.error('ItemDetail - No item ID provided');
        setLoading(false);
        return;
      }

      // Load current user
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
        console.log('ItemDetail - User loaded:', user?.id);
      } catch (error) {
        console.log('ItemDetail - User not logged in');
      }

      console.log('ItemDetail - Fetching item data...');
      const itemData = await base44.entities.Item.filter({ id: itemId });
      console.log('ItemDetail - Item data received:', itemData);
      
      if (itemData.length === 0) {
        console.error('ItemDetail - Item not found');
        setLoading(false);
        return;
      }

      const itemRecord = itemData[0];
      setItem(itemRecord);
      setEditForm({
        title: itemRecord.title || '',
        description: itemRecord.description || '',
        price: itemRecord.price || 0
      });

      // Increment view count
      try {
        await base44.entities.Item.update(itemId, {
          views: (itemRecord.views || 0) + 1
        });
      } catch (error) {
        console.log('ItemDetail - Could not update view count:', error);
      }

      // Load sale details
      if (itemRecord.estate_sale_id) {
        console.log('ItemDetail - Loading sale:', itemRecord.estate_sale_id);
        const saleData = await base44.entities.EstateSale.filter({ 
          id: itemRecord.estate_sale_id 
        });
        if (saleData.length > 0) {
          setSale((await withPriceSettings(saleData))[0]);
          
          // Load Estate Sale Company Owner
          if (saleData[0].operator_id) {
            try {
              const operatorData = await base44.entities.User.filter({ 
                id: saleData[0].operator_id 
              });
              if (operatorData.length > 0) {
                setOperator(operatorData[0]);
              }
            } catch (error) {
              console.log('ItemDetail - Could not load operator:', error);
            }
          }

          // Load related items from same sale
          try {
            const allItems = await base44.entities.Item.filter({
              estate_sale_id: itemRecord.estate_sale_id,
              status: ['available', 'pending', 'reserved']
            }, '-created_date', 8);
            
            setRelatedItems(allItems.filter(i => i.id !== itemId).slice(0, 4));
          } catch (error) {
            console.log('ItemDetail - Could not load related items:', error);
          }
        }
      }
      
      console.log('ItemDetail - Data loading complete');
    } catch (error) {
      console.error('ItemDetail - Error loading data:', error);
      alert('Error loading item: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: item.title,
        text: canSeeItemPrice(item, sale, currentUser) ? `Check out ${item.title} - $${item.price}` : `Check out ${item.title}`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  const handleSaveEdit = async () => {
    try {
      await base44.entities.Item.update(item.id, {
        title: editForm.title,
        description: editForm.description,
        price: parseFloat(editForm.price)
      });
      setItem({ ...item, ...editForm, price: parseFloat(editForm.price) });
      setIsEditing(false);
      alert('Item updated successfully!');
    } catch (error) {
      console.error('Error updating item:', error);
      alert('Failed to update item');
    }
  };

  const isOperator = currentUser && sale && currentUser.id === sale.operator_id;

  const formatLabel = (val) => {
    if (!val) return '';
    return val.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const getStatusColor = (status) => {
    const colors = {
      available: 'bg-green-100 text-green-700',
      pending: 'bg-yellow-100 text-yellow-700',
      reserved: 'bg-blue-100 text-blue-700',
      sold: 'bg-slate-100 text-slate-700'
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-12 bg-slate-200 rounded w-1/3"></div>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="h-96 bg-slate-200 rounded"></div>
              <div className="h-96 bg-slate-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50 flex items-center justify-center p-8">
        <Card className="p-12 text-center">
          <p className="text-slate-600 text-lg mb-4">Item not found</p>
          <Button className="bg-orange-600 hover:bg-orange-700" asChild>
            <Link to={createPageUrl('Home')}>Browse All Sales</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const images = itemPageImages(item);
  const priceVisible = canSeeItemPrice(item, sale, currentUser);
  const sellerId = sellerIdFor(item, sale);
  // Shoppers can't read other users' accounts, so fall back to what the sale and item name.
  const seller = operator || (sellerId ? { id: sellerId, full_name: sale?.operator_name || item.seller_name || 'Seller' } : null);
  const contactSeller = () => (currentUser ? setMessageModalOpen(true) : base44.auth.redirectToLogin(window.location.href));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50">
      <UniversalHeader user={currentUser} isAuthenticated={isAuthenticated} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-12 mb-8">
          {/* Image Gallery */}
          <div className="space-y-3">
            <Card className="overflow-hidden">
              <div className="relative h-72 sm:h-96 md:h-[500px] bg-slate-100">
                {images.length > 0 ? (
                  <img
                    src={images[selectedImageIndex]}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <ImageIcon className="w-24 h-24 text-slate-300" />
                  </div>
                )}
                <Badge className={`absolute top-4 left-4 ${getStatusColor(item.status)}`}>
                   {formatLabel(item.status)}
                 </Badge>
              </div>
            </Card>
            
            {/* Thumbnail Gallery */}
            {images.length > 1 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative h-20 rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImageIndex === idx 
                        ? 'border-orange-600 ring-2 ring-orange-200' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${item.title} ${idx + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="space-y-6">
            {isOperator && (
              <Card className="bg-orange-50 border-orange-200">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Edit className="w-4 h-4 text-orange-600" />
                    <span className="text-sm font-medium text-slate-700">You're the Estate Sale Company Owner</span>
                  </div>
                  {!isEditing ? (
                    <Button onClick={() => setIsEditing(true)} size="sm" className="bg-orange-600 hover:bg-orange-700">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Item
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button onClick={handleSaveEdit} size="sm" className="bg-green-600 hover:bg-green-700">
                        <Save className="w-4 h-4 mr-2" />
                        Save
                      </Button>
                      <Button onClick={() => setIsEditing(false)} size="sm" variant="outline">
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div>
              {isEditing ? (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <Label>Item Title *</Label>
                      <Input
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        placeholder="Item title"
                      />
                    </div>
                    <div>
                      <Label>Price *</Label>
                      <Input
                        type="number"
                        value={editForm.price}
                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        placeholder="Item description"
                        rows={6}
                      />
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 mb-3 leading-tight">
                    {item.title}
                  </h1>
                  
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {item.category && (
                      <Badge variant="outline" className="text-xs">
                       <Tag className="w-3 h-3 mr-1" />
                       {formatLabel(item.category)}
                      </Badge>
                      )}
                      {item.brand && (
                      <Badge variant="outline" className="text-xs">
                       <Award className="w-3 h-3 mr-1" />
                       {item.brand}
                      </Badge>
                      )}
                      {item.condition && (
                      <Badge variant="outline" className="text-xs">
                       <Package className="w-3 h-3 mr-1" />
                       {formatLabel(item.condition)}
                      </Badge>
                    )}
                  </div>

                  {priceVisible ? (
                    <div className="text-3xl sm:text-4xl font-bold text-cyan-600 mb-4">
                      ${item.price?.toLocaleString()}
                    </div>
                  ) : (
                    <ContactForPrice onClick={contactSeller} />
                  )}
                  <ItemShopActions item={item} sale={sale} user={currentUser} />
                </>
              )}
            </div>

            {!isEditing && item.description && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-3">Description</h3>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Chapter 17 P1-10/P1-11 — buyer-facing dimensions, components
                and SAFE pickup info, drawn from canonical Item truth (no
                re-entry; no custody/controlled-location/internal notes). */}
            {!isEditing && (
              (item.dimensions && (item.dimensions.height || item.dimensions.width || item.dimensions.depth)) ||
              (item.included_items || []).length > 0 ||
              (item.excluded_items || []).length > 0 ||
              item.pickup_requirements?.scheduled_required
            ) && (
              <Card>
                <CardContent className="p-6 space-y-4">
                  {item.dimensions && (item.dimensions.height || item.dimensions.width || item.dimensions.depth) && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-1">Dimensions</h3>
                      <p className="text-slate-700 text-sm">
                        {['height', 'width', 'depth']
                          .filter(k => item.dimensions[k])
                          .map(k => `${k}: ${item.dimensions[k]}${item.dimensions.unit === 'cm' ? ' cm' : '"'}`)
                          .join(' · ')}
                      </p>
                    </div>
                  )}
                  {(item.included_items || []).length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-1">What's included</h3>
                      <ul className="text-slate-700 text-sm list-disc pl-5 space-y-0.5">
                        {(item.included_items || []).map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {(item.excluded_items || []).length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-1">Not included</h3>
                      <ul className="text-slate-700 text-sm list-disc pl-5 space-y-0.5">
                        {(item.excluded_items || []).map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {item.pickup_requirements?.scheduled_required && (
                    <div className="rounded-lg bg-cyan-50 border border-cyan-200 p-3">
                      <p className="text-sm font-medium text-cyan-800">
                        Scheduled pickup required — please see staff at checkout to arrange removal of this item.
                      </p>
                      {item.pickup_requirements.pickup_window && (
                        <p className="text-xs text-cyan-700 mt-0.5">Pickup window: {item.pickup_requirements.pickup_window}</p>
                      )}
                      {item.pickup_requirements.special_handling && (
                        <p className="text-xs text-cyan-700 mt-0.5">{item.pickup_requirements.special_handling}</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Sale Information */}
            {sale && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Estate Sale Information</h3>
                  
                  <div className="space-y-3">
                    <Link 
                      to={createPageUrl('EstateSaleDetail') + '?id=' + sale.id}
                      className="flex items-start gap-3 text-cyan-600 hover:text-cyan-700 group"
                    >
                      <ShoppingBag className="w-5 h-5 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="font-semibold group-hover:underline">{sale.title}</div>
                        <div className="text-sm text-slate-600">View full sale details</div>
                      </div>
                    </Link>

                    {sale.property_address && (
                      <div className="flex items-start gap-3 text-slate-700">
                        <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="font-medium">Location</div>
                          {isSaleAddressVisible(sale, { canSeePrivate: isOperator || (sale.sale_team || []).includes(currentUser?.id) }) ? (
                            <div className="text-sm text-slate-600">
                              {sale.property_address.street && `${sale.property_address.street}, `}
                              {sale.property_address.city}, {sale.property_address.state} {sale.property_address.zip}
                            </div>
                          ) : (
                            <div className="text-sm text-slate-400 italic">
                              {hasSaleEnded(sale) ? 'Sale has ended — address no longer shown' : 'Address revealed 24 hrs before sale'} · {sale.property_address.city}, {sale.property_address.state}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {sale.sale_dates && sale.sale_dates.length > 0 && (
                     <div className="flex items-start gap-3 text-slate-700">
                       <Calendar className="w-5 h-5 mt-0.5 flex-shrink-0" />
                       <div>
                         <div className="font-medium">Sale Dates</div>
                         <div className="text-sm text-slate-600 space-y-0.5">
                           {sale.sale_dates.map((d, idx) => (
                             <div key={idx}>
                               {format(new Date(d.date + 'T00:00:00'), 'MMMM d, yyyy')}
                               {d.start_time && <> • {d.start_time}{d.end_time ? ` - ${d.end_time}` : ''}</>}
                             </div>
                           ))}
                         </div>
                       </div>
                     </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Contact Seller */}
            {seller && (
              <Card className="bg-gradient-to-br from-orange-50 to-cyan-50 border-2 border-orange-200">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">Interested in this item?</h3>
                  
                  <div className="space-y-3">
                    {currentUser ? (
                      <Button
                        onClick={() => setMessageModalOpen(true)}
                        className="w-full bg-orange-600 hover:bg-orange-700 h-12 gap-2"
                      >
                        <MessageSquare className="w-5 h-5" />
                        Message Seller
                      </Button>
                    ) : (
                      <Button
                        onClick={() => base44.auth.redirectToLogin(window.location.href)}
                        className="w-full bg-orange-600 hover:bg-orange-700 h-12"
                      >
                        Sign In to Message
                      </Button>
                    )}

                    {operator?.phone && (
                      <a
                        href={`tel:${operator.phone}`}
                        className="flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700"
                      >
                        <Phone className="w-4 h-4" />
                        {formatPhone(operator.phone)}
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Related Items */}
        {relatedItems.length > 0 && (
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 mb-4">
              More from this Sale
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedItems.map(relatedItem => (
                <Link
                  key={relatedItem.id}
                  to={createPageUrl('ItemDetail') + '?itemId=' + relatedItem.id}
                  className="block group"
                >
                  <Card className="overflow-hidden hover:shadow-xl transition-all hover:-translate-y-1">
                    <div className="relative h-48 bg-slate-100 overflow-hidden">
                      {relatedItem.images && relatedItem.images.length > 0 ? (
                        <img
                          src={relatedItem.images[0]}
                          alt={relatedItem.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <ImageIcon className="w-12 h-12 text-slate-300" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="text-lg font-semibold text-slate-900 mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
                        {relatedItem.title}
                      </h3>
                      <div className="text-xl font-bold text-cyan-600">
                        {priceVisible ? `$${relatedItem.price?.toLocaleString()}` : 'Contact seller for price'}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Message Modal */}
      {currentUser && seller && messageModalOpen && (
       <MessageModal
          open={messageModalOpen}
          onClose={() => setMessageModalOpen(false)}
          recipient={seller}
          initialMessage={priceVisible ? '' : `Hello, could you tell me the price of "${item.title}"?`}
          relatedEntity={{ type: 'Item', id: item.id, title: item.title }}
        />
      )}

      <SharedFooter />
    </div>
  );
}