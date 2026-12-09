import React, {
    createContext, useCallback, useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStoreBuilder } from '../../../Context/StoreBuilderContext';
import { showError } from '../../../utils/toast';
import StorefrontApp from '../Preview/StorefrontApp';
import PreviewDeviceToggle from '../Preview/PreviewDeviceToggle';
import PreviewWireframe from './PreviewWireframe';
import { useBuilderData } from './useBuilderData';

// ---------------------------------------------------------------------------
// Why this exists
// ---------------------------------------------------------------------------
// Every builder step renders its own <StoreBuilderLayout>, so anything inside
// the layout is thrown away and rebuilt on each step change. If the preview
// lived there it would reload and forget its open tab and cart every time the
// tenant pressed Save & Continue.
//
// So the preview is rendered ONCE, here, above the step routes, into a node
// that lives permanently in <body>. Each step's layout only provides an empty
// slot, and this provider lays that node over whichever slot is on screen
// (it is never re-parented, because moving an iframe reloads it). Full screen
// simply stretches the same node over the page. The storefront itself is drawn
// inside an iframe so it gets a real device-sized viewport. It is the same StorefrontApp the
// full-page preview uses, so cart, checkout, orders and Store Admin behave as
// they always have. Nothing here touches storefront, API or admin code.
// ---------------------------------------------------------------------------

const BuilderPreviewContext = createContext(null);

export const useBuilderPreview = () => {
    const ctx = useContext(BuilderPreviewContext);
    if (!ctx) throw new Error('useBuilderPreview must be used inside BuilderPreviewProvider');
    return ctx;
};

const LS_OPEN = 'sb_preview_open';
const LS_WIDTH = 'sb_preview_width';
export const DEFAULT_PANEL_WIDTH = 408;
export const MIN_PANEL_WIDTH = 320;
export const MAX_PANEL_WIDTH = 760;

const readLS = (key, fallback) => {
    try {
        const v = window.localStorage.getItem(key);
        return v === null ? fallback : v;
    } catch (e) {
        return fallback;
    }
};
const writeLS = (key, value) => {
    try { window.localStorage.setItem(key, String(value)); } catch (e) { /* preference only */ }
};

const useIsDesktop = () => {
    const query = '(min-width: 1024px)';
    const [matches, setMatches] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : true));
    useEffect(() => {
        if (!window.matchMedia) return undefined;
        const mq = window.matchMedia(query);
        const onChange = (e) => setMatches(e.matches);
        setMatches(mq.matches);
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else mq.addListener(onChange);
        return () => {
            if (mq.removeEventListener) mq.removeEventListener('change', onChange);
            else mq.removeListener(onChange);
        };
    }, []);
    return matches;
};

// Tailwind's md:/sm: rules follow the browser width, not the phone box. In the
// phone view we force the small-screen versions of the few that matter.
const PHONE_CSS = `
.sb-phone aside.hidden.md\\:block{display:none!important}
.sb-phone .md\\:hidden{display:block!important}
.sb-phone .md\\:flex{display:block!important}
`;

const FULL_WIDTHS = { desktop: '1200px', tablet: '768px', mobile: '400px' };

// What gets drawn inside the detached node.
const PreviewStage = () => {
    const {
        builderData, storeId, fullscreen, closeFullscreen, device, setDevice,
        publish, publishing, isDesktop, isPublished,
    } = useBuilderPreview();

    // Typing in a builder field must stay snappy: the storefront re-renders
    // at low priority, and mounts only after the page has settled.
    const deferredData = useDeferredValue(builderData);
    const [ready, setReady] = useState(false);
    useEffect(() => {
        const ric = window.requestIdleCallback;
        const id = ric ? ric(() => setReady(true), { timeout: 1200 }) : setTimeout(() => setReady(true), 400);
        return () => { if (ric) window.cancelIdleCallback(id); else clearTimeout(id); };
    }, []);

    const hasName = !!(deferredData?.brand?.brandName || '').trim();
    const backgroundColor = deferredData?.brand?.colors?.background || '#FFFFFF';

    // Inline panel: always the mobile storefront. Full screen on a phone: the
    // whole screen. Full screen on a bigger screen: device picker.
    const effectiveDevice = fullscreen && isDesktop ? device : 'mobile';

    const store = hasName && ready ? (
        <StorefrontApp
            builderData={deferredData}
            storeId={storeId}
            device={effectiveDevice}
            className="overflow-hidden transition-all duration-300"
            style={{ width: '100%', height: '100%', backgroundColor }}
        />
    ) : (
        <PreviewWireframe className="w-full h-full overflow-hidden" />
    );

    // One fixed tree shape for both modes (only classes change), so React
    // keeps the same StorefrontApp alive when the tenant enters or leaves
    // full screen. Cart, open tab and login survive.
    const toolbar = fullscreen ? (
        <div className="bg-white border-b border-[#bbcbb9] shadow-sm px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 flex-shrink-0">
            <button
                type="button"
                onClick={closeFullscreen}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#bbcbb9] text-sm font-semibold text-[#191c1e] hover:bg-[#f2f4f7] transition-colors"
            >
                <span className="material-symbols-outlined text-base">{isDesktop ? 'fullscreen_exit' : 'close'}</span>
                <span>{isDesktop ? 'Exit full screen' : 'Back to editing'}</span>
            </button>
            {isDesktop && <PreviewDeviceToggle device={device} onChange={setDevice} />}
            <button
                type="button"
                onClick={publish}
                disabled={publishing || isPublished}
                title={isPublished ? 'Your store is already published. Save to update it.' : undefined}
                className="px-4 py-2 rounded-lg bg-[#25D366] text-[#005523] text-sm font-bold hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            >
                {publishing ? 'Publishing...' : isPublished ? 'Published' : 'Publish'}
            </button>
        </div>
    ) : null;

    let rootCls; let outerCls; let innerCls; let innerStyle;
    if (!fullscreen) {
        rootCls = 'w-full h-full flex items-center justify-center p-4';
        outerCls = 'w-full max-w-[400px] h-full max-h-[820px] bg-[#191c1e] rounded-[34px] p-2 shadow-xl';
        innerCls = 'w-full h-full rounded-[26px] overflow-hidden bg-white';
    } else {
        rootCls = 'w-full h-full flex flex-col bg-[#f2f4f7]';
        outerCls = `flex-1 min-h-0 flex justify-center ${isDesktop ? 'p-4' : ''}`;
        innerCls = isDesktop ? 'w-full h-full rounded-xl shadow-2xl overflow-hidden bg-white' : 'w-full h-full overflow-hidden bg-white';
        innerStyle = isDesktop ? { maxWidth: FULL_WIDTHS[effectiveDevice] || '400px' } : undefined;
    }

    return (
        <div className={rootCls}>
            {toolbar}
            <div className={outerCls}>
                <div className={innerCls} style={innerStyle}>
                    <style>{PHONE_CSS}</style>
                    {/* transform makes position:fixed children (tabs, popups) belong to this box, not the browser window */}
                    <div
                        className={effectiveDevice === 'mobile' ? 'sb-phone' : undefined}
                        style={{ width: '100%', height: '100%', transform: 'translateZ(0)', overflow: 'hidden' }}
                    >
                        {store}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const BuilderPreviewProvider = ({ children }) => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { saveStore, currentStoreId, storeStatus } = useStoreBuilder();
    const isPublished = storeStatus === 'published';
    const builderData = useBuilderData();
    const isDesktop = useIsDesktop();

    const hostEl = useMemo(() => {
        const el = document.createElement('div');
        el.setAttribute('data-builder-preview-host', 'true');
        el.style.position = 'fixed';
        el.style.display = 'none';
        el.style.left = '0px';
        el.style.top = '0px';
        return el;
    }, []);

    const [slotEl, setSlotEl] = useState(null);
    const [fullscreen, setFullscreen] = useState(false);
    const [device, setDevice] = useState('mobile');
    const [panelOpen, setPanelOpenState] = useState(() => readLS(LS_OPEN, '1') !== '0');
    const [panelWidth, setPanelWidthState] = useState(() => {
        const n = parseInt(readLS(LS_WIDTH, DEFAULT_PANEL_WIDTH), 10);
        return Number.isFinite(n) ? Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, n)) : DEFAULT_PANEL_WIDTH;
    });
    const [publishing, setPublishing] = useState(false);

    const setPanelOpen = useCallback((open) => {
        setPanelOpenState(open);
        writeLS(LS_OPEN, open ? '1' : '0');
    }, []);
    const setPanelWidth = useCallback((w) => {
        const clamped = Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, Math.round(w)));
        setPanelWidthState(clamped);
        writeLS(LS_WIDTH, clamped);
    }, []);

    const openFullscreen = useCallback(() => setFullscreen(true), []);
    const closeFullscreen = useCallback(() => setFullscreen(false), []);

    // Keep the stage alive across the instant between one step's layout
    // unmounting and the next one mounting, but let it go when the tenant
    // leaves the builder steps entirely (publish flow, dashboard).
    const [grace, setGrace] = useState(false);
    const graceTimer = useRef(null);
    useEffect(() => {
        if (slotEl || fullscreen) {
            clearTimeout(graceTimer.current);
            setGrace(true);
        } else {
            graceTimer.current = setTimeout(() => setGrace(false), 1500);
        }
        return () => clearTimeout(graceTimer.current);
    }, [slotEl, fullscreen]);
    const stageActive = !!slotEl || fullscreen || grace;

    // Lay the node over the visible slot (or the whole page in full screen).
    // It stays in <body> the whole time so the iframe inside is never reloaded.
    useLayoutEffect(() => {
        if (!hostEl.parentNode) document.body.appendChild(hostEl);
        const apply = () => {
            if (fullscreen) {
                Object.assign(hostEl.style, {
                    display: 'block', left: '0px', top: '0px', width: '100vw', height: '100dvh', zIndex: '100',
                });
                return;
            }
            if (!slotEl || !slotEl.isConnected) {
                hostEl.style.display = 'none';
                return;
            }
            const r = slotEl.getBoundingClientRect();
            Object.assign(hostEl.style, {
                display: 'block', left: `${r.left}px`, top: `${r.top}px`,
                width: `${r.width}px`, height: `${r.height}px`, zIndex: '40',
            });
        };
        apply();
        if (fullscreen || !slotEl) return undefined;
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
        if (ro) { ro.observe(slotEl); ro.observe(document.body); }
        window.addEventListener('resize', apply);
        window.addEventListener('scroll', apply, true);
        return () => {
            if (ro) ro.disconnect();
            window.removeEventListener('resize', apply);
            window.removeEventListener('scroll', apply, true);
        };
    }, [fullscreen, slotEl, hostEl]);

    useEffect(() => () => {
        if (hostEl.parentNode) hostEl.parentNode.removeChild(hostEl);
    }, [hostEl]);

    useEffect(() => {
        if (!fullscreen) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setFullscreen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [fullscreen]);

    // Leaving full screen if the window shrinks past desktop would leave a
    // desktop-sized device picker on a phone; fall back to the phone layout.
    useEffect(() => { if (!isDesktop) setDevice('mobile'); }, [isDesktop]);

    const storeId = currentStoreId || searchParams.get('storeId');

    // Same hand-off FinalStorePreview's "Ready to Publish" button has always
    // done: save the latest config, then go to the domain / hosting /
    // payment flow, the only place a store actually becomes published.
    const publish = useCallback(async () => {
        setPublishing(true);
        try {
            const saveResult = await saveStore();
            if (!saveResult.success) {
                showError('Failed to save store: ' + (saveResult.error || 'Please try again'));
                return;
            }
            const id = saveResult.data?.data?.id || currentStoreId || searchParams.get('storeId');
            setFullscreen(false);
            navigate(`/store-builder/publish/domain?storeId=${id}`);
        } catch (e) {
            console.error('Failed to save store before publishing:', e);
            showError('Something went wrong, check your connection and try again.');
        } finally {
            setPublishing(false);
        }
    }, [saveStore, currentStoreId, searchParams, navigate]);

    const value = useMemo(() => ({
        builderData, storeId, isDesktop, isPublished,
        slotEl, setSlotEl,
        fullscreen, openFullscreen, closeFullscreen,
        device, setDevice,
        panelOpen, setPanelOpen, panelWidth, setPanelWidth,
        publish, publishing,
    }), [builderData, storeId, isDesktop, isPublished, slotEl, fullscreen, openFullscreen, closeFullscreen, device, panelOpen, setPanelOpen, panelWidth, setPanelWidth, publish, publishing]);

    return (
        <BuilderPreviewContext.Provider value={value}>
            {children}
            {stageActive && createPortal(<PreviewStage />, hostEl)}
        </BuilderPreviewContext.Provider>
    );
};

export default BuilderPreviewProvider;
