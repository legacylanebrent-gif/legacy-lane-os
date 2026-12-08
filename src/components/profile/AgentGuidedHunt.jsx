import React, { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Sparkles, Search, Check, Plus, Loader2,
  ShoppingBag, ChevronRight, RotateCcw, X, ListFilter,
  Image as ImageIcon
} from 'lucide-react';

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

const GROUP_ORDER = ['specific', 'similar', 'category'];

export default function AgentGuidedHunt({ user, onItemsAdded }) {
  const [step, setStep] = useState('find');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [imageUrl, setImageUrl] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState({});
  const [customTitle, setCustomTitle] = useState('');
  const [customItems, setCustomItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const groups = useMemo(() => {
    if (!result?.groups) return [];
    return GROUP_ORDER
      .map(key => result.groups.find(g => g?.key === key))
      .filter(g => g && Array.isArray(g.items) && g.items.length > 0);
  }, [result]);

  const groupLabel = (key) => {
    if (key === 'specific') return 'Exact items and the same brand';
    if (key === 'similar') return 'Similar items from other brands';
    return result?.inferred_category ? `Anything in ${result.inferred_category}` : 'Anything in this category';
  };

  const totalSelected = Object.keys(selected).length + customItems.length;

  const reset = () => {
    setStep('find');
    setCategory('');
    setQuery('');
    setResult(null);
    setSelected({});
    setCustomItems([]);
    setCustomTitle('');
    setError('');
    setImageUrl(null);
  };

  const handleImage = async (file) => {
    if (!file) return;
    setUploadingImage(true);
    setError('');
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setImageUrl(file_url);

      setAnalyzingImage(true);
      const response = await base44.functions.invoke('analyzeItemImage', {
        image_url: file_url,
        categories: CATEGORIES,
      });
      const analysis = response.data;
      if (analysis && analysis.sensitive) {
        setError('That photo may contain sensitive material, so it was not used. Please describe the item instead.');
      } else if (analysis && analysis.searchQuery) {
        setQuery(analysis.searchQuery);
        if (analysis.category) setCategory(analysis.category);
      } else if (analysis && analysis.category) {
        setCategory(analysis.category);
      } else {
        setError('We could not read that photo. Please describe the item below.');
      }
    } catch (err) {
      console.error('Upload or analysis error:', err);
      setError('We could not read that photo. Please describe the item below.');
    } finally {
      setUploadingImage(false);
      setAnalyzingImage(false);
    }
  };

  const handleFind = async () => {
    if (!query.trim()) return;
    setGenerating(true);
    setError('');
    try {
      const response = await base44.functions.invoke('generateItemList', {
        category,
        query: query.trim(),
        categories: CATEGORIES,
      });
      setResult(response.data);
      setSelected({});
      setStep('results');
    } catch (e) {
      setError('Could not find items. Please try again.');
      console.error('generateItemList error:', e);
    } finally {
      setGenerating(false);
    }
  };

  const toggleItem = (id, item) => {
    setSelected(prev => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = item;
      return next;
    });
  };

  const groupIds = (group) => group.items.map((_, idx) => `${group.key}-${idx}`);
  const groupAllSelected = (group) => groupIds(group).every(id => selected[id]);

  const toggleGroup = (group) => {
    setSelected(prev => {
      const next = { ...prev };
      if (groupIds(group).every(id => prev[id])) {
        groupIds(group).forEach(id => delete next[id]);
      } else {
        group.items.forEach((item, idx) => { next[`${group.key}-${idx}`] = item; });
      }
      return next;
    });
  };

  const addCustomItem = () => {
    const title = customTitle.trim();
    if (!title) return;
    setCustomItems(prev => [...prev, { title, description: '', brand: '', subcategory: '', era: '', estimated_value_min: null, estimated_value_max: null }]);
    setCustomTitle('');
  };

  const toWantedItem = (item) => ({
    buyer_id: user.id,
    buyer_name: user.full_name || user.email,
    title: item.title,
    description: item.description || '',
    brand: item.brand || '',
    category: item.category || result?.inferred_category || category || '',
    subcategory: item.subcategory || '',
    era: item.era || '',
    budget_min: item.estimated_value_min || null,
    budget_max: item.estimated_value_max || null,
    condition: 'any',
    shipping_ok: true,
    public_visibility: true,
    status: 'active',
  });

  const handleSave = async () => {
    if (totalSelected === 0) return;
    setSaving(true);
    setError('');
    try {
      const itemsToSave = [...Object.values(selected), ...customItems].map(toWantedItem);
      await base44.entities.WantedItem.bulkCreate(itemsToSave);
      if (onItemsAdded) onItemsAdded();
      reset();
    } catch (e) {
      console.error('Error saving items:', e);
      setError('Could not save items. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const stepIndex = step === 'results' ? 1 : 0;
  const canFind = !!query.trim() && !generating && !analyzingImage && !uploadingImage;

  return (
    <Card className="border-orange-200 bg-gradient-to-br from-white via-orange-50/30 to-amber-50/30">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="w-5 h-5 text-orange-500" />
          Find what you're hunting for
        </CardTitle>
        <p className="text-xs text-slate-500">
          Upload a photo or describe the item — then pick from exact matches, similar pieces or the whole category
        </p>
      </CardHeader>
      <CardContent>
        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-5">
          {['Find', 'Select'].map((s, i) => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                i < stepIndex ? 'bg-green-100 text-green-700' :
                i === stepIndex ? 'bg-orange-100 text-orange-700' :
                'bg-slate-100 text-slate-400'
              }`}>
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                  i < stepIndex ? 'bg-green-500 text-white' :
                  i === stepIndex ? 'bg-orange-500 text-white' :
                  'bg-slate-300 text-white'
                }`}>
                  {i < stepIndex ? <Check className="w-2.5 h-2.5" /> : i + 1}
                </span>
                {s}
              </div>
              {i === 0 && <ChevronRight className="w-3 h-3 text-slate-300" />}
            </React.Fragment>
          ))}
        </div>

        {/* Step 1: describe or photograph the item */}
        {step === 'find' && (
          <div className="space-y-4">
            <div>
              <Label className="text-sm mb-2 block">Photo (optional)</Label>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 bg-slate-50">
                {imageUrl ? (
                  <div className="relative flex items-center justify-center bg-white rounded-lg border border-slate-200 p-2">
                    <img src={imageUrl} alt="Uploaded item" className="max-w-full max-h-40 w-auto h-auto object-contain rounded" />
                    <button
                      type="button"
                      onClick={() => { setImageUrl(null); setError(''); }}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 shadow-sm"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <div className="flex flex-col items-center justify-center py-6 text-center">
                      {uploadingImage ? (
                        <Loader2 className="w-8 h-8 text-orange-500 animate-spin mb-3" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-400 mb-3" />
                      )}
                      <p className="text-sm font-medium text-slate-700 mb-1">
                        {uploadingImage ? 'Uploading...' : 'Upload a photo of the item'}
                      </p>
                      <p className="text-xs text-slate-500">
                        We'll describe it for you — you can edit the description below
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImage(e.target.files?.[0])}
                      disabled={uploadingImage || analyzingImage}
                    />
                  </label>
                )}
                {analyzingImage && (
                  <div className="flex items-center justify-center gap-2 text-sm text-purple-700 mt-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Reading your photo...
                  </div>
                )}
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-500">or just describe it</span>
              </div>
            </div>

            <div>
              <Label className="text-sm">What are you hunting for?</Label>
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={'e.g. "Herman Miller lounge chair", "vintage watering cans"'}
                className="mt-1"
                onKeyDown={e => e.key === 'Enter' && canFind && handleFind()}
              />
            </div>

            <div>
              <Label className="text-sm">
                Category <span className="font-normal text-slate-400">(optional)</span>
              </Label>
              <Select value={category || 'auto'} onValueChange={v => setCategory(v === 'auto' ? '' : v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="We'll pick one for you" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  <SelectItem value="auto">We'll pick one for you</SelectItem>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <Button
              className="bg-orange-600 hover:bg-orange-700 w-full"
              disabled={!canFind}
              onClick={handleFind}
            >
              {generating ? (
                <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Finding items...</>
              ) : (
                <><Search className="w-4 h-4 mr-1" /> Find items</>
              )}
            </Button>
          </div>
        )}

        {/* Step 2: pick from the suggestions */}
        {step === 'results' && (
          <div className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>
            )}

            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Pick what to watch for</h3>
                <p className="text-xs text-slate-500">Choose as many as you like — exact, similar or whole category</p>
              </div>
              <Badge variant="outline" className="text-orange-600 border-orange-300 flex-shrink-0">
                {totalSelected} selected
              </Badge>
            </div>

            {groups.map(group => (
              <div key={group.key} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {groupLabel(group.key)}
                  </p>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    className="text-[11px] font-medium text-orange-600 hover:text-orange-700 flex-shrink-0"
                  >
                    {groupAllSelected(group) ? 'Clear' : 'Select all'}
                  </button>
                </div>

                {group.items.map((item, idx) => {
                  const id = `${group.key}-${idx}`;
                  const isSelected = !!selected[id];
                  return (
                    <div
                      key={id}
                      onClick={() => toggleItem(id, item)}
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-orange-400 bg-orange-50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-orange-200'
                      }`}
                    >
                      <div className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        isSelected ? 'bg-orange-500 border-orange-500' : 'border-slate-300'
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-slate-800 break-words">{item.title}</p>
                        {item.description && (
                          <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {item.brand && (
                            <Badge variant="secondary" className="text-[10px]">{item.brand}</Badge>
                          )}
                          {(item.estimated_value_min || item.estimated_value_max) && (
                            <span className="text-[10px] text-green-600 font-medium">
                              ${item.estimated_value_min || 0}–${item.estimated_value_max || '?'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Add your own */}
            <div className="p-3 bg-white rounded-lg border border-dashed border-slate-300">
              <p className="text-xs font-medium text-slate-600 mb-2 flex items-center gap-1">
                <Plus className="w-3 h-3" /> Not seeing it? Add your own:
              </p>
              <div className="flex gap-2">
                <Input
                  value={customTitle}
                  onChange={e => setCustomTitle(e.target.value)}
                  placeholder="Enter an exact item title..."
                  className="text-sm h-9 min-w-0 flex-1"
                  onKeyDown={e => e.key === 'Enter' && addCustomItem()}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 border-orange-300 text-orange-700 hover:bg-orange-50 flex-shrink-0"
                  onClick={addCustomItem}
                  disabled={!customTitle.trim()}
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add
                </Button>
              </div>
              {customItems.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {customItems.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded bg-orange-50 border border-orange-200 text-sm">
                      <ShoppingBag className="w-3 h-3 text-orange-500 flex-shrink-0" />
                      <span className="flex-1 text-slate-700 truncate">{item.title}</span>
                      <button onClick={() => setCustomItems(prev => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Related categories */}
            {result?.suggested_related_categories?.length > 0 && (
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-xs font-medium text-amber-800 mb-2 flex items-center gap-1">
                  <ListFilter className="w-3 h-3" /> You might also hunt for:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.suggested_related_categories.map((rc, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="text-xs h-7 border-amber-300 text-amber-700 hover:bg-amber-100 max-w-full"
                      onClick={() => {
                        setCategory(rc);
                        setQuery('');
                        setStep('find');
                      }}
                    >
                      <span className="truncate">{rc}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
              <Button variant="outline" onClick={reset} className="w-full sm:flex-1">
                <RotateCcw className="w-4 h-4 mr-1" /> Start Over
              </Button>
              <Button variant="outline" onClick={() => setStep('find')} className="w-full sm:flex-1">
                Refine Search
              </Button>
              <Button
                className="bg-orange-600 hover:bg-orange-700 w-full sm:flex-1"
                disabled={totalSelected === 0 || saving}
                onClick={handleSave}
              >
                {saving ? (
                  <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Saving...</>
                ) : (
                  <><ShoppingBag className="w-4 h-4 mr-1" /> Add {totalSelected} to Hunt List</>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}