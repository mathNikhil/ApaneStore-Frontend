import { showSuccess, showError } from '../../utils/toast';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useStoreBuilder } from '../../Context/StoreBuilderContext';
import StoreBuilderLayout from './StoreBuilderLayout';
import Card from '../Common/Card';
import Toggle from '../Common/Toggle';

// ✅ FIX: this whole component used to manage its own local `settings`
// state that was never connected to anything — saving just console.logged
// it and navigated away. The shared returnData/setReturnData context state
// already existed and was already correctly wired into the save payload
// (returnSettings -> config.return on the backend) and read back out by
// the storefront (data.return) — this component just never used it. Now
// it reads/writes the real context state directly, same pattern as every
// other step.
const Step8_ReturnPolicy = () => {
    const navigate = useNavigate();
    const { saveStore, returnData, updateReturnData, reviewData, updateReviewData, currentStoreId } = useStoreBuilder();
    const [saving, setSaving] = React.useState(false);

    // Sensible defaults on first visit — context already initializes
    // returnData with these, so this just guards against any field being
    // undefined before the user touches it.
    const settings = {
        isEnabled: false,
        returnWindowDays: 7,
        restockingFeePercent: 0,
        returnShippingMethod: 'customer-pays',
        requirePhotos: false,
        requireReason: true,
        allowedReasons: ['wrong_size', 'damaged', 'not_as_described', 'changed_mind', 'wrong_product'],
        ...returnData,
    };

    const update = (fields) => updateReturnData(fields);

    const handleToggle = (key) => update({ [key]: !settings[key] });

    const handleSliderChange = (key, value) => update({ [key]: parseInt(value) });

    const handleReasonToggle = (reasonId) => {
        const newReasons = settings.allowedReasons.includes(reasonId)
            ? settings.allowedReasons.filter(r => r !== reasonId)
            : [...settings.allowedReasons, reasonId];
        update({ allowedReasons: newReasons });
    };

    const handleClose = () => {
        navigate('/dashboard');
    };

    const handleSaveAndPreview = async () => {
        setSaving(true);
        try {
            const result = await saveStore();
            if (result.success) {
                const storeId = currentStoreId || result.data?.data?.id || localStorage.getItem('currentStoreId');
                navigate(`/store-builder/preview?storeId=${storeId}`);
            } else {
                showError(result.error || 'Failed to save. Please try again.');
            }
        } catch (error) {
            console.error('Save error:', error);
            showError('Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    // ── Customer reviews ──
    const reviews = { enabled: true, askAfterHours: 24, requireComment: false, criteria: [], ...reviewData };
    const reviewCriteria = Array.isArray(reviews.criteria) ? reviews.criteria : [];
    const askOptions = [
        { hours: 12, label: '12 hours' },
        { hours: 24, label: '24 hours (recommended)' },
        { hours: 48, label: '2 days' },
        { hours: 72, label: '3 days' },
        { hours: 168, label: '7 days' },
    ];
    // Starting ideas by kind of business. The tenant can always type their own instead.
    const industryIdeas = {
        'General': ['Quality', 'Value for money', 'Packaging', 'Delivery speed', 'Looks as shown'],
        'Fashion & clothing': ['Fabric', 'Fit', 'Stitching', 'Colour as shown', 'Comfort', 'Value for money'],
        'Footwear & bags': ['Comfort', 'Sole / zip quality', 'Size / Fit', 'Durability', 'Design'],
        'Jewellery': ['Finish', 'Design', 'Packaging', 'Look as shown', 'Value for money'],
        'Beauty & personal care': ['Fragrance', 'Skin feel', 'Results', 'Packaging', 'Value for money'],
        'Grocery & food': ['Freshness', 'Taste', 'Quantity', 'Packaging', 'Value for money'],
        'Electronics & gadgets': ['Performance', 'Build quality', 'Battery', 'Ease of use', 'Value for money'],
        'Home & furniture': ['Material', 'Build quality', 'Looks as shown', 'Ease of assembly', 'Value for money'],
        'Books & stationery': ['Print quality', 'Content', 'Packaging', 'Value for money'],
        'Toys & kids': ['Safety', 'Fun factor', 'Quality', 'Value for money'],
        'Services & bookings': ['Punctuality', 'Behaviour', 'Skill', 'Cleanliness', 'Value for money'],
    };
    const [industry, setIndustry] = React.useState('General');
    const [customLabel, setCustomLabel] = React.useState('');
    const criteriaIdeas = industryIdeas[industry] || industryIdeas.General;
    const setCriteria = (list) => updateReviewData({ criteria: list.slice(0, 3) });
    const addCriterion = (label) => {
        const clean = (label || '').trim().slice(0, 30);
        if (!clean || reviewCriteria.length >= 3) return;
        if (reviewCriteria.some((c) => c.toLowerCase() === clean.toLowerCase())) return;
        setCriteria([...reviewCriteria, clean]);
    };
    const addCustom = () => { addCriterion(customLabel); setCustomLabel(''); };

    const windowDays = [7, 14, 21, 30, 45, 60];
    const feePercentages = [0, 5, 10, 15, 20, 25];

    const reasonOptions = [
        { id: 'wrong_size', label: 'Wrong Size', testid: 'return-reason-wrong-size' },
        { id: 'damaged', label: 'Damaged / Defective', testid: 'return-reason-damaged' },
        { id: 'not_as_described', label: 'Not as Described', testid: 'return-reason-not-as-described' },
        { id: 'changed_mind', label: 'Changed Mind', testid: 'return-reason-changed-mind' },
        { id: 'wrong_product', label: 'Wrong Product', testid: 'return-reason-wrong-product' },
        { id: 'other', label: 'Other', testid: 'return-reason-other' },
    ];

    return (
        <StoreBuilderLayout
            currentStep={8}
            totalSteps={8}
            title="Returns & Reviews"
            subtitle="Configure product returns and customer reviews"
            onClose={handleClose}
            onContinue={handleSaveAndPreview}
            continueLabel={saving ? 'Saving...' : 'Save & Preview'}
        >
            {/* Enable Returns */}
            <Card className="mb-6">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <h3 className="font-semibold text-sm text-gray-800 mb-1">Enable Returns</h3>
                        <p className="text-sm text-gray-500 leading-relaxed">
                            Allow customers to return delivered products.
                        </p>
                    </div>
                    <Toggle checked={settings.isEnabled} onChange={() => handleToggle('isEnabled')} className="ml-4" />
                </div>
                <div className="mt-3 p-3 bg-teal-50 rounded-lg border border-teal-200">
                    <p className="text-sm text-teal-700 font-medium italic flex items-center gap-2">
                        <span className="material-symbols-outlined text-teal-600 text-base">lightbulb</span>
                        Most stores offer returns to build customer trust.
                    </p>
                </div>
            </Card>

            {/* Sub-options greyed out when Returns disabled */}
            <div className={`transition-opacity duration-200 ${settings.isEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>

            {/* Return Window — 7 to 60 days, matching the platform's own min/max */}
            <Card className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-sm text-gray-800">Return Window</h3>
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full font-bold text-sm">
                        {settings.returnWindowDays} days
                    </span>
                </div>
                <div className="relative">
                    <input
                        type="range"
                        min="0"
                        max={windowDays.length - 1}
                        step="1"
                        value={windowDays.indexOf(settings.returnWindowDays) === -1 ? 0 : windowDays.indexOf(settings.returnWindowDays)}
                        onChange={(e) => handleSliderChange('returnWindowDays', windowDays[parseInt(e.target.value)])}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#006d2f]"
                    />
                    <div className="flex justify-between mt-2">
                        {windowDays.map((days) => (
                            <span key={days} className="text-[10px] font-semibold text-gray-400">{days}d</span>
                        ))}
                    </div>
                </div>
                <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-500 font-medium italic flex items-center gap-2">
                        <span className="material-symbols-outlined text-gray-400 text-base">info</span>
                        Minimum 7 days, maximum 60 days.
                    </p>
                </div>
            </Card>

            {/* Restocking Fee */}
            <Card className="mb-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-sm text-gray-800">Restocking Fee</h3>
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full font-bold text-sm">
                        {settings.restockingFeePercent}%
                    </span>
                </div>
                <div className="relative">
                    <input
                        type="range"
                        min="0"
                        max={feePercentages.length - 1}
                        step="1"
                        value={feePercentages.indexOf(settings.restockingFeePercent) === -1 ? 0 : feePercentages.indexOf(settings.restockingFeePercent)}
                        onChange={(e) => handleSliderChange('restockingFeePercent', feePercentages[parseInt(e.target.value)])}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#006d2f]"
                    />
                    <div className="flex justify-between mt-2">
                        {feePercentages.map((fee) => (
                            <span key={fee} className="text-[10px] font-semibold text-gray-400">{fee}%</span>
                        ))}
                    </div>
                </div>
                <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-500 font-medium italic flex items-center gap-2">
                        <span className="material-symbols-outlined text-gray-400 text-base">toll</span>
                        Deducted from refund amount.
                    </p>
                </div>
            </Card>

            {/* Return Shipping — ✅ second option renamed from "prepaid-label" to
                "merchant-pays", matching the actual flow: tenant picks a courier
                from their own list and arranges pickup, not a mailed prepaid label */}
            <Card className="mb-6">
                <h3 className="font-semibold text-sm text-gray-800 mb-4">Return Shipping Method</h3>
                <div className="space-y-3">
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                        <input
                            type="radio"
                            name="returnShippingMethod"
                            value="customer-pays"
                            checked={settings.returnShippingMethod === 'customer-pays'}
                            onChange={(e) => update({ returnShippingMethod: e.target.value })}
                            className="w-4 h-4 accent-[#006d2f] focus:ring-[#25D366]"
                        />
                        <div>
                            <span className="font-medium text-sm text-gray-800">Customer Arranges Return</span>
                            <p className="text-xs text-gray-500">Customer ships it back themselves and shares their tracking number</p>
                        </div>
                    </label>
                    <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                        <input
                            type="radio"
                            name="returnShippingMethod"
                            value="merchant-pays"
                            checked={settings.returnShippingMethod === 'merchant-pays'}
                            onChange={(e) => update({ returnShippingMethod: e.target.value })}
                            className="w-4 h-4 accent-[#006d2f] focus:ring-[#25D366]"
                        />
                        <div>
                            <span className="font-medium text-sm text-gray-800">You Arrange Pickup</span>
                            <p className="text-xs text-gray-500">You book a courier from your own list to collect the return</p>
                            <span className="text-xs text-green-600 font-medium">Additional cost for you</span>
                        </div>
                    </label>
                </div>
            </Card>

            {/* Return Reasons */}
            <Card className="mb-6">
                <h3 className="font-semibold text-sm text-gray-800 mb-4">Return Reasons</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {reasonOptions.map((reason) => (
                        <label key={reason.id} className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                data-testid={reason.testid}
                                checked={settings.allowedReasons.includes(reason.id)}
                                onChange={() => handleReasonToggle(reason.id)}
                                className="w-4 h-4 accent-[#006d2f] rounded border-gray-300 focus:ring-[#25D366]"
                            />
                            <span className="text-sm text-gray-700">{reason.label}</span>
                        </label>
                    ))}
                </div>
                <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-500 font-medium italic flex items-center gap-2">
                        <span className="material-symbols-outlined text-gray-400 text-base">info</span>
                        Customers will select from these reasons when requesting a return.
                    </p>
                </div>
            </Card>

            {/* Additional Settings */}
            <Card>
                <h3 className="font-semibold text-sm text-gray-800 mb-4">Additional Settings</h3>
                <div className="space-y-4">
                    <Toggle
                        label="Require Photos for Return"
                        description="Customers must upload photos when requesting a return"
                        checked={settings.requirePhotos}
                        onChange={() => handleToggle('requirePhotos')}
                    />
                    <Toggle
                        label="Require Return Reason"
                        description="Customers must select a reason for return"
                        checked={settings.requireReason}
                        onChange={() => handleToggle('requireReason')}
                    />
                </div>
            </Card>
            </div>

            {/* Customer Reviews */}
            <Card className="mt-6">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <h3 className="font-semibold text-sm text-gray-800 mb-1">Customer Reviews</h3>
                        <p className="text-sm text-gray-500 leading-relaxed">
                            Show reviews from real buyers at the bottom of each product.
                        </p>
                    </div>
                    <Toggle checked={reviews.enabled} onChange={() => updateReviewData({ enabled: !reviews.enabled })} className="ml-4" />
                </div>

                <div className="mt-3 p-3 bg-teal-50 rounded-lg border border-teal-200">
                    <p className="text-sm text-teal-700 font-medium italic flex items-center gap-2">
                        <span className="material-symbols-outlined text-teal-600 text-base">verified</span>
                        Only customers who received the product can review it. Reviews cannot be edited or hidden by the store, which is what makes shoppers trust them. Switching this off only stops new reviews; the ones already given stay on the product and are removed only if you delete that product.
                    </p>
                </div>

                <div className={`transition-opacity duration-200 ${reviews.enabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                    <div className="mt-5">
                        <label className="block text-sm font-semibold text-gray-800 mb-1">Ask for a review after delivery</label>
                        <select
                            value={reviews.askAfterHours}
                            onChange={(e) => updateReviewData({ askAfterHours: parseInt(e.target.value, 10) })}
                            className="w-full sm:w-64 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                        >
                            {askOptions.map((o) => <option key={o.hours} value={o.hours}>{o.label}</option>)}
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Gives the customer time to try the product before they are asked.</p>
                    </div>

                    <div className="mt-5">
                        <Toggle
                            label="Comment is required"
                            description="Customers must write a few words, not only give stars"
                            checked={reviews.requireComment}
                            onChange={() => updateReviewData({ requireComment: !reviews.requireComment })}
                        />
                    </div>

                    <div className="mt-5">
                        <h4 className="text-sm font-semibold text-gray-800 mb-1">Extra rating questions (optional, up to 3)</h4>
                        <p className="text-xs text-gray-500 mb-3">Each one becomes a star row in the review form, like Material or Size.</p>

                        {reviewCriteria.map((label, i) => (
                            <div key={i} className="flex items-center gap-2 mb-2">
                                <input
                                    type="text"
                                    value={label}
                                    maxLength={30}
                                    onChange={(e) => setCriteria(reviewCriteria.map((c, j) => (j === i ? e.target.value : c)))}
                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setCriteria(reviewCriteria.filter((_, j) => j !== i))}
                                    className="text-gray-400 hover:text-red-500 px-2"
                                    aria-label="Remove question"
                                >
                                    <span className="material-symbols-outlined text-lg">close</span>
                                </button>
                            </div>
                        ))}

                        {reviewCriteria.length < 3 && (
                            <div className="mt-2">
                              <div className="flex flex-col sm:flex-row gap-2 mb-3">
                                <input
                                    type="text"
                                    value={customLabel}
                                    maxLength={30}
                                    placeholder="Type your own, e.g. Fragrance, Stitching, Freshness"
                                    onChange={(e) => setCustomLabel(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                />
                                <button type="button" onClick={addCustom} disabled={!customLabel.trim()}
                                    className="px-4 py-2 rounded-lg bg-[#006d2f] text-white text-sm font-semibold disabled:opacity-40">
                                    Add
                                </button>
                              </div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-xs text-gray-500">Ideas for</span>
                                <select value={industry} onChange={(e) => setIndustry(e.target.value)}
                                    className="px-2 py-1 border border-gray-300 rounded-lg text-xs bg-white">
                                    {Object.keys(industryIdeas).map((k) => <option key={k} value={k}>{k}</option>)}
                                </select>
                              </div>
                            <div className="flex flex-wrap gap-2">
                                {criteriaIdeas
                                    .filter((idea) => !reviewCriteria.some((c) => c.toLowerCase() === idea.toLowerCase()))
                                    .map((idea) => (
                                        <button
                                            key={idea}
                                            type="button"
                                            onClick={() => addCriterion(idea)}
                                            className="px-3 py-1 rounded-full border border-gray-300 text-xs text-gray-700 hover:border-[#006d2f] hover:text-[#006d2f] bg-white"
                                        >
                                            + {idea}
                                        </button>
                                    ))}
                            </div>
                            </div>
                        )}
                    </div>

                    {/* What the customer will see */}
                    <div className="mt-5 p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">What customers will see</p>
                        <div className="flex gap-1 mb-3">
                            {[1, 2, 3, 4, 5].map((n) => (
                                <span key={n} className="material-symbols-outlined text-[#F5A623]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            ))}
                        </div>
                        {reviewCriteria.filter(Boolean).map((label, i) => (
                            <div key={i} className="mb-2">
                                <p className="text-xs font-semibold text-gray-700 mb-0.5">{label}</p>
                                <div className="flex gap-0.5">
                                    {[1, 2, 3, 4, 5].map((n) => (
                                        <span key={n} className="material-symbols-outlined text-gray-300 text-lg">star</span>
                                    ))}
                                </div>
                            </div>
                        ))}
                        <div className="mt-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-400">
                            Your comment{reviews.requireComment ? '' : ' (optional)'}
                        </div>
                    </div>
                </div>
            </Card>
        </StoreBuilderLayout>
    );
};

export default Step8_ReturnPolicy;
