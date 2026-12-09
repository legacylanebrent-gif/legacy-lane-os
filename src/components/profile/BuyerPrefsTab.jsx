import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { awardPoints } from '@/lib/rewardPoints';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ShoppingBag, Target, Plus, X, Clock, DollarSign, MapPin,
  Package, Search, Trash2, Edit3, Check, Eye, EyeOff, Sparkles, ArrowRight,
  Image as ImageIcon, Upload, Loader2, ListPlus
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import CategorySuggestions from '@/components/profile/CategorySuggestions';
import AgentGuidedHunt from '@/components/profile/AgentGuidedHunt';
import WantedItemCard from '@/components/profile/WantedItemCard';
import NewIsoDialog from '@/components/iso/NewIsoDialog';
import IsoListBuilder from '@/components/iso/IsoListBuilder';
import IsoMatchesPanel from '@/components/iso/IsoMatchesPanel';

const CATEGORIES = [
  'Antiques', 'Art', 'Books & Media', 'Cameras & Photography',
  'China & Porcelain', 'Clothing & Accessories', 'Coins & Currency',
  'Collectibles', 'Comics', 'Electronics', 'Firearms', 'Furniture',
  'Garden & Outdoor', 'Glassware', 'Holiday & Seasonal', 'Jewelry',
  'Kitchen & Dining', 'Lighting & Lamps', 'Mid-Century Modern',
  'Musical Instruments', 'Other', 'Rugs & Textiles', 'Sporting Goods',
  'Tools & Hardware', 'Toys & Games', 'Vehicles', 'Victorian Era',
  'Vinyl Records', 'Vintage Fashion', 'Watches'
];

const CONDITIONS = [
  { value: 'any', label: 'Any Condition' },
  { value: 'new', label: 'New' },
  { value: 'used_like_new', label: 'Used - Like New' },
  { value: 'used_good', label: 'Used - Good' },
  { value: 'used_fair', label: 'Used - Fair' },
];

export default function BuyerPrefsTab({ user }) {
  const { toast } = useToast();
  const [newOpen, setNewOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [isoRefresh, setIsoRefresh] = useState(0);
  const [purchases, setPurchases] = useState([]);
  const [wantedItems, setWantedItems] = useState([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [loadingWanted, setLoadingWanted] = useState(true);
  const [showWantedForm, setShowWantedForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [wantedForm, setWantedForm] = useState({
    title: '',
    description: '',
    brand: '',
    category: '',
    subcategory: '',
    era: '',
    budget_min: '',
    budget_max: '',
    condition: 'any',
    zip_code: '',
    distance: 50,
    shipping_ok: true,
    public_visibility: true,
    allow_dealer_contact: true,
    image_urls: [],
  });

  const [uploadingImage, setUploadingImage] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const [suggestionsKey, setSuggestionsKey] = useState(0);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [selectedSuggestions, setSelectedSuggestions] = useState(new Set());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [txns, marketplacePurchases, wantedData] = await Promise.all([
        base44.entities.Transaction.filter({ created_by_id: user.id, sale_id: { $ne: 'user_purchase' } }, '-created_date', 50),
        base44.entities.Purchase.filter({ buyer_id: user.id }, '-created_date', 50),
        base44.entities.WantedItem.filter({ buyer_id: user.id }, '-created_date', 50),
      ]);

      // Normalize Transaction → unified purchase shape
      const unifiedTxns = txns.map(t => ({
        id: t.id,
        item_name: t.item_name || 'Item',
        price: t.price || 0,
        total: t.total || t.price || 0,
        created_date: t.created_date,
        source: 'Transaction',
        payment_method: t.payment_method,
        quantity: t.quantity || 1,
      }));

      // Normalize Purchase → unified purchase shape
      const unifiedMp = marketplacePurchases.map(p => ({
        id: p.id,
        item_name: p.marketplace_item_id || 'Marketplace Item',
        price: p.final_price || 0,
        total: p.final_price || 0,
        created_date: p.created_date,
        source: 'Marketplace',
        payment_method: null,
        quantity: 1,
      }));

      const merged = [...unifiedTxns, ...unifiedMp].sort((a, b) =>
        new Date(b.created_date) - new Date(a.created_date)
      );

      setPurchases(merged);
      setWantedItems(wantedData);
    } catch (e) {
      console.error('Error loading buyer prefs:', e);
    } finally {
      setLoadingPurchases(false);
      setLoadingWanted(false);
    }
  };

  const resetForm = () => {
    setWantedForm({
      title: '',
      description: '',
      brand: '',
      category: '',
      subcategory: '',
      era: '',
      budget_min: '',
      budget_max: '',
      condition: 'any',
      zip_code: user?.address_zip || '',
      distance: 50,
      shipping_ok: true,
      public_visibility: true,
      allow_dealer_contact: true,
      image_urls: [],
    });
    setEditingItem(null);
    setShowWantedForm(false);
    setSuggestionsKey(k => k + 1);
  };

  const handleEditItem = (item) => {
    setEditingItem(item);
    setWantedForm({
      title: item.title || '',
      description: item.description || '',
      brand: item.brand || '',
      category: item.category || '',
      subcategory: item.subcategory || '',
      era: item.era || '',
      budget_min: item.budget_min?.toString() || '',
      budget_max: item.budget_max?.toString() || '',
      condition: item.condition || 'any',
      zip_code: item.zip_code || user?.address_zip || '',
      distance: item.distance || 50,
      shipping_ok: item.shipping_ok !== false,
      public_visibility: item.public_visibility !== false,
      allow_dealer_contact: item.allow_dealer_contact === true,
      image_urls: item.image_urls || [],
    });
    setShowWantedForm(true);
    setSuggestionsKey(k => k + 1);
  };

  const handleSaveWantedItem = async () => {
    if (!wantedForm.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        buyer_id: user.id,
        buyer_name: user.full_name || user.email,
        title: wantedForm.title.trim(),
        description: wantedForm.description.trim(),
        brand: wantedForm.brand.trim(),
        category: wantedForm.category,
        subcategory: wantedForm.subcategory,
        era: wantedForm.era,
        budget_min: wantedForm.budget_min ? parseFloat(wantedForm.budget_min) : null,
        budget_max: wantedForm.budget_max ? parseFloat(wantedForm.budget_max) : null,
        condition: wantedForm.condition,
        zip_code: wantedForm.zip_code,
        distance: wantedForm.distance,
        shipping_ok: wantedForm.shipping_ok,
        public_visibility: wantedForm.public_visibility,
        allow_dealer_contact: wantedForm.allow_dealer_contact,
        image_urls: wantedForm.image_urls || [],
        status: 'active',
      };

      if (editingItem) {
        await base44.entities.WantedItem.update(editingItem.id, payload);
      } else {
        const created = await base44.entities.WantedItem.create(payload);
        awardPoints('create_wishlist', { referenceId: created?.id, notes: 'Added a wanted item' });
      }

      resetForm();
      const wantedData = await base44.entities.WantedItem.filter({ buyer_id: user.id }, '-created_date', 50);
      setWantedItems(wantedData);
    } catch (e) {
      console.error('Error saving wanted item:', e);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (file) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setWantedForm(p => ({ ...p, image_urls: [...(p.image_urls || []), file_url] }));
    } catch (e) {
      alert('Upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = (index) => {
    setWantedForm(p => ({
      ...p,
      image_urls: p.image_urls.filter((_, i) => i !== index),
    }));
  };

  const handlePurchaseSearches = async () => {
    try {
      const result = await base44.functions.invoke('consumerImageSearchCredits', { action: 'purchase', amount: 50 });
      if (result.data.allowed) {
        alert(`✅ ${result.data.message}\n\nYou can now analyze ${result.data.total_remaining} more images.`);
      }
    } catch (e) {
      console.error('Purchase error:', e);
      alert('Failed to purchase searches. Please try again.');
    }
  };

  const handleAnalyzeImage = async () => {
    if (!wantedForm.image_urls || wantedForm.image_urls.length === 0) return;
    
    setAnalyzingImage(true);
    try {
      // Check credits first
      const creditCheck = await base44.functions.invoke('consumerImageSearchCredits', { action: 'check' });
      
      if (!creditCheck.data.allowed) {
        const upgradeConfirm = window.confirm(
          `⚠️ Image Search Limit Reached\n\n` +
          `You've used all ${creditCheck.data.annual_limit} free image searches for this year.\n` +
          `Purchased searches remaining: ${creditCheck.data.purchased_searches || 0}\n\n` +
          `Would you like to purchase 50 additional searches for $9.99?`
        );
        if (upgradeConfirm) {
          await handlePurchaseSearches();
          // Retry the check after purchase
          const newCheck = await base44.functions.invoke('consumerImageSearchCredits', { action: 'check' });
          if (!newCheck.data.allowed) {
            setAnalyzingImage(false);
            return;
          }
        } else {
          setAnalyzingImage(false);
          return;
        }
      }

      // Proceed with image analysis
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this image and help me create a detailed wanted item listing. Please provide:
1. A specific, descriptive title for this item
2. The likely category and subcategory
3. Brand/maker if visible
4. Era/period if determinable
5. Key details about materials, dimensions, condition, and distinctive features
6. Any other identifying information that would help find this item

Format your response as JSON with these fields: title, category, subcategory, brand, era, description`,
        file_urls: Array.isArray(wantedForm.image_urls) ? wantedForm.image_urls[0] : wantedForm.image_urls,
        response_json_schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Descriptive title for the item' },
            category: { type: 'string', description: 'Main category' },
            subcategory: { type: 'string', description: 'Subcategory' },
            brand: { type: 'string', description: 'Brand or maker name' },
            era: { type: 'string', description: 'Era or period' },
            description: { type: 'string', description: 'Detailed description with materials, dimensions, condition, distinctive features' },
          },
          required: ['title', 'category', 'description'],
        },
      });

      // Consume a credit after successful analysis
      await base44.functions.invoke('consumerImageSearchCredits', { action: 'consume', amount: 1 });

      const analysis = response.data;
      setWantedForm(p => ({
        ...p,
        title: analysis.title || p.title,
        category: analysis.category || p.category,
        subcategory: analysis.subcategory || p.subcategory,
        brand: analysis.brand || p.brand,
        era: analysis.era || p.era,
        description: analysis.description || p.description,
      }));
    } catch (e) {
      console.error('Image analysis error:', e);
      alert('Could not analyze image. Please fill in details manually.');
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm('Remove this wanted item?')) return;
    try {
      await base44.entities.WantedItem.delete(item.id);
      setWantedItems(prev => prev.filter(i => i.id !== item.id));
    } catch (e) {
      console.error('Error deleting wanted item:', e);
    }
  };

  const handleToggleVisibility = async (item) => {
    try {
      await base44.entities.WantedItem.update(item.id, { public_visibility: !item.public_visibility });
      setWantedItems(prev => prev.map(i => i.id === item.id ? { ...i, public_visibility: !item.public_visibility } : i));
    } catch (e) {
      console.error('Error toggling visibility:', e);
    }
  };

  const handleAiGuidedHunt = async () => {
    if (purchases.length === 0) return;
    setLoadingAi(true);
    setAiSuggestions(null);
    try {
      const response = await base44.functions.invoke('suggestItemsFromPurchases', {
        purchases: purchases.map(p => ({ item_name: p.item_name })),
      });
      const suggestions = response.data.suggestions || [];
      setAiSuggestions(suggestions);
      setSelectedSuggestions(new Set(suggestions.map((_, i) => i)));
    } catch (e) {
      console.error('AI suggestion error:', e);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleAddAiSuggestions = async () => {
    if (selectedSuggestions.size === 0 || !aiSuggestions) return;
    setSaving(true);
    try {
      const toAdd = aiSuggestions.filter((_, i) => selectedSuggestions.has(i));
      let firstCreatedId = null;
      for (const s of toAdd) {
        const created = await base44.entities.WantedItem.create({
          buyer_id: user.id,
          buyer_name: user.full_name || user.email,
          title: s.title,
          category: s.category,
          subcategory: s.subcategory || '',
          era: s.era || '',
          status: 'active',
        });
        firstCreatedId = firstCreatedId || created?.id;
      }
      if (firstCreatedId) awardPoints('create_wishlist', { referenceId: firstCreatedId, notes: 'Added wanted items' });
      setAiSuggestions(null);
      const wantedData = await base44.entities.WantedItem.filter({ buyer_id: user.id }, '-created_date', 50);
      setWantedItems(wantedData);
    } catch (e) {
      console.error('Error adding AI suggestions:', e);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSuggestion = (index) => {
    setSelectedSuggestions(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const formatCurrency = (val) => {
    if (!val) return '—';
    return `$${parseFloat(val).toLocaleString()}`;
  };

  const formatDate = (d) => {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loadingPurchases && loadingWanted) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 bg-slate-200 rounded-xl" />
        <div className="h-48 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── ISO search tools + live matches ── */}
      <div className="flex flex-wrap gap-2">
        <Button className="bg-cyan-700 hover:bg-cyan-800 gap-1.5" onClick={() => setNewOpen(true)}>
          <Plus className="w-4 h-4" /> New search
        </Button>
        <Button variant="outline" onClick={() => setListOpen(true)} className="gap-1.5">
          <ListPlus className="w-4 h-4" /> Build a list
        </Button>
      </div>

      <IsoMatchesPanel reloadToken={isoRefresh} onChanged={loadData} />

      {/* ── AI-Guided Hunt Builder ── */}
      <AgentGuidedHunt
        user={user}
        onItemsAdded={loadData}
      />

      {/* ── Wanted Items Section ── */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Items I'm Hunting For
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {!showWantedForm && (
                <Button
                  size="sm"
                  className="bg-orange-600 hover:bg-orange-700"
                  onClick={() => setShowWantedForm(true)}
                >
                  <Plus className="w-4 h-4 mr-1" /> Add Item
                </Button>
              )}
              {purchases.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-purple-300 text-purple-700 hover:bg-purple-50 whitespace-nowrap"
                  onClick={handleAiGuidedHunt}
                  disabled={loadingAi}
                >
                  {loadingAi ? (
                    <>
                      <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mr-1" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-1" /> Add from Past Purchases
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* ── Add/Edit Form ── */}
          {showWantedForm && (
            <div className="mb-6 p-5 bg-slate-50 rounded-xl border space-y-4">
              <h3 className="font-semibold text-slate-800">
                {editingItem ? 'Edit Wanted Item' : 'What Are You Looking For?'}
              </h3>

              {/* Image Upload Section */}
              <div className="mb-4">
                <Label className="mb-2 block">Item Photos (Optional)</Label>
                <div className="flex flex-wrap gap-3 mb-3">
                  {wantedForm.image_urls?.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <img src={url} alt={`Item ${idx + 1}`} className="w-24 h-24 object-cover rounded-lg border" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <label className="cursor-pointer">
                    <div className="w-24 h-24 border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center hover:border-orange-400 transition-colors bg-slate-50">
                      {uploadingImage ? (
                        <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
                      ) : (
                        <Upload className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleUploadImage(e.target.files[0])}
                      disabled={uploadingImage}
                    />
                  </label>
                </div>
                {wantedForm.image_urls?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      <ImageIcon className="w-3 h-3 inline mr-1" />
                      Analyzing first image only
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-purple-300 text-purple-700 hover:bg-purple-50"
                      onClick={handleAnalyzeImage}
                      disabled={analyzingImage}
                    >
                      {analyzingImage ? (
                        <>
                          <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                          Analyzing with AI...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3 mr-2" />
                          Auto-Fill Details from Image
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label>Item Name *</Label>
                  <Input
                    value={wantedForm.title}
                    onChange={e => setWantedForm(p => ({ ...p, title: e.target.value }))}
                    placeholder='e.g., "Mid-century Danish teak dining table"'
                  />
                </div>
                <div>
                  <Label>Brand / Maker / Artist</Label>
                  <Input
                    value={wantedForm.brand}
                    onChange={e => setWantedForm(p => ({ ...p, brand: e.target.value }))}
                    placeholder="e.g., Herman Miller, Rolex"
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={wantedForm.category} onValueChange={v => setWantedForm(p => ({ ...p, category: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select category..." /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {/* ── AI Category Suggestions ── */}
                <div className="md:col-span-2">
                  <CategorySuggestions
                    key={suggestionsKey}
                    category={wantedForm.category}
                    onSelectSubcategory={(sc) => setWantedForm(p => ({ ...p, subcategory: sc }))}
                    onSelectEra={(er) => setWantedForm(p => ({ ...p, era: er }))}
                  />
                </div>

                <div>
                  <Label>Subcategory</Label>
                  <Input
                    value={wantedForm.subcategory}
                    onChange={e => setWantedForm(p => ({ ...p, subcategory: e.target.value }))}
                    placeholder="e.g., Dining Tables, Brooches..."
                  />
                </div>
                <div>
                  <Label>Era / Period</Label>
                  <Input
                    value={wantedForm.era}
                    onChange={e => setWantedForm(p => ({ ...p, era: e.target.value }))}
                    placeholder="e.g., Victorian, Mid-Century..."
                  />
                </div>

                <div className="md:col-span-2">
                  <Label>Description / Details</Label>
                  <Textarea
                    value={wantedForm.description}
                    onChange={e => setWantedForm(p => ({ ...p, description: e.target.value }))}
                    rows={4}
                    placeholder="Be specific — era, materials, dimensions, color, any identifying marks... (AI-auto-filled from image if uploaded)"
                  />
                </div>
                <div>
                  <Label>Budget Range</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={wantedForm.budget_min}
                      onChange={e => setWantedForm(p => ({ ...p, budget_min: e.target.value }))}
                      placeholder="Min $"
                      className="flex-1"
                    />
                    <span className="text-slate-400 self-center">—</span>
                    <Input
                      type="number"
                      value={wantedForm.budget_max}
                      onChange={e => setWantedForm(p => ({ ...p, budget_max: e.target.value }))}
                      placeholder="Max $"
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label>Condition</Label>
                  <Select value={wantedForm.condition} onValueChange={v => setWantedForm(p => ({ ...p, condition: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CONDITIONS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>ZIP Code</Label>
                  <Input
                    value={wantedForm.zip_code}
                    onChange={e => setWantedForm(p => ({ ...p, zip_code: e.target.value }))}
                    placeholder="Search radius center"
                    maxLength={5}
                  />
                </div>
                <div>
                  <Label>Search Distance (miles)</Label>
                  <Input
                    type="number"
                    value={wantedForm.distance}
                    onChange={e => setWantedForm(p => ({ ...p, distance: parseInt(e.target.value) || 50 }))}
                    placeholder="50"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 flex-wrap">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantedForm.shipping_ok}
                    onChange={e => setWantedForm(p => ({ ...p, shipping_ok: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm">Willing to pay shipping</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantedForm.public_visibility}
                    onChange={e => setWantedForm(p => ({ ...p, public_visibility: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm">Visible to estate sale companies</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantedForm.allow_dealer_contact}
                    onChange={e => setWantedForm(p => ({ ...p, allow_dealer_contact: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm">Allow dealers to contact me about this item</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t">
                <Button variant="outline" onClick={resetForm}>Cancel</Button>
                <Button
                  className="bg-orange-600 hover:bg-orange-700"
                  onClick={handleSaveWantedItem}
                  disabled={saving || !wantedForm.title.trim()}
                >
                  {saving ? 'Saving...' : editingItem ? 'Update Item' : 'Add to Hunt List'}
                </Button>
              </div>
            </div>
          )}

          {/* ── Wanted Items List ── */}
          {wantedItems.length > 0 ? (
            <div className="space-y-3">
              {wantedItems.map(item => (
                <WantedItemCard
                  key={item.id}
                  item={item}
                  onToggleVisibility={handleToggleVisibility}
                  onEdit={handleEditItem}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          ) : !showWantedForm && !aiSuggestions ? (
            <div className="text-center py-8">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-500 text-sm mb-1">No wanted items yet</p>
              <p className="text-xs text-slate-400 mb-3">Tell us what you're hunting for and we'll alert you when matches are found</p>
              <Button size="sm" variant="outline" onClick={() => setShowWantedForm(true)}>
                <Plus className="w-4 h-4 mr-1" /> Add Your First Item
              </Button>
            </div>
          ) : null}

          {/* ── AI Suggestions Panel ── */}
          {aiSuggestions && (
            <div className="mb-6 p-5 bg-purple-50 rounded-xl border border-purple-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-purple-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  AI Suggestions Based on Your Purchases
                </h3>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setAiSuggestions(null)}>
                    Dismiss
                  </Button>
                  <Button
                    size="sm"
                    className="bg-purple-600 hover:bg-purple-700"
                    onClick={handleAddAiSuggestions}
                    disabled={saving || selectedSuggestions.size === 0}
                  >
                    {saving ? 'Adding...' : `Add Selected (${selectedSuggestions.size})`}
                  </Button>
                </div>
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {aiSuggestions.map((s, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedSuggestions.has(i)
                        ? 'bg-white border-purple-300 shadow-sm'
                        : 'bg-purple-50/50 border-purple-100 opacity-60'
                    }`}
                    onClick={() => handleToggleSuggestion(i)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedSuggestions.has(i)}
                      onChange={() => handleToggleSuggestion(i)}
                      className="mt-0.5 rounded accent-purple-600"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-slate-800">{s.title}</p>
                        <Badge className="bg-purple-100 text-purple-700 text-[10px]">{s.category}</Badge>
                        {s.subcategory && <Badge variant="secondary" className="text-[10px]">{s.subcategory}</Badge>}
                        {s.era && <Badge variant="outline" className="text-[10px]">{s.era}</Badge>}
                      </div>
                      <p className="text-xs text-slate-500">{s.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Past Purchases ── */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Past Purchases
            </CardTitle>
            <Link to="/MyPurchases" className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1 whitespace-nowrap">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {purchases.length > 0 ? (
            <>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <div className="text-xl font-bold text-orange-700">{purchases.length}</div>
                  <div className="text-xs text-slate-500">Purchases</div>
                </div>
                <div className="text-center p-3 bg-cyan-50 rounded-lg">
                  <div className="text-xl font-bold text-cyan-700">
                    ${purchases.reduce((s, p) => s + (p.total || p.price || 0), 0).toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500">Total Spent</div>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <div className="text-xl font-bold text-purple-700">
                    {purchases.reduce((s, p) => s + (p.quantity || 1), 0)}
                  </div>
                  <div className="text-xs text-slate-500">Items</div>
                </div>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {purchases.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Package className="w-4 h-4 text-orange-600" />
                      </div>
                      <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{p.item_name || 'Item'}</p>
                        <Badge className={p.source === 'Marketplace' ? 'bg-purple-100 text-purple-700 text-[10px]' : 'bg-cyan-100 text-cyan-700 text-[10px]'}>
                          {p.source === 'Marketplace' ? 'Marketplace' : 'Sale'}
                        </Badge>
                      </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <Clock className="w-3 h-3" />
                          {formatDate(p.created_date)}
                          {p.payment_method && (
                            <span className="text-slate-300">• {p.payment_method.replace('_', ' ')}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600 text-sm">{formatCurrency(p.total || p.price)}</p>
                      {p.quantity > 1 && (
                        <p className="text-xs text-slate-400">{p.quantity}x @ {formatCurrency(p.price)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No purchases recorded yet</p>
              <p className="text-xs text-slate-400 mt-1">Your estate sale and marketplace purchases will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      <NewIsoDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onOpenList={() => { setNewOpen(false); setListOpen(true); }}
        onSaved={(res) => {
          setNewOpen(false);
          const found = res?.match ? (res.match.strong || 0) + (res.match.possible || 0) : 0;
          toast({
            title: 'Search saved',
            description: found > 0 ? `We already found ${found} possible match${found === 1 ? '' : 'es'}.` : 'We will keep checking for you.',
          });
          setIsoRefresh(k => k + 1);
          loadData();
        }}
        accountPreferences={{
          zip: user?.address_zip || user?.zip_code || '',
          state: user?.state || '',
          shipping_ok: true,
        }}
      />

      <IsoListBuilder
        open={listOpen}
        onClose={() => setListOpen(false)}
        onSaved={(res) => {
          setListOpen(false);
          const created = (res?.created || []).length;
          toast({
            title: 'List saved',
            description: created > 0 ? `${created} interest${created === 1 ? '' : 's'} added to your searches.` : 'Those interests were already on your list.',
          });
          setIsoRefresh(k => k + 1);
          loadData();
        }}
      />
    </div>
  );
}