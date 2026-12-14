// Central list of store types and what each can do.
// Screens ask for a capability (can this store rent?), not for a type name.
// Mirror of backend src/config/storeTypes.js — keep the two in step.

export const STORE_TYPES = {
  product: { label: 'Product Store', icon: '🛍️', desc: 'Sell physical goods with cart & delivery',
             capabilities: { buy: true, rent: false, booking: false } },
  service: { label: 'Service Store', icon: '💆', desc: 'Offer appointments, sessions or home visits',
             capabilities: { buy: false, rent: false, booking: true } },
  rental:  { label: 'Rent & Sell Store', icon: '🔑', desc: 'Customers can rent or buy the same product, by hour, day, week or month',
             capabilities: { buy: true, rent: true, booking: false } },
};

// Rental is hidden in the builder until this is switched on at build time.
export const RENTAL_ENABLED = String(import.meta.env.VITE_RENTAL_STORE || '').toLowerCase() === 'true';

export function normalizeStoreType(type) {
  return Object.prototype.hasOwnProperty.call(STORE_TYPES, type) ? type : 'product';
}

export function getCapabilities(type) {
  return { ...STORE_TYPES[normalizeStoreType(type)].capabilities };
}

export function can(type, capability) {
  return !!getCapabilities(type)[capability];
}

// Types a tenant may pick in the builder right now. A store that is already
// rental keeps seeing it even if the switch is later turned off.
export function selectableStoreTypes(currentType) {
  return Object.keys(STORE_TYPES).filter(t => t !== 'rental' || RENTAL_ENABLED || currentType === 'rental');
}
