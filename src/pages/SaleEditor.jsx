import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import CommunicationsPanel from '@/components/saleops/CommunicationsPanel';
import LaborEntriesPanel from '@/components/saleops/LaborEntriesPanel';
import SaleSkipGuideModal from '@/components/estate/SaleSkipGuideModal';
import useSalePhotoAnalysis from '@/hooks/useSalePhotoAnalysis';
import SalePhotoAnalysisPanel from '@/components/estate/SalePhotoAnalysisPanel';
import SaleNotesPanel from '@/components/saleops/SaleNotesPanel';
import ReferralSourceCard from '@/components/saleops/ReferralSourceCard';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import GuestPaymentSettingsCard from '@/components/estate/GuestPaymentSettingsCard';
import { isGuestSeller, guestPaymentMethods, labelForMethod } from '@/lib/salePaymentMethods';

import { ArrowLeft, Plus, X, Camera, Sparkles, Wand2, FileDown, Printer, Rocket, RotateCw, RotateCcw } from 'lucide-react';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { Switch } from '@/components/ui/switch';
import BatchPhotoGeneratorModal from '@/components/estate/BatchPhotoGeneratorModal';
import BatchPricingModal from '@/components/estate/BatchPricingModal';
import SaleClientPermissionsModal from '@/components/estate/SaleClientPermissionsModal';

import ZipAddressEntry from '@/components/estate/ZipAddressEntry';
import { canCreateSale, getSaleCreationMissing } from '@/components/profile/ProfileCompletionGate';
import GoogleLensCreditDisplay from '@/components/pricing/GoogleLensCreditDisplay';
import { getImageSrc } from '@/utils/imageOptimizer';
import PdfGenerationModal from '@/components/estate/PdfGenerationModal';
import BuyoutEventSection from '@/components/estate/BuyoutEventSection';
import ImageImportModal from '@/components/estate/ImageImportModal';
import DeepSearchProgressModal from '@/components/estate/DeepSearchProgressModal';
import SaleTeamSection from '@/components/estate/SaleTeamSection';
import FeaturedPlacementsCard from '@/components/estate/FeaturedPlacementsCard';
import SiteAssessmentSection from '@/components/saleops/SiteAssessmentSection';
import AccessPlanSection from '@/components/saleops/AccessPlanSection';
import PostSaleActionsCard from '@/components/estate/PostSaleActionsCard';
import SaleEditorFooter from '@/components/estate/SaleEditorFooter';
import PublishGalleryDialog from '@/components/estate/PublishGalleryDialog';
import usePublishGalleryPrompt from '@/hooks/usePublishGalleryPrompt';
import SaleEditorTabs, { SALE_EDITOR_TABS } from '@/components/estate/SaleEditorTabs';
import SaleEditorWalkthrough from '@/components/estate/SaleEditorWalkthrough';
import useSaleTabProgress from '@/hooks/useSaleTabProgress';
import PhotoViewTabs from '@/components/estate/PhotoViewTabs';
import { applyDistanceSnapshot } from '@/components/saleops/distanceSnapshot';

import SaleDatesCard from '@/components/estate/SaleDatesCard';

// The sale's stage is set only by the server-verified publish flow, so the editor
// displays it read-only rather than offering a status the page cannot save.
const STATUS_LABELS = {
  draft: 'Draft (not published)',
  upcoming: 'Published — upcoming',
  active: 'Published — happening now',
  completed: 'Completed',
  archived: 'Archived',
};

export default function SaleEditor() {
  const navigate = useNavigate();
  const [saleId, setSaleId] = useState(null);
  const [activeTab, setActiveTab] = useState('info');
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [user, setUser] = useState(null);
  // Guest sellers take payment offline only — card is never an option for them.
  const guestSeller = isGuestSeller(user);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showImageImportModal, setShowImageImportModal] = useState(false);
  const [showGeneratorModal, setShowGeneratorModal] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [paymentMethodInput, setPaymentMethodInput] = useState('');
  const [photoTab, setPhotoTab] = useState('thumbnails');
  const [photoTitles, setPhotoTitles] = useState({});
  const [photoDescriptions, setPhotoDescriptions] = useState({});
  const [photoPricing, setPhotoPricing] = useState({});
  const [serpSearching, setSerpSearching] = useState({});
  const [serpResults, setSerpResults] = useState({});
  const [generatingTags, setGeneratingTags] = useState(false);
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const [featuredNationally, setFeaturedNationally] = useState(false);
  const [featuredLocally, setFeaturedLocally] = useState(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [originalStatus, setOriginalStatus] = useState('draft');
  const [serpBatchRunning, setSerpBatchRunning] = useState(false);
  const [serpBatchProgress, setSerpBatchProgress] = useState({ current: 0, total: 0, stoppedAt: null });
  const [quickScanning, setQuickScanning] = useState(false);
  const [quickScanProgress, setQuickScanProgress] = useState({ current: 0, total: 0 });
  const [showSkipGuideModal, setShowSkipGuideModal] = useState(false);
  const [step1Completed, setStep1Completed] = useState(false);
  const [showQuickScanGuideModal, setShowQuickScanGuideModal] = useState(false);
  const [showDeepSearchGuideModal, setShowDeepSearchGuideModal] = useState(false);
  const [imageThumbnails, setImageThumbnails] = useState({});
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [imageDebugInfo, setImageDebugInfo] = useState([]);
  const [imageErrors, setImageErrors] = useState({});
  const [showDeepSearchModal, setShowDeepSearchModal] = useState(false);
  const [deepSearchModalIndex, setDeepSearchModalIndex] = useState(0);
  const [regeneratingThumbs, setRegeneratingThumbs] = useState(false);
  const [thumbProgress, setThumbProgress] = useState({ current: 0, total: 0 });
  const [pdfStatus, setPdfStatus] = useState('loading');
  const [pdfProgress, setPdfProgress] = useState(0);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [creditRefreshTrigger, setCreditRefreshTrigger] = useState(0);
  const [creditDisplayKey, setCreditDisplayKey] = useState(0);
  const gridRef = useRef(null);
  const pointerIdRef = useRef(null);
  const pdfCancelRef = useRef(false);
  const autoSaveTimer = useRef(null);
  // Auto-save may create the first record, so it needs a synchronous guard:
  // a slow create must never be started twice and leave duplicate drafts.
  const creatingRef = useRef(false);
  // P0 security — original sale team at load; used to detect team changes and
  // keep sale_team_ids projections on sale child records in sync.
  const originalTeamRef = useRef([]);
  const isInitialLoad = useRef(true);
  const saleIdRef = useRef(null);
  const runBatchRef = useRef(null);
  const quickScanCancelRef = useRef(false);
  const formDataRef = useRef(null);
  const originalLocationRef = useRef(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    sale_type: '',
    status: 'draft',
    property_address: { street: '', city: '', state: '', zip: '' },
    location: null,
    sale_dates: [],
    images: [],
    categories: [],
    commission_rate: '',
    special_notes: '',
    payment_methods: [],
    buyout_config: null,
    promoted_to_all_users: false,
    sale_team: [],
    site_assessment: {},
    distance_miles: null
  });

  const mergeStoredPhotos = (incoming) => {
    setFormData(prev => {
      const images = incoming.map(photo => {
        const local = prev.images.find(p => photo.pipeline?.id && p.pipeline?.id === photo.pipeline.id || p.url === photo.url);
        return local?._dirty ? local : photo;
      });
      const next = { ...prev, images };
      formDataRef.current = next;
      return next;
    });
  };
  const galleryPrompt = usePublishGalleryPrompt({
    saleId,
    photos: formData.images,
    onStoredPhotos: mergeStoredPhotos,
    publish: () => handlePublish(),
  });
  // Canonical photo analysis. Every photo carries its own saved job, so work
  // survives a reload and a finished search is never paid for twice.
  const analysis = useSalePhotoAnalysis({
    // Waits for the sale to load, so copied-in results are not overwritten by the load.
    saleId: loading ? null : saleId,
    onPhoto: photo => {
      setFormData(prev => {
        const next = { ...prev, images: prev.images.map(p => p.pipeline?.id === photo.pipeline?.id ? p._dirty ? { ...p, pipeline: { ...photo.pipeline, revision: p.pipeline.revision, edit_revision: p.pipeline.edit_revision } } : photo : p) };
        formDataRef.current = next;
        return next;
      });
    },
    onRunComplete: () => {
      if (!saleId) return;
      base44.entities.EstateSale.filter({ id: saleId }).then(res => {
        if (res[0]) mergeStoredPhotos(res[0].images || []);
      });
    }
  });

  const startedTabs = useSaleTabProgress(saleId, formData, activeTab);

  // Keep saleIdRef in sync so auto-save closure has latest value
  useEffect(() => {
    saleIdRef.current = saleId;
  }, [saleId]);

  // Debug: track image src info whenever images change
  useEffect(() => {
    const info = formData.images.slice(0, 5).map((img, i) => {
      const src = getImageSrc(img, 200, { imageThumbnails, index: i });
      const hasUrl = !!img.url;
      const hasThumb = !!img.thumbnail_url;
      const hasMapThumb = !!(imageThumbnails && imageThumbnails[String(i)]);
      return { index: i, src: src ? `${src.substring(0, 80)}...` : 'NULL', hasUrl, hasThumb, hasMapThumb, urlType: typeof img.url };
    });
    setImageDebugInfo(info);
  }, [formData.images, imageThumbnails]);

  // Keep formDataRef in sync so auto-save always writes the latest state
  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  // Reset stuck saving state when user returns from another tab (e.g. Google Lens)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setSaving(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // First-visit walkthrough — shows on the user's first and second visit only, and never
  // again once they press "Do not show again" (saved on their preferences).
  useEffect(() => {
    if (!user?.id) return;
    const doneKey = `saleEditorTourDone_${user.id}`;
    const visitsKey = `saleEditorVisits_${user.id}`;
    const visits = (parseInt(localStorage.getItem(visitsKey) || '0', 10) || 0) + 1;
    localStorage.setItem(visitsKey, String(visits));
    if (user.sale_editor_tour_dismissed || localStorage.getItem(doneKey)) return;
    if (visits > 2) return;
    setTourStep(0);
    setActiveTab(SALE_EDITOR_TABS[0].value);
    const timer = setTimeout(() => setTourOpen(true), 800);
    return () => clearTimeout(timer);
  }, [user?.id]);

  // Keep the floating AI Coach / voice controls out of the way while the tour is open.
  useEffect(() => {
    document.body.classList.toggle('tour-active', tourOpen);
    return () => document.body.classList.remove('tour-active');
  }, [tourOpen]);

  const closeTour = () => setTourOpen(false);

  const dismissTourForever = async () => {
    setTourOpen(false);
    if (user?.id) localStorage.setItem(`saleEditorTourDone_${user.id}`, '1');
    await base44.auth.updateMe({ sale_editor_tour_dismissed: true }).catch(() => {});
  };

  const goToTourStep = (next) => {
    const clamped = Math.max(0, Math.min(SALE_EDITOR_TABS.length - 1, next));
    setTourStep(clamped);
    setActiveTab(SALE_EDITOR_TABS[clamped].value);
  };

  // Auto-save: debounce 3s after any formData change (skip initial load)
  // NOTE: images are intentionally excluded — they are saved directly on each mutation
  useEffect(() => {
    if (isInitialLoad.current) return;
    if (!formData.title.trim() || !formData.property_address.city.trim()) return;

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      setAutoSaving(true);
      try {
        const latest = formDataRef.current;
        const user = await base44.auth.me();
        const saveData = {
          title: latest.title,
          description: latest.description,
          sale_type: latest.sale_type,
          property_address: {
            ...latest.property_address,
            formatted_address: `${latest.property_address.street}, ${latest.property_address.city}, ${latest.property_address.state} ${latest.property_address.zip}`
          },
          location: latest.location,
          sale_dates: latest.sale_dates,
          commission_rate: latest.commission_rate ? parseFloat(latest.commission_rate) : null,
          categories: latest.categories,
          special_notes: latest.special_notes,
          payment_methods: guestSeller ? guestPaymentMethods(latest.payment_methods) : latest.payment_methods,
          buyout_config: latest.sale_type === 'buyout_or_cleanout' ? latest.buyout_config : null,
          promoted_to_all_users: latest.sale_type === 'five_and_under_sale',
          sale_team: latest.sale_team,
          site_assessment: latest.site_assessment || {},
        };
        applyDistanceSnapshot(saveData, latest.location, user.operating_base, latest.distance_miles ?? null, originalLocationRef.current);
        const currentSaleId = saleIdRef.current;
        if (currentSaleId) {
          await base44.entities.EstateSale.update(currentSaleId, saveData);
        } else {
          // This is the only place a brand-new sale gets created automatically, so it
          // must be strictly once: the guard stops a slow create being started twice,
          // and the id is recorded in the ref and the address bar immediately so a
          // reload (or the next auto-save) continues THIS sale instead of creating
          // another empty draft.
          if (creatingRef.current) return;
          creatingRef.current = true;
          try {
            const newSale = await base44.entities.EstateSale.create({
              ...saveData,
              operator_id: user.id,
              operator_name: user.full_name,
              images: latest.images.map(img => ({ ...img })),
            });
            saleIdRef.current = newSale.id;
            setSaleId(newSale.id);
            window.history.replaceState(null, '', `?saleId=${newSale.id}`);
          } finally {
            creatingRef.current = false;
          }
        }
      } catch (e) {
        console.error('Auto-save failed:', e);
      } finally {
        setAutoSaving(false);
      }
    }, 3000);

    return () => clearTimeout(autoSaveTimer.current);
  }, [formData, originalStatus]);

  useEffect(() => {
    const init = async () => {
      try {
        const currentUser = await base44.auth.me();
        if (!currentUser) {
          base44.auth.redirectToLogin('/SaleEditor');
          return;
        }
        setUser(currentUser);

        const params = new URLSearchParams(window.location.search);
        const id = params.get('saleId');
        if (id) {
          setSaleId(id);
          await loadSale(id);
        } else {
          setLoading(false);
        }
        setTimeout(() => { isInitialLoad.current = false; }, 500);
      } catch (err) {
        console.error('SaleEditor init error:', err);
        base44.auth.redirectToLogin('/SaleEditor');
      }
    };
    init();
  }, []);

  const loadSale = async (id) => {
    try {
      const [sales, initialized] = await Promise.all([
        base44.entities.EstateSale.filter({ id }),
        base44.functions.invoke('saveSaleImageChanges', { sale_id: id })
      ]);
      const saleData = sales[0] ? { ...sales[0], images: initialized.data.images } : null;
      if (!saleData) throw new Error('Sale not found');

      setOriginalStatus(saleData.status || 'draft');
      originalLocationRef.current = saleData.location || null;
      setFormData({
        title: saleData.title || '',
        description: saleData.description || '',
        sale_type: saleData.sale_type || '',
        status: saleData.status || 'draft',
        property_address: saleData.property_address || { street: '', city: '', state: '', zip: '' },
        location: saleData.location || null,
        site_assessment: saleData.site_assessment || {},
        distance_miles: saleData.distance_miles ?? null,
        sale_dates: saleData.sale_dates || [],
        images: (saleData.images || []).map(img => {
          const imageObj = typeof img === 'string' ? { url: img, name: '', description: '' } : img;
          // Preserve serp_search_status so saves don't wipe out SalePhotoReviewStep decisions
          return imageObj;
        }),
        categories: saleData.categories || [],
        commission_rate: saleData.commission_rate || '',
        special_notes: saleData.special_notes || '',
        payment_methods: saleData.payment_methods || [],
        buyout_config: saleData.buyout_config || null,
        promoted_to_all_users: saleData.promoted_to_all_users || false,
        national_featured: saleData.national_featured || false,
        sale_team: saleData.sale_team || []
      });
      originalTeamRef.current = saleData.sale_team || [];
      setFeaturedNationally(saleData.national_featured || false);
      setFeaturedLocally(saleData.local_featured || false);
      setImageThumbnails(saleData.image_thumbnails || {});

      const pricingData = await base44.entities.ItemPricing.filter({ sale_id: id });
      const pricingMap = {};
      pricingData.forEach(pricing => {
        pricingMap[pricing.photo_url] = {
          sources: pricing.sources || [],
          low_price: pricing.low_price,
          high_price: pricing.high_price,
          average_price: pricing.sources ?
            Math.round(pricing.sources.reduce((sum, s) => sum + s.price, 0) / pricing.sources.length) : 0
        };
      });
      setPhotoPricing(pricingMap);

      // Restore serpResults from saved SaleItemPricing records
      const serpData = await base44.entities.SaleItemPricing.filter({ sale_id: id });
      const serpMap = {};
      serpData.forEach(record => {
        serpMap[record.image_url] = {
          item_title: record.item_title,
          price_range: {
            min: record.price_min,
            max: record.price_max,
            avg: record.price_avg,
          },
          matches: record.top_matches || [],
        };
      });
      setSerpResults(serpMap);

      // Auto-complete step 1 if they've previously reviewed photos or done AI searches
      const images = saleData.images || [];
      const hasSkipped = images.some(img => img.skip_item === true || img.skip_item === false);
      const hasSerpResults = serpData.length > 0;
      const hasProcessed = images.some(img => img.name || img.description || img.ai_first_search_price);
      // Also complete if images have been explicitly saved via SalePhotoReviewStep (any has skip_updated_at)
      const hasBeenReviewed = images.some(img => img.skip_updated_at);
      if (hasSkipped || hasSerpResults || hasProcessed || hasBeenReviewed) {
        setStep1Completed(true);
      }
    } catch (error) {
      console.error('Error loading sale:', error);
      alert('Error loading sale: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getGoogleMapsKey = async () => {
    try {
      const response = await base44.functions.invoke('getConfig', {});
      return response.data.GOOGLE_MAPS_API_KEY;
    } catch (error) {
      return '';
    }
  };

  const geocodeAddress = async (address) => {
    if (!address.city || !address.state) return;
    try {
      const fullAddress = `${address.street ? address.street + ', ' : ''}${address.city}, ${address.state} ${address.zip}`;
      const key = await getGoogleMapsKey();
      if (!key) return;
      const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(fullAddress)}&key=${key}`);
      const data = await response.json();
      if (data.results && data.results[0]) {
        const location = data.results[0].geometry.location;
        setFormData(prev => ({ ...prev, location: { lat: location.lat, lng: location.lng } }));
      }
    } catch (error) {
      console.error('Error geocoding address:', error);
    }
  };

  const handleOpenImageImport = () => {
    setShowImageImportModal(true);
  };

  // Returns false if the photos could not be saved to the sale.
  const saveImportedImages = async (newImages) => {
    // Update local state
    setFormData(prev => ({ ...prev, images: newImages }));

    const currentSaleId = saleIdRef.current;
    if (currentSaleId) {
      try {
        const saved = await base44.functions.invoke('saveSaleImageChanges', { sale_id: currentSaleId, append: newImages });
        mergeStoredPhotos(saved.data.images);
      } catch (dbErr) {
        console.error('DB save after import failed:', dbErr.message);
        alert('Photos uploaded but save to sale failed. Please click Save manually.');
        return false;
      }
    }
    return true;
  };

  const handleImageImportComplete = (newImages) => {
    setShowImageImportModal(false);
    if (newImages) saveImportedImages(newImages); // null means the user cancelled
  };

  const handlePublish = async () => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    // Determine proper status from sale dates
    let newStatus = 'upcoming';
    if (formData.sale_dates && formData.sale_dates.length > 0) {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const hasActiveDay = formData.sale_dates.some(d => d.date <= today);
      if (hasActiveDay) {
        // Check if any day is currently in progress or starts today
        const hasToday = formData.sale_dates.some(d => d.date === today);
        newStatus = hasToday ? 'active' : 'upcoming';
      }
    }

    if (!formData.title.trim()) { alert('Please enter a sale title'); return; }
    if (!formData.property_address.city.trim()) { alert('Please enter a city'); return; }

    setSaving(true);
    try {
      const user = await base44.auth.me();

      // 1) Save the sale CONTENT only. Status is never written here — going live is a
      // server-verified transition, so this page cannot publish on its own, and a content
      // save must never push a published sale back to draft.
      const saveData = {
        title: formData.title,
        description: formData.description,
        sale_type: formData.sale_type,
        property_address: {
          ...formData.property_address,
          formatted_address: `${formData.property_address.street}, ${formData.property_address.city}, ${formData.property_address.state} ${formData.property_address.zip}`
        },
        location: formData.location,
        sale_dates: formData.sale_dates,
        commission_rate: formData.commission_rate ? parseFloat(formData.commission_rate) : null,
        categories: formData.categories,
        special_notes: formData.special_notes,
        payment_methods: guestSeller ? guestPaymentMethods(formData.payment_methods) : formData.payment_methods,
        buyout_config: formData.sale_type === 'buyout_or_cleanout' ? formData.buyout_config : null,
        promoted_to_all_users: formData.sale_type === 'five_and_under_sale',
        sale_team: formData.sale_team,
        site_assessment: formData.site_assessment || {},
      };
      applyDistanceSnapshot(saveData, formData.location, user.operating_base, formData.distance_miles ?? null, originalLocationRef.current);

      let targetSaleId = saleId;
      if (targetSaleId) {
        await base44.entities.EstateSale.update(targetSaleId, saveData);
      } else {
        const newSale = await base44.entities.EstateSale.create({
          ...saveData,
          operator_id: user.id,
          operator_name: user.full_name,
          images: formData.images.map(img => ({ ...img })),
        });
        targetSaleId = newSale.id;
        saleIdRef.current = newSale.id;
        setSaleId(newSale.id);
        window.history.replaceState(null, '', `?saleId=${newSale.id}`);
      }

      // 2) Ask the server gate to publish. It verifies the company subscription or a
      // paid, bound One-Time Estate Sale package, and binds the package to this sale.
      const res = await base44.functions.invoke('salePublish', {
        action: 'publish',
        sale_id: targetSaleId,
        status: newStatus,
      });
      const result = res.data || {};

      if (!result.ok) {
        setFormData(prev => ({ ...prev, status: originalStatus || 'draft' }));
        if (result.reason === 'sale_package_required') {
          const goBuy = window.confirm(
            'Publishing your sale needs the One-Time Estate Sale package ($147, covers one sale weekend). Open the purchase page now?',
          );
          if (goBuy) window.location.href = result.purchase_url || createPageUrl('DIYSaleSignup');
        } else if (result.reason === 'no_active_subscription') {
          const goPlans = window.confirm(
            'Your company subscription is not active. Open your plans to renew and publish?',
          );
          if (goPlans) window.location.href = result.purchase_url || createPageUrl('OperatorPackages');
        } else {
          alert(result.message || 'This sale could not be published.');
        }
        return;
      }

      setFormData(prev => ({ ...prev, status: result.status }));
      setOriginalStatus(result.status);
      alert(
        result.reused_entitlement
          ? `Sale republished as "${result.status}" — no new charge.`
          : `Sale published as "${result.status}"`,
      );
      navigate(createPageUrl('MySales'));
    } catch (error) {
      console.error('Error publishing sale:', error);
      alert('Failed to publish sale: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (publish = false, skipFeeCheck = false) => {
    // A queued auto-save must never land after this explicit save.
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    if (!canCreateSale(user)) { alert(`Please complete your profile before saving a sale. Still missing: ${getSaleCreationMissing(user).join(', ')}. You can add these in My Profile.`); navigate(createPageUrl('MyProfile')); return; }
    if (!formData.title.trim()) { alert('Please enter a sale title'); return; }
    if (!formData.property_address.city.trim()) { alert('Please enter a city'); return; }

    // Saving never changes publication state. Going live is a separate, server-verified
    // transition (salePublish) so nothing on this page can publish without the
    // company subscription or a paid One-Time Estate Sale package.

    setSaving(true);
    try {
      const user = await base44.auth.me();
      const saveData = {
        title: formData.title,
        description: formData.description,
        sale_type: formData.sale_type,
        property_address: {
          ...formData.property_address,
          formatted_address: `${formData.property_address.street}, ${formData.property_address.city}, ${formData.property_address.state} ${formData.property_address.zip}`
        },
        location: formData.location,
        site_assessment: formData.site_assessment || {},
        sale_dates: formData.sale_dates,
        // NOTE: images are NOT included here — they are saved directly on each mutation
        // (upload, toggle skip, serp search, batch). Including them here would overwrite
        // serp_search_status fields written by SalePhotoReviewStep.
        // A brand-new sale has no record yet, so its photos must ride along with the create.
        ...(saleId ? {} : { images: formData.images.map(img => ({ ...img })) }),
        commission_rate: formData.commission_rate ? parseFloat(formData.commission_rate) : null,
          categories: formData.categories,
          special_notes: formData.special_notes,
          payment_methods: guestSeller ? guestPaymentMethods(formData.payment_methods) : formData.payment_methods,
          buyout_config: formData.sale_type === 'buyout_or_cleanout' ? formData.buyout_config : null,
          promoted_to_all_users: formData.sale_type === 'five_and_under_sale',
          operator_id: saleId ? undefined : user.id,
          operator_name: saleId ? undefined : user.full_name,
      };
      applyDistanceSnapshot(saveData, formData.location, user.operating_base, formData.distance_miles ?? null, originalLocationRef.current);
      if (saleId) {
        await base44.entities.EstateSale.update(saleId, saveData);
        // P0 security — when the sale team changes, sync the sale_team_ids
        // projections on sale children so team access follows assignment.
        // The sale remains the source of truth for membership.
        const newTeam = formData.sale_team || [];
        if (JSON.stringify(newTeam) !== JSON.stringify(originalTeamRef.current)) {
          originalTeamRef.current = newTeam;
          try {
            const teamUpdate = { $set: { sale_team_ids: newTeam } };
            await base44.entities.Item.updateMany({ estate_sale_id: saleId }, teamUpdate);
            await base44.entities.Transaction.updateMany({ sale_id: saleId }, teamUpdate);
            await base44.entities.Expense.updateMany({ sale_id: saleId }, teamUpdate);
          } catch (projErr) {
            console.warn('Team projection sync skipped:', projErr);
          }
        }
      } else {
        const newSale = await base44.entities.EstateSale.create(saveData);
        saleIdRef.current = newSale.id;
        setSaleId(newSale.id);
        // Keep the address bar on the saved sale so a refresh never loses it.
        window.history.replaceState(null, '', `?saleId=${newSale.id}`);
      }
      if (publish) {
        navigate(createPageUrl('MySales'));
      } else {
        alert('Sale saved successfully');
      }
    } catch (error) {
      console.error('Error saving sale:', error);
      alert('Failed to save sale: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!saleId) return;
    if (!window.confirm('Are you sure you want to delete this sale?')) return;
    setSaving(true);
    try {
      await base44.entities.EstateSale.delete(saleId);
      navigate(createPageUrl('MySales'));
    } catch (error) {
      console.error('Error deleting sale:', error);
      alert('Failed to delete sale');
      setSaving(false);
    }
  };

  const handleAddDate = (newDate) => {
    setFormData(prev => ({ ...prev, sale_dates: [...prev.sale_dates, newDate] }));
  };

  const handleRemoveDate = (index) => {
    setFormData(prev => ({ ...prev, sale_dates: prev.sale_dates.filter((_, i) => i !== index) }));
  };

  const handleGenerateFeaturedTags = async () => {
    const itemsWithInfo = formData.images.filter(img => img.name && img.description);
    if (itemsWithInfo.length === 0) { alert('Please add titles and descriptions to your items first'); return; }
    setGeneratingTags(true);
    try {
      const itemsData = itemsWithInfo.map(img => ({ name: img.name, description: img.description, price: img.price || 0 }));
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze these estate sale items and identify the most vintage, unique, and expensive items. Generate 5-8 featured item category tags that would attract buyers.\n\nItems:\n${JSON.stringify(itemsData, null, 2)}\n\nFocus on:\n- Vintage/antique items\n- Unique or rare pieces\n- High-value items\n- Items with collector appeal\n\nReturn concise, appealing category tags (e.g., "Mid-Century Furniture", "Vintage Jewelry", "Rare Collectibles").`,
        response_json_schema: { type: "object", properties: { tags: { type: "array", items: { type: "string" } } } }
      });
      const tags = response.tags || [];
      if (tags.length > 0) {
        setFormData(prev => ({ ...prev, categories: [...new Set([...(prev.categories || []), ...tags])] }));
      }
    } catch (error) {
      console.error('Error generating tags:', error);
      alert('Failed to generate tags');
    } finally {
      setGeneratingTags(false);
    }
  };

  const cleanTitle = (raw) => raw ? raw.replace(/\s*[-|—]\s*(etsy|ebay|amazon|walmart|1stdibs|ruby lane|chairish|bonanza|mercari|poshmark|facebook|google|bing|estatesales\.net|estatesales)[^\S\n]*/gi, '').trim() : raw;

  const handleSerpSearch = index => analysis.reanalyze(formData.images[index]);
  const handleQuickScan = () => analysis.start();
  const cancelQuickScan = () => analysis.stop();

  // Shared PDF builder - returns { doc, itemsWithIndex, thumbDataUrls }
  const buildPdfData = async (reportProgress = false) => {
    const itemsWithIndex = formData.images
      .map((img, origIdx) => ({ ...img, _origIdx: origIdx }))
      .filter(img => img.name || img.description || img.price || img.ai_first_search_price);

    if (itemsWithIndex.length === 0) {
      alert('No items with data to export. Add titles, descriptions, or prices first.');
      return null;
    }

    const doc = new jsPDF('p', 'mm', 'letter');
    const pgW = doc.internal.pageSize.getWidth();
    const pgH = doc.internal.pageSize.getHeight();
    const m = 8;
    const usableH = pgH - m * 2;
    const rowH = usableH / 25;
    const thumbSize = rowH - 1;
    const textStart = m + thumbSize + 2;
    const colW = (pgW - textStart - m) / 3;

    // Preload thumbnails
    const thumbDataUrls = {};
    const loadThumb = async (img) => {
      if (pdfCancelRef.current) return;
      const src = img.url ? getImageSrc(img, 200, { imageThumbnails, index: img._origIdx }) : null;
      if (!src) return;
      try {
        const imageEl = new Image();
        imageEl.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          imageEl.onload = resolve;
          imageEl.onerror = reject;
          imageEl.src = src;
        });
        const canvas = document.createElement('canvas');
        canvas.width = thumbSize * 3;
        canvas.height = thumbSize * 3;
        canvas.getContext('2d').drawImage(imageEl, 0, 0, canvas.width, canvas.height);
        thumbDataUrls[img.url] = canvas.toDataURL('image/jpeg', 0.5);
      } catch (_) {}
    };

    let loaded = 0;
    const total = itemsWithIndex.length;
    const chunkSize = 10;
    for (let i = 0; i < itemsWithIndex.length; i += chunkSize) {
      if (pdfCancelRef.current) return null;
      const chunk = itemsWithIndex.slice(i, i + chunkSize);
      await Promise.all(chunk.map(loadThumb));
      loaded = Math.min(i + chunkSize, total);
      if (reportProgress) setPdfProgress(Math.round((loaded / total) * 40));
    }

    if (pdfCancelRef.current) return null;

    // Title header
    doc.setFontSize(11);
    doc.setTextColor(40, 40, 40);
    doc.text((formData.title || 'Estate Sale Items').substring(0, 50), m, m + 6);

    // Column headers
    const headerY = m + 10;
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text('Name', textStart, headerY);
    doc.text('Description', textStart + colW, headerY);
    doc.text('Price', textStart + colW * 2, headerY);
    doc.setDrawColor(220, 220, 220);
    doc.line(m, headerY + 1, pgW - m, headerY + 1);

    let y = headerY + 1.5;
    let count = 0;

    for (const img of itemsWithIndex) {
      if (pdfCancelRef.current) return null;

      // Hard page break: if next row overflows bottom margin, start new page
      if (y + rowH > pgH - m) {
        doc.addPage();
        y = m + 4;
        doc.setDrawColor(220, 220, 220);
        doc.line(m, y - 1, pgW - m, y - 1);
      }

      if (thumbDataUrls[img.url]) {
        doc.addImage(thumbDataUrls[img.url], 'JPEG', m, y, thumbSize, thumbSize);
      }

      doc.setFontSize(8);
      doc.setTextColor(30, 30, 30);
      doc.text((img.name || '').substring(0, 30), textStart, y + 4);
      doc.setFontSize(7);
      doc.setTextColor(80, 80, 80);
      doc.text((img.description || '').substring(0, 45), textStart + colW, y + 4);

      doc.setFontSize(8);
      doc.setTextColor(0, 100, 0);
      doc.text(img.price ? `$${img.price}` : '-', textStart + colW * 2, y + 4);

      doc.setDrawColor(235, 235, 235);
      doc.line(m, y + rowH - 0.5, pgW - m, y + rowH - 0.5);

      count++;
      y += rowH;

      if (reportProgress && count % 5 === 0) {
        setPdfProgress(40 + Math.round((count / itemsWithIndex.length) * 60));
        await new Promise(r => setTimeout(r, 0));
      }
    }

    return { doc, itemsWithIndex, thumbDataUrls };
  };

  const handleExportPDF = async () => {
    pdfCancelRef.current = false;
    setPdfModalOpen(true);
    setPdfStatus('loading');
    setPdfProgress(0);

    try {
      const result = await buildPdfData(true);
      if (!result) { setPdfModalOpen(false); return; }

      setPdfStatus('building');
      setPdfProgress(100);
      setPdfStatus('done');

      setTimeout(() => {
        const filename = `${(formData.title || 'estate-sale').replace(/[^a-z0-9]/gi, '-').substring(0, 40)}-pricing.pdf`;
        result.doc.save(filename);
        setPdfModalOpen(false);
      }, 600);
    } catch (err) {
      console.error('PDF export error:', err);
      alert('Failed to generate PDF: ' + (err.message || 'Unknown error'));
      setPdfModalOpen(false);
    }
  };

  const handlePrintPDF = async () => {
    pdfCancelRef.current = false;
    setPdfModalOpen(true);
    setPdfStatus('loading');
    setPdfProgress(0);

    try {
      const result = await buildPdfData(true);
      if (!result) { setPdfModalOpen(false); return; }

      setPdfStatus('building');
      setPdfProgress(100);
      setPdfStatus('done');

      setTimeout(() => {
        const blobUrl = result.doc.output('bloburl');
        const printWindow = window.open(blobUrl, '_blank');
        if (printWindow) {
          printWindow.onload = () => printWindow.print();
        }
        setPdfModalOpen(false);
      }, 600);
    } catch (err) {
      console.error('PDF print error:', err);
      alert('Failed to generate PDF: ' + (err.message || 'Unknown error'));
      setPdfModalOpen(false);
    }
  };

  const handleExportXLS = () => {
    const itemsWithData = formData.images
      .map((img, i) => ({ ...img, _idx: i }))
      .filter(img => img.name || img.description || img.price || img.ai_first_search_price);

    if (itemsWithData.length === 0) {
      alert('No items with data to export. Add titles, descriptions, or prices first.');
      return;
    }

    const rows = itemsWithData.map((img) => {
      const aiPrice = img.ai_first_search_price || (serpResults[img.url]?.price_range?.avg);
      return {
        'Name': img.name || '',
        'Description': img.description || '',
        'AI Price': aiPrice ? `$${aiPrice}` : '',
        'Listing Price': img.price ? `$${img.price}` : '',
      };
    });

    // Add summary row
    const totalListed = itemsWithData.filter(i => i.price).length;
    const totalValue = itemsWithData.reduce((sum, i) => sum + (i.price || 0), 0);
    rows.push({
      'Name': '',
      'Description': `${totalListed} items priced`,
      'AI Price': '',
      'Listing Price': totalValue > 0 ? `$${totalValue} total` : '',
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    // Set column widths
    ws['!cols'] = [
      { wch: 35 },  // Name
      { wch: 50 },  // Description
      { wch: 14 },  // AI Price
      { wch: 14 },  // Listing Price
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pricing Sheet');

    const filename = `${(formData.title || 'estate-sale').replace(/[^a-z0-9]/gi, '-').substring(0, 40)}-pricing.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  const handleRotateImage = async (index, direction = 'cw') => {
    const img = formData.images[index];
    if (!img) return;
    const currentRot = typeof img.rotation === 'number' ? img.rotation : 0;
    const delta = direction === 'cw' ? 90 : -90;
    let newRot = (currentRot + delta) % 360;
    if (newRot < 0) newRot += 360;
    const updatedImages = [...formData.images];
    updatedImages[index] = { ...updatedImages[index], rotation: newRot };
    setFormData(prev => ({ ...prev, images: updatedImages }));
    const currentSaleId = saleIdRef.current;
    if (currentSaleId) {
      try {
        await base44.functions.invoke('saveSaleImageChanges', {
          sale_id: currentSaleId,
          updates: [{ photo_id: img.pipeline?.id, image_url: img.url, image_revision: img.pipeline?.revision, fields: { rotation: newRot } }],
        });
      } catch (e) {
        console.error('Failed to persist rotation:', e.message);
      }
    }
  };

  const handlePointerDown = (e, index) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    setDragIndex(index);
    setDragOverIndex(index);
  };

  const handlePointerMove = (e) => {
    if (dragIndex === null) return;
    const container = gridRef.current;
    if (!container) return;
    const children = container.children;
    let closest = dragIndex;
    let closestDist = Infinity;
    for (let i = 0; i < children.length; i++) {
      const r = children[i].getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const d = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (d < closestDist) { closestDist = d; closest = i; }
    }
    if (closest !== dragOverIndex) setDragOverIndex(closest);
  };

  const handlePointerUp = async () => {
    if (dragIndex !== null && dragOverIndex !== null && dragIndex !== dragOverIndex) {
      const items = [...formData.images];
      const [moved] = items.splice(dragIndex, 1);
      items.splice(dragOverIndex, 0, moved);
      setFormData(prev => ({ ...prev, images: items }));
      const currentSaleId = saleIdRef.current;
      if (currentSaleId) {
        // Order only — the server keeps each photo's own stored content.
        await base44.functions.invoke('saveSaleImageChanges', {
          sale_id: currentSaleId,
          order: items.map(i => i.pipeline?.id || i.url),
        });
      }
    }
    setDragIndex(null);
    setDragOverIndex(null);
    pointerIdRef.current = null;
  };

  // Global pointer listeners when dragging
  useEffect(() => {
    if (dragIndex === null) return;
    const onMove = (e) => handlePointerMove(e);
    const onUp = () => handlePointerUp();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragIndex, dragOverIndex]);

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="h-64 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  const profileOk = canCreateSale(user);
  // A sale that is already live keeps the same action — it just republishes the
  // changes — so the button says so instead of implying a first publish.
  const saleIsPublished = ['upcoming', 'active', 'completed'].includes(originalStatus);
  const publishLabel = saleIsPublished ? 'Update Published' : 'Publish';

  return (
    <div className="min-h-screen bg-slate-50 overflow-x-hidden w-full max-w-full">
      <div className="bg-white border-b border-slate-200">
        <div className="px-4 lg:px-6 py-3 space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
          {/* Title row */}
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => navigate(createPageUrl('MySales'))} className="text-slate-600 hover:text-slate-900 flex-shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg lg:text-xl font-serif font-bold text-slate-900 truncate">{saleId ? 'Edit Sale' : 'Create New Sale'}</h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                {autoSaving ? '⏳ Auto-saving...' : 'Fill in the details for your estate sale'}
              </p>
            </div>
          </div>
          {/* Buttons: 2×2 grid on mobile, row on desktop */}
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-row sm:gap-2 sm:items-center flex-shrink-0">
            <Button onClick={() => handleSave(true)} disabled={saving} size="sm" className="bg-orange-600 hover:bg-orange-700 text-xs">
              {saving ? 'Saving...' : 'Save & Close'}
            </Button>
            <Button onClick={galleryPrompt.ask} disabled={saving} size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
              <Rocket className="w-3 h-3 mr-1" />
              {saving ? '...' : publishLabel}
            </Button>
            <Button variant="outline" onClick={() => handleSave(false)} disabled={saving} size="sm" className="text-xs">
              {saving ? 'Saving...' : 'Save'}
            </Button>
            <Button variant="outline" onClick={() => navigate(createPageUrl('MySales'))} size="sm" className="text-xs">Cancel</Button>
          </div>
        </div>
      </div>

      <>
        <BatchPhotoGeneratorModal
        open={showGeneratorModal}
        onClose={() => setShowGeneratorModal(false)}
        images={formData.images}
        onPhotosUpdated={(index, photo) => {
          const updated = [...formData.images];
          updated[index] = photo;
          setFormData({ ...formData, images: updated });
        }}
        onTitleGenerated={(index, title) => {
          const key = formData.images[index]?.url;
          if (key) {
            setPhotoTitles(prev => ({ ...prev, [key]: title }));
            const updated = [...formData.images];
            updated[index].name = title;
            setFormData({ ...formData, images: updated });
          }
        }}
        onDescriptionGenerated={(index, description) => {
          const key = formData.images[index]?.url;
          if (key) {
            setPhotoDescriptions(prev => ({ ...prev, [key]: description }));
            const updated = [...formData.images];
            updated[index].description = description;
            setFormData({ ...formData, images: updated });
          }
        }}
        startIndex={0}
      />

      <BatchPricingModal
        open={showPricingModal}
        onClose={() => setShowPricingModal(false)}
        images={formData.images}
        saleId={saleId}
        onPriceUpdated={(index, price) => {
          const updated = [...formData.images];
          updated[index].price = price;
          setFormData({ ...formData, images: updated });
        }}
        onPricingGenerated={(index, pricingData) => {
          const key = formData.images[index]?.url;
          if (key) {
            setPhotoPricing(prev => ({ ...prev, [key]: pricingData }));
          }
        }}
        startIndex={0}
      />

        <SaleClientPermissionsModal
          open={showPermissionsModal}
          onClose={() => setShowPermissionsModal(false)}
          saleId={saleId}
        />

        <ImageImportModal
          open={showImageImportModal}
          existingImages={formData.images}
          onComplete={handleImageImportComplete}
          onSave={saveImportedImages}
        />

        <DeepSearchProgressModal
          open={showDeepSearchModal}
          currentIndex={deepSearchModalIndex}
          currentCount={serpBatchProgress.current}
          totalCount={serpBatchProgress.total}
          images={formData.images}
          imageThumbnails={imageThumbnails}
        />

        <PdfGenerationModal
          open={pdfModalOpen}
          onClose={() => { pdfCancelRef.current = true; setPdfModalOpen(false); }}
          status={pdfStatus}
          progress={pdfProgress}
          onCancel={() => { pdfCancelRef.current = true; }}
        />

        {/* Step 2 Quick AI Scan Guide Modal */}
        {showQuickScanGuideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">2</div>
                <h2 className="text-lg font-bold text-slate-900">Quick AI Scan</h2>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed">
                The AI will look at each photo and determine whether it contains a <strong>single identifiable item</strong> or <strong>multiple different items</strong>.
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 mt-0.5 flex-shrink-0">✓</span>
                  <span><strong>Single item photos</strong> — flagged as ready for Deep Search (Step 3)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 mt-0.5 flex-shrink-0">⊛</span>
                  <span><strong>Multi-item photos</strong> — flagged as MULTI so Step 3 skips them (use "Multi-Item AI Assess" on those instead)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 mt-0.5 flex-shrink-0">⊘</span>
                  <span><strong>Already skipped photos</strong> — ignored entirely</span>
                </li>
              </ul>
              <p className="text-xs text-slate-500 bg-teal-50 border border-teal-200 rounded-lg p-3">
                💡 This scan runs all photos in parallel and typically completes in under a minute. Only unscanned photos without a name or description are included.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowQuickScanGuideModal(false)}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { setShowQuickScanGuideModal(false); handleQuickScan(); }}
                  className="flex-1 py-2.5 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors"
                >
                  Start Quick Scan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3 Deep Search Guide Modal */}
        {showDeepSearchGuideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">3</div>
                <h2 className="text-lg font-bold text-slate-900">Deep Search for Pricing & Descriptions</h2>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed">
                Each eligible photo will be sent through an <strong>AI-powered image search</strong> to find matching items across the web. For each match we'll pull:
              </p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 mt-0.5 flex-shrink-0">🔍</span>
                  <span><strong>Item title</strong> — auto-filled into the Name field if blank</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 mt-0.5 flex-shrink-0">📝</span>
                  <span><strong>AI Synopsis</strong> — internal research notes from real listing sources &amp; price ranges (operator-only, not public)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-500 mt-0.5 flex-shrink-0">💵</span>
                  <span><strong>AI Suggested Price</strong> — average market value across matched listings</span>
                </li>
              </ul>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-1 text-xs text-slate-600">
                <p>⊘ <strong>Skipped photos</strong> (flagged in Step 1) are excluded.</p>
                <p>⊛ <strong>Multi-item photos</strong> (flagged in Step 2) are skipped — use "Multi-Item AI Assess" on those.</p>
                <p>✓ Only photos <strong>without a name</strong> are processed to avoid overwriting your work.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeepSearchGuideModal(false)}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { setShowDeepSearchGuideModal(false); runBatchRef.current && runBatchRef.current(0); }}
                  className="flex-1 py-2.5 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors"
                >
                  Start Deep Search
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 1 Skip Guide Modal (extracted component) */}
        <SaleSkipGuideModal
          open={showSkipGuideModal}
          onGotIt={() => { setShowSkipGuideModal(false); setStep1Completed(true); }}
        />
        </>

      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8 space-y-6 w-full overflow-x-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <SaleEditorTabs
            value={activeTab}
            onValueChange={setActiveTab}
            highlightValue={tourOpen ? SALE_EDITOR_TABS[tourStep]?.value : null}
            raised={tourOpen}
            startedValues={startedTabs}
          />

          <TabsContent value="info" className="space-y-6 mt-0">
        {/* Basic Information */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Sale Title *</Label>
                <Input
                  id="title"
                  placeholder="Estate Sale - Beautiful Family Home"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Sale Type</Label>
                  <Select value={formData.sale_type} onValueChange={(value) => setFormData({ ...formData, sale_type: value })}>
                    <SelectTrigger><SelectValue placeholder="Select type..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="estate_tag_sale_private_home">Estate/Tag Sale Inside Private Home</SelectItem>
                      <SelectItem value="online_only_auction">Online Only Auction</SelectItem>
                      <SelectItem value="auction">Auction</SelectItem>
                      <SelectItem value="moving_sale_private_home">Moving Sale Inside Private Home</SelectItem>
                      <SelectItem value="estate_tag_sale_offsite_warehouse">Estate/Tag Sale Moved Offsite to Warehouse</SelectItem>
                      <SelectItem value="auction_house">Auction House</SelectItem>
                      <SelectItem value="appointment_required_sale">Sale That Requires an Appointment</SelectItem>
                      <SelectItem value="estate_sale_offsite_store">Estate Sale Moved Offsite to Store</SelectItem>
                      <SelectItem value="business_closing">Business Closing</SelectItem>
                      <SelectItem value="online_estate_sale">Online Estate Sale</SelectItem>
                      <SelectItem value="outside_sale">Outside Sale</SelectItem>
                      <SelectItem value="buyout_or_cleanout">Buyout Event</SelectItem>
                      <SelectItem value="five_and_under_sale">$5 and Under Sale</SelectItem>
                      <SelectItem value="demolition_sale">Demolition Sale</SelectItem>
                      <SelectItem value="single_item_type_collection">Single Item Type Collection</SelectItem>
                      <SelectItem value="bundle_buyout">Bundle Buyout</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <div className="mt-1 h-10 px-3 flex items-center rounded-md border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700">
                    {STATUS_LABELS[formData.status] || formData.status}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    This is the sale's current stage. Going live, ending or archiving a sale happens through the Publish button.
                  </p>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label>Description</Label>
                  {(() => {
                    const itemsWithData = formData.images.filter(img => img.name && img.description);
                    const isEnabled = itemsWithData.length > 0;
                    return (
                      <Button
                        type="button"
                        size="sm"
                        disabled={!isEnabled || generatingDesc}
                        onClick={async () => {
                          const items = formData.images.filter(img => img.name && img.description);
                          const city = formData.property_address?.city || '';
                          const state = formData.property_address?.state || '';
                          setGeneratingDesc(true);
                          try {
                            // Randomly sample ~20% of items (min 3) for a natural-feeling description
                            const sampleSize = Math.max(3, Math.ceil(items.length * 0.2));
                            const shuffled = [...items].sort(() => Math.random() - 0.5);
                            const sampledItems = shuffled.slice(0, sampleSize);
                            const sampledNames = sampledItems.map(img => img.name).join(', ');
                            const sampledList = sampledItems.map(img => `- ${img.name}: ${img.description}`).join('\n');
                            const response = await base44.integrations.Core.InvokeLLM({
                              prompt: `You are an expert estate sale copywriter and SEO specialist. Write a compelling, SEO-rich sale description for an estate sale in ${city}${state ? ', ' + state : ''}.

A sampling of items at this sale includes:
${sampledList}

Requirements:
- Start with a strong hook mentioning the location (${city}${state ? ', ' + state : ''})
- In the body, naturally weave in several of the specific item names listed above — mention them by name in the prose
- Also hint that there are many more treasures beyond these, e.g. "...and countless more unique finds."
- Keep it concise and easy to read (3–5 sentences max)
- Sound warm and inviting to estate sale shoppers
- Write as flowing prose — do NOT use bullet points
- This description will be prominently indexed by search engines, so make every keyword count

LOCATION PRIVACY — STRICT:
- The sale address is released only 24 hours before the sale begins. This description is published weeks earlier, so it must NEVER reveal the address.
- Never write a street number, street name, house or unit number, ZIP/postal code, neighborhood, subdivision, community, cross street, landmark, or any driving directions.
- Name only the city and state given above. If you are unsure whether a detail could help someone find the property, leave it out.

Return ONLY the description text, no extra commentary.`
                            });
                            // Safety net: strip the street address if the model still produced it.
                            const street = (formData.property_address?.street || '').trim();
                            let text = (response || '').trim();
                            if (street) {
                              const escaped = street.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                              text = text.replace(new RegExp(`\\s*(,)?\\s*${escaped}\\s*(,)?`, 'gi'), (m, a, b) => (a && b ? ', ' : '')).trim();
                            }
                            setFormData(prev => ({ ...prev, description: text }));
                          } catch (e) {
                            alert('Failed to generate description: ' + e.message);
                          }
                          setGeneratingDesc(false);
                        }}
                        className={`gap-1.5 text-xs h-7 px-3 ${isEnabled ? 'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white border-0' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}
                      >
                        <Wand2 className="w-3 h-3" />
                        {generatingDesc ? 'Generating...' : 'AI Autogenerate Sale Description'}
                      </Button>
                    );
                  })()}
                </div>
                <Textarea
                  placeholder="Describe the estate sale..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="min-h-[120px] lg:min-h-[72px]"
                />
                {formData.images.filter(img => img.name && img.description).length === 0 && (
                  <p className="text-xs text-slate-400 mt-1">Add titles & descriptions to your photos to unlock AI description generation.</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Buyout Event Configuration — only shown for buyout_or_cleanout */}
        {formData.sale_type === 'buyout_or_cleanout' && (
          <BuyoutEventSection
            buyoutConfig={formData.buyout_config}
            onChange={(cfg) => setFormData(prev => ({ ...prev, buyout_config: cfg }))}
          />
        )}

        {/* Location */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Location</h2>
            <ZipAddressEntry
              address={formData.property_address}
              location={formData.location}
              onChange={(newAddress) => setFormData(prev => ({ ...prev, property_address: newAddress }))}
              onLocationChange={(loc) => setFormData(prev => ({ ...prev, location: loc }))}
            />
          </CardContent>
        </Card>

        {/* Date & Time */}
        <SaleDatesCard
          dates={formData.sale_dates}
          onAddDate={handleAddDate}
          onRemoveDate={handleRemoveDate}
        />

        {/* Featured Items — edit mode only (no photos exist yet when creating) */}
        {saleId && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Featured Items</h2>
              <Button variant="outline" size="sm" className="text-orange-600 border-orange-600" onClick={handleGenerateFeaturedTags} disabled={generatingTags}>
                <Sparkles className="w-4 h-4 mr-2" />
                {generatingTags ? 'Generating...' : 'AI Suggest'}
              </Button>
            </div>
            <div className="flex gap-2">
              <Input placeholder="e.g., Antique furniture, Vintage jewelry..." className="flex-1" />
              <Button variant="outline" size="icon"><Plus className="w-4 h-4" /></Button>
            </div>
            {formData.categories && formData.categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.categories.map((category, index) => (
                  <Badge key={index} variant="outline" className="px-3 py-1">
                    {category}
                    <button onClick={() => setFormData({ ...formData, categories: formData.categories.filter((_, i) => i !== index) })} className="ml-2 text-slate-500 hover:text-slate-700">×</button>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        )}

        {/* Sale Team */}
        <SaleTeamSection
          user={user}
          saleTeam={formData.sale_team}
          onChange={(saleTeam) => setFormData({ ...formData, sale_team: saleTeam })}
        />

        {/* Sale Clients - Permissions */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 mb-1">Sale Clients - Permissions</h2>
                <p className="text-sm text-slate-600">Manage page access permissions for assigned clients</p>
              </div>
              {saleId && (
                <Button variant="outline" size="sm" onClick={() => setShowPermissionsModal(true)} className="flex-shrink-0">
                  <Plus className="w-4 h-4 mr-2" />
                  Manage
                </Button>
              )}
            </div>
            {!saleId ? (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                <div className="text-amber-600 mt-0.5">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                </div>
                <p className="text-sm text-amber-800">Save the sale first to assign clients and manage permissions.</p>
              </div>
            ) : (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                <div className="text-blue-600 mt-0.5">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                </div>
                <p className="text-sm text-blue-800">Assign clients from your CRM connections and give them access to specific pages like inventory, statistics, and contracts.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment & Special Instructions */}
        <Card>
          <CardContent className="pt-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Payment & Special Instructions</h2>
              <div className="space-y-4">
                {guestSeller ? (
                  <GuestPaymentSettingsCard
                    saleId={saleId}
                    user={user}
                    methods={guestPaymentMethods(formData.payment_methods)}
                    onChangeMethods={(methods) => setFormData((prev) => ({ ...prev, payment_methods: methods }))}
                  />
                ) : (
                  <div>
                    <h3 className="font-medium text-slate-900 mb-2">Accepted Payment Methods</h3>
                    <div className="flex gap-2 mb-3">
                      <Input placeholder="e.g., Cash, Credit Card, Venmo..." value={paymentMethodInput} onChange={(e) => setPaymentMethodInput(e.target.value)} />
                      <Button variant="outline" size="icon" onClick={() => {
                        if (paymentMethodInput.trim()) {
                          setFormData(prev => ({ ...prev, payment_methods: [...(prev.payment_methods || []), paymentMethodInput.trim()] }));
                          setPaymentMethodInput('');
                        }
                      }}>
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    {formData.payment_methods && formData.payment_methods.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {formData.payment_methods.map((method, index) => (
                          <Badge key={index} variant="outline" className="px-3 py-1">
                            {labelForMethod(method)}
                            <button onClick={() => setFormData({ ...formData, payment_methods: formData.payment_methods.filter((_, i) => i !== index) })} className="ml-2 text-slate-500 hover:text-slate-700">×</button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div>
                  <h3 className="font-medium text-slate-900 mb-2">Special Instructions</h3>
                  <Textarea placeholder="Parking info, entry requirements, etc..." value={formData.special_notes} onChange={(e) => setFormData({ ...formData, special_notes: e.target.value })} rows={4} />
                </div>
                <FeaturedPlacementsCard
                  saleId={saleId}
                  saleStatus={formData.status}
                  nationalFeatured={featuredNationally}
                  localFeatured={featuredLocally}
                  onFeaturedChange={({ national_featured, local_featured }) => {
                    setFeaturedNationally(national_featured);
                    setFeaturedLocally(local_featured);
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Chapter 2 P1 — referral source projection + operational notes */}
        <ReferralSourceCard saleId={saleId} />
        <SaleNotesPanel saleId={saleId} />

        {/* Footer */}
        <SaleEditorFooter saving={saving} onHandleSave={handleSave} onPublish={galleryPrompt.ask} published={saleIsPublished} />
          </TabsContent>

          <TabsContent value="images" className="space-y-6 mt-0">
        {/* Photos */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            {user && (
              <GoogleLensCreditDisplay 
                key={creditDisplayKey}
                operatorId={user.id} 
                compact 
                refreshTrigger={creditRefreshTrigger}
              />
            )}
            <Tabs value={photoTab} onValueChange={setPhotoTab}>
              <PhotoViewTabs />
              <TabsContent value="thumbnails" className="space-y-4">

                {formData.images.length > 0 && (
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-medium text-slate-900">Photos ({formData.images.length})</h3>
                      <Button type="button" size="sm" onClick={handleOpenImageImport} className="bg-orange-600 hover:bg-orange-700 text-white font-semibold">
                        <Plus className="w-4 h-4 mr-1" />
                        ADD MORE IMAGES
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-3" ref={gridRef}>
                      {formData.images.map((image, index) => (
                        <div
                          key={index}
                          onPointerDown={(e) => handlePointerDown(e, index)}
                          className={`w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/5)] relative group rounded-lg overflow-hidden bg-slate-200 aspect-square cursor-grab active:cursor-grabbing touch-none select-none ${
                            dragIndex === index ? 'opacity-40 scale-95 z-10' : ''
                          } ${
                            dragOverIndex === index && dragIndex !== index ? 'ring-2 ring-blue-500 ring-offset-1 scale-105' : ''
                          }`}
                          style={{ transition: dragIndex !== null ? 'transform 0.15s ease, opacity 0.15s ease' : 'none' }}
                        >
                          <img
                            src={typeof image === 'string' ? image : image.url}
                            alt={`Photo ${index + 1}`}
                            className="w-full h-full object-cover pointer-events-none"
                            width="200" height="200" loading="lazy"
                            style={{ transform: `rotate(${typeof image.rotation === 'number' ? image.rotation : 0}deg)` }}
                            onLoad={() => setImageErrors(prev => ({ ...prev, [index]: false }))}
                            onError={(e) => {
                              const errMsg = e.target.src ? `${e.target.src.substring(0, 60)}...` : 'empty src';
                              setImageErrors(prev => ({ ...prev, [index]: errMsg }));
                            }}
                          />
                          <div className="absolute top-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto">
                            <button
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => { e.stopPropagation(); handleRotateImage(index, 'ccw'); }}
                              title="Rotate left 90°"
                              className="bg-white/90 text-slate-700 rounded p-1 hover:bg-white"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                            <button
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => { e.stopPropagation(); handleRotateImage(index, 'cw'); }}
                              title="Rotate right 90°"
                              className="bg-white/90 text-slate-700 rounded p-1 hover:bg-white"
                            >
                              <RotateCw className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (saleId) await base44.functions.invoke('saveSaleImageChanges', { sale_id: saleId, remove: [{ photo_id: image.pipeline?.id, image_url: image.url, image_revision: image.pipeline?.revision }] });
                              setFormData(prev => ({ ...prev, images: prev.images.filter(p => p !== image) }));
                            }}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleOpenImageImport}
                    className="border-2 border-dashed border-blue-300 rounded-lg p-4 text-center bg-blue-50 hover:bg-blue-100 transition-colors"
                  >
                    <Camera className="w-10 h-10 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-blue-900">Take Photos</p>
                    <p className="text-xs text-blue-600 mt-1">Opens camera + import modal</p>
                  </button>
                  <button
                    onClick={handleOpenImageImport}
                    className="border-2 border-dashed border-green-300 rounded-lg p-4 text-center bg-green-50 hover:bg-green-100 transition-colors"
                  >
                    <Plus className="w-10 h-10 text-green-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-green-900">Choose Files</p>
                    <p className="text-xs text-green-600 mt-1">Opens file picker modal</p>
                  </button>
                </div>
              </TabsContent>
              <TabsContent value="descriptions" className="space-y-4">
                {formData.images.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No photos added yet</p>
                ) : (
                  <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                     <Button variant="outline" size="sm" className="text-green-700 border-green-600 text-xs h-auto py-2 px-2 leading-tight" onClick={handleExportXLS}>
                       <FileDown className="w-3 h-3 mr-1 flex-shrink-0" />
                       Export Pricing Sheet
                     </Button>
                     <Button variant="outline" size="sm" className="text-blue-700 border-blue-600 text-xs h-auto py-2 px-2 leading-tight" onClick={handlePrintPDF}>
                       <Printer className="w-3 h-3 mr-1 flex-shrink-0" />
                       Print Pricing Sheet
                     </Button>

                    </div>
                    <SalePhotoAnalysisPanel
                      saleId={saleId}
                      analysis={analysis}
                      photos={formData.images}
                      onRemovePhoto={photo => setFormData(prev => ({ ...prev, images: prev.images.filter(p => p.pipeline?.id !== photo.pipeline?.id) }))}
                      onStoredPhotos={mergeStoredPhotos}
                    />
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
          </TabsContent>

          {/* Chapter 3 P1 — sale-scoped client communication log (canonical CRM Activity records) */}
          <TabsContent value="communications" className="space-y-6 mt-0">
        {saleId ? <CommunicationsPanel saleId={saleId} /> : (
          <p className="text-sm text-slate-500 text-center py-8">Save the sale first to log communications.</p>
        )}
          </TabsContent>

          {/* Chapter 4 P1 — canonical LaborEntry hours tracking for this sale */}
          <TabsContent value="labor" className="space-y-6 mt-0">
        {saleId ? <LaborEntriesPanel saleId={saleId} /> : (
          <p className="text-sm text-slate-500 text-center py-8">Save the sale first to track labor hours.</p>
        )}
          </TabsContent>

          {/* Chapter 5 P1 — canonical operational site assessment */}
          <TabsContent value="assessment" className="space-y-6 mt-0">
            <SiteAssessmentSection
              value={formData.site_assessment}
              onChange={(v) => setFormData(p => ({ ...p, site_assessment: v }))}
            />
            <SaleEditorFooter saving={saving} onHandleSave={handleSave} onPublish={galleryPrompt.ask} published={saleIsPublished} />
          </TabsContent>

          {/* Chapter 9 P1 — private property access plan (operator-only) */}
          <TabsContent value="access" className="space-y-6 mt-0">
            <AccessPlanSection
              value={formData.site_assessment?.access_details || {}}
              onChange={(v) => setFormData(p => ({ ...p, site_assessment: { ...(p.site_assessment || {}), access_details: v } }))}
            />
            <SaleEditorFooter saving={saving} onHandleSave={handleSave} onPublish={galleryPrompt.ask} published={saleIsPublished} />
          </TabsContent>

          {/* Post-Sale */}
          <TabsContent value="postsale" className="space-y-6 mt-0">
            <PostSaleActionsCard saleId={saleId} onPackUp={() => navigate(`/ResellerPackupEventEditor?saleId=${saleId}`)} />
          </TabsContent>
        </Tabs>
      </div>

      <PublishGalleryDialog {...galleryPrompt.dialog} />

      <SaleEditorWalkthrough
        open={tourOpen}
        step={tourStep}
        onNext={() => goToTourStep(tourStep + 1)}
        onPrev={() => goToTourStep(tourStep - 1)}
        onExit={closeTour}
        onDismissForever={dismissTourForever}
      />
    </div>
  );
}