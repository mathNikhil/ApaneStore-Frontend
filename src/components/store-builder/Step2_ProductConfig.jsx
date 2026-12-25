import AIWriteButton, { categoriesLabel } from './AIWriteButton';
// The Excel library is big (about 140 kB). It is loaded only when someone clicks
// Template / Download / Upload, so it does not slow down opening the editor.
import { showSuccess, showError } from '../../utils/toast';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import ListingLayoutPicker from './ListingLayoutPicker';
import { QuickOrderList, SplitCategoryRail, BentoGrid, ShowcaseGrid, MarketplaceGrid, MarketplaceCategoryRow, MarketplaceToolbar, sortProducts } from './Preview/components/ListingLayouts';
import { useNavigate } from 'react-router-dom';
import { useStoreBuilder } from '../../Context/StoreBuilderContext';
import StoreBuilderLayout from './StoreBuilderLayout';
import Card from '../Common/Card';
import Input from '../Common/Input';
import Toggle from '../Common/Toggle';
import { ProductQualityHint } from './SeoQuality';
import ProductDescriptionAI from './ProductDescriptionAI';
import { wrapSelection, sanitizeRichText } from '../../utils/richText';
import imageService from '../../services/imageService';
import { RentalStoreSettings, RentalProductSection } from './RentalSections';
import { can } from '../../utils/storeTypes';

// ✅ Image Guideline Component
const ImageGuidelineBadge = ({ size, format, maxSize, ratio }) => (
  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
    <span className="flex items-center gap-0.5">
      <span className="material-symbols-outlined text-sm">crop</span>
      <span className="font-medium">{size}</span>
    </span>
    <span className="text-gray-300">|</span>
    <span className="flex items-center gap-0.5">
      <span className="material-symbols-outlined text-sm">description</span>
      <span>{format}</span>
    </span>
    <span className="text-gray-300">|</span>
    <span className="flex items-center gap-0.5">
      <span className="material-symbols-outlined text-sm">sd_storage</span>
      <span>{maxSize}</span>
    </span>
    <span className="text-gray-300">|</span>
    <span className="flex items-center gap-0.5">
      <span className="material-symbols-outlined text-sm">aspect_ratio</span>
      <span>{ratio}</span>
    </span>
  </div>
);

// ✅ Error Display Component
const ImageError = ({ error }) => {
  if (!error) return null;
  return (
    <div className="mt-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded border border-red-200 flex items-start gap-1">
      <span className="material-symbols-outlined text-sm">error</span>
      <span>{error}</span>
    </div>
  );
};


const Step2_ProductConfig = () => {
  const navigate = useNavigate();
  // ✅ FIX: Destructure `currentStoreId` instead of `storeId`!
  const { productData, setProductData, currentStoreId, currentSubdomain, storeStatus, tenantId, brandData, storeType, saveStore, pendingDeletes, setPendingDeletes, rentalData, updateRentalData, dataVersion } = useStoreBuilder();
  const effectiveStoreType = storeType || 'product';

  const [bookingSettings, setBookingSettings] = React.useState({
    serviceType: productData.bookingSettings?.serviceType || 'inshop',
    workingDays: productData.bookingSettings?.workingDays || ['Mon','Tue','Wed','Thu','Fri','Sat'],
    workStart: productData.bookingSettings?.workStart || '10:00',
    workEnd: productData.bookingSettings?.workEnd || '19:00',
    breakStart: productData.bookingSettings?.breakStart || '',
    breakEnd: productData.bookingSettings?.breakEnd || '',
    gapBetween: productData.bookingSettings?.gapBetween || 15,
    advanceDays: productData.bookingSettings?.advanceDays || 7,
  });

  // Staff members state (service stores only)
  const [staffMembers, setStaffMembers] = React.useState(
    productData.bookingSettings?.staffMembers || []
  );
  const [showAddStaff, setShowAddStaff] = React.useState(false);
  const [newStaff, setNewStaff] = React.useState({ name: '', phone: '', premiumPercent: '' });
  const [editingStaffIdx, setEditingStaffIdx] = React.useState(null);
  const [staffSaving, setStaffSaving] = React.useState(false);
  const [staffPhotoUploading, setStaffPhotoUploading] = React.useState({});
  const [activeStaffPhotoIdx, setActiveStaffPhotoIdx] = React.useState(null);
  const staffPhotoInputRef = React.useRef(null);

  // Sync staffMembers into bookingSettings context
  React.useEffect(() => {
    setProductData(prev => ({
      ...prev,
      bookingSettings: { ...prev.bookingSettings, staffMembers }
    }));
  }, [staffMembers]);

  React.useEffect(() => {
    setProductData(prev => ({ ...prev, bookingSettings: { ...bookingSettings, staffMembers } }));
  }, [bookingSettings]);
  
  // ✅ Track upload status per product/variation
  const [uploadingStates, setUploadingStates] = useState({});
  // Save only after the new categories have reached the context, otherwise saveStore
  // sends the OLD list (this is why deleted items kept coming back).
  const [saveRequested, setSaveRequested] = useState(false);
  const [selCats, setSelCats] = useState(() => new Set());
  const [selProds, setSelProds] = useState(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const toggleSel = (setter, id) => setter(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const [errorStates, setErrorStates] = useState({});

  // Load from context on mount
  const [categories, setCategories] = useState(() => 
    productData.categories?.length > 0 ? productData.categories : [
      {
        id: 1,
        name: '',
        products: [
          {
            id: 1,
            name: '',
            description: '',
            images: [],
            bulkPricing: false,
            discount: 20,
            variations: [
              { 
                id: 1, 
                name: 'Organic', 
                image: null,
                sizes: [{ id: 1, size: '5', unit: 'kg', price: '450' }] 
              }
            ]
          }
        ]
      }
    ]
  );

  // Hero Banner State
  const [bannerImage, setBannerImage] = useState(productData.banner?.image || null);
  // Multi-banner: array of { id, url } objects. Legacy single bannerImage
  // is kept for backward-compat — new uploads always go into bannerImages.
  const [bannerImages, setBannerImages] = useState(
    productData.banner?.images?.length > 0
      ? productData.banner.images.filter(b => !!b.url).map(b => ({ id: b.id, url: b.url, crop: b.crop || null }))
      : productData.banner?.image
        ? [{ url: productData.banner.image }]
        : []
  );
  // Which banner is active in the crop tool panel (index into bannerImages)
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);

  const [bannerTagline, setBannerTagline] = useState(productData.banner?.tagline || '');
  const [bannerSubtitle, setBannerSubtitle] = useState(productData.banner?.subtitle || '');
  const [bannerCta, setBannerCta] = useState(productData.banner?.cta || 'Shop Now');
  const [addToCartLabel, setAddToCartLabel] = useState(productData.addToCartLabel || 'Add to Cart');
  const [bannerHeight, setBannerHeight] = useState(productData.banner?.height || 400);
  const [bannerBgColor, setBannerBgColor] = useState(productData.banner?.bgColor || '#25D366');
  const [showCta, setShowCta] = useState(productData.banner?.showCta !== undefined ? productData.banner.showCta : true);
  const [showText, setShowText] = useState(productData.banner?.showText !== undefined ? productData.banner.showText : true);
  const [textAlignment, setTextAlignment] = useState(productData.banner?.textAlignment || 'center');
  const [textShadow, setTextShadow] = useState(productData.banner?.textShadow !== undefined ? productData.banner.textShadow : true);
  const [textColor, setTextColor] = useState(productData.banner?.textColor || '#FFFFFF');

  const [enableImageZoom, setEnableImageZoom] = useState(productData.enableImageZoom !== false);
  const [categoryImageShape, setCategoryImageShape] = useState(productData.categoryImageShape || 'circle');
  const [categoryImageSize, setCategoryImageSize] = useState(productData.categoryImageSize || 'S');
  const [showCategories, setShowCategories] = useState(productData.showCategories !== false);
  const [listingLayout, setListingLayout] = useState(productData.listingLayout || 'classic');
  const [autoSlideProductImages, setAutoSlideProductImages] = useState(productData.autoSlideProductImages || false);

  // ✅ FIX: Re-hydrate product/banner state once loadStore() actually finishes.
  // categories/banner fields above are only captured once at mount, but loadStore()
  // is async and often hasn't resolved yet when this component first mounts — so
  // editing an existing store's products showed the blank/default sample data.
  // currentStoreId only changes once loadStore's response has landed, so syncing
  // on it here (instead of on productData) picks up the real data without looping
  // against the "Save to context" effect further below.
  //
  // currentStoreId alone misses a second case: loadStore() paints cached data
  // immediately, then checks the server in the background and swaps in fresher
  // data later (same storeId throughout — it never re-fires this effect).
  // StoreBuilderContext bumps dataVersion exactly when that swap happens, so we
  // watch it too. This is what made staff members (and any other field changed
  // elsewhere since the last full page load) only show up after closing and
  // reopening the builder — closing forced a fresh mount, which re-ran this
  // effect against data that had, by then, already arrived.
  useEffect(() => {
    if (currentStoreId && productData.categories?.length > 0) {
      setCategories(productData.categories);
    }
    if (currentStoreId && productData.banner) {
      setBannerImage(productData.banner.image || null);
      // Re-hydrate multi-banner images
      if (productData.banner.images?.length > 0) {
        setBannerImages(productData.banner.images.map(b => ({ id: b.id, url: b.url })));
      } else if (productData.banner.image) {
        setBannerImages([{ url: productData.banner.image }]);
      }
      setBannerTagline(productData.banner.tagline || '');
      setBannerSubtitle(productData.banner.subtitle || '');
      setBannerCta(productData.banner.cta || 'Shop Now');
      setAddToCartLabel(productData.addToCartLabel || 'Add to Cart');
      setBannerHeight(productData.banner.height || 400);
      setBannerBgColor(productData.banner.bgColor || '#25D366');
      setShowCta(productData.banner.showCta !== undefined ? productData.banner.showCta : true);
      setShowText(productData.banner.showText !== undefined ? productData.banner.showText : true);
      setTextAlignment(productData.banner.textAlignment || 'center');
      setTextShadow(productData.banner.textShadow !== undefined ? productData.banner.textShadow : true);
      setTextColor(productData.banner.textColor || '#FFFFFF');
    }
    if (currentStoreId && productData.enableImageZoom !== undefined) {
      setEnableImageZoom(productData.enableImageZoom !== false);
    }
    if (currentStoreId && productData.categoryImageShape) {
      setCategoryImageShape(productData.categoryImageShape);
    }
    if (currentStoreId && productData.categoryImageSize) {
      setCategoryImageSize(productData.categoryImageSize);
    }
    if (currentStoreId && productData.showCategories !== undefined) {
      setShowCategories(productData.showCategories !== false);
    }
    if (currentStoreId && productData.listingLayout) {
      setListingLayout(productData.listingLayout);
    }
    if (currentStoreId && productData.autoSlideProductImages !== undefined) {
      setAutoSlideProductImages(productData.autoSlideProductImages || false);
    }
    if (currentStoreId && productData.bookingSettings) {
      const bs = productData.bookingSettings;
      setBookingSettings(prev => ({
        ...prev,
        serviceType: bs.serviceType || prev.serviceType,
        workingDays: bs.workingDays || prev.workingDays,
        workStart: bs.workStart || prev.workStart,
        workEnd: bs.workEnd || prev.workEnd,
        breakStart: bs.breakStart ?? prev.breakStart,
        breakEnd: bs.breakEnd ?? prev.breakEnd,
        gapBetween: bs.gapBetween ?? prev.gapBetween,
        advanceDays: bs.advanceDays ?? prev.advanceDays,
      }));
      if (Array.isArray(bs.staffMembers)) {
        setStaffMembers(bs.staffMembers);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStoreId, dataVersion]);

  // UI State
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showQuickPreview, setShowQuickPreview] = useState(false);
  const [previewCat, setPreviewCat] = useState('all');
  const [previewSort, setPreviewSort] = useState('recommended');

  // Close info panels when clicking anywhere outside
  React.useEffect(() => {
    const closeInfoPanels = () => {
      document.querySelectorAll('[id^="info-"]').forEach(p => p.classList.add('hidden'));
    };
    document.addEventListener('click', closeInfoPanels);
    return () => document.removeEventListener('click', closeInfoPanels);
  }, []);

  // ✅ Collapse/expand state — categories/products/variations default
  // collapsed so a tenant with a large, already-configured store can
  // navigate without scrolling through everything at once. Newly-added
  // items auto-expand (see addCategory/addProduct/addVariation below) so
  // they can be filled in immediately without an extra click.
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [expandedProducts, setExpandedProducts] = useState(new Set());
  const [expandedVariations, setExpandedVariations] = useState(new Set());

  const toggleExpanded = (setFn, id) => {
    setFn(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // ✅ Drag-and-drop product reordering within a category — native HTML5
  // drag events, no extra library needed. Reordering the array is all
  // that's required for the new order to show correctly on the storefront
  // and preview too, since both already render products in array order.
  const [draggedProduct, setDraggedProduct] = useState(null); // { categoryId, productId }
  const [dragOverProductId, setDragOverProductId] = useState(null);
  const [draggedCategoryId, setDraggedCategoryId] = useState(null);
  const [dragOverCategoryId, setDragOverCategoryId] = useState(null);

  const reorderCategories = (fromId, toId) => {
    if (fromId === toId) return;
    setCategories(prev => {
      const arr = [...prev];
      const fromIdx = arr.findIndex(c => c.id === fromId);
      const toIdx = arr.findIndex(c => c.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, moved);
      return arr;
    });
  };

  const reorderProducts = (categoryId, fromProductId, toProductId) => {
    if (fromProductId === toProductId) return;
    setCategories(prev => prev.map(cat => {
      if (cat.id !== categoryId) return cat;
      const products = [...cat.products];
      const fromIndex = products.findIndex(p => p.id === fromProductId);
      const toIndex = products.findIndex(p => p.id === toProductId);
      if (fromIndex === -1 || toIndex === -1) return cat;
      const [moved] = products.splice(fromIndex, 1);
      products.splice(toIndex, 0, moved);
      return { ...cat, products };
    }));
  };

  const handleProductDragStart = (categoryId, productId) => (e) => {
    setDraggedProduct({ categoryId, productId });
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleProductDragOver = (productId) => (e) => {
    e.preventDefault();
    if (dragOverProductId !== productId) setDragOverProductId(productId);
  };
  const handleProductDrop = (categoryId, productId) => (e) => {
    e.preventDefault();
    if (draggedProduct && draggedProduct.categoryId === categoryId) {
      reorderProducts(categoryId, draggedProduct.productId, productId);
    }
    setDraggedProduct(null);
    setDragOverProductId(null);
  };
  const handleProductDragEnd = () => {
    setDraggedProduct(null);
    setDragOverProductId(null);
  };

  // ✅ Generate unique error key for each upload
  const getErrorKey = (categoryId, productId, type, variationId = null) => {
    return `${categoryId}-${productId}-${type}${variationId ? `-${variationId}` : ''}`;
  };

  // ✅ Set error for specific element
  const setElementError = (key, error) => {
    setErrorStates(prev => ({ ...prev, [key]: error }));
  };

  // ✅ Clear error for specific element
  const clearElementError = (key) => {
    setErrorStates(prev => ({ ...prev, [key]: null }));
  };

  // ✅ Set uploading state
  const setElementUploading = (key, isUploading) => {
    setUploadingStates(prev => ({ ...prev, [key]: isUploading }));
  };

  // ✅ FIX: Category image upload was a pure visual placeholder before —
  // no file input, no click handler, nothing wired up at all. This matches
  // the exact working pattern already used for product/variation images.
  const handleCategoryImageUpload = async (categoryId, file) => {
    if (!currentStoreId || !tenantId) {
      setElementError(`category-image-${categoryId}`, 'Store ID or Tenant ID missing. Please save the store first');
      return;
    }
    const errorKey = `category-image-${categoryId}`;
    clearElementError(errorKey);
    setElementUploading(errorKey, true);
    try {
      const response = await imageService.uploadImage(currentStoreId, tenantId, 'CATEGORY', file, categoryId);
      if (!response.success) {
        setElementError(errorKey, response.error || 'Upload failed');
        return;
      }
      setCategories(prev => prev.map(cat =>
        cat.id === categoryId
          ? { ...cat, image: { id: response.data.id || generateId(), url: response.data.url } }
          : cat
      ));
    } catch (err) {
      setElementError(errorKey, err.message || 'Upload failed');
    } finally {
      setElementUploading(errorKey, false);
    }
  };

  const removeCategoryImage = (categoryId) => {
    setCategories(prev => prev.map(cat => cat.id === categoryId ? { ...cat, image: null } : cat));
  };

  // ✅ FIXED: Handle product image upload with API and proper error handling
  const handleProductImageUpload = async (categoryId, productId, files, errorKey) => {
    // ✅ FIX: Use `currentStoreId` instead of `storeId`
    if (!currentStoreId || !tenantId) {
      setElementError(errorKey, 'Store ID or Tenant ID missing. Please save the store first');
      return;
    }

    clearElementError(errorKey);
    setElementUploading(errorKey, true);

    try {
      // Upload main image (first file)
      const mainFile = files[0];
      if (mainFile) {
        const response = await imageService.uploadImage(
          currentStoreId, // ✅ Changed from storeId
          tenantId,
          'PRODUCT_MAIN',
          mainFile,
          productId
        );
        
        if (!response.success) {
          setElementError(errorKey, `Main image: ${response.error || 'Upload failed'}`);
          setElementUploading(errorKey, false);
          return;
        }

        // Add to local state
        const newImage = {
          id: response.data.id || generateId(),
          url: response.data.url,
          uploaded: true
        };

        setCategories(prevCategories => prevCategories.map(cat => {
          if (cat.id === categoryId) {
            return {
              ...cat,
              products: cat.products.map(p => {
                if (p.id === productId) {
                  return {
                    ...p,
                    images: [newImage, ...(p.images || [])]
                  };
                }
                return p;
              })
            };
          }
          return cat;
        }));
      }

      // Upload gallery images (remaining files)
      const galleryFiles = files.slice(1);
      if (galleryFiles.length > 0) {
        const response = await imageService.uploadGalleryImages(
          currentStoreId, // ✅ Changed from storeId
          tenantId,
          'PRODUCT_GALLERY',
          galleryFiles,
          productId
        );

        if (!response.success) {
          setElementError(errorKey, `Gallery: ${response.error || 'Upload failed'}`);
          setElementUploading(errorKey, false);
          return;
        }

        // Add gallery images to local state
        const galleryImages = response.data?.uploaded?.map(img => ({
          id: img.id || generateId(),
          url: img.url,
          uploaded: true
        })) || [];

        setCategories(prevCategories => prevCategories.map(cat => {
          if (cat.id === categoryId) {
            return {
              ...cat,
              products: cat.products.map(p => {
                if (p.id === productId) {
                  return {
                    ...p,
                    images: [...(p.images || []), ...galleryImages]
                  };
                }
                return p;
              })
            };
          }
          return cat;
        }));
      }

      clearElementError(errorKey);

    } catch (error) {
      setElementError(errorKey, error.response?.data?.error || error.message || 'Failed to upload images. Please try again.');
    } finally {
      setElementUploading(errorKey, false);
    }
  };

  // Save to context
  useEffect(() => {
    setProductData({
      categories: categories,
      enableImageZoom: enableImageZoom,
      categoryImageShape: categoryImageShape,
      categoryImageSize: categoryImageSize,
      showCategories: showCategories,
      listingLayout: listingLayout,
      autoSlideProductImages: autoSlideProductImages,
      addToCartLabel: addToCartLabel,
      banner: {
        // Legacy single-image field (kept for backward-compat)
        image: bannerImages[0]?.url || bannerImage,
        // Multi-banner array — each: { id, url }
        images: bannerImages,
        tagline: bannerTagline,
        subtitle: bannerSubtitle,
        cta: bannerCta,
        height: bannerHeight,
        bgColor: bannerBgColor,
        showCta: showCta,
        showText: showText,
        textAlignment: textAlignment,
        textShadow: textShadow,
        textColor: textColor,
      }
    });
  }, [categories, bannerImage, bannerImages, bannerTagline, bannerSubtitle, bannerCta, bannerHeight, bannerBgColor, showCta, showText, textAlignment, textColor, textShadow, enableImageZoom, categoryImageShape, categoryImageSize, showCategories, listingLayout, autoSlideProductImages, addToCartLabel]);

  const lastIdRef = React.useRef(0);
  const generateId = () => {
    if (lastIdRef.current === 0) {
      // start above every id already in this store, so new ids can never repeat old ones
      let max = 0;
      (categories || []).forEach((c) => {
        max = Math.max(max, Number(c.id) || 0);
        (c.products || []).forEach((pr) => {
          max = Math.max(max, Number(pr.id) || 0);
          (pr.variations || []).forEach((v) => {
            max = Math.max(max, Number(v.id) || 0);
            (v.sizes || []).forEach((sz) => { max = Math.max(max, Number(sz.id) || 0); });
          });
        });
      });
      lastIdRef.current = max;
    }
    lastIdRef.current = Math.max(Date.now(), lastIdRef.current + 1);
    return lastIdRef.current;
  };
  const pendingInventoryUpdates = React.useRef([]);

  // Rental columns (optional, rental stores only). Old files without them import exactly as before.
  const RENT_COLS = ['mode', 'rent_per_hour', 'rent_per_day', 'rent_per_week', 'rent_per_month', 'rent_deposit', 'rent_buffer_hours', 'rent_min_hours',
    'rent_instock', 'low_stock_buy', 'low_stock_rent', 'deposit_method', 'deposit_percent', 'deposit_multiplier', 'deposit_cap', 'item_value'];
  const rentalStore = can(effectiveStoreType, 'rent');
  // get(col) returns the raw cell text for a column, or undefined if the file has no such column.
  const readRentalCells = (get, rowNo, errors) => {
    if (!rentalStore) return null;
    const cells = {}; let any = false;
    RENT_COLS.forEach(c => { const v = get(c); if (v !== undefined && String(v).trim() !== '') { cells[c] = String(v).trim(); any = true; } });
    if (!any) return null;
    const out = { rates: {} };
    if (cells.mode) {
      const m = cells.mode.toLowerCase();
      if (!['buy', 'rent', 'both'].includes(m)) errors.push(`Row ${rowNo}: mode must be buy, rent or both (found "${cells.mode}")`);
      else out.mode = m;
    }
    const numCell = (col, label) => {
      if (cells[col] === undefined) return undefined;
      const n = Number(cells[col].replace(/,/g, ''));
      if (!Number.isFinite(n) || n < 0) { errors.push(`Row ${rowNo}: ${label} must be a number, 0 or more (found "${cells[col]}")`); return undefined; }
      return n;
    };
    [['hour', 'rent_per_hour'], ['day', 'rent_per_day'], ['week', 'rent_per_week'], ['month', 'rent_per_month']].forEach(([k, col]) => {
      const n = numCell(col, col); if (n !== undefined) out.rates[k] = n;
    });
    const dep = numCell('rent_deposit', 'rent_deposit'); if (dep !== undefined) out.deposit = dep;
    const buf = numCell('rent_buffer_hours', 'rent_buffer_hours'); if (buf !== undefined) out.bufferHours = buf;
    const min = numCell('rent_min_hours', 'rent_min_hours'); if (min !== undefined) out.minHours = min;
    // Whole units only. rent_instock is per row (size); the low-stock numbers are per product.
    const whole = (col) => { const n = numCell(col, col); return n === undefined ? undefined : Math.floor(n); };
    const rin = whole('rent_instock'); if (rin !== undefined) out.rentInStock = rin;
    const lb = whole('low_stock_buy'); if (lb !== undefined) out.lowStockBuy = lb;
    const lr = whole('low_stock_rent'); if (lr !== undefined) out.lowStockRent = lr;
    if (cells.deposit_method) {
      const dm = cells.deposit_method.toLowerCase().replace(/\s+/g, '');
      const map = { fixed: 'fixed', flat: 'fixed', percent: 'percent', percentage: 'percent', multiplier: 'multiplier', multiple: 'multiplier' };
      if (!map[dm]) errors.push(`Row ${rowNo}: deposit_method must be fixed, percent or multiplier (found "${cells.deposit_method}")`);
      else out.depositMode = map[dm];
    }
    const dp = numCell('deposit_percent', 'deposit_percent'); if (dp !== undefined) out.depositPercent = dp;
    const dmul = numCell('deposit_multiplier', 'deposit_multiplier'); if (dmul !== undefined) out.depositMultiplier = dmul;
    const dcap = numCell('deposit_cap', 'deposit_cap'); if (dcap !== undefined) out.depositCap = dcap;
    const iv = numCell('item_value', 'item_value'); if (iv !== undefined) out.itemValue = iv;
    if (!out.mode && Object.keys(out.rates).length) out.mode = 'both'; // rates given, no mode: sell and rent
    return out;
  };

  // CSV Upload — parse and merge into existing categories
  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isXlsx = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    const reader = new FileReader();
    reader.onload = async (ev) => {
      let csvRows = [];
      const rentErrors = [];
      if (isXlsx) {
        // Parse XLSX — size_id stored as text, no scientific notation issue
        const XLSX = await import('xlsx');
        const wb = XLSX.read(ev.target.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { defval: '' });
        csvRows = data.map((row, idx) => ({
          catName: String(row['category_name'] || '').trim(),
          prodName: String(row['product_name'] || '').trim(),
          varName: String(row['variation_name'] || 'Default').trim(),
          size: String(row['size'] || row['staff'] || '').trim(),
          unit: String(row['unit'] || '').trim(),
          price: String(row['price'] || '').trim(),
          gstRate: row['gst_rate'] !== undefined && row['gst_rate'] !== '' ? Number(row['gst_rate']) : null,
          hsnCode: row['hsn_code'] !== undefined && row['hsn_code'] !== '' ? String(row['hsn_code']).trim() : null,
          inStock: row['InStock'] !== undefined && row['InStock'] !== '' ? String(row['InStock']) : '',
          csvSizeId: String(row['size_id'] || '').trim(),
          rent: (() => {
            if (!rentalStore) return null;
            const low = {}; Object.keys(row).forEach(k => { low[String(k).trim().toLowerCase()] = row[k]; });
            return readRentalCells(c => low[c], idx + 2, rentErrors);
          })()
        })).filter(r => r.catName && r.prodName);
      } else {
        // Parse CSV (legacy)
        const lines = ev.target.result.trim().replace(/\r/g, '').split('\n');
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const catIdx = headers.indexOf('category_name');
        const prodIdx = headers.indexOf('product_name');
        const varIdx = headers.indexOf('variation_name');
        const sizeIdx = headers.indexOf('size') !== -1 ? headers.indexOf('size') : headers.indexOf('staff');
        const unitIdx = headers.indexOf('unit');
        const priceIdx = headers.indexOf('price');
        const gstRateIdx = headers.indexOf('gst_rate');
        const hsnCodeIdx = headers.indexOf('hsn_code');
        const inStockIdx = headers.indexOf('instock');
        const sizeIdCsvIdx = headers.indexOf('size_id');
        if (catIdx === -1 || prodIdx === -1) {
          alert('File must have category_name and product_name columns');
          return;
        }
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
          const catName = cols[catIdx];
          const prodName = cols[prodIdx];
          if (!catName || !prodName) continue;
          csvRows.push({
            catName, prodName,
            varName: cols[varIdx] || 'Default',
            size: cols[sizeIdx] || '',
            unit: cols[unitIdx] || '',
            price: cols[priceIdx] || '',
            gstRate: gstRateIdx !== -1 && cols[gstRateIdx] !== '' ? Number(cols[gstRateIdx]) : null,
            hsnCode: hsnCodeIdx !== -1 && cols[hsnCodeIdx] !== '' ? cols[hsnCodeIdx].trim() : null,
            inStock: inStockIdx !== -1 ? cols[inStockIdx] : '',
            csvSizeId: sizeIdCsvIdx !== -1 ? (() => {
              const raw = (cols[sizeIdCsvIdx] || '').trim();
              if (raw && raw.toUpperCase().includes('E+')) {
                try { return String(Math.round(parseFloat(raw))); } catch(e) { return raw; }
              }
              return raw;
            })() : '',
            rent: readRentalCells(c => { const ix = headers.indexOf(c); return ix === -1 ? undefined : cols[ix]; }, i + 1, rentErrors)
          });
        }
      }

      // A product that can be rented needs at least one rate (in this file, or already saved on the product).
      if (rentalStore) {
        const seen = new Set();
        // Group once (a 2,000 product file used to freeze the tab for 40 s here)
        const fileRate = new Map(); // product name -> true when any row of it carries a rate
        csvRows.forEach(x => {
          const k = x.prodName.toLowerCase();
          if (x.rent && Object.values(x.rent.rates).some(v => v > 0)) fileRate.set(k, true);
        });
        const savedByName = new Map();
        categories.forEach(c => (c.products || []).forEach(p => { const k = String(p.name || '').toLowerCase(); if (!savedByName.has(k)) savedByName.set(k, p); }));
        csvRows.forEach((r, i) => {
          if (!r.rent || !r.rent.mode || r.rent.mode === 'buy') return;
          const key = r.prodName.toLowerCase();
          if (seen.has(key)) return;
          const fileHasRate = fileRate.get(key) === true;
          const saved = savedByName.get(key);
          const savedHasRate = saved && saved.rental && Object.values(saved.rental.rates || {}).some(v => Number(v) > 0);
          if (!fileHasRate && !savedHasRate) { rentErrors.push(`"${r.prodName}": mode is ${r.rent.mode} but no rent_per_hour/day/week/month rate is given`); seen.add(key); }
        });
      }

      if (rentErrors.length) {
        alert('Nothing was imported. Please fix these and upload again:\n\n' + rentErrors.slice(0, 15).join('\n') + (rentErrors.length > 15 ? `\n...and ${rentErrors.length - 15} more` : ''));
        e.target.value = '';
        return;
      }

      // Count what will change for confirmation
      const csvProductNames = [...new Set(csvRows.map(r => r.prodName.toLowerCase()))];
      const existingProductNames = categories.flatMap(c => c.products.map(p => p.name.toLowerCase()));
      const csvNameSet = new Set(csvProductNames), existingNameSet = new Set(existingProductNames);
      const toArchive = existingProductNames.filter(n => !csvNameSet.has(n));
      const toCreate = csvProductNames.filter(n => !existingNameSet.has(n));

      const msg = `CSV Upload Summary:
- ${toCreate.length} new product(s) will be created
- ${csvProductNames.length - toCreate.length} existing product(s) will be updated
- ${toArchive.length} product(s) not in CSV will be archived

Continue?`;

      if (!window.confirm(msg)) {
        e.target.value = '';
        return;
      }

      // Build inventorySnapshot OUTSIDE setCategories to avoid React async issues
      const inventorySnapshot = [];
      const rentStockImported = rentalStore && csvRows.some(r => r.rent && r.rent.rentInStock !== undefined);
      const importStamp = Date.now();
      const stockOf = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(0, n) : 0; };
      const updatedCategories = (() => {
        const updated = JSON.parse(JSON.stringify(categories)); // deep clone current categories

        // Archive products not in CSV
        updated.forEach(cat => {
          cat.products.forEach(prod => {
            if (!csvNameSet.has(prod.name.toLowerCase())) {
              prod._archived = true;
            }
          });
          cat.products = cat.products.filter(p => !p._archived);
        });

        // Add/update from CSV (name lookups are indexed so a 30,000 row file stays fast)
        const catIdx = new Map(updated.map(c => [String(c.name).toLowerCase(), c]));
        const prodIdx = new Map(); // cat object -> Map(lower name -> product)
        const prodMapOf = (c) => { let m = prodIdx.get(c); if (!m) { m = new Map(); c.products.forEach(p => m.set(String(p.name).toLowerCase(), p)); prodIdx.set(c, m); } return m; };
        for (const row of csvRows) {
          const { catName, prodName, varName, size, unit, price, inStock, csvSizeId } = row;

          let cat = catIdx.get(catName.toLowerCase());
          if (!cat) {
            cat = { id: generateId(), name: catName, image: null, products: [] };
            updated.push(cat); catIdx.set(catName.toLowerCase(), cat);
          }

          const pm = prodMapOf(cat);
          let prod = pm.get(prodName.toLowerCase());
          if (!prod) {
            prod = { id: generateId(), name: prodName, description: '', images: [], bulkPricing: false, discount: 0, gstRate: row.gstRate ?? null, hsnCode: row.hsnCode ?? null, variations: [] };
            cat.products.push(prod); pm.set(prodName.toLowerCase(), prod);
          } else {
            if (row.gstRate !== null && row.gstRate !== undefined) prod.gstRate = row.gstRate;
            if (row.hsnCode !== null && row.hsnCode !== undefined) prod.hsnCode = row.hsnCode;
          }

          if (row.rent) {
            const old = prod.rental || {};
            const next = { ...old, rates: { ...(old.rates || {}), ...row.rent.rates } };
            if (row.rent.mode) next.mode = row.rent.mode;
            if (!next.mode) next.mode = Object.keys(next.rates).length ? 'both' : 'buy';
            ['deposit', 'bufferHours', 'minHours', 'depositMode', 'depositPercent', 'depositMultiplier', 'depositCap', 'itemValue'].forEach(k => { if (row.rent[k] !== undefined) next[k] = row.rent[k]; });
            prod.rental = next;
            // Low-stock numbers are per product; stamped so an edit made later in store admin is not overwritten by an old save
            if (row.rent.lowStockBuy !== undefined) { prod.lowStockBuy = row.rent.lowStockBuy; prod.lowStockSetAt = importStamp; }
            if (row.rent.lowStockRent !== undefined) { prod.lowStockRent = row.rent.lowStockRent; prod.lowStockSetAt = importStamp; }
          }
          const rentStockFor = (sz) => { // rent_instock only counts for products that can be rented
            if (row.rent && row.rent.rentInStock !== undefined && prod.rental && prod.rental.mode !== 'buy') { sz.rentInStock = row.rent.rentInStock; sz.rentStockSetAt = importStamp; }
          };

          let vari = prod.variations.find(v => v.name.toLowerCase() === varName.toLowerCase());
          if (!vari) {
            vari = { id: generateId(), name: varName, image: null, sizes: [] };
            prod.variations.push(vari);
          }

          if (size) {
            const sizeExists = vari.sizes.find(s => s.size === size && s.unit === unit);
            if (!sizeExists) {
              const sizeId = csvSizeId || generateId();
              const newSize = { id: sizeId, size, unit, price };
              if (inStock !== '') { newSize.inStock = stockOf(inStock); newSize.stockSetAt = importStamp; inventorySnapshot.push(newSize); }
              rentStockFor(newSize);
              vari.sizes.push(newSize);
            } else {
              if (inStock !== '') {
                sizeExists.inStock = stockOf(inStock);
                sizeExists.stockSetAt = importStamp;
                inventorySnapshot.push(sizeExists);
              }
              rentStockFor(sizeExists);
            }
            const existingSize = vari.sizes.find(s => s.size === size && s.unit === unit);
            if (existingSize && price) existingSize.price = price;
          } else if (inStock !== '' || (row.rent && row.rent.rentInStock !== undefined)) {
            // Row without a size: keep one default size so the stock has somewhere to live
            let def = vari.sizes.find(s => !s.size);
            if (!def) { def = { id: generateId(), size: '', unit: '', price }; vari.sizes.push(def); }
            if (inStock !== '') { def.inStock = stockOf(inStock); def.stockSetAt = importStamp; inventorySnapshot.push(def); }
            rentStockFor(def);
            if (price) def.price = price;
          }
        }
        return updated;
      })();

      // Set categories synchronously
      setCategories(updatedCategories);
      pendingInventoryUpdates.current = inventorySnapshot;


      // Stock now travels inside the store config (size.inStock). One save pushes it
      // to the inventory table on the server - no timer, no name matching.
      if ((inventorySnapshot.length > 0 || rentStockImported) && currentStoreId) setSaveRequested(true);

      alert('Products imported successfully!');
    };
    if (isXlsx) { reader.readAsArrayBuffer(file); } else { reader.readAsText(file); }
    e.target.value = '';
  };

  const downloadCurrentProducts = async () => {
    let stockMap = {};
    try {
      const storeIdForXlsx = currentStoreId || localStorage.getItem('currentStoreId');
      if (storeIdForXlsx) {
        const resp = await fetch(`https://api.aapnaestore.com/api/store/${storeIdForXlsx}/inventory/stock-for-csv`);
        const data = await resp.json();
        if (data.success && data.data) Object.assign(stockMap, data.data);
      }
    } catch(err) { console.warn('Could not fetch inventory:', err); }

    const rentalCols = can(effectiveStoreType, 'rent');
    const rentHead = rentalCols ? ['mode','rent_per_hour','rent_per_day','rent_per_week','rent_per_month','rent_deposit','rent_buffer_hours','rent_min_hours','low_stock_buy','low_stock_rent','deposit_method','deposit_percent','deposit_multiplier','deposit_cap','item_value','rent_instock'] : [];
    const rentCells = (prod) => {
      if (!rentalCols) return [];
      const r = prod.rental || {}; const rt = r.rates || {};
      const v = (x) => (x === undefined || x === null ? '' : x);
      // rent_instock is left empty on purpose: empty means "no change" when the file is uploaded again
      return [r.mode || 'buy', v(rt.hour), v(rt.day), v(rt.week), v(rt.month), v(r.deposit), v(r.bufferHours), v(r.minHours), v(prod.lowStockBuy), v(prod.lowStockRent), v(r.depositMode), v(r.depositPercent), v(r.depositMultiplier), v(r.depositCap), v(r.itemValue), ''];
    };
    const sizeColHead = effectiveStoreType === 'service' ? 'staff' : 'size';
    const rows = [['category_name','product_name','variation_name',sizeColHead,'unit','price','gst_rate','hsn_code','InStock','size_id', ...rentHead]];
    categories.forEach(cat => {
      (cat.products || []).filter(p => !p._archived).forEach(prod => {
        (prod.variations || []).forEach(vari => {
          (vari.sizes || []).forEach(sz => {
            const currentStock = stockMap[String(sz.id)] !== undefined ? stockMap[String(sz.id)] : 0;
            rows.push([cat.name||'', prod.name||'', vari.name||'', sz.size||'', sz.unit||'', sz.price||'', prod.gstRate !== null && prod.gstRate !== undefined ? prod.gstRate : '', prod.hsnCode || '', currentStock, String(sz.id||''), ...rentCells(prod)]);
          });
          // Rental stores: a rent-only product may have no size, keep it in the file
          if (rentalCols && !(vari.sizes || []).length) {
            rows.push([cat.name||'', prod.name||'', vari.name||'', '', '', '', prod.gstRate !== null && prod.gstRate !== undefined ? prod.gstRate : '', prod.hsnCode || '', '', '', ...rentCells(prod)]);
          }
        });
      });
    });

    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet(rows);
    // Force size_id column (J=index 9) as text to prevent Excel scientific notation
    // Column order: category_name, product_name, variation_name, size/staff, unit, price, gst_rate, hsn_code, InStock, size_id
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let r = 1; r <= range.e.r; r++) {
      const cellAddr = XLSX.utils.encode_cell({ r, c: 9 });
      if (ws[cellAddr]) { ws[cellAddr].t = 's'; ws[cellAddr].v = String(ws[cellAddr].v); }
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(wb, 'my-products.xlsx');
  };

  const downloadCSVTemplate = async () => {
    const rows = can(effectiveStoreType, 'rent') ? [
      ['category_name','product_name','variation_name','size','unit','price','gst_rate','hsn_code','InStock','mode','rent_per_hour','rent_per_day','rent_per_week','rent_per_month','rent_deposit','rent_buffer_hours','rent_min_hours','rent_instock','low_stock_buy','low_stock_rent','deposit_method','deposit_percent','deposit_multiplier','deposit_cap','item_value'],
      ['Hospital Beds','Hospital Bed','Standard','','','45000','12','9402','4','both','','900','5000','16000','10000','4','24','6','2','2','fixed','','','',''],
      ['Hospital Beds','Hospital Bed','Electric','','','78000','12','9402','2','both','','1400','8000','25000','','4','24','3','2','2','percent','25','','','78000'],
      ['Mobility','Wheelchair','Foldable','','','','5','8713','','rent','50','300','1500','4500','2000','2','4','10','','3','fixed','','','',''],
      ['Mobility','Walking Stick','Steel','','','350','12','9021','40','buy','','','','','','','','','5','','','','','',''],
    ] : effectiveStoreType === 'service' ? [
      // Service stores don't sell sized variants — "staff" replaces "size" here because
      // the only thing this column is ever used for on a service store is naming which
      // staff member a price tier belongs to (leave it blank for a plain duration tier).
      ['category_name','product_name','variation_name','staff','unit','price','gst_rate','hsn_code','InStock'],
      ['Grooming','Haircut','Basic Package','','30 mins','300','18','9992',''],
      ['Grooming','Haircut','Basic Package','Deepak','30 mins','400','18','9992',''],
      ['Grooming','Haircut','Basic Package','Sujata','30 mins','400','18','9992',''],
      ['Grooming','Full Grooming','Full Grooming','','60 mins','800','18','9992',''],
      ['Spa','Massage','Relax Package','','45 mins','600','18','9992',''],
    ] : [
      ['category_name','product_name','variation_name','size','unit','price','gst_rate','hsn_code','InStock'],
      ['Shoes','Leather Shoes','Black','7','UK','654','5','6403','50'],
      ['Shoes','Leather Shoes','Black','8','UK','654','5','6403','30'],
      ['Shoes','Leather Shoes','Black','9','UK','654','5','6403','20'],
      ['Shoes','Leather Shoes','Tan','7','UK','647','5','6403','15'],
      ['Shoes','Leather Shoes','Tan','8','UK','647','5','6403','10'],
      ['Cakes','Birthday Cake','Chocolate','500','g','550','18','1905','5'],
      ['Cakes','Birthday Cake','Vanilla','500','g','500','18','1905','8'],
    ];
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'product-template.xlsx');
  };

  // Category functions
  const addCategory = () => {
    if (newCategoryName.trim()) {
      const newId = generateId();
      setCategories([{ id: newId, name: newCategoryName, image: null, products: [] }, ...categories]);
      setExpandedCategories(prev => new Set(prev).add(newId));
      setNewCategoryName('');
      setShowAddCategory(false);
    }
  };

  useEffect(() => {
    if (!saveRequested) return;
    if (productData.categories !== categories) return; // context not caught up yet
    setSaveRequested(false);
    if (saveStore) saveStore().catch(err => console.error('Save failed:', err));
  }, [saveRequested, productData.categories, categories]);

  // Deleting only HIDES items. They are removed for good (store + inventory) when the next
  // Save goes through (see saveStore in StoreBuilderContext), so Undo works until then.
  const removeMany = (catIds, prodIds) => {
    const catSet = new Set(catIds), prodSet = new Set(prodIds);
    const batch = pendingDeletes.reduce((m, e) => Math.max(m, e.batch || 0), 0) + 1; // strictly increasing, so Undo order is exact
    const entries = [];
    categories.forEach((c, ci) => {
      if (catSet.has(c.id)) { entries.push({ key: `c${c.id}-${batch}`, batch, kind: 'category', catId: c.id, index: ci, data: c }); return; }
      (c.products || []).forEach((p, pi) => {
        if (prodSet.has(p.id)) entries.push({ key: `p${p.id}-${batch}`, batch, kind: 'product', catId: c.id, index: pi, data: p });
      });
    });
    if (!entries.length) return;
    setPendingDeletes(prev => [...prev, ...entries]);
    setCategories(categories
      .filter(c => !catSet.has(c.id))
      .map(c => ({ ...c, products: (c.products || []).filter(p => !prodSet.has(p.id)) })));
    setSelCats(new Set()); setSelProds(new Set());
  };

  // Put one deleted entry back where it was. Returns null if it can't (its category is deleted too).
  const restoreEntry = (cats, e) => {
    if (e.kind === 'category') {
      if (cats.some(c => c.id === e.data.id)) return cats;
      const next = [...cats];
      next.splice(Math.min(e.index, next.length), 0, e.data);
      return next;
    }
    const ci = cats.findIndex(c => c.id === e.catId);
    if (ci < 0) return null;
    const cat = cats[ci];
    if ((cat.products || []).some(p => p.id === e.data.id)) return cats;
    const prods = [...(cat.products || [])];
    prods.splice(Math.min(e.index, prods.length), 0, e.data);
    const next = [...cats];
    next[ci] = { ...cat, products: prods };
    return next;
  };

  const undoDelete = (key) => {
    const e = pendingDeletes.find(x => x.key === key);
    if (!e) return;
    const next = restoreEntry(categories, e);
    if (!next) return;
    setCategories(next);
    setPendingDeletes(prev => prev.filter(x => x.key !== key));
  };

  const undoAll = () => {
    // newest delete first; inside one delete, oldest position first (so indexes line up)
    const byBatch = new Map();
    pendingDeletes.forEach(e => { if (!byBatch.has(e.batch)) byBatch.set(e.batch, []); byBatch.get(e.batch).push(e); });
    let cats = categories;
    const restored = new Set();
    [...byBatch.keys()].reverse().forEach(b => byBatch.get(b).forEach(e => {
      const n = restoreEntry(cats, e);
      if (n) { cats = n; restored.add(e.key); }
    }));
    setCategories(cats);
    setPendingDeletes(prev => prev.filter(x => !restored.has(x.key)));
  };

  const deleteSelected = () => {
    if (!selCats.size && !selProds.size) return;
    removeMany([...selCats], [...selProds]);
  };

  const deleteCategory = (categoryId) => removeMany([categoryId], []);

  const addProduct = (categoryId) => {
    const newId = generateId();
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        const newProduct = {
          id: newId,
          name: effectiveStoreType === 'service' ? 'New Service' : 'New Product',
          description: '',
          images: [],
          bulkPricing: false,
          discount: 0,
          gstRate: null,
          hsnCode: null,
          variations: []
        };
        return {
          ...cat,
          products: [...cat.products, newProduct]
        };
      }
      return cat;
    }));
    setExpandedProducts(prev => new Set(prev).add(newId));
  };

  const deleteProduct = (categoryId, productId) => removeMany([], [productId]);

  const addVariation = (categoryId, productId) => {
    const newId = generateId();
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              const newVariation = {
                id: newId,
                name: 'New Variation',
                image: null,
                sizes: [{ id: generateId(), size: '', unit: '', price: '' }]
              };
              return {
                ...p,
                variations: [newVariation, ...p.variations]
              };
            }
            return p;
          })
        };
      }
      return cat;
    }));
    setExpandedVariations(prev => new Set(prev).add(newId));
  };

  const deleteVariation = (categoryId, productId, variationId) => {
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              return { ...p, variations: p.variations.filter(v => v.id !== variationId) };
            }
            return p;
          })
        };
      }
      return cat;
    }));
  };

  const addSize = (categoryId, productId, variationId) => {
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              return {
                ...p,
                variations: p.variations.map(v => {
                  if (v.id === variationId) {
                    const newSize = { id: generateId(), size: '', unit: '', price: '' };
                    return {
                      ...v,
                      sizes: [...v.sizes, newSize]
                    };
                  }
                  return v;
                })
              };
            }
            return p;
          })
        };
      }
      return cat;
    }));
  };

  const deleteSize = (categoryId, productId, variationId, sizeId) => {
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              return {
                ...p,
                variations: p.variations.map(v => {
                  if (v.id === variationId) {
                    return { ...v, sizes: v.sizes.filter(s => s.id !== sizeId) };
                  }
                  return v;
                })
              };
            }
            return p;
          })
        };
      }
      return cat;
    }));
  };

  const readFileAsDataURL = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // ✅ UPDATED: Handle image upload with error display
  const handleImageUpload = async (categoryId, productId, e) => {
    const files = Array.from(e.target.files);
    const maxImages = 20;
    e.target.value = '';

    const currentProduct = categories
      .find(c => c.id === categoryId)?.products
      .find(p => p.id === productId);
    const currentImages = currentProduct?.images || [];
    
    if (currentImages.length >= maxImages) {
      const errorKey = getErrorKey(categoryId, productId, 'product');
      setElementError(errorKey, `Maximum ${maxImages} images allowed per product`);
      return;
    }
    
    const remainingSlots = maxImages - currentImages.length;
    const filesToProcess = files.slice(0, remainingSlots);
    
    const errorKey = getErrorKey(categoryId, productId, 'product');
    await handleProductImageUpload(categoryId, productId, filesToProcess, errorKey);
  };

  const removeImage = (categoryId, productId, imageId) => {
    const imageToRemove = categories
      .find(c => c.id === categoryId)?.products
      .find(p => p.id === productId)?.images
      .find(img => img.id === imageId);

    // ✅ FIX: Use `currentStoreId` instead of `storeId`
    if (imageToRemove?.uploaded && currentStoreId) {
      imageService.deleteImage(imageId).catch(console.error);
    }

    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              return { ...p, images: p.images.filter(img => img.id !== imageId) };
            }
            return p;
          })
        };
      }
      return cat;
    }));

    // Clear any errors for this product
    const errorKey = getErrorKey(categoryId, productId, 'product');
    clearElementError(errorKey);
  };

  // ✅ FIXED: Variation Image upload with error display
  const handleVariationImageUpload = async (categoryId, productId, variationId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const errorKey = getErrorKey(categoryId, productId, 'variant', variationId);
    clearElementError(errorKey);

    // ✅ FIX: Use `currentStoreId` instead of `storeId`
    if (!currentStoreId || !tenantId) {
      setElementError(errorKey, 'Store ID or Tenant ID missing. Please save the store first.');
      return;
    }

    setElementUploading(errorKey, true);

    try {
      const response = await imageService.uploadImage(
        currentStoreId, // ✅ Changed from storeId
        tenantId,
        'VARIANT',
        file,
        variationId
      );

      if (!response.success) {
        setElementError(errorKey, response.error || 'Variant image upload failed');
        setElementUploading(errorKey, false);
        return;
      }

      const dataUrl = await readFileAsDataURL(file);
      const newImage = {
        id: response.data.id || generateId(),
        url: response.data.url || dataUrl,
        uploaded: true
      };

      setCategories(prevCategories => prevCategories.map(cat => {
        if (cat.id === categoryId) {
          return {
            ...cat,
            products: cat.products.map(p => {
              if (p.id === productId) {
                return {
                  ...p,
                  variations: p.variations.map(v => {
                    if (v.id === variationId) {
                      return {
                        ...v,
                        image: newImage
                      };
                    }
                    return v;
                  })
                };
              }
              return p;
            })
          };
        }
        return cat;
      }));

      clearElementError(errorKey);

    } catch (error) {
      setElementError(errorKey, error.response?.data?.error || error.message || 'Failed to upload variant image');
    } finally {
      setElementUploading(errorKey, false);
    }
  };

  const removeVariationImage = (categoryId, productId, variationId) => {
    const variation = categories
      .find(c => c.id === categoryId)?.products
      .find(p => p.id === productId)?.variations
      .find(v => v.id === variationId);

    // ✅ FIX: Use `currentStoreId` instead of `storeId`
    if (variation?.image?.uploaded && currentStoreId) {
      imageService.deleteImage(variation.image.id).catch(console.error);
    }

    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              return {
                ...p,
                variations: p.variations.map(v => {
                  if (v.id === variationId) {
                    return {
                      ...v,
                      image: null
                    };
                  }
                  return v;
                })
              };
            }
            return p;
          })
        };
      }
      return cat;
    }));

    // Clear any errors for this variation
    const errorKey = getErrorKey(categoryId, productId, 'variant', variationId);
    clearElementError(errorKey);
  };

  // Pricing functions
  const toggleBulkPricing = (categoryId, productId) => {
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              const newBulkPricing = !p.bulkPricing;
              if (newBulkPricing) {
                const firstPrice = p.variations[0]?.sizes[0]?.price || '';
                return {
                  ...p,
                  bulkPricing: newBulkPricing,
                  variations: p.variations.map(v => ({
                    ...v,
                    sizes: v.sizes.map(s => ({ ...s, price: firstPrice }))
                  }))
                };
              }
              return { ...p, bulkPricing: newBulkPricing };
            }
            return p;
          })
        };
      }
      return cat;
    }));
  };

  const updatePrice = (categoryId, productId, variationId, sizeId, value) => {
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              if (p.bulkPricing) {
                return {
                  ...p,
                  variations: p.variations.map(v => ({
                    ...v,
                    sizes: v.sizes.map(s => ({ ...s, price: value }))
                  }))
                };
              }
              return {
                ...p,
                variations: p.variations.map(v => {
                  if (v.id === variationId) {
                    return { ...v, sizes: v.sizes.map(s => s.id === sizeId ? { ...s, price: value } : s) };
                  }
                  return v;
                })
              };
            }
            return p;
          })
        };
      }
      return cat;
    }));
  };

  const updateDiscount = (categoryId, productId, value) => {
    setCategories(categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          products: cat.products.map(p => {
            if (p.id === productId) {
              return { ...p, discount: Math.min(100, Math.max(0, parseInt(value) || 0)) };
            }
            return p;
          })
        };
      }
      return cat;
    }));
  };

  const openQuickPreview = () => {
    const allProducts = categories.flatMap(cat => cat.products);
    if (allProducts.length === 0) {
      showError('Please add at least one product to preview');
      return;
    }
    setShowQuickPreview(true);
  };

  const closeQuickPreview = () => {
    setShowQuickPreview(false);
  };

  return (
    <>
    <StoreBuilderLayout 
      currentStep={2} 
      totalSteps={8} 
      title={effectiveStoreType === "service" ? "Service Listing" : "Product Listing"} 
      subtitle="Step 2 of 8"
    >
      {/* Quick Preview Button */}
      <div className="mb-6">
        <button
          onClick={openQuickPreview}
          className="w-full flex items-center justify-center gap-2 bg-[#25D366] text-[#005523] px-4 py-3 rounded-full hover:brightness-105 active:scale-[0.98] transition-all font-bold text-lg shadow-sm"
        >
          <span className="material-symbols-outlined text-2xl">visibility</span>
          Quick Preview
        </button>
      </div>

      {/* ============================================================ */}
      {/* QUICK PREVIEW MODAL */}
      {/* ============================================================ */}
      {showQuickPreview && (() => {
        // ✅ Normalize brand colors the same way Step 1 does, so this modal
        // reflects whatever's actually set there instead of a fixed green.
        const previewColors = {
          primary: brandData.brandColors?.primary || '#25D366',
          secondary: brandData.brandColors?.secondary || '#E0E3E6',
          background: brandData.brandColors?.background || '#FFFFFF',
          button: brandData.brandColors?.button || '#25D366',
          buttonLabel: brandData.brandColors?.buttonLabel || '#005523',
          fontHeader: brandData.brandColors?.fontHeader || brandData.brandColors?.font || '#191c1e',
          fontBody: brandData.brandColors?.fontBody || '#556067',
        };

        // Layout chosen in "Product List Layout" (service stores always use the classic list)
        const previewLayout = (effectiveStoreType !== 'service' && ['quickorder', 'split', 'bento', 'showcase', 'marketplace'].includes(listingLayout)) ? listingLayout : 'classic';
        const wide = previewLayout !== 'classic';
        const PREVIEW_CAP = 60; // the preview shows a sample, never thousands of rows
        const allPreviewProducts = categories.flatMap((c) => c.products || []);
        const previewBrand = { colors: previewColors, fonts: { heading: 'Inter', body: 'Inter' } };

        const renderPreviewCard = (product) => {
                          const firstVariation = product.variations?.[0];
                          const firstSize = firstVariation?.sizes?.[0];
                          const price = firstSize?.price || '0';
                          const discount = product.discount || 0;
                          const originalPrice = discount > 0 ? parseFloat(price) / (1 - discount / 100) : price;

                          return (
                            <div key={product.id} className="rounded-lg border border-[#e0e3e6] overflow-hidden hover:shadow-md transition-shadow" style={{ backgroundColor: previewColors.background }}>
                              <div className="h-40 bg-[#f7f9fc] flex items-center justify-center overflow-hidden">
                                {product.images && product.images.length > 0 ? (
                                  <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="material-symbols-outlined text-4xl text-[#bbcbb9]">image</span>
                                )}
                              </div>
                              <div className="p-4">
                                <h4 className="font-semibold text-sm" style={{ color: previewColors.fontHeader }}>{product.name}</h4>
                                <p className="text-xs mt-1 line-clamp-2" style={{ color: previewColors.fontBody }} dangerouslySetInnerHTML={{ __html: sanitizeRichText(product.description) || 'No description' }} />
                                <div className="mt-2 flex items-center gap-2">
                                  <span className="text-lg font-bold" style={{ color: previewColors.primary }}>₹{parseFloat(price).toFixed(2)}</span>
                                  {discount > 0 && (
                                    <>
                                      <span className="text-xs line-through" style={{ color: previewColors.fontBody }}>₹{parseFloat(originalPrice).toFixed(2)}</span>
                                      <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: `${previewColors.primary}33`, color: previewColors.primary }}>{Math.round(discount)}% OFF</span>
                                    </>
                                  )}
                                </div>
                                {product.variations && product.variations.length > 0 && (
                                  <div className="mt-2">
                                    <p className="text-xs" style={{ color: previewColors.fontBody }}>
                                      {product.variations.length} variation{product.variations.length > 1 ? 's' : ''}
                                    </p>
                                  </div>
                                )}
                                <button className="w-full mt-3 py-1.5 rounded-lg font-semibold text-sm hover:brightness-105 transition-all" style={{ backgroundColor: previewColors.button, color: previewColors.buttonLabel }}>
                                  {addToCartLabel || 'Add to Cart'}
                                </button>
                              </div>
                            </div>
                          );
        };

        return (
        <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4">
          <div className={`rounded-xl ${wide ? 'max-w-6xl' : 'max-w-4xl'} w-full max-h-[95vh] overflow-y-auto`} style={{ backgroundColor: previewColors.background }}>
            <div className="sticky top-0 border-b border-[#e0e3e6] p-4 flex justify-between items-center z-10" style={{ backgroundColor: previewColors.background }}>
              <div>
                <h3 className="font-bold text-lg" style={{ color: previewColors.fontHeader }}>Quick Store Preview</h3>
                <p className="text-sm" style={{ color: previewColors.fontBody }}>See how your store looks with current products</p>
              </div>
              <button
                onClick={closeQuickPreview}
                className="hover:bg-[#eceef1] p-2 rounded-lg transition-colors"
                style={{ color: previewColors.fontBody }}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className={`p-6 ${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
              {/* Hero Banner */}
              <div 
                className="relative w-full overflow-hidden rounded-xl mb-8"
                style={{ 
                  height: `${bannerHeight || 400}px`,
                  backgroundColor: bannerBgColor || previewColors.primary,
                  minHeight: '200px'
                }}
              >
                {bannerImage ? (
                  <>
                    <img src={bannerImage} alt="Banner" className="w-full h-full object-cover" />
                    <div className={`absolute inset-0 bg-black/30 flex flex-col justify-center p-6 ${textAlignment === 'left' ? 'items-start text-left' : textAlignment === 'right' ? 'items-end text-right' : 'items-center text-center'}`}>
                      {showText && (
                        <div className="max-w-2xl">
                          <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-lg mb-2" style={{ color: textColor || '#FFFFFF' }}>
                            {bannerTagline || 'Your store tagline'}
                          </h1>
                          <p className="text-lg md:text-xl text-white/90 drop-shadow-md" style={{ color: textColor || '#FFFFFF', opacity: 0.9 }}>
                            {bannerSubtitle || 'Your store subtitle'}
                          </p>
                        </div>
                      )}
                      {showCta && (
                        <button className="px-8 py-3 rounded-lg font-bold shadow-lg hover:opacity-90 transition-opacity mt-4" style={{ backgroundColor: previewColors.button, color: previewColors.buttonLabel }}>
                          {bannerCta || 'Shop Now'}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className={`w-full h-full flex flex-col justify-center p-6 ${textAlignment === 'left' ? 'items-start text-left' : textAlignment === 'right' ? 'items-end text-right' : 'items-center text-center'}`}>
                    {showText && (
                      <div className="max-w-2xl">
                        <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-lg mb-2" style={{ color: textColor || '#FFFFFF' }}>
                          {bannerTagline || 'Your store tagline'}
                        </h1>
                        <p className="text-lg md:text-xl text-white/90 drop-shadow-md" style={{ color: textColor || '#FFFFFF', opacity: 0.9 }}>
                          {bannerSubtitle || 'Your store subtitle'}
                        </p>
                      </div>
                    )}
                    {showCta && (
                      <button className="px-8 py-3 rounded-lg font-bold shadow-lg hover:opacity-90 transition-opacity mt-4" style={{ backgroundColor: previewColors.button, color: previewColors.buttonLabel }}>
                        {bannerCta || 'Shop Now'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold" style={{ color: previewColors.fontHeader }}>Your Store</h1>
                <p style={{ color: previewColors.fontBody }}>{effectiveStoreType === "service" ? "Preview your services" : "Preview your products"}</p>
              </div>

              {categories.length === 0 ? (
                <div className="text-center py-12" style={{ color: previewColors.fontBody }}>
                  <span className="material-symbols-outlined text-6xl block mb-4 opacity-30">storefront</span>
                  <p>No categories added yet</p>
                </div>
              ) : previewLayout === 'quickorder' ? (
                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: previewColors.fontHeader }}>
                    {allPreviewProducts.length} product{allPreviewProducts.length === 1 ? '' : 's'}
                    {allPreviewProducts.length > PREVIEW_CAP ? ` (preview shows the first ${PREVIEW_CAP}, your store loads the rest as shoppers scroll)` : ''}
                  </p>
                  <QuickOrderList
                    products={allPreviewProducts.slice(0, PREVIEW_CAP)}
                    categoryNameOf={(p) => categories.find((c) => (c.products || []).some((x) => x.id === p.id))?.name}
                    brandColors={previewColors}
                    brandFonts={previewBrand.fonts}
                    device="desktop"
                    onAddToCart={() => {}}
                    stockMap={{}}
                    addToCartLabel={addToCartLabel || 'Add to Cart'}
                    zoomEnabled={enableImageZoom !== false}
                    initialProductId={null}
                    getCoupons={() => []}
                    autoSlide={autoSlideProductImages}
                  />
                </div>
              ) : previewLayout === 'marketplace' ? (() => {
                const pick = previewCat === 'all' ? null : categories.find((c) => c.id === previewCat);
                const list = sortProducts(pick ? (pick.products || []) : allPreviewProducts, previewSort);
                return (
                  <div>
                    {showCategories && <MarketplaceCategoryRow
                      categories={categories}
                      selectedCategory={pick ? previewCat : 'all'}
                      onSelect={setPreviewCat}
                      brand={previewBrand}
                      device="desktop"
                      imgShape={categoryImageShape}
                      isSearching={false}
                      totalCount={allPreviewProducts.length}
                    />}
                    <MarketplaceToolbar title={pick ? pick.name : 'All Products'} count={list.length} sortBy={previewSort} onSort={setPreviewSort} brand={previewBrand} />
                    <MarketplaceGrid
                      products={list.slice(0, PREVIEW_CAP)}
                      brandColors={previewColors}
                      brandFonts={previewBrand.fonts}
                      device="desktop"
                      onAddToCart={() => {}}
                      stockMap={{}}
                      addToCartLabel={addToCartLabel || 'Add to Cart'}
                      zoomEnabled={enableImageZoom !== false}
                      initialProductId={null}
                      getCoupons={() => []}
                    autoSlide={autoSlideProductImages}
                    />
                    {list.length > PREVIEW_CAP && (
                      <p className="text-center text-xs py-4 opacity-60" style={{ color: previewColors.fontBody }}>
                        Preview shows the first {PREVIEW_CAP} of {list.length}.
                      </p>
                    )}
                  </div>
                );
              })() : previewLayout === 'bento' ? (
                <div>
                  <BentoGrid
                    products={allPreviewProducts.slice(0, PREVIEW_CAP)}
                    brandColors={previewColors}
                    brandFonts={previewBrand.fonts}
                    device="desktop"
                    onAddToCart={() => {}}
                    stockMap={{}}
                    addToCartLabel={addToCartLabel || 'Add to Cart'}
                    zoomEnabled={enableImageZoom !== false}
                    initialProductId={null}
                    getCoupons={() => []}
                    autoSlide={autoSlideProductImages}
                  />
                  {allPreviewProducts.length > PREVIEW_CAP && (
                    <p className="text-center text-xs py-4 opacity-60" style={{ color: previewColors.fontBody }}>
                      Preview shows the first {PREVIEW_CAP} of {allPreviewProducts.length}.
                    </p>
                  )}
                </div>
              ) : previewLayout === 'showcase' ? (
                <div>
                  <ShowcaseGrid
                    products={allPreviewProducts.slice(0, PREVIEW_CAP)}
                    brandColors={previewColors}
                    brandFonts={previewBrand.fonts}
                    device="desktop"
                    onAddToCart={() => {}}
                    stockMap={{}}
                    addToCartLabel={addToCartLabel || 'Add to Cart'}
                    initialProductId={null}
                    getCoupons={() => []}
                    autoSlide={autoSlideProductImages}
                  />
                  {allPreviewProducts.length > PREVIEW_CAP && (
                    <p className="text-center text-xs py-4 opacity-60" style={{ color: previewColors.fontBody }}>
                      Preview shows the first {PREVIEW_CAP} of {allPreviewProducts.length}.
                    </p>
                  )}
                </div>
              ) : previewLayout === 'split' ? (() => {
                const pick = previewCat === 'all' ? null : categories.find((c) => c.id === previewCat);
                const list = pick ? (pick.products || []) : allPreviewProducts;
                return (
                  <div className="flex gap-3 items-start">
                    {showCategories && <SplitCategoryRail
                      categories={categories}
                      selectedCategory={pick ? previewCat : 'all'}
                      onSelect={setPreviewCat}
                      totalCount={allPreviewProducts.length}
                      isSearching={false}
                      brand={previewBrand}
                      device="desktop"
                      imgShape={categoryImageShape}
                    />}
                    <section className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold" style={{ color: previewColors.fontHeader }}>{pick ? pick.name : 'All Products'}</h3>
                        <span className="text-[11px]" style={{ color: previewColors.fontBody }}>
                          Showing {Math.min(list.length, PREVIEW_CAP)} of {list.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                        {list.slice(0, PREVIEW_CAP).map(renderPreviewCard)}
                      </div>
                    </section>
                  </div>
                );
              })() : (
                categories.map((category) => (
                  <div key={category.id} className="mb-8">
                    <h2 className="text-xl font-bold mb-4" style={{ color: previewColors.fontHeader }}>{category.name}</h2>
                    {category.products.length === 0 ? (
                      <p className="text-sm" style={{ color: previewColors.fontBody }}>{effectiveStoreType === "service" ? "No services in this category" : "No products in this category"}</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {category.products.map(renderPreviewCard)}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="sticky bottom-0 border-t border-[#e0e3e6] p-4 flex justify-end" style={{ backgroundColor: previewColors.background }}>
              <button
                onClick={closeQuickPreview}
                className="px-6 py-2 rounded-lg font-semibold hover:brightness-105 transition-all"
                style={{ backgroundColor: previewColors.button, color: previewColors.buttonLabel }}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Store-wide Settings - Two column layout */}

      {/* ── Booking Settings — service stores only ── */}
      {effectiveStoreType === 'service' && (
        <Card className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-[#006d2f]">calendar_month</span>
            <h2 className="font-label-md text-label-md text-[#556067] uppercase tracking-wider text-xs">Booking Settings</h2>
          </div>
          {/* Working Days + Advance Booking — same row, both are day-related */}
          <div className="mb-4">
            <label className="font-label-md text-[#3c4a3d] text-xs uppercase tracking-wider mb-2 block">Working Days</label>
            <div className="flex items-center gap-2 flex-wrap">
              {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => (
                <button key={day} type="button"
                  onClick={() => setBookingSettings(prev => ({...prev, workingDays: prev.workingDays.includes(day) ? prev.workingDays.filter(d => d !== day) : [...prev.workingDays, day]}))}
                  className={`px-2.5 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all ${bookingSettings.workingDays.includes(day) ? 'border-[#006d2f] bg-[#006d2f] text-white' : 'border-[#e0e3e6] text-[#556067]'}`}>
                  {day}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-1.5 flex-shrink-0">
                <input type="number" min="1" max="90" value={bookingSettings.advanceDays} onChange={e => setBookingSettings(prev => ({...prev, advanceDays: Number(e.target.value)}))} className="border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm w-16 text-center" />
                <span className="text-xs text-[#556067] whitespace-nowrap">days advance</span>
              </div>
            </div>
          </div>

          {/* Working Hours + Break + Gap — all time-related, compact 3-row block */}
          <div className="mb-4 bg-[#f8faf8] rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#556067] w-20 flex-shrink-0">Work hours</span>
              <input type="time" value={bookingSettings.workStart} onChange={e => setBookingSettings(prev => ({...prev, workStart: e.target.value}))} className="border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm flex-1 bg-white" />
              <span className="text-[#bbcbb9] text-xs">–</span>
              <input type="time" value={bookingSettings.workEnd} onChange={e => setBookingSettings(prev => ({...prev, workEnd: e.target.value}))} className="border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm flex-1 bg-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#556067] w-20 flex-shrink-0">Break time</span>
              <input type="time" value={bookingSettings.breakStart} onChange={e => setBookingSettings(prev => ({...prev, breakStart: e.target.value}))} className="border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm flex-1 bg-white" />
              <span className="text-[#bbcbb9] text-xs">–</span>
              <input type="time" value={bookingSettings.breakEnd} onChange={e => setBookingSettings(prev => ({...prev, breakEnd: e.target.value}))} className="border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm flex-1 bg-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#556067] w-20 flex-shrink-0">Gap between</span>
              <input type="number" min="0" max="60" value={bookingSettings.gapBetween} onChange={e => setBookingSettings(prev => ({...prev, gapBetween: Number(e.target.value)}))} className="border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm w-20 bg-white text-center" />
              <span className="text-xs text-[#556067]">min between slots</span>
            </div>
          </div>

          {/* ── Staff Members ── */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <label className="font-label-md text-[#3c4a3d] text-xs uppercase tracking-wider">Staff Members</label>
              <button
                type="button"
                onClick={() => { setShowAddStaff(true); setNewStaff({ name: '', phone: '', premiumPercent: '' }); }}
                className="flex items-center gap-1 text-[#006d2f] text-xs font-semibold hover:underline"
              >
                <span className="material-symbols-outlined text-sm">person_add</span> Add Staff
              </button>
            </div>

            {staffMembers.length === 0 && !showAddStaff && (
              <div className="border-2 border-dashed border-[#bbcbb9] rounded-lg p-4 text-center text-[#8e9eab] text-sm">
                <span className="material-symbols-outlined block text-2xl mb-1 text-[#bbcbb9]">group</span>
                No staff added yet. Add staff to enable booking by name.
              </div>
            )}

            {/* Staff photo size hint */}
            <p className="text-[10px] text-[#8e9eab] mb-1.5 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">info</span>
              Profile photos are saved at 120×120px WebP (~5KB). Upload any JPG/PNG up to 2MB.
            </p>

            {/* Hidden file input for staff photo upload */}
            <input
              ref={staffPhotoInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files[0];
                e.target.value = '';
                const idx = activeStaffPhotoIdx;
                if (!file || idx === null) return;

                // Client-side guard: reject files over 2MB before uploading
                if (file.size > 2 * 1024 * 1024) {
                  showError('Photo too large. Maximum upload size is 2MB.');
                  setActiveStaffPhotoIdx(null);
                  return;
                }

                setStaffPhotoUploading(prev => ({ ...prev, [idx]: true }));
                try {
                  const result = await imageService.uploadImage(
                    currentStoreId,
                    tenantId,
                    'STAFF_PHOTO',
                    file,
                    `staff_${idx}`
                  );
                  const photoUrl = result?.data?.url || result?.url || null;
                  if (photoUrl) {
                    setStaffMembers(prev => prev.map((s, i) => i === idx ? { ...s, photoUrl } : s));
                    showSuccess('Photo uploaded successfully');
                  }
                } catch (err) {
                  console.error('Staff photo upload failed:', err);
                  showError('Photo upload failed. Please try again.');
                } finally {
                  setStaffPhotoUploading(prev => ({ ...prev, [idx]: false }));
                  setActiveStaffPhotoIdx(null);
                }
              }}
            />

            {/* Staff list — single row per member */}
            <div className="space-y-1.5 mb-2">
              {staffMembers.map((staff, idx) => (
                <div key={staff.id || idx} className="flex items-center gap-2 bg-[#f2f4f7] rounded-lg px-3 py-2">
                  {/* Photo circle — click to upload; ✕ overlay to remove */}
                  <div className="relative flex-shrink-0 w-8 h-8 group">
                    <div
                      className="w-8 h-8 rounded-full overflow-hidden cursor-pointer border-2 border-[#bbcbb9] hover:border-[#006d2f] transition-colors bg-white flex items-center justify-center"
                      title={staff.photoUrl ? 'Click to replace photo' : 'Click to upload photo'}
                      onClick={() => {
                        setActiveStaffPhotoIdx(idx);
                        setTimeout(() => staffPhotoInputRef.current?.click(), 0);
                      }}
                    >
                      {staffPhotoUploading[idx] ? (
                        <span className="material-symbols-outlined text-[#006d2f] text-xs" style={{ animation: 'spin 1s linear infinite' }}>progress_activity</span>
                      ) : staff.photoUrl ? (
                        <img src={staff.photoUrl} alt={staff.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="material-symbols-outlined text-[#bbcbb9] text-xs">add_a_photo</span>
                      )}
                    </div>
                    {/* Delete overlay — only shows when photo exists */}
                    {staff.photoUrl && !staffPhotoUploading[idx] && (
                      <button
                        type="button"
                        title="Remove photo"
                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStaffMembers(prev => prev.map((s, i) => i === idx ? { ...s, photoUrl: null } : s));
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '10px' }}>close</span>
                      </button>
                    )}
                  </div>
                  <span className="font-semibold text-[#191c1e] text-sm flex-[2] truncate">{staff.name}</span>
                  <span className="text-xs text-[#8e9eab] flex-[2] truncate">{staff.phone || '—'}</span>
                  <span className={`text-xs font-medium flex-shrink-0 ${staff.premiumPercent > 0 ? 'text-[#006d2f]' : 'text-[#8e9eab]'}`}>
                    {staff.premiumPercent > 0 ? `+${staff.premiumPercent}%` : 'Base'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStaffIdx(idx);
                      setNewStaff({ name: staff.name, phone: staff.phone || '', premiumPercent: staff.premiumPercent || '' });
                      setShowAddStaff(true);
                    }}
                    className="text-[#006d2f] hover:bg-[#006d2f]/10 p-1 rounded-lg transition-colors flex-shrink-0"
                  >
                    <span className="material-symbols-outlined text-sm">edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffMembers(prev => prev.filter((_, i) => i !== idx))}
                    className="text-[#ba1a1a] hover:bg-[#ffdad6]/50 p-1 rounded-lg transition-colors flex-shrink-0"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Add staff form — single row */}
            {showAddStaff && (
              <div className="border border-[#006d2f]/30 bg-[#f0faf4] rounded-lg p-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    placeholder="Full name *"
                    value={newStaff.name}
                    onChange={e => setNewStaff(p => ({ ...p, name: e.target.value }))}
                    className="border border-[#bbcbb9] rounded-lg px-2.5 py-2 text-sm bg-white focus:outline-none focus:border-[#006d2f] flex-[2] min-w-[100px]"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={newStaff.phone}
                    onChange={e => { const v = e.target.value.replace(/\D/g, "").slice(0, 10); setNewStaff(p => ({ ...p, phone: v })); }}
                    className="border border-[#bbcbb9] rounded-lg px-2.5 py-2 text-sm bg-white focus:outline-none focus:border-[#006d2f] flex-[2] min-w-[90px]"
                  />
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <input
                      type="number"
                      min="0"
                      max="200"
                      step="0.5"
                      placeholder="0"
                      value={newStaff.premiumPercent}
                      onChange={e => setNewStaff(p => ({ ...p, premiumPercent: e.target.value }))}
                      className="border border-[#bbcbb9] rounded-lg px-2 py-2 text-sm bg-white focus:outline-none focus:border-[#006d2f] w-16 text-center"
                    />
                    <span className="text-xs text-[#556067]">% premium</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const name = newStaff.name.trim();
                      if (!name) return;
                      if (editingStaffIdx !== null) {
                        setStaffMembers(prev => prev.map((s, i) => i === editingStaffIdx ? {
                          ...s, name, phone: newStaff.phone.trim(),
                          premiumPercent: parseFloat(newStaff.premiumPercent) || 0,
                        } : s));
                        setEditingStaffIdx(null);
                      } else {
                        setStaffMembers(prev => [...prev, {
                          id: Date.now(), name,
                          phone: newStaff.phone.trim(),
                          premiumPercent: parseFloat(newStaff.premiumPercent) || 0,
                        }]);
                      }
                      setShowAddStaff(false);
                      setNewStaff({ name: '', phone: '', premiumPercent: '' });
                    }}
                    className="bg-[#006d2f] text-white rounded-lg px-3 py-2 text-sm font-semibold hover:brightness-105 transition-all flex-shrink-0"
                  >
                    {editingStaffIdx !== null ? 'Save' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowAddStaff(false); setEditingStaffIdx(null); setNewStaff({ name: '', phone: '', premiumPercent: '' }); }}
                    className="bg-white border border-[#bbcbb9] text-[#556067] rounded-lg px-3 py-2 text-sm hover:bg-[#f2f4f7] transition-all flex-shrink-0"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-[10px] text-[#8e9eab] mt-1.5 px-0.5">Premium % is added on top of service base price at checkout (0 = standard rate)</p>
              </div>
            )}
          </div>

          <div className="bg-[#f2f4f7] rounded-lg p-3 text-xs text-[#556067] mt-3">
            <p className="font-semibold text-[#191c1e] mb-1">📅 Summary</p>
            <p>Working: {bookingSettings.workStart} – {bookingSettings.workEnd} · Gap: {bookingSettings.gapBetween}min · {staffMembers.length} staff</p>
            {bookingSettings.breakStart && <p>Break: {bookingSettings.breakStart} – {bookingSettings.breakEnd}</p>}
          </div>
        </Card>
      )}
      <Card className="mb-6">
        <div className="flex gap-4">

          {/* LEFT: Image Settings */}
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-[#191c1e] mb-3">Image Settings</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setEnableImageZoom(!enableImageZoom)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${enableImageZoom ? 'border-[#006d2f] bg-[#f0faf4]' : 'border-[#e0e3e6]'}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="material-symbols-outlined text-sm text-[#006d2f]">zoom_in</span>
                  <div className={`w-7 h-3.5 rounded-full transition-colors flex items-center px-0.5 ${enableImageZoom ? 'bg-[#006d2f]' : 'bg-[#e0e3e6]'}`}>
                    <div className={`w-2.5 h-2.5 bg-white rounded-full transition-transform ${enableImageZoom ? 'translate-x-3' : 'translate-x-0'}`} />
                  </div>
                </div>
                <p className="text-xs font-semibold text-[#191c1e]">Image Zoom</p>
                <p className="text-[10px] text-[#556067]">Tap to expand</p>
              </button>

              <button
                onClick={() => setAutoSlideProductImages(!autoSlideProductImages)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${autoSlideProductImages ? 'border-[#006d2f] bg-[#f0faf4]' : 'border-[#e0e3e6]'}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="material-symbols-outlined text-sm text-[#006d2f]">slideshow</span>
                  <div className={`w-7 h-3.5 rounded-full transition-colors flex items-center px-0.5 ${autoSlideProductImages ? 'bg-[#006d2f]' : 'bg-[#e0e3e6]'}`}>
                    <div className={`w-2.5 h-2.5 bg-white rounded-full transition-transform ${autoSlideProductImages ? 'translate-x-3' : 'translate-x-0'}`} />
                  </div>
                </div>
                <p className="text-xs font-semibold text-[#191c1e]">Auto-slide</p>
                <p className="text-[10px] text-[#556067]">Slide product images</p>
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="w-px bg-[#e0e3e6]" />

          {/* RIGHT: Category Display */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm text-[#191c1e]">Category Display</h3>
              <button
                type="button"
                role="switch"
                aria-checked={showCategories}
                aria-label="Show categories in the store"
                data-testid="toggle-show-categories"
                onClick={() => setShowCategories(!showCategories)}
                className="flex items-center gap-2"
              >
                <span className="text-[11px] font-semibold text-[#556067]">{showCategories ? 'Shown' : 'Hidden'}</span>
                <span className={`w-9 h-5 rounded-full transition-colors flex items-center px-0.5 ${showCategories ? 'bg-[#006d2f]' : 'bg-[#bbcbb9]'}`}>
                  <span className={`w-4 h-4 bg-white rounded-full transition-transform ${showCategories ? 'translate-x-4' : 'translate-x-0'}`} />
                </span>
              </button>
            </div>
            {!showCategories && (
              <p className="text-xs text-[#556067] bg-[#f2f4f7] rounded-lg p-2 mb-3" data-testid="categories-hidden-note">
                Categories are hidden in every product list layout. Customers see all products together, with more room on screen.
              </p>
            )}
            {showCategories && categories.length > 0 && categories.reduce((n, c) => n + ((c.products || []).length), 0) <= 10 && (
              <p className="text-xs text-[#6b5200] bg-[#fff8e6] border border-[#f1d48a] rounded-lg p-2 mb-3" data-testid="categories-small-hint">
                You have {categories.reduce((n, c) => n + ((c.products || []).length), 0)} products. With a small catalogue, hiding categories gives your products more room.
              </p>
            )}

            <div className={showCategories ? '' : 'opacity-40 pointer-events-none'} aria-disabled={!showCategories}>
            <p className="text-xs text-[#556067] mb-1.5">Shape</p>
            <div className="flex gap-2 mb-3">
              {['circle', 'square'].map(shape => (
                <button
                  key={shape}
                  data-testid={`grid-shape-${shape}`}
                  onClick={() => setCategoryImageShape(shape)}
                  className={`flex-1 py-2 rounded-lg border-2 text-xs font-semibold transition-all flex flex-col items-center gap-1 ${categoryImageShape === shape ? 'border-[#006d2f] bg-[#f0faf4] text-[#006d2f]' : 'border-[#e0e3e6] text-[#556067]'}`}
                >
                  <div className={`w-4 h-4 bg-[#006d2f] opacity-60 ${shape === 'circle' ? 'rounded-full' : 'rounded-sm'}`} />
                  <span className="capitalize">{shape}</span>
                </button>
              ))}
            </div>

            <p className="text-xs text-[#556067] mb-1.5">Size</p>
            <div className="flex gap-1">
              {[
                { value: 'S', sub: '4/row' },
                { value: 'M', sub: '3/row' },
                { value: 'L', sub: '2/row' },
              ].map(size => (
                <button
                  key={size.value}
                  data-testid={`grid-size-${size.value.toLowerCase()}`}
                  onClick={() => setCategoryImageSize(size.value)}
                  className={`flex-1 py-2 rounded-lg border-2 transition-all flex flex-col items-center gap-0.5 ${categoryImageSize === size.value ? 'border-[#006d2f] bg-[#f0faf4] text-[#006d2f]' : 'border-[#e0e3e6] text-[#556067]'}`}
                >
                  <span className="text-sm font-bold">{size.value}</span>
                  <span className="text-[10px]">{size.sub}</span>
                </button>
              ))}
            </div>
            </div>
          </div>

        </div>
      </Card>

      {/* Product list layout */}
      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-[#006d2f]">view_quilt</span>
          <h2 className="font-label-md text-label-md text-[#556067] uppercase tracking-wider text-xs">Product List Layout</h2>
        </div>
        <ListingLayoutPicker
          value={listingLayout}
          onChange={setListingLayout}
          productCount={categories.reduce((n, c) => n + (c.products?.length || 0), 0)}
        />
      </Card>

      {/* Product CTA Label */}
      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-[#006d2f]">shopping_cart</span>
          <h2 className="font-label-md text-label-md text-[#556067] uppercase tracking-wider text-xs">{effectiveStoreType === "service" ? "Service CTA Button" : "Product CTA Button"}</h2>
        </div>
        <div className="space-y-1">
          <label className="font-label-md text-label-md text-[#3c4a3d] text-xs uppercase tracking-wider">Button Label</label>
          <Input
            value={addToCartLabel}
            onChange={(e) => setAddToCartLabel(e.target.value)}
            placeholder="Add to Cart"
            className="bg-surface-container"
          />
          <p className="text-xs text-[#8e9eab] italic">This text appears on the {effectiveStoreType === "service" ? "service" : "product"} card button. Default: "Add to Cart"</p>
        </div>
        <div className="mt-3 flex gap-2 flex-wrap">
          {['Add to Cart', 'Buy Now', 'Order Now', 'Shop Now', 'Get It'].map(label => (
            <button
              key={label}
              onClick={() => setAddToCartLabel(label)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${addToCartLabel === label ? 'border-[#006d2f] bg-[#006d2f]/10 text-[#006d2f]' : 'border-[#e0e3e6] text-[#556067] hover:border-[#006d2f]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {can(effectiveStoreType, 'rent') && (
        <RentalStoreSettings data={rentalData} onChange={updateRentalData} />
      )}

      {/* Categories Section */}
      <Card className="mb-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="font-title-lg text-title-lg text-[#191c1e]">{effectiveStoreType === "service" ? "Categories & Services" : "Categories & Products"}</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <input type="file" id="csv-upload" accept=".csv,.xlsx,.xls" onChange={handleCSVUpload} className="hidden" />
            <button onClick={downloadCSVTemplate} className="flex items-center gap-1 border border-[#bbcbb9] text-[#556067] px-3 py-2 rounded-full text-xs font-semibold hover:bg-[#f2f4f7] transition-all">
              <span className="material-symbols-outlined text-sm">download</span> Template
            </button>
            {categories.length > 0 && (
              <button onClick={downloadCurrentProducts} className="flex items-center gap-1 border border-[#006d2f] text-[#006d2f] px-3 py-2 rounded-full text-xs font-semibold hover:bg-[#f0fff4] transition-all">
                <span className="material-symbols-outlined text-sm">download</span> {effectiveStoreType === "service" ? "Download Services" : "Download Products"}
              </button>
            )}
            <button onClick={() => document.getElementById('csv-upload').click()} className="flex items-center gap-1 border border-[#006d2f] text-[#006d2f] px-3 py-2 rounded-full text-xs font-semibold hover:bg-[#f0fff4] transition-all">
              <span className="material-symbols-outlined text-sm">upload_file</span> {effectiveStoreType === "service" ? "Upload Services" : "Upload Products"}
            </button>
            <button onClick={() => setShowAddCategory(true)} className="flex items-center gap-1 bg-[#25D366] text-[#005523] px-4 py-2 rounded-full font-bold text-sm hover:brightness-105 active:scale-[0.98] transition-all">
              <span className="material-symbols-outlined text-base">add</span> Add Category
            </button>
          </div>
        </div>

        {showAddCategory && (
          <div className="mb-4 flex gap-2">
            <Input value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Category name" className="flex-1" onKeyPress={(e) => e.key === 'Enter' && addCategory()} />
            <button onClick={addCategory} className="px-4 py-2 bg-[#006d2f] text-white rounded-lg font-semibold hover:brightness-105 active:scale-[0.98] transition-all">Add</button>
            <button onClick={() => setShowAddCategory(false)} className="px-4 py-2 bg-[#eceef1] text-[#556067] rounded-lg hover:bg-[#d9e4ec] transition-all">Cancel</button>
          </div>
        )}

        {pendingDeletes.length > 0 && (() => {
          const nCats = pendingDeletes.filter(e => e.kind === 'category').length;
          const nProdsInCats = pendingDeletes.filter(e => e.kind === 'category').reduce((s, e) => s + (e.data.products || []).length, 0);
          const nProds = pendingDeletes.filter(e => e.kind === 'product').length;
          const parts = [];
          if (nCats) parts.push(`${nCats} categor${nCats === 1 ? 'y' : 'ies'} (${nProdsInCats} product${nProdsInCats === 1 ? '' : 's'})`);
          if (nProds) parts.push(`${nProds} product${nProds === 1 ? '' : 's'}`);
          const shown = pendingDeletes.slice(0, 6);
          return (
            <div className="mb-4 rounded-xl border border-[#f0c36d] bg-[#fff8e6] p-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#5c4300]">Deleted, not final yet: {parts.join(' and ')}</p>
                  <p className="text-xs text-[#7a5c00] mt-0.5">They are removed for good when you click Save. Closing this page without saving brings them back.</p>
                </div>
                <button onClick={undoAll} className="px-3 py-1.5 rounded-full bg-[#5c4300] text-white text-xs font-semibold hover:brightness-110 transition-all flex-shrink-0">Undo all</button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {shown.map(e => {
                  const parentGone = e.kind === 'product' && !categories.some(c => c.id === e.catId);
                  return (
                    <span key={e.key} className="inline-flex items-center gap-2 bg-white border border-[#f0c36d] rounded-full pl-3 pr-1 py-1 text-xs text-[#191c1e]">
                      <span className="max-w-[220px] truncate">
                        {e.kind === 'category' ? `${e.data.name || 'Category'} · ${(e.data.products || []).length} products` : (e.data.name || 'Product')}
                      </span>
                      <button
                        onClick={() => undoDelete(e.key)}
                        disabled={parentGone}
                        title={parentGone ? 'Restore its category first' : 'Put it back'}
                        className="px-2 py-0.5 rounded-full bg-[#006d2f] text-white font-semibold disabled:opacity-40"
                      >Undo</button>
                    </span>
                  );
                })}
                {pendingDeletes.length > shown.length && (
                  <span className="text-xs text-[#7a5c00] self-center">+{pendingDeletes.length - shown.length} more</span>
                )}
              </div>
            </div>
          );
        })()}

        {(selCats.size + selProds.size) > 0 && (
          <div className="sticky top-2 z-20 flex justify-center my-3">
            <button
              onClick={deleteSelected}
              disabled={bulkBusy}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#ba1a1a] text-white rounded-full font-semibold shadow-lg hover:brightness-110 disabled:opacity-60 transition-all"
            >
              <span className="material-symbols-outlined text-base">delete</span>
              {bulkBusy ? 'Deleting...' : `Delete selected (${selCats.size + selProds.size})`}
            </button>
          </div>
        )}

        {categories.map((category) => {
          const isCategoryExpanded = expandedCategories.has(category.id);
          const categoryImgErrorKey = `category-image-${category.id}`;
          const categoryImgError = errorStates[categoryImgErrorKey];
          const isCategoryImgUploading = uploadingStates[categoryImgErrorKey];

          return (
          <Card
            key={category.id}
            className="mb-4 bg-[#f2f4f7] border border-[#bbcbb9]/20"
            onDragOver={(e) => { e.preventDefault(); if (dragOverCategoryId !== category.id) setDragOverCategoryId(category.id); }}
            onDrop={() => { if (draggedCategoryId) reorderCategories(draggedCategoryId, category.id); setDragOverCategoryId(null); }}
            style={{ opacity: draggedCategoryId === category.id ? 0.5 : 1, outline: dragOverCategoryId === category.id && draggedCategoryId !== category.id ? '2px solid #006d2f' : undefined }}
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={selCats.has(category.id)}
                onChange={() => toggleSel(setSelCats, category.id)}
                onClick={(e) => e.stopPropagation()}
                className="w-4 h-4 accent-[#ba1a1a] cursor-pointer flex-shrink-0"
                title="Select category"
              />
              <span
                className="material-symbols-outlined text-[#bbcbb9] cursor-grab active:cursor-grabbing select-none"
                style={{ fontSize: 20 }}
                draggable
                onDragStart={(e) => { e.stopPropagation(); setDraggedCategoryId(category.id); }}
                onDragEnd={() => { setDraggedCategoryId(null); setDragOverCategoryId(null); }}
                title="Drag to reorder"
              >drag_indicator</span>
              <button
                onClick={() => toggleExpanded(setExpandedCategories, category.id)}
                className="text-[#556067] hover:text-[#006d2f] p-1 rounded-lg transition-colors"
                title={isCategoryExpanded ? 'Collapse' : 'Expand'}
              >
                <span className="material-symbols-outlined">
                  {isCategoryExpanded ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {/* Category image thumbnail — always visible so a collapsed
                  category is still identifiable at a glance */}
              <div className="w-10 h-10 rounded-lg bg-white border border-[#bbcbb9] overflow-hidden flex-shrink-0 flex items-center justify-center">
                {category.image?.url ? (
                  <img src={category.image.url} alt={category.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="material-symbols-outlined text-[#bbcbb9] text-lg">category</span>
                )}
              </div>

              {isCategoryExpanded ? (
                <div className="flex-1">
                  <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1">Category Name</label>
                  <Input value={category.name} onChange={(e) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, name: e.target.value } : cat))} className="bg-white" />
                </div>
              ) : (
                <div className="flex-1 flex items-center gap-2">
                  <span className="font-semibold text-[#191c1e]">{category.name || 'Untitled Category'}</span>
                  <span className="text-xs text-[#8e9eab]">({category.products.length} {effectiveStoreType === "service" ? (category.products.length === 1 ? 'service' : 'services') : (category.products.length === 1 ? 'product' : 'products')})</span>
                </div>
              )}

              <button onClick={() => deleteCategory(category.id)} className="text-[#ba1a1a] hover:bg-[#ffdad6]/50 p-2 rounded-lg transition-colors">
                <span className="material-symbols-outlined">delete</span>
              </button>
            </div>

            {isCategoryExpanded && (
              <>
                {/* ✅ Category Image Upload — was a pure visual placeholder
                    before with no click handler or file input at all */}
                <div className="mt-3 mb-3">
                  <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1">Category Image</label>
                  <div className="flex items-center gap-3">
                    {category.image?.url ? (
                      <div className="relative w-16 h-16 rounded-lg bg-white border border-[#bbcbb9] overflow-hidden group">
                        <img src={category.image.url} alt={category.name} className="w-full h-full object-cover" />
                        <button
                          onClick={() => removeCategoryImage(category.id)}
                          className="absolute top-0 right-0 bg-black/50 text-white p-0.5 rounded-bl hover:bg-black/70 transition-colors"
                        >
                          <span className="material-symbols-outlined text-xs">close</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        className="w-16 h-16 rounded-lg bg-[#f2f4f7] border-2 border-dashed border-[#bbcbb9] flex items-center justify-center text-[#556067] hover:text-[#006d2f] hover:border-[#006d2f] cursor-pointer transition-colors"
                        onClick={() => {
                          const input = document.getElementById(`category-image-${category.id}`);
                          if (input) input.click();
                        }}
                      >
                        {isCategoryImgUploading ? (
                          <span className="material-symbols-outlined animate-spin">progress_activity</span>
                        ) : (
                          <span className="material-symbols-outlined">add_a_photo</span>
                        )}
                      </div>
                    )}
                    <input
                      id={`category-image-${category.id}`}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCategoryImageUpload(category.id, file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <div>
                      <p className="text-xs font-medium text-gray-600">Upload Category Image</p>
                      <ImageGuidelineBadge size="400×400px" format="JPG/PNG" maxSize="1MB" ratio="1:1" />
                      {categoryImgError && (
                        <div className="mt-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded border border-red-200 flex items-start gap-1">
                          <span className="material-symbols-outlined text-sm">error</span>
                          <span>{categoryImgError}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {category.products.map((product) => {
                    const errorKey = getErrorKey(category.id, product.id, 'product');
                    const productError = errorStates[errorKey];
                    const isUploading = uploadingStates[errorKey];
                    const isProductExpanded = expandedProducts.has(product.id);
                    const isDragOver = dragOverProductId === product.id && draggedProduct?.categoryId === category.id && draggedProduct?.productId !== product.id;
                    const thumbnail = product.images?.[0]?.url;

                    return (
                      <Card
                        key={product.id}
                        className={`bg-white border transition-all ${isDragOver ? 'border-[#006d2f] border-2' : 'border-[#bbcbb9]/10'}`}
                        onDragOver={handleProductDragOver(product.id)}
                        onDrop={handleProductDrop(category.id, product.id)}
                      >
                        {/* Row header — drag handle + collapse toggle + thumbnail + name, always visible */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            draggable
                            onDragStart={handleProductDragStart(category.id, product.id)}
                            onDragEnd={handleProductDragEnd}
                            className="material-symbols-outlined text-[#bbcbb9] hover:text-[#556067] cursor-grab active:cursor-grabbing"
                            title="Drag to reorder"
                          >
                            drag_indicator
                          </span>
                          <button
                            onClick={() => toggleExpanded(setExpandedProducts, product.id)}
                            className="text-[#556067] hover:text-[#006d2f] p-1 rounded-lg transition-colors"
                            title={isProductExpanded ? 'Collapse' : 'Expand'}
                          >
                            <span className="material-symbols-outlined text-lg">
                              {isProductExpanded ? 'expand_less' : 'expand_more'}
                            </span>
                          </button>

                          {!isProductExpanded && (
                            <div className="w-8 h-8 rounded bg-[#f2f4f7] border border-[#bbcbb9] overflow-hidden flex-shrink-0 flex items-center justify-center">
                              {thumbnail ? (
                                <img src={thumbnail} alt={product.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="material-symbols-outlined text-[#bbcbb9] text-sm">inventory_2</span>
                              )}
                            </div>
                          )}

                          {isProductExpanded ? (
                            <Input
                              value={product.name}
                              onChange={(e) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, products: cat.products.map(p => p.id === product.id ? { ...p, name: e.target.value } : p) } : cat))}
                              placeholder={effectiveStoreType === "service" ? "Service Name" : "Product Name"}
                              className="flex-1 min-w-[120px]"
                            />
                          ) : (
                            <span className="flex-1 min-w-[80px] truncate font-medium text-[#191c1e] text-sm" title={product.name}>{product.name || (effectiveStoreType === 'service' ? 'Untitled Service' : 'Untitled Product')}</span>
                          )}

                          {/* Share link with info — only when collapsed and store is published */}
                          {!isProductExpanded && currentSubdomain && storeStatus === 'published' && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const nameSlug = String(product.name || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '');
const link = `https://${currentSubdomain}.aapnaestore.com/product/${nameSlug ? nameSlug + '-' : ''}${product.id}`;
                                  navigator.clipboard.writeText(link).then(() => {
                                    const btn = e.currentTarget;
                                    const orig = btn.innerHTML;
                                    btn.innerHTML = '<span class="material-symbols-outlined text-sm">check</span><span>Copied!</span>';
                                    setTimeout(() => { btn.innerHTML = orig; }, 2000);
                                  });
                                }}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg border border-[#25D366] text-[#006d2f] hover:bg-[#25D366]/10 transition-colors text-xs font-medium whitespace-nowrap"
                              >
                                <span className="material-symbols-outlined text-sm">link</span>
                                <span>Copy Link</span>
                              </button>
                              <div className="relative">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const key = `info-${product.id}`;
                                    const el = document.getElementById(key);
                                    if (el) {
                                      const isHidden = el.classList.contains('hidden');
                                      // Close all other open panels first
                                      document.querySelectorAll('[id^="info-"]').forEach(p => p.classList.add('hidden'));
                                      if (isHidden) el.classList.remove('hidden');
                                    }
                                  }}
                                  className="p-1 rounded-full text-[#556067] hover:text-[#006d2f] hover:bg-[#25D366]/10 transition-colors"
                                  title="How to use this link"
                                >
                                  <span className="material-symbols-outlined text-base">info</span>
                                </button>
                                <div
                                  id={`info-${product.id}`}
                                  className="hidden absolute right-0 top-8 z-50 w-72 bg-white border border-[#bbcbb9] rounded-xl shadow-lg p-4 text-left"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex items-center gap-2 mb-3">
                                    <span className="material-symbols-outlined text-[#006d2f]">share</span>
                                    <p className="font-semibold text-sm text-[#191c1e]">How to share this product</p>
                                  </div>
                                  <ol className="space-y-2 text-xs text-[#556067]">
                                    <li className="flex gap-2">
                                      <span className="font-bold text-[#006d2f] flex-shrink-0">1.</span>
                                      <span>Click <strong>Copy Link</strong> to copy this product's URL</span>
                                    </li>
                                    <li className="flex gap-2">
                                      <span className="font-bold text-[#006d2f] flex-shrink-0">2.</span>
                                      <span><strong>WhatsApp Business:</strong> Go to Catalog → select product → Edit → paste in <em>Website URL</em> field</span>
                                    </li>
                                    <li className="flex gap-2">
                                      <span className="font-bold text-[#006d2f] flex-shrink-0">3.</span>
                                      <span><strong>Instagram Shop:</strong> Go to Shop → Edit product → paste in <em>Product Link</em> field</span>
                                    </li>
                                    <li className="flex gap-2">
                                      <span className="font-bold text-[#006d2f] flex-shrink-0">4.</span>
                                      <span>When customer taps the link → they land directly on <strong>{product.name}</strong> and can select variant & checkout on your store</span>
                                    </li>
                                  </ol>
                                  <div className="mt-3 pt-3 border-t border-[#e0e3e6]">
                                    <p className="text-[10px] text-[#8e9eab]">⚠️ Make sure you paste this link on the correct product in WhatsApp/Instagram</p>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                          <input
                            type="checkbox"
                            checked={selProds.has(product.id) || selCats.has(category.id)}
                            disabled={selCats.has(category.id)}
                            onChange={() => toggleSel(setSelProds, product.id)}
                            className="w-4 h-4 accent-[#ba1a1a] cursor-pointer"
                            title="Select product"
                          />
                          <button
                            onClick={() => deleteProduct(category.id, product.id)}
                            className="text-[#ba1a1a] hover:bg-[#ffdad6]/50 p-1 rounded-lg transition-colors"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>

                        {isProductExpanded && (
                          <div className="flex flex-col sm:flex-row items-start gap-4 mt-3">
                            {/* Product Images */}
                            <div className="flex-shrink-0">
                              <div className="grid grid-cols-3 gap-1 w-24">
                                {product.images && product.images.map((img) => (
                                  <div key={img.id} className="relative aspect-square rounded bg-[#f2f4f7] border border-[#bbcbb9] overflow-hidden group">
                                    <img src={img.url} alt={effectiveStoreType === "service" ? "Service" : "Product"} className="w-full h-full object-cover" />
                                    <button
                                      onClick={() => removeImage(category.id, product.id, img.id)}
                                      className="absolute top-0 right-0 bg-black/50 text-white p-0.5 rounded-bl hover:bg-black/70 transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-xs">close</span>
                                    </button>
                                  </div>
                                ))}
                                {product.images && product.images.length < 20 && (
                                  <div className="relative aspect-square">
                                    <div
                                      className="w-full h-full rounded bg-[#f2f4f7] border-2 border-dashed border-[#bbcbb9] flex items-center justify-center text-[#556067] hover:text-[#006d2f] hover:border-[#006d2f] cursor-pointer transition-colors"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const menu = document.getElementById(`upload-menu-${product.id}`);
                                        if (menu) menu.classList.toggle('hidden');
                                      }}
                                    >
                                      {isUploading ? (
                                        <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                                      ) : (
                                        <span className="material-symbols-outlined text-base">add_a_photo</span>
                                      )}
                                    </div>
                                    <div
                                      id={`upload-menu-${product.id}`}
                                      className="hidden absolute bottom-full left-0 mb-1 z-50 bg-white rounded-lg shadow-lg border border-[#e0e3e6] overflow-hidden w-32"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#191c1e] hover:bg-[#f2f4f7] transition-colors"
                                        onClick={() => {
                                          document.getElementById(`image-upload-${product.id}`)?.click();
                                          document.getElementById(`upload-menu-${product.id}`)?.classList.add('hidden');
                                        }}
                                      >
                                        <span className="material-symbols-outlined text-sm">folder_open</span>
                                        Browse Files
                                      </button>
                                      <button
                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#191c1e] hover:bg-[#f2f4f7] transition-colors border-t border-[#e0e3e6]"
                                        onClick={() => {
                                          document.getElementById(`camera-upload-${product.id}`)?.click();
                                          document.getElementById(`upload-menu-${product.id}`)?.classList.add('hidden');
                                        }}
                                      >
                                        <span className="material-symbols-outlined text-sm">photo_camera</span>
                                        Take Photo
                                      </button>
                                    </div>
                                  </div>
                                )}
                                <input
                                  id={`image-upload-${product.id}`}
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  onChange={(e) => handleImageUpload(category.id, product.id, e)}
                                  className="hidden"
                                />
                                <input
                                  id={`camera-upload-${product.id}`}
                                  type="file"
                                  accept="image/*"
                                  capture="environment"
                                  onChange={(e) => handleImageUpload(category.id, product.id, e)}
                                  className="hidden"
                                />

                              </div>
                              <div className="mt-1">
                                <p className="text-[10px] text-gray-400">
                                  {product.images?.length || 0}/20 • Recommended: 800×800px • Max 2MB • JPG/PNG
                                </p>
                              </div>
                              {productError && (
                                <div className="mt-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded border border-red-200 flex items-start gap-1">
                                  <span className="material-symbols-outlined text-sm">error</span>
                                  <span>{productError}</span>
                                </div>
                              )}
                            </div>

                            {/* Product Details */}
                            <div className="flex-1 w-full min-w-0 space-y-2">
                              <div>
                                <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs">{effectiveStoreType === "service" ? "Service Description" : "Product Description"}</label>
                                {(() => {
                                  const taId = `desc-ta-${product.id}`;
                                  const updateDescription = (text) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, products: cat.products.map(p => p.id === product.id ? { ...p, description: text } : p) } : cat));
                                  const applyTag = (openTag, closeTag) => {
                                    const el = document.getElementById(taId);
                                    if (!el) return;
                                    const { newValue, newCursor } = wrapSelection(el, openTag, closeTag);
                                    updateDescription(newValue);
                                    // setCategories re-renders the textarea with the new value; restore
                                    // focus/cursor on the next tick once that re-render has happened.
                                    requestAnimationFrame(() => {
                                      el.focus();
                                      el.setSelectionRange(newCursor, newCursor);
                                    });
                                  };
                                  return (
                                    <>
                                      <div className="flex items-center gap-1 mb-1">
                                        <button type="button" title="Bold" onClick={() => applyTag('<b>', '</b>')}
                                          className="w-7 h-7 flex items-center justify-center rounded border border-[#bbcbb9] bg-white text-sm font-bold text-[#3c4a3d] hover:bg-[#f2f4f7]">B</button>
                                        <button type="button" title="Italic" onClick={() => applyTag('<i>', '</i>')}
                                          className="w-7 h-7 flex items-center justify-center rounded border border-[#bbcbb9] bg-white text-sm italic text-[#3c4a3d] hover:bg-[#f2f4f7]">I</button>
                                        <button type="button" title="Underline" onClick={() => applyTag('<u>', '</u>')}
                                          className="w-7 h-7 flex items-center justify-center rounded border border-[#bbcbb9] bg-white text-sm underline text-[#3c4a3d] hover:bg-[#f2f4f7]">U</button>
                                        <button type="button" title="Header" onClick={() => applyTag('<h3>', '</h3>')}
                                          className="w-7 h-7 flex items-center justify-center rounded border border-[#bbcbb9] bg-white text-xs font-bold text-[#3c4a3d] hover:bg-[#f2f4f7]">H</button>
                                        <span className="text-[10px] text-[#7a8a7a] ml-1">Select text, then click a style</span>
                                      </div>
                                      <textarea
                                        id={taId}
                                        value={product.description}
                                        onChange={(e) => updateDescription(e.target.value)}
                                        className="w-full px-3 py-2 bg-[#f2f4f7] rounded-lg border border-[#bbcbb9] font-body-md text-body-md outline-none focus:ring-2 focus:ring-[#25D366] focus:border-[#006d2f] min-h-[60px]"
                                        placeholder={effectiveStoreType === "service" ? "Enter service description..." : "Enter product description..."}
                                      />
                                    </>
                                  );
                                })()}
                                 <ProductDescriptionAI
                                   product={product}
                                   categoryName={category.name}
                                   brandData={brandData}
                                   storeType={effectiveStoreType}
                                   onPick={(text) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, products: cat.products.map(p => p.id === product.id ? { ...p, description: text } : p) } : cat))}
                                 />
                                 <ProductQualityHint product={product} storeType={effectiveStoreType} />
                              </div>
                              <div className="flex flex-wrap items-center gap-4">
                                <Toggle label="Apply same price to all sizes" checked={product.bulkPricing || false} onChange={() => toggleBulkPricing(category.id, product.id)} />
                                <div className="flex items-center gap-2">
                                  <label className="font-label-md text-label-md text-[#3c4a3d] text-xs whitespace-nowrap">Discount %</label>
                                  <Input type="number" value={product.discount || 0} onChange={(e) => updateDiscount(category.id, product.id, e.target.value)} className="w-16 bg-[#f2f4f7] text-center" min="0" max="100" />
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                  <div className="flex items-center gap-2">
                                    <label className="font-label-md text-label-md text-[#3c4a3d] text-xs whitespace-nowrap">GST Rate</label>
                                    <select
                                      value={product.gstRate ?? ''}
                                      onChange={(e) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, products: cat.products.map(p => p.id === product.id ? { ...p, gstRate: e.target.value === '' ? null : Number(e.target.value) } : p) } : cat))}
                                      className="bg-[#f2f4f7] border border-[#bbcbb9] rounded px-2 py-1 text-xs text-[#3c4a3d]"
                                    >
                                      <option value="">None</option>
                                      <option value="0">0%</option>
                                      <option value="5">5%</option>
                                      <option value="12">12%</option>
                                      <option value="18">18%</option>
                                      <option value="28">28%</option>
                                    </select>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label className="font-label-md text-label-md text-[#3c4a3d] text-xs whitespace-nowrap">HSN Code</label>
                                    <Input
                                      type="text"
                                      value={product.hsnCode || ''}
                                      onChange={(e) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, products: cat.products.map(p => p.id === product.id ? { ...p, hsnCode: e.target.value.replace(/\D/g, '').slice(0, 8) } : p) } : cat))}
                                      className="w-24 bg-[#f2f4f7] text-center"
                                      placeholder="e.g. 1905"
                                      maxLength={8}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Variations */}
                        {isProductExpanded && (
                        <div className="mt-3 pt-3 border-t border-[#bbcbb9]/10">
                          <div className="flex items-center justify-between">
                            <p className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Variations (Max 10)</p>
                            <button
                              onClick={() => addVariation(category.id, product.id)}
                              className="text-[#006d2f] flex items-center gap-1 hover:bg-[#25D366]/10 px-2 py-1 rounded text-sm font-semibold"
                            >
                              <span className="material-symbols-outlined text-base">add_circle</span> {effectiveStoreType === "service" ? "Add Option" : "Add Variation/Color/Design"}
                            </button>
                          </div>

                          {product.variations.map((variation) => {
                            const variantErrorKey = getErrorKey(category.id, product.id, 'variant', variation.id);
                            const variantError = errorStates[variantErrorKey];
                            const isVariantUploading = uploadingStates[variantErrorKey];
                            const isVariationExpanded = expandedVariations.has(variation.id);

                            return (
                              <div key={variation.id} className="bg-[#f2f4f7] p-3 rounded-lg mt-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    onClick={() => toggleExpanded(setExpandedVariations, variation.id)}
                                    className="text-[#556067] hover:text-[#006d2f] p-0.5 rounded transition-colors"
                                    title={isVariationExpanded ? 'Collapse' : 'Expand'}
                                  >
                                    <span className="material-symbols-outlined text-base">
                                      {isVariationExpanded ? 'expand_less' : 'expand_more'}
                                    </span>
                                  </button>
                                  <Input
                                    placeholder="Variation Name (e.g. Organic)"
                                    value={variation.name}
                                    onChange={(e) => setCategories(categories.map(cat => {
                                      if (cat.id === category.id) {
                                        return {
                                          ...cat,
                                          products: cat.products.map(p => {
                                            if (p.id === product.id) {
                                              return {
                                                ...p,
                                                variations: p.variations.map(v => {
                                                  if (v.id === variation.id) {
                                                    return { ...v, name: e.target.value };
                                                  }
                                                  return v;
                                                })
                                              };
                                            }
                                            return p;
                                          })
                                        };
                                      }
                                      return cat;
                                    }))}
                                    className="flex-1 min-w-[120px]"
                                  />
                                  {!isVariationExpanded && variation.sizes?.length > 0 && (
                                    <span className="text-xs text-[#8e9eab] whitespace-nowrap">
                                      {variation.sizes.length} size{variation.sizes.length === 1 ? '' : 's'}
                                    </span>
                                  )}
                                  <button
                                    onClick={() => deleteVariation(category.id, product.id, variation.id)}
                                    className="text-[#ba1a1a] hover:bg-[#ffdad6]/50 p-1 rounded-full"
                                  >
                                    <span className="material-symbols-outlined text-base">delete</span>
                                  </button>
                                </div>

                                {isVariationExpanded && (
                                <>
                                {/* Variation Image — pick from product images */}
                                <div className="mt-2">
                                  <p className="text-xs text-[#556067] mb-1.5 font-medium">{effectiveStoreType === "service" ? "Link variant to a service image" : "Link variant to a product image"}</p>
                                  {product.images && product.images.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                      {/* No image option */}
                                      <button
                                        onClick={() => {
                                          const updated = categories.map(cat => cat.id === category.id ? {
                                            ...cat, products: cat.products.map(p => p.id === product.id ? {
                                              ...p, variations: p.variations.map(v => v.id === variation.id ? { ...v, imageIndex: null, image: null } : v)
                                            } : p)
                                          } : cat);
                                          setCategories(updated);
                                        }}
                                        className={`w-10 h-10 rounded border-2 flex items-center justify-center text-xs transition-colors
                                          ${variation.imageIndex === null || variation.imageIndex === undefined
                                            ? 'border-[#006d2f] bg-[#e8f5e2] text-[#006d2f]'
                                            : 'border-dashed border-[#bbcbb9] text-[#8e9eab] hover:border-[#006d2f]'}`}>
                                        <span className="material-symbols-outlined text-sm">hide_image</span>
                                      </button>
                                      {/* Product images */}
                                      {product.images.map((img, imgIdx) => {
                                        const imgUrl = typeof img === 'string' ? img : img?.url || img?.preview;
                                        if (!imgUrl) return null;
                                        const isSelected = variation.imageIndex === imgIdx;
                                        return (
                                          <button key={imgIdx}
                                            onClick={() => {
                                              const updated = categories.map(cat => cat.id === category.id ? {
                                                ...cat, products: cat.products.map(p => p.id === product.id ? {
                                                  ...p, variations: p.variations.map(v => v.id === variation.id ? { ...v, imageIndex: imgIdx } : v)
                                                } : p)
                                              } : cat);
                                              setCategories(updated);
                                            }}
                                            className={`w-10 h-10 rounded overflow-hidden border-2 transition-colors flex-shrink-0
                                              ${isSelected ? 'border-[#006d2f] ring-1 ring-[#006d2f]' : 'border-[#bbcbb9] hover:border-[#006d2f]'}`}>
                                            <img src={imgUrl} alt={`img ${imgIdx+1}`} className="w-full h-full object-cover" />
                                          </button>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-[10px] text-[#8e9eab]">{effectiveStoreType === "service" ? "Add service images above first, then link them to variants here." : "Add product images above first, then link them to variants here."}</p>
                                  )}
                                  <div>
                                    <p className="text-[10px] text-[#8e9eab] mt-1">{effectiveStoreType === "service" ? "Selected image will show when customer picks this service" : "Selected image will show when customer picks this variant"}</p>
                                    {variantError && (
                                      <div className="mt-1 text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200 flex items-start gap-0.5">
                                        <span className="material-symbols-outlined text-sm">error</span>
                                        <span>{variantError}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Sizes */}
                                <div className="mt-2 pl-4">
                                  <div className="grid grid-cols-12 gap-2 items-center text-xs text-[#556067] uppercase font-semibold mb-1">
                                    <div className="col-span-3">{effectiveStoreType === "service" ? "Staff" : "Size"}</div>
                                    <div className="col-span-3">{effectiveStoreType === "service" ? "Duration" : "Unit"}</div>
                                    <div className="col-span-5">Price</div>
                                    <div className="col-span-1"></div>
                                  </div>

                                  {variation.sizes.map((size) => {
                                    const isBulkPricing = product.bulkPricing || false;
                                    const firstPrice = variation.sizes[0]?.price || '';
                                    const displayPrice = isBulkPricing ? firstPrice : size.price;

                                    return (
                                      <div key={size.id} className="grid grid-cols-12 gap-2 items-center mb-1">
                                        {effectiveStoreType === "service" ? (
                                          <select
                                            className="col-span-3 border border-[#bbcbb9] rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-[#006d2f] text-[#191c1e]"
                                            value={size.size}
                                            onChange={(e) => setCategories(categories.map(cat => {
                                              if (cat.id === category.id) {
                                                return {
                                                  ...cat,
                                                  products: cat.products.map(p => {
                                                    if (p.id === product.id) {
                                                      return {
                                                        ...p,
                                                        variations: p.variations.map(v => {
                                                          if (v.id === variation.id) {
                                                            return {
                                                              ...v,
                                                              sizes: v.sizes.map(s => {
                                                                if (s.id === size.id) {
                                                                  return { ...s, size: e.target.value };
                                                                }
                                                                return s;
                                                              })
                                                            };
                                                          }
                                                          return v;
                                                        })
                                                      };
                                                    }
                                                    return p;
                                                  })
                                                };
                                              }
                                              return cat;
                                            }))}
                                          >
                                            <option value="All Staff">All Staff</option>
                                            {staffMembers.map(staff => (
                                              <option key={staff.id} value={staff.name}>
                                                {staff.name}{staff.premiumPercent > 0 ? ` (+${staff.premiumPercent}%)` : ''}
                                              </option>
                                            ))}
                                          </select>
                                        ) : (
                                          <Input
                                            className="col-span-3"
                                            value={size.size}
                                            placeholder="e.g. 5"
                                            onChange={(e) => setCategories(categories.map(cat => {
                                              if (cat.id === category.id) {
                                                return {
                                                  ...cat,
                                                  products: cat.products.map(p => {
                                                    if (p.id === product.id) {
                                                      return {
                                                        ...p,
                                                        variations: p.variations.map(v => {
                                                          if (v.id === variation.id) {
                                                            return {
                                                              ...v,
                                                              sizes: v.sizes.map(s => {
                                                                if (s.id === size.id) {
                                                                  return { ...s, size: e.target.value };
                                                                }
                                                                return s;
                                                              })
                                                            };
                                                          }
                                                          return v;
                                                        })
                                                      };
                                                    }
                                                    return p;
                                                  })
                                                };
                                              }
                                              return cat;
                                            }))}
                                          />
                                        )}
                                        <Input
                                          className="col-span-3"
                                          value={size.unit}
                                          placeholder={effectiveStoreType === "service" ? "mins" : "kg"}
                                          onChange={(e) => setCategories(categories.map(cat => {
                                            if (cat.id === category.id) {
                                              return {
                                                ...cat,
                                                products: cat.products.map(p => {
                                                  if (p.id === product.id) {
                                                    return {
                                                      ...p,
                                                      variations: p.variations.map(v => {
                                                        if (v.id === variation.id) {
                                                          return {
                                                            ...v,
                                                            sizes: v.sizes.map(s => {
                                                              if (s.id === size.id) {
                                                                return { ...s, unit: e.target.value };
                                                              }
                                                              return s;
                                                            })
                                                          };
                                                        }
                                                        return v;
                                                      })
                                                    };
                                                  }
                                                  return p;
                                                })
                                              };
                                            }
                                            return cat;
                                          }))}
                                        />
                                        <div className="col-span-5 flex items-center gap-1 bg-white px-2 py-1 rounded border border-[#bbcbb9]">
                                          <span className="text-xs text-[#556067]">₹</span>
                                          <Input
                                            value={displayPrice}
                                            placeholder={isBulkPricing ? 'Auto-filled' : '0'}
                                            disabled={isBulkPricing}
                                            className={`border-none bg-transparent p-0 w-full ${isBulkPricing ? 'opacity-60 cursor-not-allowed' : ''}`}
                                            onChange={(e) => {
                                              if (!isBulkPricing) {
                                                updatePrice(category.id, product.id, variation.id, size.id, e.target.value);
                                              }
                                            }}
                                          />
                                        </div>
                                        <button
                                          onClick={() => deleteSize(category.id, product.id, variation.id, size.id)}
                                          className="col-span-1 text-[#ba1a1a] hover:bg-[#ffdad6]/50 p-1 rounded-full"
                                          disabled={isBulkPricing && variation.sizes.length === 1}
                                        >
                                          <span className="material-symbols-outlined text-base">delete</span>
                                        </button>
                                      </div>
                                    );
                                  })}

                                  <button
                                    onClick={() => addSize(category.id, product.id, variation.id)}
                                    className="flex items-center gap-1 text-[#006d2f] hover:bg-[#25D366]/10 px-3 py-1 rounded-lg mt-1 text-sm font-semibold"
                                  >
                                    <span className="material-symbols-outlined text-base">add</span> {effectiveStoreType === "service" ? "Add Duration" : "Add Size"}
                                  </button>
                                </div>
                                </>
                                )}
                              </div>
                            );
                          })}
                          {can(effectiveStoreType, 'rent') && (
                            <RentalProductSection
                              product={product}
                              onChange={(rental) => setCategories(categories.map(cat => cat.id === category.id ? { ...cat, products: cat.products.map(p => p.id === product.id ? { ...p, rental } : p) } : cat))}
                            />
                          )}
                        </div>
                        )}
                      </Card>
                    );
                  })}
                  <button
                    onClick={() => addProduct(category.id)}
                    className="w-full py-2 border-2 border-dashed border-[#bbcbb9] rounded-lg text-[#556067] hover:text-[#006d2f] hover:border-[#006d2f] transition-colors flex items-center justify-center gap-1"
                  >
                    <span className="material-symbols-outlined text-base">add_circle</span> {effectiveStoreType === "service" ? "Add Service" : "Add Product"}
                  </button>
                </div>
              </>
            )}
          </Card>
          );
        })}
      </Card>

      {/* Hero Banner Section */}
      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-[#006d2f]">image</span>
          <h2 className="font-label-md text-label-md text-[#556067] uppercase tracking-wider text-xs">Hero Banner</h2>
        </div>

        {/* ── Multi-banner upload strip ─────────────────────────── */}
        <div className="space-y-3 mb-4">
          <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs">
            Banner Images
            <span className="ml-2 text-[10px] font-normal text-[#556067] normal-case tracking-normal">
              {bannerImages.length > 1 ? `${bannerImages.length} banners · auto-slides` : 'Add more for auto-slideshow'}
            </span>
          </label>

          {/* Existing banner thumbnails */}
          {bannerImages.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {bannerImages.map((bImg, idx) => (
                <div
                  key={bImg.url + idx}
                  className={`relative w-20 h-14 rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${activeBannerIdx === idx ? 'border-[#006d2f]' : 'border-transparent'}`}
                  onClick={() => setActiveBannerIdx(idx)}
                >
                  <img src={bImg.url} alt={`Banner ${idx + 1}`} className="w-full h-full object-cover" />
                  {/* Remove button */}
                  <button
                    className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full w-4 h-4 flex items-center justify-center hover:bg-red-600 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBannerImages(prev => {
                        const next = prev.filter((_, i) => i !== idx);
                        setActiveBannerIdx(Math.min(activeBannerIdx, next.length - 1));
                        return next;
                      });
                    }}
                    title="Remove"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '10px' }}>close</span>
                  </button>
                  {/* Slide number badge */}
                  <span className="absolute bottom-0.5 left-0.5 bg-black/50 text-white text-[9px] rounded px-1">{idx + 1}</span>
                </div>
              ))}

              {/* Add another banner button */}
              <div
                className="w-20 h-14 rounded-lg border-2 border-dashed border-[#bbcbb9] flex flex-col items-center justify-center cursor-pointer hover:border-[#006d2f] text-[#556067] hover:text-[#006d2f] transition-colors"
                onClick={() => document.getElementById('banner-upload-multi').click()}
              >
                <span className="material-symbols-outlined text-lg">add_photo_alternate</span>
                <span className="text-[9px] mt-0.5">Add</span>
              </div>
            </div>
          )}

          {/* Empty state — first upload */}
          {bannerImages.length === 0 && (
            <div
              className="relative h-32 w-full rounded-lg bg-[#f2f4f7] border-2 border-dashed border-[#bbcbb9] overflow-hidden group cursor-pointer hover:border-[#006d2f] transition-colors"
              onClick={() => document.getElementById('banner-upload-multi').click()}
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center text-[#556067] group-hover:text-[#006d2f] transition-colors">
                <span className="material-symbols-outlined text-3xl mb-1">upload_file</span>
                <span className="font-caption text-caption text-xs">Upload banner image</span>
                <div className="flex gap-3 mt-1 text-[10px] text-gray-400">
                  <span>📐 1200×509</span><span>📄 PNG/JPG</span><span>📦 Max 500KB</span>
                </div>
              </div>
            </div>
          )}

          <input
            id="banner-upload-multi"
            type="file"
            accept="image/*"
            multiple
            onChange={async (e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = '';
              if (!files.length) return;
              if (!currentStoreId || !tenantId) {
                setElementError('banner', 'Store ID or Tenant ID missing. Please save the store first');
                return;
              }
              // Validate: only file size matters — any dimension/ratio is accepted
              const oversized = files.filter(f => f.size > 500 * 1024);
              if (oversized.length > 0) {
                setElementError('banner', `Image${oversized.length > 1 ? 's' : ''} must be under 500KB. "${oversized[0].name}" is ${Math.round(oversized[0].size / 1024)}KB — please compress and retry.`);
                return;
              }
              clearElementError('banner');
              setElementUploading('banner', true);
              try {
                const uploaded = [];
                for (const file of files) {
                  const response = await imageService.uploadImage(currentStoreId, tenantId, 'HERO', file);
                  if (response.success) {
                    uploaded.push({ id: response.data.id, url: response.data.url });
                  } else {
                    setElementError('banner', response.error || 'One or more banners failed to upload');
                  }
                }
                if (uploaded.length > 0) {
                  setBannerImages(prev => {
                    const next = [...prev, ...uploaded];
                    setActiveBannerIdx(next.length - uploaded.length); // select first newly added
                    return next;
                  });
                }
              } catch (error) {
                setElementError('banner', error.response?.data?.error || error.message || 'Failed to upload banner image');
              } finally {
                setElementUploading('banner', false);
              }
            }}
            className="hidden"
          />
          {uploadingStates['banner'] && (
            <p className="text-xs text-[#556067]">Uploading banner image…</p>
          )}
          {errorStates['banner'] && (
            <p className="text-xs text-red-600">{errorStates['banner']}</p>
          )}
          <ImageGuidelineBadge size="1200×509" format="PNG/JPG" maxSize="500KB max" ratio="Any ratio" />
        </div>

        {/* Banner image preview */}
        {bannerImages.length > 0 && bannerImages[activeBannerIdx] && (
          <div className="mb-4 rounded-xl overflow-hidden border border-[#e0e3e6]" style={{ height: `${Math.min(bannerHeight, 220)}px` }}>
            <img
              src={bannerImages[activeBannerIdx].url}
              alt="Banner preview"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Banner height slider */}
        <div className="flex items-center gap-4 mb-4">
          <span className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs whitespace-nowrap">Height</span>
          <input type="range" min="200" max="800" value={bannerHeight} onChange={(e) => setBannerHeight(parseInt(e.target.value))} className="flex-1 h-1.5 bg-[#e0e3e6] rounded-lg appearance-none cursor-pointer accent-[#006d2f]" />
          <span className="text-sm font-semibold text-[#006d2f] min-w-[50px] text-right">{bannerHeight}px</span>
        </div>

        {/* ── HIDDEN: Text & CTA fields ─────────────────────────
            Kept for future re-use. Do not delete.
            Hidden per product decision (2026-10-19).
        ──────────────────────────────────────────────────────── */}
        {false && (
          <div className="space-y-3">
            {/* Tagline */}
            <div>
              <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1">Tagline</label>
              <textarea value={bannerTagline} onChange={(e) => setBannerTagline(e.target.value)} placeholder="e.g. Fresh, Organic & Delivered" rows={2} className="w-full px-3 py-2 bg-white border border-[#bbcbb9] rounded-lg text-sm focus:outline-none focus:border-[#006d2f] resize-none" />
              <AIWriteButton
                type="banner_tagline"
                label="Suggest banner text"
                getInput={() => ({
                  businessType: categoriesLabel(categories) || 'local',
                  businessName: (brandData && brandData.brandName) || '',
                  extraContext: categoriesLabel(categories, 4) ? `The store sells: ${categoriesLabel(categories, 4)}` : '',
                })}
                onPick={(text) => setBannerTagline(text)}
              />
            </div>
            {/* Subtitle */}
            <div>
              <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1">Subtitle</label>
              <textarea value={bannerSubtitle} onChange={(e) => setBannerSubtitle(e.target.value)} placeholder="e.g. 100% Natural Stone-Ground Flour" rows={2} className="w-full px-3 py-2 bg-white border border-[#bbcbb9] rounded-lg text-sm focus:outline-none focus:border-[#006d2f] resize-none" />
            </div>
            {/* Show Tagline & Subtitle */}
            <div className="flex items-center justify-between py-2 border-b border-[#e0e3e6]">
              <span className="font-body-md text-[#191c1e] font-medium">Show Tagline & Subtitle</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={showText} onChange={() => setShowText(!showText)} className="sr-only peer" />
                <div className={`w-11 h-6 rounded-full transition-all duration-200 ease-in-out ${showText ? 'bg-[#006d2f]' : 'bg-[#e0e3e6]'} peer-focus:ring-2 peer-focus:ring-[#25D366]/50 relative`}>
                  <div className={`absolute top-[2px] left-[2px] bg-white w-5 h-5 rounded-full transition-all duration-200 ease-in-out border border-gray-300 ${showText ? 'translate-x-5' : 'translate-x-0'} shadow-sm`} />
                </div>
              </label>
            </div>
            {/* Text Shadow */}
            <div className="flex items-center justify-between py-2 border-b border-[#e0e3e6]">
              <span className="font-body-md text-[#191c1e] font-medium">Text Shadow</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={textShadow} onChange={() => setTextShadow(!textShadow)} className="sr-only peer" />
                <div className={`w-11 h-6 rounded-full transition-all duration-200 ease-in-out ${textShadow ? 'bg-[#006d2f]' : 'bg-[#e0e3e6]'} peer-focus:ring-2 peer-focus:ring-[#25D366]/50 relative`}>
                  <div className={`absolute top-[2px] left-[2px] bg-white w-5 h-5 rounded-full transition-all duration-200 ease-in-out border border-gray-300 ${textShadow ? 'translate-x-5' : 'translate-x-0'} shadow-sm`} />
                </div>
              </label>
            </div>
            {/* Text Color */}
            <div className="flex items-center justify-between py-2 border-b border-[#e0e3e6]">
              <span className="font-body-md text-[#191c1e] font-medium">Text Color</span>
              <div className="flex items-center gap-2">
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-8 h-8 rounded-lg cursor-pointer" style={{ WebkitAppearance: 'none', border: 'none', outline: 'none', backgroundColor: textColor }} />
                <code className="text-xs bg-[#f2f4f7] px-2 py-1 rounded-lg text-[#3c4a3d]">{textColor}</code>
              </div>
            </div>
            {/* Text Alignment */}
            <div>
              <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1">Text Alignment</label>
              <div className="flex gap-2">
                {['left', 'center', 'right'].map((align) => (
                  <button key={align} onClick={() => setTextAlignment(align)} className={`flex-1 px-4 py-2 rounded-lg border-2 transition-all flex items-center justify-center gap-1 ${textAlignment === align ? 'border-[#006d2f] bg-[#25D366]/10 text-[#006d2f]' : 'border-[#bbcbb9] hover:border-[#006d2f]'}`}>
                    <span className="material-symbols-outlined text-base">{`format_align_${align}`}</span> {align.charAt(0).toUpperCase() + align.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            {/* CTA Text */}
            <div>
              <label className="font-label-md text-label-md text-[#3c4a3d] block uppercase tracking-wider text-xs mb-1">CTA Text</label>
              <Input value={bannerCta} onChange={(e) => setBannerCta(e.target.value)} placeholder="e.g. Shop Now" className="bg-white border border-[#bbcbb9] rounded-lg" />
            </div>
            {/* Show CTA Button */}
            <div className="flex items-center justify-between py-2 border-b border-[#e0e3e6]">
              <span className="font-body-md text-[#191c1e] font-medium">Show CTA Button</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={showCta} onChange={() => setShowCta(!showCta)} className="sr-only peer" />
                <div className={`w-11 h-6 rounded-full transition-all duration-200 ease-in-out ${showCta ? 'bg-[#006d2f]' : 'bg-[#e0e3e6]'} peer-focus:ring-2 peer-focus:ring-[#25D366]/50 relative`}>
                  <div className={`absolute top-[2px] left-[2px] bg-white w-5 h-5 rounded-full transition-all duration-200 ease-in-out border border-gray-300 ${showCta ? 'translate-x-5' : 'translate-x-0'} shadow-sm`} />
                </div>
              </label>
            </div>
            {/* Background Color */}
            <div className="flex items-center justify-between py-2 border-b border-[#e0e3e6]">
              <span className="font-body-md text-[#191c1e] font-medium">Background Color</span>
              <div className="flex items-center gap-2">
                <input type="color" value={bannerBgColor} onChange={(e) => setBannerBgColor(e.target.value)} className="w-8 h-8 rounded-lg cursor-pointer" style={{ WebkitAppearance: 'none', border: 'none', outline: 'none', backgroundColor: bannerBgColor }} />
                <code className="text-xs bg-[#f2f4f7] px-2 py-1 rounded-lg text-[#3c4a3d]">{bannerBgColor}</code>
              </div>
            </div>
          </div>
        )}
      </Card>
    </StoreBuilderLayout>
    </>
  );
};

export default Step2_ProductConfig;
