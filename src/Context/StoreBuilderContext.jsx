import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import axios from 'axios';

const StoreBuilderContext = createContext();

// ✅ Self-healing ID sanitizer. Some stores have products/categories/
// variations/sizes with corrupted IDs saved from before generateId() was
// fixed (e.g. 1785769510832.0525 — a fractional, out-of-range value that
// Postgres rejects for any integer column). Simply reloading the page can
// never fix an ID that's already persisted in the database — this runs on
// every load and quietly replaces any invalid ID with a clean one, so old
// corrupted data self-heals instead of needing to be manually found and
// deleted.
let _sanitizeIdCounter = 0;
const sanitizeId = (id) => {
    if (id !== undefined && id !== null) {
        const num = typeof id === 'number' ? id : parseFloat(id);
        if (!isNaN(num) && Number.isInteger(num)) return num;
    }
    _sanitizeIdCounter += 1;
    return Math.floor(Date.now()) + _sanitizeIdCounter;
};

const sanitizeCategories = (categories) => {
    return (categories || []).map((cat) => ({
        ...cat,
        id: sanitizeId(cat.id),
        products: (cat.products || []).map((prod) => ({
            ...prod,
            id: sanitizeId(prod.id),
            images: (prod.images || []).map((img) =>
                img && typeof img === 'object' ? { ...img, id: sanitizeId(img.id) } : img
            ),
            variations: (prod.variations || []).map((v) => ({
                ...v,
                id: sanitizeId(v.id),
                sizes: (v.sizes || []).map((s) => ({ ...s, id: sanitizeId(s.id) })),
            })),
        })),
    }));
};

export const useStoreBuilder = () => {
    const context = useContext(StoreBuilderContext);
    if (!context) {
        throw new Error('useStoreBuilder must be used within StoreBuilderProvider');
    }
    return context;
};

export const StoreBuilderProvider = ({ children }) => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002';

    // Step 1: Brand Data
    const [storeType, setStoreType] = useState(null);
    const [brandData, setBrandData] = useState({
        brandName: '',
        tagline: '',
        logoUrl: null,
        faviconUrl: null,
        bannerUrl: null,
        logoPublicId: null,
        bannerPublicId: null,
        brandColors: {
            primary: '#25D366',
            secondary: '#E0E3E6',
            background: '#FFFFFF',
            button: '#25D366',
            buttonLabel: '#005523',
            fontHeader: '#191C1E',
            fontBody: '#556067',
        },
        headingFont: 'Inter',
        bodyFont: 'Inter',
        baseFontSize: '16px',
        navTabs: [
            { id: 'home',    label: 'Home',    icon: 'home',          customIcon: null },
            { id: 'cart',    label: 'Cart',    icon: 'shopping_cart', customIcon: null },
            { id: 'orders',  label: 'Orders',  icon: 'receipt_long',  customIcon: null },
            { id: 'profile', label: 'Profile', icon: 'person',        customIcon: null },
        ],
    });

    // Step 2: Product Data
    const [productData, setProductData] = useState({
        categories: [],
        products: [],
        enableImageZoom: true,
        categoryImageShape: 'circle',
        categoryImageSize: 'S',
        showCategories: true,
        listingLayout: 'classic',
        autoSlideProductImages: false,
    });

    // Step 3: Cart Data
    const [cartData, setCartData] = useState({
        enableDineIn: false,
        dineInLabel: 'Dine In',
        freeDelivery: false,
        freeDeliveryThreshold: 0,
        deliveryCharge: 0,
        showProgressBar: true,
        showDeliveryMessage: true,
        enableGST: true,
        gstRate: 0,
        tabName: 'Cart',
        taxLabel: 'GST',
        showGSTBreakdownCart: true,
        showGSTBreakdownCheckout: true,
        gstNumber: '',
        deliveryZones: [],
        dineInLocations: [],
    });

    // Step 4: Payment Data
    const [paymentData, setPaymentData] = useState({
        codEnabled: false,
        upiEnabled: false,
        cardEnabled: false,
        netBankingEnabled: false,
        upiId: '',
        upiAppName: '',
        showQRCode: true,
        showUPIId: true,
        defaultPayment: 'cod',
    });

    // Step 5: Address Data
    const [addressData, setAddressData] = useState({
        maxAddresses: 3,
        allowDefaultAddress: true,
        showAddressLabels: true,
        allowAddressEditing: true,
        allowAddressDeletion: true,
        fields: {
            recipientName: true,
            recipientMobile: true,
            addressLine1: true,
            addressLine2: false,
            city: true,
            state: true,
            pincode: true,
            landmark: false,
        },
        // Off by default — tenant opts in. When on, date of birth / anniversary show as optional
        // fields on checkout (both Dine In and Delivery) and save to the customer's profile, so the
        // tenant can later run birthday/anniversary discounts or wishes, including over WhatsApp.
        personalDetails: {
            enabled: false,
            fields: {
                dateOfBirth: true,
                dateOfAnniversary: true,
            },
        },
    });

    // Step 6: Order Data
    const [orderData, setOrderData] = useState({
        enableCancellation: true,
        cancellationWindow: 2,
        cancelOnlyConfirmed: true,
        showCancelReason: true,
        sendCancelEmail: true,
        showStatusTimeline: true,
        showEstimatedDelivery: true,
    });

    // Step 7: Profile Data
    const [profileData, setProfileData] = useState({
        officeNumber: '',
        supportTime: '',
        supportEmail: '',
        aboutUs: '',
        socialLinks: {
            facebook: '',
            instagram: '',
            twitter: '',
            youtube: '',
        },
        feedbackLinks: {
            facebookReviews: '',
            instagramFeedback: '',
        },
        seoTitle: '',
        seoDescription: '',
        seoKeywords: '',
        shippingInfo: '',
        returnPolicy: '',
    });

    // Step 8: Return Data
    const [returnData, setReturnData] = useState({
        isEnabled: false,
        returnWindowDays: 7,
        restockingFeePercent: 0,
        returnShippingMethod: 'customer-pays',
        requirePhotos: false,
        requireReason: true,
        allowedReasons: [
            'wrong_size',
            'damaged',
            'not_as_described',
            'changed_mind',
            'wrong_product',
        ],
        rules: [],
    });

    // Customer reviews (shown on product pages; asked for after delivery)
    const DEFAULT_REVIEW_DATA = { enabled: true, askAfterHours: 24, requireComment: false, criteria: [] };
    const [reviewData, setReviewData] = useState(DEFAULT_REVIEW_DATA);
    const [rentalData, setRentalData] = useState({});

    // Uploaded images tracking
    const [uploadedImages, setUploadedImages] = useState({
        logo: null,
        banner: null,
        products: {},
        categories: {},
    });

    // Step 2 deletions waiting for the next successful Save. Each entry:
    // { key, kind: 'category'|'product', catId, index, data }. Until a save goes through
    // they can be undone; the live `productData.categories` never contains them.
    const [pendingDeletes, setPendingDeletes] = useState([]);
    // Product ids whose inventory delete failed after the store saved; retried on the next save.
    const inventoryRetryRef = useRef([]);

    // ✅ Store ID for saving
    const [currentStoreId, setCurrentStoreId] = useState(null);
    const [currentSubdomain, setCurrentSubdomain] = useState(null);
    const [storeStatus, setStoreStatus] = useState(null);
    
    // ✅ NEW: Tenant ID for image uploads
    const [tenantId, setTenantId] = useState(null);

    // ✅ Current step in store builder
    const [currentStep, setCurrentStep] = useState(1);

    // ✅ Ready state
    const [ready, setReady] = useState(true);
    // Bumped when a background refresh replaces cached data, so the open step
    // re-reads it. See loadStore().
    const [dataVersion, setDataVersion] = useState(0);
    const touchedRef = useRef(false);
    const loadTokenRef = useRef(0);
    useEffect(() => {
        const mark = () => { touchedRef.current = true; };
        const evts = ['input', 'change', 'keydown', 'pointerdown'];
        evts.forEach((e) => document.addEventListener(e, mark, true));
        return () => evts.forEach((e) => document.removeEventListener(e, mark, true));
    }, []);

    // ✅ These are the functions components will use
    const updateBrandData = (data) => {
        setBrandData(prev => ({ ...prev, ...data }));
    };

    const updateProductData = (data) => {
        setProductData(prev => ({ ...prev, ...data }));
    };

    const updateCartData = (data) => {
        setCartData(prev => ({ ...prev, ...data }));
    };

    const updatePaymentData = (data) => {
        setPaymentData(prev => ({ ...prev, ...data }));
    };

    const updateAddressData = (data) => {
        setAddressData(prev => ({ ...prev, ...data }));
    };

    const updateOrderData = (data) => {
        setOrderData(prev => ({ ...prev, ...data }));
    };

    const updateProfileData = (data) => {
        setProfileData(prev => ({ ...prev, ...data }));
    };

    const updateReturnData = (data) => {
        setReturnData(prev => ({ ...prev, ...data }));
    };

    const updateReviewData = (data) => {
        setReviewData(prev => ({ ...prev, ...data }));
    };

    const updateRentalData = (data) => {
        setRentalData(prev => ({ ...prev, ...data }));
    };

    const addProductImages = (productId, images) => {
        setUploadedImages(prev => ({
            ...prev,
            products: {
                ...prev.products,
                [productId]: [...(prev.products[productId] || []), ...images]
            }
        }));
    };

    const removeProductImage = (productId, imageToRemove) => {
        setUploadedImages(prev => ({
            ...prev,
            products: {
                ...prev.products,
                [productId]: (prev.products[productId] || []).filter(img => img.url !== imageToRemove.url)
            }
        }));
    };

    const getStoreImages = () => {
        return {
            logo: brandData.logoUrl,
            banner: brandData.bannerUrl,
            products: uploadedImages.products,
            categories: uploadedImages.categories,
        };
    };

    // ✅ START NEW STORE
    const startNewStore = () => {
        localStorage.removeItem('currentStoreId');
        setCurrentStoreId(null);
        // ✅ FIX: tenantId comes from the logged-in user's session, not from
        // any store — it should be available immediately, even before a
        // store exists. Resetting it to null here meant a brand-new store
        // could never pass the "tenant ready" check on Step 1's Continue
        // button, since nothing else ever re-populated it for a new store.
        const userTenantId = getTenantIdFromUser();
        setTenantId(userTenantId || null);
        setCurrentStep(1);
        setReady(true);
        
        setBrandData({
            brandName: '',
            tagline: '',
            logoUrl: null,
            faviconUrl: null,
            bannerUrl: null,
            logoPublicId: null,
            bannerPublicId: null,
            brandColors: {
                primary: '#25D366',
                secondary: '#E0E3E6',
                background: '#FFFFFF',
                button: '#25D366',
                buttonLabel: '#005523',
                fontHeader: '#191C1E',
                fontBody: '#556067',
            },
            headingFont: 'Inter',
            bodyFont: 'Inter',
            baseFontSize: '16px',
        });
        
        setProductData({
            categories: [],
            products: [],
        });
        setPendingDeletes([]);
        inventoryRetryRef.current = [];

        setUploadedImages({
            logo: null,
            banner: null,
            products: {},
            categories: {},
        });
        
        return { success: true };
    };

    // ✅ GET TENANT ID FROM USER DATA
    const getTenantIdFromUser = () => {
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            // ✅ FIX: user.id is the REAL tenant primary key (an integer,
            // matching what stores.tenant_id/store_images.tenant_id actually
            // expect). user.tenant_id is a separate, human-readable business
            // code (e.g. "TENANT_1785571312324") — a completely different
            // value that these integer columns correctly reject. This must
            // be checked first; the business-code fields below are only a
            // last-resort fallback for shapes that don't include a real id.
            const tenant = user.id || user.tenant_id || user.tenantId || user.current_tenant_id || user.default_tenant_id;
            if (tenant) {
                return tenant;
            }
            
            // Try to get from user's tenant list
            if (user.tenants && user.tenants.length > 0) {
                const firstTenant = user.tenants[0].id || user.tenants[0].tenant_id;
                return firstTenant;
            }
            
            console.warn('⚠️ No tenant ID found in user data');
            return null;
        } catch (error) {
            console.error('❌ Error getting tenant ID:', error);
            return null;
        }
    };

    // ✅ SAVE STORE
    // extraFields lets a caller merge in fields not tracked by builder state
    // (e.g. { status: 'published', published_at: ... }) into this SAME save,
    // instead of making a separate, partial follow-up request — which is
    // exactly what was silently wiping out the rest of the config before.
    const saveStore = async (storeIdOverride = null, extraFields = {}) => {
        try {
            const token = localStorage.getItem('token');
            
            if (!token) {
                console.error('❌ No token found');
                return { success: false, error: 'Not authenticated' };
            }

            if (!brandData.brandName || brandData.brandName.trim() === '') {
                return { success: false, error: 'Store name is required' };
            }

            // ✅ Use the explicitly passed ID if given (e.g. a caller that just
            // created the store moments ago in this same function and knows
            // the real ID, which the closure's currentStoreId won't reflect
            // yet), otherwise fall back to context state as before.
            const effectiveStoreId = storeIdOverride || currentStoreId;

            // ✅ Get tenant ID if not set
            let currentTenantId = tenantId;
            if (!currentTenantId) {
                currentTenantId = getTenantIdFromUser();
                if (currentTenantId) {
                    setTenantId(currentTenantId);
                }
            }

            const storeData = {
                storeName: brandData.brandName,
                tagline: brandData.tagline || '',
                logoUrl: brandData.logoUrl || null,
                faviconUrl: brandData.faviconUrl || null,
                bannerUrl: brandData.bannerUrl || null,
                brandColors: brandData.brandColors || {
                    primary: '#25D366',
                    secondary: '#E0E3E6',
                    background: '#FFFFFF',
                    button: '#25D366',
                    buttonLabel: '#005523',
                    fontHeader: '#191C1E',
                    fontBody: '#556067',
                },
                fonts: {
                    heading: brandData.bodyFont || brandData.headingFont || 'Inter',
                    body: brandData.bodyFont || 'Inter',
                },
                baseFontSize: brandData.baseFontSize || '16px',
                navTabs: brandData.navTabs || null,
                categories: productData.categories || [],
                productBanner: productData.banner || {},
                bookingSettings: productData.bookingSettings || {},
                enableImageZoom: productData.enableImageZoom,
                categoryImageShape: productData.categoryImageShape || 'circle',
                categoryImageSize: productData.categoryImageSize || 'S',
                showCategories: productData.showCategories !== false,
                listingLayout: productData.listingLayout || 'classic',
                autoSlideProductImages: productData.autoSlideProductImages || false,
                addToCartLabel: productData.addToCartLabel || 'Add to Cart',
                cartSettings: cartData,
                paymentSettings: paymentData,
                addressSettings: addressData,
                orderSettings: orderData,
                profileSettings: profileData,
                returnSettings: returnData,
                reviewSettings: reviewData,
                // Rental settings travel only with rental stores; the backend ignores them otherwise.
                rentalSettings: storeType === 'rental' ? rentalData : undefined,
                images: uploadedImages || {},
                lastBuilderStep: currentStep,
                storeType: storeType,
                ...extraFields,
            };


            let response;
            
            if (effectiveStoreId) {
                response = await axios.put(
                    `${API_URL}/api/stores/${effectiveStoreId}`,
                    storeData,
                    {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        }
                    }
                );
            } else {
                console.log('🆕 Creating new store');
                response = await axios.post(
                    `${API_URL}/api/stores`,
                    storeData,
                    {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        }
                    }
                );
                
                if (response.data?.data?.id) {
                    setCurrentStoreId(response.data.data.id);
                    /* debug log removed */
                    
                    // ✅ Try to get tenant_id from response
                    if (response.data.data.tenant_id) {
                        setTenantId(response.data.data.tenant_id);
                        /* debug log removed */
                    }
                    
                    // ✅ If still no tenant ID, try to get from user
                    if (!tenantId) {
                        const userTenantId = getTenantIdFromUser();
                        if (userTenantId) {
                            setTenantId(userTenantId);
                        }
                    }
                }
            }

            console.log('✅ Store saved successfully:', response.data);
            /* debug log removed */
            /* debug log removed */

            // ── Make Step 2 deletions permanent ──────────────────────────────────
            // Deleting in Step 2 only hides an item (with Undo). It becomes final here,
            // after the store config without it has been saved successfully.
            try {
                const savedId = effectiveStoreId || response.data?.data?.id;
                const committed = new Set(pendingDeletes.map(e => e.key));
                const idMap = new Map();
                inventoryRetryRef.current.forEach(id => idMap.set(String(id), id));
                pendingDeletes.forEach(e => {
                    if (e.kind === 'category') (e.data.products || []).forEach(p => idMap.set(String(p.id), p.id));
                    else idMap.set(String(e.data.id), e.data.id);
                });
                if (committed.size) setPendingDeletes(prev => prev.filter(e => !committed.has(e.key)));
                if (savedId && idMap.size) {
                    const all = [...idMap.values()];
                    const failed = [];
                    for (let i = 0; i < all.length; i += 4000) {
                        const chunk = all.slice(i, i + 4000);
                        try {
                            await axios.post(
                                `${API_URL}/api/store/${savedId}/inventory/delete-products`,
                                { productIds: chunk },
                                { headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } }
                            );
                        } catch (invErr) {
                            console.warn('⚠️ Inventory delete failed, will retry on next save:', invErr.message);
                            failed.push(...chunk);
                        }
                    }
                    inventoryRetryRef.current = failed;
                }
            } catch (commitErr) {
                console.warn('⚠️ Could not finalise deletions:', commitErr.message);
            }
            // ─────────────────────────────────────────────────────────────────────

            // ── Sync staff members to service.staff_members ──────────────────────
            // The Store Builder only saves staff to the config JSON blob.
            // service.staff_members is a separate table the slot engine and
            // appointments scheduler read from. Without this sync, any staff added
            // in Step 2 never make it to that table, so bookings can't resolve
            // staff_id and end up showing as "Unassigned" in the admin view.
            try {
                const savedStoreId = effectiveStoreId || response.data?.data?.id || response.data?.data?.store_id;
                const staffMembers = productData?.bookingSettings?.staffMembers || [];
                if (savedStoreId) {
                    await axios.put(
                        `${API_URL}/api/stores/${savedStoreId}/staff/sync`,
                        { staffMembers },
                        { headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } }
                    );
                    console.log('✅ Staff synced to service.staff_members:', staffMembers.length, 'member(s)');
                }
            } catch (staffSyncErr) {
                // Non-fatal: store save already succeeded; log and continue
                console.warn('⚠️ Staff sync failed (non-fatal):', staffSyncErr.message);
            }
            // ─────────────────────────────────────────────────────────────────────

            refreshStoreCache(effectiveStoreId || response.data?.data?.id);

            return { success: true, data: response.data };

        } catch (error) {
            console.error('❌ Save store error:', error);
            
            if (error.response?.status === 409) {
                return { 
                    success: false, 
                    error: 'This store name is already taken. Please choose a different name.' 
                };
            }
            
            return { 
                success: false, 
                error: error.response?.data?.error || error.message || 'Failed to save store' 
            };
        }
    };

    // ── Device cache for the builder ─────────────────────────────────────────
    // The last saved copy of each store is kept on this device so the builder
    // opens at once on a slow connection, then quietly checks the server.
    // Keyed by login token + store, so accounts never mix.
    const storeCacheKey = (storeId) => {
        const t = localStorage.getItem('token') || '';
        return t ? `sb_store_v1_${t.slice(-16)}_${storeId}` : null;
    };
    const readStoreCache = (storeId) => {
        try {
            const k = storeCacheKey(storeId);
            const raw = k && localStorage.getItem(k);
            const v = raw ? JSON.parse(raw) : null;
            return v && v.store && v.store.config ? v : null;
        } catch (e) { return null; }
    };
    const writeStoreCache = (storeId, store) => {
        try {
            const k = storeCacheKey(storeId);
            if (k) localStorage.setItem(k, JSON.stringify({ store, ts: Date.now() }));
        } catch (e) { /* full or blocked: just skip the cache */ }
    };
    const fetchStoreFromServer = async (storeId) => {
        const token = localStorage.getItem('token');
        const response = await axios.get(`${API_URL}/api/stores/${storeId}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        return response.data?.data || null;
    };
    // After a save, re-read what the server now holds and keep that copy, so
    // the cache is always exactly what was saved (never a guess).
    const refreshStoreCache = async (storeId) => {
        if (!storeId) return;
        try {
            const fresh = await fetchStoreFromServer(storeId);
            if (fresh) writeStoreCache(storeId, fresh);
        } catch (e) { /* cache refresh is best effort */ }
    };

    // Put a store (from cache or server) into builder state.
    // revalidate=true: a background refresh, so don't touch step / ready.
    const applyStore = (store, storeId, revalidate = false) => {
        const config = store.config || {};

            // ✅ Reset ALL state to defaults before loading new store
            // This prevents data from previous store leaking into new store
            setBrandData({});
            setProductData({ categories: [], banner: {} });
            setPendingDeletes([]);
            inventoryRetryRef.current = [];
            setCartData({ enableDineIn: false, dineInLabel: 'Dine In', freeDelivery: false, freeDeliveryThreshold: 0, deliveryCharge: 0, showProgressBar: true, showDeliveryMessage: true, enableGST: true, gstRate: 0, tabName: 'Cart', taxLabel: 'GST', showGSTBreakdownCart: true, showGSTBreakdownCheckout: true, gstNumber: '', deliveryZones: [], dineInLocations: [] });
            setPaymentData({ codEnabled: false, upiEnabled: false, cardEnabled: false, netBankingEnabled: false, upiId: '', upiAppName: '', showQRCode: true, showUPIId: true, defaultPayment: 'cod' });
            setAddressData({});
            setOrderData({});
            setProfileData({});
            setReturnData({});
            setReviewData(DEFAULT_REVIEW_DATA);
            setRentalData({});

            // ✅ Set store ID
            setCurrentStoreId(storeId);
            if (store.store_type) setStoreType(store.store_type);
            setCurrentSubdomain(store.subdomain || null);
            setStoreStatus(store.status || null);
            setCurrentSubdomain(store.subdomain || null);
            setStoreStatus(store.status || null);
            
            // ✅ FIXED: Check for both tenant_id and tenantId
            if (store.tenant_id || store.tenantId) {
                const foundTenantId = store.tenant_id || store.tenantId;
                setTenantId(foundTenantId);
                /* debug log removed */
            } else {
                // Try to get from user
                const userTenantId = getTenantIdFromUser();
                if (userTenantId) {
                    setTenantId(userTenantId);
                    /* debug log removed */
                }
            }
            
            // Populate Brand Data
            if (config.brand?.storeName) {
                // ✅ Migrate old-shape saved brandColors (font/tertiary/element)
                // to the new schema, same as Step1_BrandSetup.jsx's
                // normalizeBrandColors — so stores saved before this color
                // system change don't lose their saved header color or
                // silently reset to defaults.
                const savedColors = config.brand.brandColors || {};
                const defaultColors = {
                    primary: '#25D366',
                    secondary: '#E0E3E6',
                    background: '#FFFFFF',
                    button: '#25D366',
                    buttonLabel: '#005523',
                    fontHeader: '#191C1E',
                    fontBody: '#556067',
                };
                setBrandData({
                    brandName: config.brand.storeName || '',
                    tagline: config.brand.tagline || '',
                    logoUrl: config.brand.logoUrl || null,
                    faviconUrl: config.brand.faviconUrl || null,
                    bannerUrl: config.brand.bannerUrl || null,
                    logoPublicId: null,
                    bannerPublicId: null,
                    brandColors: {
                        ...defaultColors,
                        ...savedColors,
                        fontHeader: savedColors.fontHeader || savedColors.font || defaultColors.fontHeader,
                    },
                    headingFont: config.brand.fonts?.body || config.brand.fonts?.heading || 'Inter',
                    bodyFont: config.brand.fonts?.body || 'Inter',
                    baseFontSize: config.brand.baseFontSize || '16px',
                    navTabs: config.brand.navTabs || null,
                });
            }
            
            // Populate Product Data
            if (config.products) {
                setProductData({ 
                    categories: sanitizeCategories(config.products.categories || []),
                    banner: config.products.banner || {},
                    enableImageZoom: config.products.enableImageZoom !== false,
                    categoryImageShape: config.products.categoryImageShape || 'circle',
                    categoryImageSize: config.products.categoryImageSize || 'S',
                    showCategories: config.products.showCategories !== false,
                    listingLayout: config.products.listingLayout || 'classic',
                    autoSlideProductImages: config.products.autoSlideProductImages || false,
                    addToCartLabel: config.products.addToCartLabel || 'Add to Cart',
                });
            }
            
            // Populate Cart Data — reset first to avoid mixing with previous store
            if (config.cart) {
                setCartData(prev => ({ ...prev, ...config.cart, deliveryZones: config.cart.deliveryZones || [], dineInLocations: config.cart.dineInLocations || [] }));
            }
            
            // Populate Payment Data
            if (config.payment) {
                setPaymentData(prev => ({ ...prev, ...config.payment }));
            }
            
            // Populate Address Data
            if (config.address) {
                setAddressData(prev => ({ ...prev, ...config.address }));
            }
            
            // Populate Order Data
            if (config.order) {
                setOrderData(prev => ({ ...prev, ...config.order }));
            }
            
            // Populate Profile Data — reset first to avoid mixing with previous store
            if (config.profile) {
                setProfileData(config.profile);
            }
            
            // Populate Return Data
            if (config.return) {
                setReturnData(prev => ({ ...prev, ...config.return }));
            }

            // Populate Review Data
            if (config.reviews) {
                setReviewData({ ...DEFAULT_REVIEW_DATA, ...config.reviews });
            }

            if (config.rental) {
                setRentalData(config.rental);
            }

            // Populate booking settings (service stores)
            if (config.booking) {
                setProductData(prev => ({ ...prev, bookingSettings: config.booking }));
            }

            // Populate Images
            if (config.images) {
                setUploadedImages(prev => ({ ...prev, ...config.images }));
            }
            

        if (!revalidate) {
            const lastStep = store.last_builder_step || 1;
            setCurrentStep(lastStep);
            setReady(true);
        }
    };

    // ✅ LOAD STORE
    const loadStore = async (storeId) => {
        const myToken = ++loadTokenRef.current;
        touchedRef.current = false;
        try {
            const token = localStorage.getItem('token');

            if (!token) {
                console.error('❌ No token found');
                return { success: false, error: 'Not authenticated' };
            }

            // Fast path: show the last saved copy now, check the server behind it.
            const cached = readStoreCache(storeId);
            if (cached) {
                applyStore(cached.store, storeId);
                (async () => {
                    try {
                        const fresh = await fetchStoreFromServer(storeId);
                        if (!fresh) return;
                        writeStoreCache(storeId, fresh);
                        if (myToken !== loadTokenRef.current) return; // a different store was opened meanwhile
                        const changed = JSON.stringify(fresh.config || {}) !== JSON.stringify(cached.store.config || {})
                            || fresh.status !== cached.store.status
                            || fresh.subdomain !== cached.store.subdomain;
                        // Only swap in newer server data if the tenant hasn't started
                        // editing; never overwrite work in progress.
                        if (changed && !touchedRef.current) {
                            applyStore(fresh, storeId, true);
                            setDataVersion((v) => v + 1);
                        }
                    } catch (e) { /* offline or slow: keep showing the cached copy */ }
                })();
                return { success: true, data: cached.store, cached: true };
            }

            const store = await fetchStoreFromServer(storeId);
            if (store) {
                writeStoreCache(storeId, store);
                applyStore(store, storeId);
                return { success: true, data: store };
            }

            return { success: false, error: 'Store not found' };

        } catch (error) {
            console.error('❌ Load store error:', error);
            setReady(true);
            return {
                success: false,
                error: error.response?.data?.error || error.message || 'Failed to load store'
            };
        }
    };

    // ✅ NEW: Get current tenant ID (for components)
    const getCurrentTenantId = () => {
        return tenantId || getTenantIdFromUser();
    };

    // ✅ NEW: Check if store is ready for uploads
    const isStoreReadyForUploads = () => {
        return currentStoreId !== null && tenantId !== null;
    };

    // ✅ Value object
    const value = {
        // State
        storeType,
        setStoreType,
        brandData,
        productData,
        cartData,
        paymentData,
        addressData,
        orderData,
        profileData,
        returnData,
        reviewData,
        rentalData,
        uploadedImages,
        currentStoreId,
        currentSubdomain,
        storeStatus,
        tenantId,          // ✅ NEW: Expose tenantId
        currentStep,
        ready,
        dataVersion,
        // Setter functions
        setBrandData,
        setProductData,
        setCartData,
        setPaymentData,
        setAddressData,
        setOrderData,
        setProfileData,
        setReturnData,
        setReviewData,
        setRentalData,
        setCurrentStep,
        pendingDeletes,
        setPendingDeletes,
        setTenantId,       // ✅ NEW: Allow setting tenantId
        // Update functions
        updateBrandData,
        updateProductData,
        updateCartData,
        updatePaymentData,
        updateAddressData,
        updateOrderData,
        updateProfileData,
        updateReturnData,
        updateReviewData,
        updateRentalData,
        // Image functions
        addProductImages,
        removeProductImage,
        getStoreImages,
        // Store operations
        saveStore,
        loadStore,
        startNewStore,
        setCurrentStoreId,
        // ✅ NEW: Helper functions
        getCurrentTenantId,
        isStoreReadyForUploads,
    };

    return (
        <StoreBuilderContext.Provider value={value}>
            {children}
        </StoreBuilderContext.Provider>
    );
};