import { showSuccess, showError } from '../../utils/toast';
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { storeAPI, pricingAPI, termsAPI } from '../../services/api';
import PublishFlowHeader from './PublishFlowHeader';

const resolvePlanKey = (domainType, hostingType) => {
    if (domainType === 'subdomain') return 'subdomain_apnaestore';
    if (domainType === 'custom' && hostingType === 'apnaestore') return 'custom_domain_apnaestore';
    if (domainType === 'custom' && hostingType === 'own') return 'custom_domain_own_hosting';
    return null;
};

const CYCLE_LABELS = { '30days': '30 Days', '90days': '90 Days', '365days': '365 Days', monthly: '30 Days', quarterly: '90 Days', annual: '365 Days' };
const CYCLE_ORDER = ['30days', '90days', '365days', 'monthly', 'quarterly', 'annual'];

const PublishPayment = () => {
    const [searchParams] = useSearchParams();
    const storeId = searchParams.get('storeId');
    const navigate = useNavigate();

    const [store, setStore] = useState(null);
    const [domainConfig, setDomainConfig] = useState(null);
    // ✅ All 3 billing-cycle options for this domain/hosting combo — the
    // tenant picks which one to pay for, matching how monthly/quarterly/
    // annual pricing was set up in Super Admin.
    const [availablePlans, setAvailablePlans] = useState([]);
    const [selectedCycle, setSelectedCycle] = useState('annual');
    const [paymentMethod, setPaymentMethod] = useState('upi');
    const [terms, setTerms] = useState(null);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [termsExpanded, setTermsExpanded] = useState(false);
    const [loading, setLoading] = useState(true);
    const [trialEligible, setTrialEligible] = useState(false);
    const [trialPlan, setTrialPlan] = useState(null);
    const [trialActivating, setTrialActivating] = useState(false);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState('');
    const [pgStatus, setPgStatus] = useState({ enabled: false, provider: 'cashfree' });
    const [isTestTenant, setIsTestTenant] = useState(false);
    const [discountInfo, setDiscountInfo] = useState(null);
    const [allCycleDiscounts, setAllCycleDiscounts] = useState({});
    const [couponCode, setCouponCode] = useState('');
    const [couponValidating, setCouponValidating] = useState(false);
    const [couponApplied, setCouponApplied] = useState(null); // { coupon_id, name, code, unit, value }
    const [couponError, setCouponError] = useState('');

    useEffect(() => {
        const load = async () => {
            try {
                // Check test tenant first, then set payment method accordingly
                const userStr = localStorage.getItem('user');
                const userPhone = userStr ? JSON.parse(userStr).phone : null;
                const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';

                const [pgRes, testRes] = await Promise.all([
                    fetch(`${API}/api/public/payment-gateway-status`).then(r => r.json()).catch(() => ({ success: false })),
                    userPhone
                        ? fetch(`${API}/api/public/is-test-tenant`, { headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` } }).then(r => r.json()).catch(() => ({ success: false, isTestTenant: false }))
                        : Promise.resolve({ success: true, isTestTenant: false })
                ]);

                const isTest = testRes.success ? testRes.isTestTenant : false;
                setIsTestTenant(isTest);

                if (pgRes.success) {
                    setPgStatus(pgRes.data);
                    // Auto-select: test tenants always UPI, real tenants get cashfree if enabled
                    if (isTest) {
                        setPaymentMethod('upi');
                    } else if (pgRes.data.enabled && pgRes.data.provider === 'cashfree') {
                        setPaymentMethod('cashfree');
                    }
                }

                const [flowResult, storeResult, pricingResult, termsResult] = await Promise.all([
                    storeAPI.getPublishFlowState(storeId),
                    storeAPI.getById(storeId),
                    pricingAPI.getAll(),
                    termsAPI.getCurrent(),
                ]);

                if (termsResult.success) setTerms(termsResult.data);

                // Demo tenant? Decided by the server (set by a super admin): no Cashfree, publish via UPI
                if (flowResult.success && flowResult.data && flowResult.data.isDemoTenant === true) {
                    setIsTestTenant(true);
                    setPaymentMethod('upi');
                }

                if (!flowResult.success || !flowResult.data.domainConfig) {
                    navigate(`/store-builder/publish/domain?storeId=${storeId}`);
                    return;
                }
                const cfg = flowResult.data.domainConfig;
                setDomainConfig(cfg);

                if (storeResult.success) setStore(storeResult.data);

                if (pricingResult.success) {
                    const planKey = resolvePlanKey(cfg.domain_type, cfg.hosting_type);
                    const allMatches = pricingResult.data
                        .filter((p) => p.plan_key === planKey && p.is_active)
                        .sort((a, b) => CYCLE_ORDER.indexOf(a.billing_cycle) - CYCLE_ORDER.indexOf(b.billing_cycle));
                    // Deduplicate by label — old keys (30days/90days/365days) and
                    // new keys (monthly/quarterly/annual) map to the same labels,
                    // so keep only the first of each label to avoid showing duplicates.
                    const seen = new Set();
                    const matches = allMatches.filter((p) => {
                        const label = CYCLE_LABELS[p.billing_cycle] || p.billing_cycle;
                        if (seen.has(label)) return false;
                        seen.add(label);
                        return true;
                    });
                    setAvailablePlans(matches);
                    // Default to annual if available, otherwise whatever exists first
                    const hasAnnual = matches.some((p) => p.billing_cycle === 'annual');
                    setSelectedCycle(matches.find(p => p.billing_cycle === '365days') ? '365days' : matches[0]?.billing_cycle || '365days');
                }
                // Check trial eligibility (Level 1: tenant default, Level 2: store-specific)
                try {
                    const token = localStorage.getItem('token');
                    const trialRes = await fetch(`${import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com'}/api/stores/trial/eligibility?storeId=${storeId}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const trialData = await trialRes.json();
                    if (trialData.success && trialData.data.eligible) {
                        setTrialEligible(true);
                        setTrialPlan(trialData.data.trialPlan);
                    }
                } catch (e) {
                    console.warn('Trial eligibility check failed:', e);
                }
            } catch (err) {
                console.error('Failed to load payment info:', err);
                showError('Failed to load payment details. Please go back and try again.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [storeId]);

    const plan = availablePlans.find((p) => p.billing_cycle === selectedCycle) || null;

    // Fetch discounts for all cycles when store loads
    useEffect(() => {
        if (!storeId) return;
        const token = localStorage.getItem('token');
        const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
        ['30days', '90days', '365days'].forEach(cycle => {
            fetch(`${API}/api/stores/${storeId}/publish-discount?billingCycle=${cycle}`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then(r => r.json()).then(d => {
                if (d.success) {
                    setAllCycleDiscounts(prev => ({ ...prev, [cycle]: d.data }));
                    if (cycle === selectedCycle) setDiscountInfo(d.data);
                }
            }).catch(() => {});
        });
    }, [storeId]);

    // Update discountInfo when cycle changes
    useEffect(() => {
        if (allCycleDiscounts[selectedCycle]) setDiscountInfo(allCycleDiscounts[selectedCycle]);
    }, [selectedCycle, allCycleDiscounts]);

    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) return;
        setCouponValidating(true);
        setCouponError('');
        setCouponApplied(null);
        try {
            const token = localStorage.getItem('token');
            const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
            const res = await fetch(`${API}/api/stores/${storeId}/validate-platform-coupon`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ code: couponCode.trim(), trigger_type: 'store_publish' }),
            });
            const data = await res.json();
            if (data.success) {
                setCouponApplied(data.data);
            } else {
                setCouponError(data.error || 'Invalid coupon code');
            }
        } catch (e) {
            setCouponError('Failed to validate coupon');
        } finally {
            setCouponValidating(false);
        }
    };

    const handleRemoveCoupon = () => {
        setCouponApplied(null);
        setCouponCode('');
        setCouponError('');
    };

    // Compute coupon discount amount
    const getCouponDiscount = (baseTotal) => {
        if (!couponApplied) return 0;
        if (couponApplied.unit === 'percent') return baseTotal * (couponApplied.value / 100);
        if (couponApplied.unit === 'flat') return Math.min(couponApplied.value, baseTotal);
        return 0;
    };

    const handlePay = async () => {
        if (!termsAccepted) {
            showError('Please read and accept the Terms & Conditions to continue.');
            return;
        }
        setPaying(true);
        showError('');
        try {
            if (paymentMethod === 'cashfree') {
                // Initiate Cashfree payment
                const token = localStorage.getItem('token');
                const API = import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com';
                const res = await fetch(`${API}/api/stores/${storeId}/payment/initiate-cashfree`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                        billingCycle: selectedCycle,
                        termsAccepted,
                        discountAmount: discountInfo?.discountAmount || 0,
                        platformCouponCode: couponApplied?.code || null,
                    }),
                });
                const data = await res.json();
                if (!data.success) {
                    setError(data.error || 'Failed to initiate payment');
                    setPaying(false);
                    return;
                }

                // Load Cashfree SDK and open checkout
                const { paymentSessionId, orderId } = data.data;
                const cashfreeEnv = pgStatus.environment === 'production' ? 'production' : 'sandbox';

                if (!window.Cashfree) {
                    await new Promise((resolve, reject) => {
                        const script = document.createElement('script');
                        script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
                        script.onload = resolve;
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                }

                const cashfree = await window.Cashfree({ mode: cashfreeEnv });
                cashfree.checkout({
                    paymentSessionId,
                    redirectTarget: '_modal',
                }).then((result) => {
                    if (result.error) {
                        setError(result.error.message || 'Payment failed');
                        setPaying(false);
                    } else if (result.paymentDetails) {
                        navigate(`/store-builder/publish/success?storeId=${storeId}`);
                    }
                });
                return;
            }

            // UPI or other methods
            const result = await storeAPI.completePayment(storeId, paymentMethod, selectedCycle, termsAccepted, couponApplied?.code || null);
            if (result.success) {
                navigate(`/store-builder/publish/success?storeId=${storeId}`);
            } else {
                setError(result.error || 'Payment failed. Please try again.');
            }
        } catch (err) {
            setError(err.message || 'Payment failed. Please try again.');
        } finally {
            setPaying(false);
        }
    };

    const handleTrial = async () => {
        setTrialActivating(true);
        showError('');
        try {
            const token = localStorage.getItem('token');
            const result = await fetch(
                `${import.meta.env.VITE_API_URL || 'https://api.aapnaestore.com'}/api/stores/${storeId}/trial/activate`,
                { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
            );
            const data = await result.json();
            if (data.success) {
                navigate(`/store-builder/publish/success?storeId=${storeId}`);
            } else {
                setError(data.error || 'Failed to activate trial. Please try again.');
            }
        } catch (err) {
            setError(err.message || 'Failed to activate trial.');
        } finally {
            setTrialActivating(false);
        }
    };

    const storeAddress = domainConfig?.domain_type === 'custom'
        ? domainConfig.custom_domain
        : `${store?.subdomain || ''}.aapnaestore.com`;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f7f9fc]">
                <span className="material-symbols-outlined animate-spin text-3xl text-[#556067]">progress_activity</span>
            </div>
        );
    }

    if (!plan) {
        return (
            <div className="min-h-screen bg-[#f7f9fc] pb-24">
                <PublishFlowHeader title="Payment" storeId={storeId} />
                <div className="max-w-lg mx-auto px-4 py-10 text-center text-[#556067]">
                    No pricing plan is currently available for this configuration. Please contact support.
                </div>
            </div>
        );
    }

    const baseAmount = parseFloat(plan.base_amount);
    const taxAmount = baseAmount * (parseFloat(plan.tax_percentage) / 100);
    const totalAmount = baseAmount + taxAmount;
    const preDiscountFinal = discountInfo ? discountInfo.finalAmount : totalAmount;
    const couponDiscount = getCouponDiscount(preDiscountFinal);
    const finalAmount = Math.max(0, preDiscountFinal - couponDiscount);
    const perDay = (finalAmount / (plan.validity_days || 365)).toFixed(2);

    const backPath = domainConfig?.dns_status === 'verified'
        ? `/store-builder/publish/dns-success?storeId=${storeId}`
        : domainConfig?.domain_type === 'subdomain'
            ? `/store-builder/publish/domain?storeId=${storeId}`
            : `/store-builder/publish/own-hosting?storeId=${storeId}`;

    return (
        <div className="min-h-screen bg-[#f7f9fc] pb-24">
            <PublishFlowHeader title="Complete Your Payment" step={4} storeId={storeId} onBack={() => navigate(backPath)} />

            <div className="max-w-lg mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold text-[#191c1e] mb-1">Complete Your Payment</h1>
                <p className="text-[#556067] mb-6">Choose how long you'd like to launch your store for</p>

                

                {/* Trial Card — shown first, only if eligible */}
                {trialEligible && trialPlan && (
                    <div className="mb-4 p-5 rounded-2xl border-2 border-[#e0e3e6] bg-white">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-[#191c1e]">{trialPlan.display_name || `${trialPlan.validity_days} Day Free Trial`}</span>
                                <span className="text-xs font-semibold text-white bg-[#006d2f] px-2 py-0.5 rounded-full">FREE</span>
                            </div>
                            <span className="text-lg font-bold text-[#006d2f]">₹0</span>
                        </div>
                        <p className="text-xs text-[#556067] mb-3">
                            Test your live store — payments, orders, delivery flow. No credit card needed.
                        </p>
                        <button
                            onClick={handleTrial}
                            disabled={trialActivating}
                            className="w-full py-2.5 bg-[#006d2f] text-white font-semibold rounded-xl hover:brightness-110 transition-all disabled:opacity-50 text-sm"
                        >
                            {trialActivating ? 'Activating...' : `Start ${trialPlan.validity_days}-Day Free Trial`}
                        </button>
                    </div>
                )}

                {availablePlans.length > 1 && (
                    <div className="mb-4">
                        <h4 className="text-xs font-semibold text-[#8e9eab] uppercase tracking-wide mb-2">Billing Cycle</h4>
                        <div className="grid grid-cols-3 gap-2">
                            {availablePlans.map((p) => (
                                <button
                                    key={p.billing_cycle}
                                    onClick={() => setSelectedCycle(p.billing_cycle)}
                                    className={`py-3 rounded-xl border-2 text-center transition-all ${
                                        selectedCycle === p.billing_cycle ? 'border-[#006d2f] bg-[#25D366]/5' : 'border-[#e0e3e6] bg-white'
                                    }`}
                                >
                                    <div className="text-sm font-semibold text-[#191c1e]">{CYCLE_LABELS[p.billing_cycle] || p.billing_cycle}</div>
                                    {(() => {
                                        const full = Math.round(parseFloat(p.base_amount) * (1 + parseFloat(p.tax_percentage) / 100));
                                        const disc = allCycleDiscounts[p.billing_cycle];
                                        if (disc?.totalDiscountPercent > 0) {
                                            return (
                                                <>
                                                    <div className="text-xs text-[#8e9eab] line-through mt-0.5">₹{full.toLocaleString('en-IN')}</div>
                                                    <div className="text-xs font-bold text-green-600">{disc.totalDiscountPercent}% off</div>
                                                    <div className="text-sm font-bold text-green-600">₹{Math.round(disc.finalAmount).toLocaleString('en-IN')}</div>
                                                </>
                                            );
                                        }
                                        return <div className="text-sm font-semibold text-[#191c1e] mt-0.5">₹{full.toLocaleString('en-IN')}</div>;
                                    })()}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-2xl border border-[#e0e3e6] p-5 mb-4">
                    <h3 className="font-semibold text-[#191c1e] mb-3 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#006d2f]">shopping_bag</span>
                        Order Summary
                    </h3>
                    <div className="flex justify-between text-sm mb-2">
                        <span className="text-[#8e9eab]">Store Address</span>
                        <span className="font-medium text-[#191c1e]">{storeAddress}</span>
                    </div>
                    <div className="flex justify-between text-sm mb-2">
                        <span className="text-[#8e9eab]">Plan</span>
                        <span className="font-medium text-[#191c1e]">{plan.display_name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-[#8e9eab]">Valid For</span>
                        <span className="font-medium text-[#191c1e]">{plan.validity_days} days ({CYCLE_LABELS[plan.billing_cycle] || plan.billing_cycle})</span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#e0e3e6] p-5 mb-4">
                    <h3 className="font-semibold text-[#191c1e] mb-3 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#006d2f]">receipt_long</span>
                        Payment Details
                    </h3>
                    <div className="flex justify-between text-sm mb-2">
                        <span className="text-[#556067]">{CYCLE_LABELS[plan.billing_cycle] || 'Plan'} Fee</span>
                        <span className="text-[#191c1e]">₹{baseAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-sm mb-3 pb-3 border-b border-[#f2f4f7]">
                        <span className="text-[#556067]">GST ({plan.tax_percentage}%)</span>
                        <span className="text-[#191c1e]">
                            ₹{taxAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                    </div>
                    {couponApplied && couponDiscount > 0 && (
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-green-700 flex items-center gap-1">
                                🎟️ Coupon ({couponApplied.code})
                            </span>
                            <span className="text-green-700 font-semibold">
                                -₹{couponDiscount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </span>
                        </div>
                    )}
                    <div className="flex justify-between items-center">
                        <span className="font-semibold text-[#191c1e]">Total Amount</span>
                        <div className="text-right">
                            {(discountInfo?.totalDiscountPercent > 0 || couponDiscount > 0) && (
                                <div className="text-sm text-[#556067] line-through">₹{totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                            )}
                            <span className="text-xl font-bold text-[#006d2f]">₹{finalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                        </div>
                    </div>
                    <div className="mt-3 text-xs text-[#8e9eab] bg-[#f2f4f7] rounded-lg p-2 text-center">
                        That's just ₹{perDay}/day
                    {discountInfo && discountInfo.totalDiscountPercent > 0 && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-xl space-y-1">
                            {discountInfo.isFirstPublish && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-green-700">🎉 First publish discount</span>
                                    <span className="text-green-700 font-semibold">-{discountInfo.baseDiscountPercent}%</span>
                                </div>
                            )}
                            {!discountInfo.isFirstPublish && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-green-700">Loyal tenant discount</span>
                                    <span className="text-green-700 font-semibold">-{discountInfo.baseDiscountPercent}%</span>
                                </div>
                            )}
                            {discountInfo.usableReferrals > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-green-700">Referral bonus ({discountInfo.usableReferrals} referral{discountInfo.usableReferrals > 1 ? 's' : ''})</span>
                                    <span className="text-green-700 font-semibold">-{discountInfo.referralDiscountDisplay}%</span>
                                </div>
                            )}
                            <div className="flex justify-between text-sm font-bold pt-1 border-t border-green-200">
                                <span className="text-green-800">Total savings</span>
                                <span className="text-green-800">₹{discountInfo.discountAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                            </div>
                        </div>
                    )}
                    </div>
                </div>

                {/* Platform Coupon Code */}
                <div className="bg-white rounded-2xl border border-[#e0e3e6] p-5 mb-4">
                    <h3 className="font-semibold text-[#191c1e] mb-3 flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#006d2f]">confirmation_number</span>
                        Have a Coupon Code?
                    </h3>
                    {!couponApplied ? (
                        <>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={couponCode}
                                    onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError(''); }}
                                    onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                                    placeholder="Enter coupon code"
                                    className="flex-1 border border-[#e0e3e6] rounded-xl px-3 py-2.5 text-sm font-mono tracking-widest text-[#191c1e] focus:outline-none focus:border-[#006d2f]"
                                />
                                <button
                                    onClick={handleApplyCoupon}
                                    disabled={!couponCode.trim() || couponValidating}
                                    className="px-4 py-2.5 bg-[#006d2f] text-white text-sm font-semibold rounded-xl hover:brightness-110 disabled:opacity-50 transition-all"
                                >
                                    {couponValidating ? '...' : 'Apply'}
                                </button>
                            </div>
                            {couponError && (
                                <p className="text-xs text-red-500 mt-2">{couponError}</p>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-xl">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-green-700 font-bold text-sm font-mono">{couponApplied.code}</span>
                                    <span className="text-xs text-white bg-green-600 px-2 py-0.5 rounded-full font-semibold">Applied</span>
                                </div>
                                <p className="text-xs text-green-700 mt-0.5">
                                    {couponApplied.name} — {couponApplied.unit === 'percent' ? `${couponApplied.value}% off` : `₹${couponApplied.value} off`}
                                </p>
                            </div>
                            <button
                                onClick={handleRemoveCoupon}
                                className="text-xs text-red-500 hover:text-red-700 font-semibold"
                            >
                                Remove
                            </button>
                        </div>
                    )}
                </div>

                <h4 className="text-xs font-semibold text-[#8e9eab] uppercase tracking-wide mb-2">Select Payment Method</h4>
                {/* UPI — only for test tenants or when gateway is disabled */}
                {(isTestTenant || !pgStatus.enabled) && <button
                    onClick={() => setPaymentMethod('upi')}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 mb-2 transition-all ${
                        paymentMethod === 'upi' ? 'border-[#006d2f] bg-[#25D366]/5' : 'border-[#e0e3e6] bg-white'
                    }`}
                >
                    <span className="flex items-center gap-2 text-sm font-medium text-[#191c1e]">
                        <span className="material-symbols-outlined text-base text-[#556067]">account_balance_wallet</span>
                        UPI
                    </span>
                    {paymentMethod === 'upi' && <span className="material-symbols-outlined text-[#006d2f]">check_circle</span>}
                </button>}

                {/* Cashfree — only if platform has it enabled AND not a test tenant */}
                {pgStatus.enabled && pgStatus.provider === 'cashfree' && !isTestTenant && (
                    <button
                        onClick={() => setPaymentMethod('cashfree')}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 mb-2 transition-all ${
                            paymentMethod === 'cashfree' ? 'border-[#006d2f] bg-[#25D366]/5' : 'border-[#e0e3e6] bg-white'
                        }`}
                    >
                        <span className="flex items-center gap-2 text-sm font-medium text-[#191c1e]">
                            <span className="material-symbols-outlined text-base text-[#556067]">credit_card</span>
                            Cashfree (Cards, UPI, NetBanking)
                        </span>
                        {paymentMethod === 'cashfree' && <span className="material-symbols-outlined text-[#006d2f]">check_circle</span>}
                    </button>
                )}

                <p className="text-xs text-[#8e9eab] text-center mt-4">
                    🔒 Payments powered by Cashfree. Your data is secure.
                </p>

                {terms && (
                    <div className="mt-5 border border-[#e0e3e6] rounded-xl overflow-hidden">
                        <button
                            onClick={() => setTermsExpanded(!termsExpanded)}
                            className="w-full flex items-center justify-between px-4 py-3 bg-[#f7f9fc] text-sm font-semibold text-[#191c1e]"
                        >
                            Terms &amp; Conditions
                            <span className="material-symbols-outlined text-base">
                                {termsExpanded ? 'expand_less' : 'expand_more'}
                            </span>
                        </button>
                        {termsExpanded && (
                            <div className="max-h-64 overflow-y-auto px-4 py-3 text-xs text-[#556067] whitespace-pre-wrap border-t border-[#e0e3e6]">
                                {terms.text}
                            </div>
                        )}
                        <label className="flex items-start gap-2 px-4 py-3 border-t border-[#e0e3e6] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={termsAccepted}
                                onChange={(e) => setTermsAccepted(e.target.checked)}
                                className="mt-0.5"
                            />
                            <span className="text-xs text-[#191c1e]">
                                I have read and agree to the Terms &amp; Conditions, including that I am solely responsible for my store's products, content, and legal compliance.
                            </span>
                        </label>
                    </div>
                )}
            </div>

            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e0e3e6] px-4 py-4 flex justify-between">
                <button
                    onClick={() => navigate(`/store-builder/preview?storeId=${storeId}`)}
                    className="px-6 py-3 bg-[#eceef1] text-[#556067] font-semibold rounded-xl hover:bg-[#d9e4ec] transition-all"
                >
                    Cancel
                </button>
                <button
                    onClick={handlePay}
                    disabled={paying || !termsAccepted}
                    className="px-8 py-3 bg-[#006d2f] text-white font-semibold rounded-xl hover:brightness-110 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                    {paying ? 'Processing...' : 'Confirm & Launch Store'}
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
            </div>
        </div>
    );
};

export default PublishPayment;
