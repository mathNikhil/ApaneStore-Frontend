import { showSuccess, showError } from '../../utils/toast';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStoreBuilder } from '../../Context/StoreBuilderContext';
import TopAppBar from '../Common/TopAppBar';
import StepRail from './preview-panel/StepRail';
import PreviewPanel from './preview-panel/PreviewPanel';
import { useBuilderPreview } from './preview-panel/BuilderPreviewHost';
import BuilderTips from '../tips/BuilderTips';
import { trackBuilderStep } from '../../utils/platformAnalytics';
import { startButtonTracking, updateButtonTrackingContext, stopButtonTracking } from '../../utils/buttonTracker';

const StoreBuilderLayout = ({
    children,
    currentStep = 1,
    totalSteps = 8,
    title = '',
    subtitle = '',
    onBack,
    onContinue,
    loading = false,
    showBack = true,
    backLabel = 'Back',
    continueLabel = 'Save & Continue',
    showCloseButton = true,
    closeLabel = 'Save & Close',
}) => {
    const navigate = useNavigate();
    const { saveStore, currentStoreId, storeType } = useStoreBuilder();
    React.useEffect(() => { trackBuilderStep(currentStep, currentStoreId); }, [currentStep, currentStoreId]);
    React.useEffect(() => {
        startButtonTracking(currentStep, currentStoreId);
        return () => stopButtonTracking();
    }, []);
    React.useEffect(() => { updateButtonTrackingContext(currentStep, currentStoreId); }, [currentStep, currentStoreId]);
    const effectiveTotalSteps = storeType === 'service' ? 7 : totalSteps;
    const [saving, setSaving] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const { isDesktop, panelOpen, setPanelOpen, openFullscreen, publish, publishing, isPublished } = useBuilderPreview();

    // ✅ Keep the store id in the URL on every step, not just Step 1. Every
    // navigate() call below used to drop it entirely, relying purely on
    // StoreBuilderContext staying alive in memory — so a hard refresh on
    // any step past 1 lost track of the store and silently started a new
    // one. storeIdOverride lets the post-save navigations use the id that
    // just came back from saveStore() directly, since setCurrentStoreId()
    // inside saveStore() won't be visible on `currentStoreId` until the
    // next render — which matters the first time a brand-new store saves.
    const withStoreId = (path, storeIdOverride = null) => {
        const id = storeIdOverride || currentStoreId;
        return id ? `${path}?storeId=${id}` : path;
    };

    const handleBack = () => {
        if (onBack) {
            onBack();
        } else if (currentStep > 1) {
            navigate(withStoreId(`/store-builder/step/${currentStep - 1}`));
        } else {
            navigate('/dashboard');
        }
    };

    const handleContinue = async () => {
        if (onContinue) {
            onContinue();
        } else if (currentStep < effectiveTotalSteps) {
            setSaving(true);
            const result = await saveStore();
            setSaving(false);
            
            if (result.success) {
                navigate(withStoreId(`/store-builder/step/${currentStep + 1}`, result.data?.data?.id));
            } else {
                showError(result.error || 'Failed to save. Please try again.');
            }
        } else {
            setSaving(true);
            const result = await saveStore();
            setSaving(false);
            
            if (result.success) {
                navigate(withStoreId('/store-builder/preview', result.data?.data?.id));
            } else {
                showError(result.error || 'Failed to save. Please try again.');
            }
        }
    };

    const handleClose = async () => {
        setSaving(true);
        const result = await saveStore();
        setSaving(false);
        
        if (result.success) {
            // FIX: Navigate to dashboard, but pass state so it knows the store is already loaded
            navigate('/dashboard', { 
                state: { fromBuilder: true } 
            });
        } else {
            showError(result.error || 'Failed to save. Please try again.');
        }
    };


    // Earlier steps can be revisited from the step numbers. Same as Back:
    // navigates without saving, and only ever backwards.
    const goToStep = (n) => {
        if (n < currentStep) navigate(withStoreId(`/store-builder/step/${n}`));
    };

    const previewButtonDesktop = (
        <button
            type="button"
            data-tour="preview"
            onClick={() => setPanelOpen(!panelOpen)}
            aria-pressed={panelOpen}
            className={`hidden lg:flex items-center gap-2 h-9 px-3.5 rounded-[10px] border text-sm font-semibold transition-colors ${
                panelOpen
                    ? 'border-[#006d2f] bg-[#e6f4ec] text-[#006d2f]'
                    : 'border-[#bbcbb9] bg-white text-[#556067] hover:bg-[#f2f4f7]'
            }`}
        >
            <span className="material-symbols-outlined text-lg">visibility</span>
            Preview
        </button>
    );

    // Shows the tips for the step you are on, again. (Phase 2 grows this into a full help panel.)
    const helpButton = (
        <button
            type="button"
            data-tour="help"
            aria-label="Show tips for this step"
            title="Show tips for this step"
            onClick={() => window.dispatchEvent(new Event('ae-tips-start'))}
            className="flex items-center gap-1 h-9 px-2.5 rounded-[10px] border border-[#bbcbb9] bg-white text-[#556067] text-sm font-semibold hover:bg-[#f2f4f7] transition-colors"
        >
            <span className="material-symbols-outlined text-lg">help</span>
            <span className="hidden sm:inline">Tips</span>
        </button>
    );

    const publishButton = (
        <button
            type="button"
            data-tour="publish"
            onClick={publish}
            disabled={publishing || saving || isPublished}
            title={isPublished ? 'Your store is already published. Save to update it.' : undefined}
            className="h-9 px-4 rounded-[10px] bg-[#25D366] text-[#005523] text-sm font-bold hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
            {publishing ? 'Publishing...' : isPublished ? 'Published' : 'Publish'}
        </button>
    );

    return (
        <div className="h-screen flex flex-col bg-[#f7f9fc]" style={{ height: '100dvh' }}>
            {/* Confirmation Dialog */}
            {showConfirmDialog && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
                    <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Save & Close?</h3>
                        <p className="text-gray-600 text-sm mb-6">
                            Your progress will be saved. Are you sure you want to close the store builder?
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setShowConfirmDialog(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleClose}
                                disabled={saving}
                                className="px-4 py-2 bg-[#25D366] text-[#005523] rounded-lg font-bold hover:brightness-105 transition-colors disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Yes, Save & Close'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <BuilderTips page={`step${currentStep}`} />

            <TopAppBar
                title="Store Builder"
                showBack={false}
                currentStep={currentStep}
                totalSteps={effectiveTotalSteps}
                rightSlot={<>{helpButton}{previewButtonDesktop}{publishButton}</>}
            />

            <div className="flex-1 min-h-0 flex">
                {/* Section 1: step numbers (desktop and tablet) */}
                <div className="hidden lg:flex w-16 flex-shrink-0 bg-white border-r border-[#bbcbb9] py-4 justify-center overflow-y-auto">
                    <StepRail currentStep={currentStep} totalSteps={effectiveTotalSteps} onSelect={goToStep} />
                </div>

                {/* Section 2: work area, unchanged content */}
                <div className="flex-1 min-w-0 flex flex-col">
                    {/* Phones: step numbers and the Preview button sit in one strip */}
                    <div className="lg:hidden flex-shrink-0 h-[52px] px-3 flex items-center justify-between bg-white border-b border-[#bbcbb9]">
                        <StepRail currentStep={currentStep} totalSteps={effectiveTotalSteps} onSelect={goToStep} orientation="row" />
                        <button
                            type="button"
                            data-tour="preview"
                            onClick={openFullscreen}
                            className="flex items-center gap-1.5 h-10 px-3.5 rounded-[10px] border border-[#006d2f] bg-[#e6f4ec] text-[#006d2f] text-sm font-semibold"
                        >
                            <span className="material-symbols-outlined text-lg">visibility</span>
                            Preview
                        </button>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto">
                        <main className="max-w-3xl mx-auto px-4 py-6">
                            {/* Header - NO close button here anymore */}
                            <div className="mb-6">
                                <h1 className="text-2xl font-bold text-[#191c1e]">{title}</h1>
                                {subtitle && (
                                    <p className="text-[#3c4a3d] text-sm mt-1">{subtitle}</p>
                                )}
                            </div>

                            {/* Content */}
                            {children}
                        </main>
                    </div>

                    {/* Bottom Navigation - Keep close button only here */}
                    <div className="flex-shrink-0 z-10 bg-white border-t border-[#bbcbb9] shadow-sm">
                        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
                            {showBack ? (
                                <button
                                    onClick={handleBack}
                                    disabled={saving}
                                    className="flex items-center gap-1 text-[#556067] px-4 py-2 hover:bg-[#eceef1] rounded-lg transition-colors active:scale-95 disabled:opacity-50"
                                >
                                    <span className="material-symbols-outlined text-xl">chevron_left</span>
                                    <span className="font-medium text-sm">{backLabel}</span>
                                </button>
                            ) : (
                                <div />
                            )}

                            <div className="flex items-center gap-3">
                                {showCloseButton && (
                                    <button
                                        onClick={() => setShowConfirmDialog(true)}
                                        disabled={saving}
                                        className="flex items-center gap-1 px-4 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-200 active:scale-[0.98] transition-all disabled:opacity-50"
                                    >
                                        {saving ? (
                                            <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                                        ) : (
                                            <span className="material-symbols-outlined text-base">close</span>
                                        )}
                                        {saving ? 'Saving...' : 'Save & Close'}
                                    </button>
                                )}

                                <button
                                    data-tour="save-continue"
                                    onClick={handleContinue}
                                    disabled={saving || loading}
                                    className="flex items-center gap-2 bg-[#25D366] text-[#005523] px-6 py-2.5 rounded-xl font-bold hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
                                >
                                    {saving ? (
                                        <span className="material-symbols-outlined animate-spin text-xl">progress_activity</span>
                                    ) : (
                                        <>
                                            <span>{saving ? 'Saving...' : continueLabel}</span>
                                            {currentStep < effectiveTotalSteps && (
                                                <span className="material-symbols-outlined text-xl">arrow_forward</span>
                                            )}
                                            {currentStep === effectiveTotalSteps && (
                                                <span className="material-symbols-outlined text-xl">visibility</span>
                                            )}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Section 3: live preview (desktop and tablet; phones use the Preview button) */}
                {isDesktop && panelOpen && <PreviewPanel />}
            </div>
        </div>
    );
};

export default StoreBuilderLayout;
