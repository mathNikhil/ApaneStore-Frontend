import React from 'react';

// Grey, labelled stand-in shown before the tenant has named their store.
// Same block order as the real storefront home page, so when the real
// preview takes over nothing seems to jump. Purely visual.
const Grey = ({ className = '', children }) => (
    <div className={`bg-[#e0e3e6] text-[#556067] rounded-lg flex items-center justify-center text-center ${className}`}>
        {children}
    </div>
);

const PreviewWireframe = ({ className = '', style = {} }) => (
    <div className={`flex flex-col bg-white ${className}`} style={style} aria-label="Store preview placeholder">
        <div className="flex items-center gap-3 px-4 h-14 flex-shrink-0 border-b border-[#e0e3e6]">
            <Grey className="w-9 h-9 rounded-full flex-shrink-0 text-[9px]">Logo</Grey>
            <Grey className="h-7 px-3 text-[11px] font-medium">Logo + store name</Grey>
            <div className="flex-1" />
            <Grey className="w-7 h-7 rounded-full" />
        </div>

        <div className="flex-1 overflow-hidden px-4 py-3 flex flex-col gap-3">
            <Grey className="h-28 flex-shrink-0 flex-col gap-1">
                <span className="text-sm font-semibold">Hero banner</span>
                <span className="text-xs">Add a banner image and headline</span>
            </Grey>

            <div className="flex gap-2 flex-shrink-0">
                {['Category', 'Category', 'Category'].map((c, i) => (
                    <Grey key={i} className="h-7 px-3 rounded-full text-[11px]">{c}</Grey>
                ))}
            </div>

            <Grey className="h-6 w-28 text-xs font-semibold self-start flex-shrink-0">Products</Grey>

            <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex flex-col gap-1.5">
                        <Grey className="h-24 text-[11px]">Product photo</Grey>
                        <Grey className="h-5 w-4/5 text-[11px] justify-start px-2">Product name</Grey>
                        <Grey className="h-5 w-2/5 text-[11px] justify-start px-2">Price</Grey>
                    </div>
                ))}
            </div>
        </div>

        <div className="flex-shrink-0 h-14 border-t border-[#e0e3e6] flex items-center justify-around px-2">
            {['Home', 'Cart', 'Orders', 'Profile'].map((t) => (
                <Grey key={t} className="h-7 px-3 text-[11px] bg-transparent">{t}</Grey>
            ))}
        </div>
    </div>
);

export default PreviewWireframe;
