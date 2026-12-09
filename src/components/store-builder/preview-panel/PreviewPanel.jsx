import React, { useCallback, useRef } from 'react';
import {
    useBuilderPreview, DEFAULT_PANEL_WIDTH, MIN_PANEL_WIDTH, MAX_PANEL_WIDTH,
} from './BuilderPreviewHost';

// Section 3: the drag bar plus the preview itself. The preview is not
// rendered here. This only provides the empty slot the shared preview node is
// moved into (see BuilderPreviewHost).
const PreviewPanel = () => {
    const { panelWidth, setPanelWidth, setSlotEl, openFullscreen } = useBuilderPreview();
    const dragging = useRef(false);

    const widthFromPointer = useCallback((e, bar) => {
        const row = bar.parentElement;
        const rect = row.getBoundingClientRect();
        // keep at least 64px for the step rail and 420px for the work area
        const max = Math.min(MAX_PANEL_WIDTH, rect.width - 64 - 420);
        return Math.max(MIN_PANEL_WIDTH, Math.min(max, rect.right - e.clientX));
    }, []);

    const onPointerDown = (e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';
    };
    const onPointerMove = (e) => {
        if (!dragging.current) return;
        setPanelWidth(widthFromPointer(e, e.currentTarget));
    };
    const stopDrag = (e) => {
        if (!dragging.current) return;
        dragging.current = false;
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    };
    const onKeyDown = (e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); setPanelWidth(panelWidth + 24); }
        if (e.key === 'ArrowRight') { e.preventDefault(); setPanelWidth(panelWidth - 24); }
        if (e.key === 'Home') { e.preventDefault(); setPanelWidth(DEFAULT_PANEL_WIDTH); }
    };

    return (
        <>
            <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Drag to resize preview"
                aria-valuemin={MIN_PANEL_WIDTH}
                aria-valuemax={MAX_PANEL_WIDTH}
                aria-valuenow={panelWidth}
                tabIndex={0}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onDoubleClick={() => setPanelWidth(DEFAULT_PANEL_WIDTH)}
                onKeyDown={onKeyDown}
                title="Drag to resize. Double-click to reset."
                className="w-3 flex-shrink-0 bg-white border-x border-[#bbcbb9] flex items-center justify-center cursor-col-resize touch-none hover:bg-[#f2f4f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006d2f]"
            >
                <div className="w-1 h-11 rounded-full bg-[#9ca3af]" />
            </div>

            <section
                aria-label="Live preview"
                className="flex-shrink-0 flex flex-col bg-[#f2f4f7] min-h-0"
                style={{ width: panelWidth }}
            >
                <div className="h-12 flex-shrink-0 flex items-center justify-between pl-5 pr-3">
                    <span className="text-sm font-semibold text-[#191c1e]">Live preview</span>
                    <button
                        type="button"
                        onClick={openFullscreen}
                        aria-label="Full screen preview"
                        className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#bbcbb9] bg-white text-[13px] font-medium text-[#191c1e] hover:bg-[#f7f9fc] transition-colors"
                    >
                        <span className="material-symbols-outlined text-base">fullscreen</span>
                        Full screen
                    </button>
                </div>

                <div ref={setSlotEl} className="flex-1 min-h-0" />

                <p className="flex-shrink-0 px-5 pb-3 pt-1 text-xs leading-[18px] text-[#3c4a3d] text-center">
                    Same live store you test with today. Test orders still show in Store Admin. Drag the bar on the left to resize.
                </p>
            </section>
        </>
    );
};

export default PreviewPanel;
