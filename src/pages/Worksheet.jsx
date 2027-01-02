import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, DollarSign, QrCode, X, Check, AlertCircle } from 'lucide-react';
import TransactionForm from '@/components/worksheet/TransactionForm';
import TransactionImportModal from '@/components/worksheet/TransactionImportModal';
import SaleOffersTab from '@/components/worksheet/SaleOffersTab';
import SaleSummaryTab from '@/components/worksheet/SaleSummaryTab';
import { getSalePhotoOptions, filterSalePhotoOptions } from '@/components/worksheet/salePhotoOptions';
import { bundleNameFromItems } from '@/components/worksheet/bundleModel';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function Worksheet() {
  const navigate = useNavigate();
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Transaction form state
  const [photoMode, setPhotoMode] = useState(false);
  const [bundleMode, setBundleMode] = useState(false);
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  
  // Bundle state — the bundle name is derived from its items, never typed
  const [bundleItems, setBundleItems] = useState([]);
  const [bundleItemInput, setBundleItemInput] = useState('');
  const [bundleItemPrice, setBundleItemPrice] = useState('');
  const [bundlePrice, setBundlePrice] = useState('');
  
  // Photo mode state
  const [photoSearchQuery, setPhotoSearchQuery] = useState('');
  const [searchingPhotos, setSearchingPhotos] = useState(false);
  const [photoSuggestions, setPhotoSuggestions] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // Cart scanner state
  const [showCartScanner, setShowCartScanner] = useState(false);
  const [cartScanMessage, setCartScanMessage] = useState(null);
  const [cartScanning, setCartScanning] = useState(false);
  const scannerRef = useRef(null);
  const qrScannerRef = useRef(null);

  // Item QR scanner state
  const [showItemScanner, setShowItemScanner] = useState(false);
  const itemScannerRef = useRef(null);
  const itemQrScannerRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      try { setCurrentUser(await base44.auth.me()); } catch { setCurrentUser(null); }
      const params = new URLSearchParams(window.location.search);
      // If this runs again after the address has dropped the sale, keep the loaded one.
      const saleId = params.get('saleId') || sale?.id;
      
      if (!saleId) {
        alert('Sale ID not found');
        navigate(createPageUrl('MySales'));
        return;
      }

      const saleData = await base44.entities.EstateSale.filter({ id: saleId });
      if (saleData.length === 0) {
        alert('Sale not found');
        navigate(createPageUrl('MySales'));
        return;
      }

      setSale(saleData[0]);
      const transData = await base44.entities.Transaction.filter({ sale_id: saleId }, '-created_date');
      setTransactions(transData);
    } catch (error) {
      console.error('Error loading data:', error);
      alert('Failed to load sale data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async () => {
    if (!itemName || !price || !paymentMethod) {
      alert('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const saleId = sale.id;

      const newTransaction = {
        sale_id: saleId,
        operator_id: sale?.operator_id,
        sale_team_ids: sale?.sale_team || [],
        item_name: itemName,
        quantity: quantity,
        price: parseFloat(price),
        total: parseFloat(price) * quantity,
        payment_method: paymentMethod,
        notes: notes
      };

      await base44.entities.Transaction.create(newTransaction);
      
      // Reset form
      setItemName('');
      setQuantity(1);
      setPrice('');
      setPaymentMethod('cash');
      setNotes('');
      setPhotoMode(false);
      
      // Reload transactions
      const transData = await base44.entities.Transaction.filter({ sale_id: saleId }, '-created_date');
      setTransactions(transData);
    } catch (error) {
      console.error('Error adding transaction:', error);
      alert('Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBundle = async () => {
    const summaryName = bundleNameFromItems(bundleItems);
    if (!summaryName || !bundlePrice || bundleItems.length === 0) {
      alert('Add at least one bundle item and enter the bundle price');
      return;
    }

    setSubmitting(true);
    try {
      const saleId = sale.id;

      const bundleTransaction = {
        sale_id: saleId,
        operator_id: sale?.operator_id,
        sale_team_ids: sale?.sale_team || [],
        item_name: summaryName,
        quantity: 1,
        price: parseFloat(bundlePrice),
        total: parseFloat(bundlePrice),
        payment_method: paymentMethod,
        notes: `Bundle: ${bundleItems.map(i => i.name).join(', ')}`
      };

      await base44.entities.Transaction.create(bundleTransaction);
      
      // Reset form
      setBundleItems([]);
      setBundleItemInput('');
      setBundleItemPrice('');
      setBundlePrice('');
      setBundleMode(false);
      
      // Reload transactions
      const transData = await base44.entities.Transaction.filter({ sale_id: saleId }, '-created_date');
      setTransactions(transData);
    } catch (error) {
      console.error('Error saving bundle:', error);
      alert('Failed to save bundle');
    } finally {
      setSubmitting(false);
    }
  };

  const addBundleItem = () => {
    if (!bundleItemInput || !bundleItemPrice) return;
    setBundleItems([...bundleItems, { name: bundleItemInput, price: parseFloat(bundleItemPrice) }]);
    setBundleItemInput('');
    setBundleItemPrice('');
  };

  const removeBundleItem = (index) => {
    setBundleItems(bundleItems.filter((_, i) => i !== index));
  };

  // Untitled photos are still real items — they are listed, never filtered out.
  const handlePhotoSearch = (query) => {
    setPhotoSearchQuery(query);
    setPhotoSuggestions(filterSalePhotoOptions(getSalePhotoOptions(sale), query));
  };

  // Opening Photo Mode shows every sale photo straight away.
  useEffect(() => {
    if (photoMode && !photoSearchQuery) {
      setPhotoSuggestions(getSalePhotoOptions(sale));
    }
  }, [photoMode, sale]);

  const selectPhotoItem = (photo) => {
    setSelectedPhoto(photo);
    setItemName(photo.name);
    if (photo.suggested_price) {
      setPrice(photo.suggested_price.toString());
    }
  };

  const handleScanCart = () => {
    setShowCartScanner(true);
    setCartScanMessage(null);
    setTimeout(() => {
      if (scannerRef.current) {
        const scanner = new Html5QrcodeScanner('worksheet-qr-scanner', { fps: 10, qrbox: 250 }, false);
        const onScanSuccess = async (decodedText) => {
          scanner.clear();
          qrScannerRef.current = null;
          setCartScanning(true);
          try {
            let userId = decodedText;
            if (decodedText.startsWith('cart:')) userId = decodedText.replace('cart:', '');
            else if (decodedText.includes('userId=')) {
              const url = new URL(decodedText, window.location.origin);
              userId = url.searchParams.get('userId');
            }
            if (!userId) throw new Error('Invalid cart QR code');

            const saleId = sale.id;
            const request = { sale_id: saleId, customer_id: userId };
            const { data: cart } = await base44.functions.invoke('scanCart', request);
            if (!cart.items.length) throw new Error('Nothing in this cart is available from this sale');

            // Bulk-create a transaction for each item in the cart
            for (const item of cart.items) {
              await base44.entities.Transaction.create({
                sale_id: saleId,
                operator_id: sale?.operator_id,
                sale_team_ids: sale?.sale_team || [],
                item_name: item.item_title || item.name || 'Cart Item',
                quantity: item.quantity || 1,
                price: item.price || 0,
                total: (item.price || 0) * (item.quantity || 1),
                payment_method: paymentMethod,
                notes: 'Imported from customer cart QR scan',
              });
            }

            // Remove only what was rung up from the customer's cart
            await base44.functions.invoke('scanCart', { ...request, action: 'complete', item_ids: cart.items.map((i) => i.item_id) });

            const skipped = cart.skipped ? ` ${cart.skipped} not available from this sale were left in their cart.` : '';
            setCartScanMessage({ type: 'success', text: `${cart.items.length} items imported from cart!${skipped}` });
            const transData = await base44.entities.Transaction.filter({ sale_id: saleId }, '-created_date');
            setTransactions(transData);
          } catch (error) {
            setCartScanMessage({ type: 'error', text: error.response?.data?.error || error.message });
          } finally {
            setCartScanning(false);
          }
        };
        scanner.render(onScanSuccess, () => {});
        qrScannerRef.current = scanner;
      }
    }, 100);
  };

  const closeCartScanner = () => {
    if (qrScannerRef.current) { qrScannerRef.current.clear(); qrScannerRef.current = null; }
    setShowCartScanner(false);
    setCartScanMessage(null);
  };

  const handleScanItem = () => {
    setShowItemScanner(true);
    setTimeout(() => {
      if (itemScannerRef.current) {
        const scanner = new Html5QrcodeScanner('worksheet-item-scanner', { fps: 10, qrbox: 250 }, false);
        const onScanSuccess = (decodedText) => {
          scanner.clear();
          itemQrScannerRef.current = null;
          // Try to parse JSON payload from item QR (e.g. {"name":"Vase","price":25})
          try {
            const data = JSON.parse(decodedText);
            if (data.name) setItemName(data.name);
            if (data.price) setPrice(data.price.toString());
          } catch {
            // Plain text — use as item name
            setItemName(decodedText);
          }
          setShowItemScanner(false);
        };
        scanner.render(onScanSuccess, () => {});
        itemQrScannerRef.current = scanner;
      }
    }, 100);
  };

  const closeItemScanner = () => {
    if (itemQrScannerRef.current) { itemQrScannerRef.current.clear(); itemQrScannerRef.current = null; }
    setShowItemScanner(false);
  };

  const reloadTransactions = async () => {
    const transData = await base44.entities.Transaction.filter({ sale_id: sale.id }, '-created_date');
    setTransactions(transData);
  };

  const currentTotal = parseFloat(price) * quantity || 0;

  // The overall summary is the operator's financial view — sale team members
  // count and sell, but never see the owner/operator split or net position.
  const canViewSummary = !!currentUser && (currentUser.role === 'admin' || currentUser.id === sale?.operator_id);

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="h-96 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  const totalRevenue = transactions.reduce((sum, t) => sum + (t.total || 0), 0);

  return (
    <div className="p-6 lg:p-8 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">

      {/* Cart Scanner Modal */}
      {showCartScanner && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <QrCode className="w-6 h-6 text-orange-600" />
                Scan Customer Cart
              </h2>
              <Button variant="ghost" size="icon" onClick={closeCartScanner}><X className="w-5 h-5" /></Button>
            </div>
            <p className="text-sm text-slate-600">Ask the customer to show their cart QR code. All items will be added to this worksheet automatically.</p>
            {cartScanMessage && (
              <div className={`flex items-center gap-2 p-3 rounded-lg text-white text-sm ${cartScanMessage.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                {cartScanMessage.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {cartScanMessage.text}
              </div>
            )}
            {cartScanning ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-slate-200 border-t-orange-600 rounded-full"></div>
                <span className="ml-3 text-slate-600">Importing cart items...</span>
              </div>
            ) : cartScanMessage?.type !== 'success' && (
              <div id="worksheet-qr-scanner" ref={scannerRef} className="w-full rounded-lg overflow-hidden bg-slate-100 min-h-[300px]" />
            )}
            {cartScanMessage?.type === 'success' && (
              <Button onClick={closeCartScanner} className="w-full bg-green-600 hover:bg-green-700">Done</Button>
            )}
          </div>
        </div>
      )}

      {/* Import from Excel / CSV Modal */}
      {showImport && (
        <TransactionImportModal
          sale={sale}
          onClose={() => setShowImport(false)}
          onImported={async () => { await reloadTransactions(); }}
        />
      )}

      {/* Item QR Scanner Modal */}
      {showItemScanner && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <QrCode className="w-6 h-6 text-slate-700" />
                Scan Item
              </h2>
              <Button variant="ghost" size="icon" onClick={closeItemScanner}><X className="w-5 h-5" /></Button>
            </div>
            <p className="text-sm text-slate-600">Point the camera at an item QR code or barcode to auto-fill the name and price.</p>
            <div id="worksheet-item-scanner" ref={itemScannerRef} className="w-full rounded-lg overflow-hidden bg-slate-100 min-h-[300px]" />
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <Button variant="ghost" size="sm" onClick={() => navigate(createPageUrl('MySales'))}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
      </div>
      <h1 className="text-3xl font-bold text-slate-900">Sale Worksheet</h1>
      <p className="text-slate-600">{sale?.title}</p>

      {/* Tabs */}
      <Tabs defaultValue="transactions">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="transactions" className="whitespace-nowrap">
            <DollarSign className="w-4 h-4 mr-2" />
            Transactions
          </TabsTrigger>
          <TabsTrigger value="offers" className="whitespace-nowrap">Offers</TabsTrigger>
          {canViewSummary && (
            <TabsTrigger value="profit" className="whitespace-nowrap">Summary</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="transactions" className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="text-sm text-slate-600 mb-1">Total Revenue</div>
                <div className="text-2xl font-bold text-green-600">
                  ${(transactions.reduce((sum, t) => sum + (t.total || 0), 0)).toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="text-sm text-slate-600 mb-1">Transactions</div>
                <div className="text-2xl font-bold text-slate-900">
                  {transactions.length}
                </div>
              </CardContent>
            </Card>
          </div>

          <TransactionForm
            photoMode={photoMode}
            setPhotoMode={setPhotoMode}
            bundleMode={bundleMode}
            setBundleMode={setBundleMode}
            itemName={itemName}
            setItemName={setItemName}
            quantity={quantity}
            setQuantity={setQuantity}
            price={price}
            setPrice={setPrice}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            notes={notes}
            setNotes={setNotes}
            currentTotal={currentTotal}
            submitting={submitting}
            handleAddTransaction={handleAddTransaction}
            handleSaveBundle={handleSaveBundle}
            bundleItems={bundleItems}
            bundleItemInput={bundleItemInput}
            setBundleItemInput={setBundleItemInput}
            bundleItemPrice={bundleItemPrice}
            setBundleItemPrice={setBundleItemPrice}
            bundlePrice={bundlePrice}
            setBundlePrice={setBundlePrice}
            addBundleItem={addBundleItem}
            removeBundleItem={removeBundleItem}
            photoSearchQuery={photoSearchQuery}
            handlePhotoSearch={handlePhotoSearch}
            searchingPhotos={searchingPhotos}
            photoSuggestions={photoSuggestions}
            selectedPhoto={selectedPhoto}
            setSelectedPhoto={setSelectedPhoto}
            selectPhotoItem={selectPhotoItem}
            onScanCart={handleScanCart}
            onScanItem={handleScanItem}
            onImportFile={() => setShowImport(true)}
          />

          {transactions.length > 0 && (
            <Card className="bg-white shadow-md">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Transactions</h3>
                <div className="space-y-3">
                  {transactions.map((t) => (
                    <div key={t.id} className="p-4 border rounded-lg">
                      <p className="font-medium">{t.item_name}</p>
                      <p className="text-sm text-slate-600">${t.total.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="offers">
          <SaleOffersTab sale={sale} />
        </TabsContent>
        {canViewSummary && (
          <TabsContent value="profit">
            <SaleSummaryTab sale={sale} transactions={transactions} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}