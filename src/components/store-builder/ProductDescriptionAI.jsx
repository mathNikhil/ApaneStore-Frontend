import React from 'react';
import AIWriteButton from './AIWriteButton';

// Plain draft built only from what the tenant already entered. Used when the AI
// service cannot answer, so the button always gives something to start from.
export function buildLocalDraft({ product, categoryName, brandName, city, noun }) {
  const name = String((product && product.name) || '').trim();
  const vars = Array.isArray(product && product.variations) ? product.variations : [];
  const optionNames = vars.map((v) => String((v && v.name) || '').trim()).filter(Boolean).slice(0, 6);
  const sizes = Array.from(new Set(vars.flatMap((v) => (v && v.sizes) || [])
    .map((z) => [z && z.size, z && z.unit].filter((x) => x !== undefined && x !== null && String(x).trim() !== '').join(' '))
    .filter(Boolean))).slice(0, 6);
  const parts = [];
  parts.push(`${name} from ${brandName || 'our store'}${city ? `, ${city}` : ''}.`);
  if (categoryName) parts.push(`Part of our ${categoryName} range.`);
  if (optionNames.length) parts.push(`Available in ${optionNames.join(', ')}.`);
  if (sizes.length) parts.push(`${noun === 'service' ? 'Options' : 'Sizes'}: ${sizes.join(', ')}.`);
  parts.push(noun === 'service' ? 'Book online.' : 'Order online.');
  return parts.join(' ');
}

// Per-product "Write description" button (Step 2). Same button as every other field.
export default function ProductDescriptionAI({ product, categoryName, brandData, storeType, onPick }) {
  const name = String((product && product.name) || '').trim();
  const noun = storeType === 'service' ? 'service' : 'product';
  const brandName = (brandData && (brandData.brandName || brandData.storeName)) || '';

  const facts = () => {
    const vars = Array.isArray(product && product.variations) ? product.variations : [];
    const optionNames = vars.map((v) => String((v && v.name) || '').trim()).filter(Boolean).slice(0, 6);
    const sizes = vars.flatMap((v) => (v && v.sizes) || [])
      .map((z) => [z && z.size, z && z.unit].filter((x) => x !== undefined && x !== null && String(x).trim() !== '').join(' '))
      .filter(Boolean).slice(0, 6);
    return [
      categoryName ? `Category: ${categoryName}` : '',
      optionNames.length ? `Options: ${optionNames.join(', ')}` : '',
      sizes.length ? `Available sizes: ${sizes.join(', ')}` : '',
      'Use only these facts. Do not invent materials, ingredients, certifications, offers, delivery promises or claims. Write in simple, natural English a shop owner would say, no hype.',
    ].filter(Boolean).join('. ');
  };

  return (
    <AIWriteButton
      type="product_description"
      label="Write description"
      disabled={!name}
      disabledHint={`Add a ${noun} name first.`}
      getInput={() => ({
        productName: name,
        businessType: (brandData && (brandData.businessType || brandData.businessCategory)) || categoryName || '',
        businessName: brandName,
        extraContext: facts(),
      })}
      fallback={() => [buildLocalDraft({ product, categoryName, brandName, city: '', noun })]}
      onPick={onPick}
    />
  );
}
