import AIWriteButton from './AIWriteButton';
import { showSuccess, showError } from '../../utils/toast';
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStoreBuilder } from '../../Context/StoreBuilderContext';
import StoreBuilderLayout from './StoreBuilderLayout';
import Card from '../Common/Card';
import Input from '../Common/Input';
import imageService from '../../services/imageService';
import { STORE_TYPES, selectableStoreTypes } from '../../utils/storeTypes';

// ✅ HSL Color Picker bottom sheet component
const HslColorPicker = ({ label, colorKey, value, hsl, onHslChange, onChange, onClose, hexToHsl, hslToHex }) => {
  const previewHex = hslToHex(hsl.h, hsl.s, hsl.l);
  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-t-3xl w-full max-w-sm shadow-2xl"
        style={{ paddingBottom: 'max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 80px))' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#e0e3e6]" />
        </div>

        <div className="px-5 pt-2 pb-2">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full shadow-inner border border-black/10 transition-colors" style={{ backgroundColor: previewHex }} />
              <span className="font-semibold text-[#191c1e] text-base">{label}</span>
            </div>
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-full bg-[#f0f2f0] text-[#556067] text-sm font-bold">✕</button>
          </div>

          {/* SL panel — saturation (x) × lightness (y) */}
          <div
            className="relative w-full rounded-2xl mb-3 cursor-crosshair"
            style={{
              height: 160,
              background: `linear-gradient(to bottom, rgba(255,255,255,1), rgba(255,255,255,0) 50%, rgba(0,0,0,1)), linear-gradient(to right, hsl(${hsl.h},0%,50%) 0%, hsl(${hsl.h},100%,50%) 100%)`,
            }}
            onPointerDown={e => {
              const rect = e.currentTarget.getBoundingClientRect();
              const move = ev => {
                const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
                const y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
                const s = Math.round(x * 100);
                const l = Math.round((1 - y) * (100 - Math.abs(s - 50)) / 100 * 100 + (1 - y) * Math.max(0, s - 50) / 100 * 0);
                const lightness = Math.round(100 - y * (50 + s / 2));
                const newHsl = { ...hsl, s, l: Math.max(0, Math.min(100, lightness)) };
                onHslChange(newHsl);
                onChange(colorKey, hslToHex(newHsl.h, newHsl.s, newHsl.l));
              };
              move(e);
              window.addEventListener('pointermove', move);
              window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), { once: true });
            }}
          >
            {/* crosshair */}
            <div
              className="absolute w-4 h-4 rounded-full border-2 border-white shadow-md pointer-events-none"
              style={{
                left: `${hsl.s}%`,
                top: `${100 - Math.min(100, (hsl.l / (100 - hsl.s / 2)) * 100)}%`,
                transform: 'translate(-50%,-50%)',
                backgroundColor: previewHex,
              }}
            />
          </div>

          {/* Hue slider */}
          <div className="mb-3">
            <div className="text-[10px] text-[#556067] uppercase tracking-wider font-medium mb-1.5">Hue</div>
            <div className="relative h-5 flex items-center">
              <div className="absolute inset-x-0 rounded-full pointer-events-none" style={{ background: 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)', height: 10, top: 5, borderRadius: 99 }} />
              <input
                type="range" min="0" max="360" value={hsl.h}
                onChange={e => {
                  const newHsl = { ...hsl, h: parseInt(e.target.value) };
                  onHslChange(newHsl);
                  onChange(colorKey, hslToHex(newHsl.h, newHsl.s, newHsl.l));
                }}
                className="color-picker-range relative w-full h-5 appearance-none bg-transparent cursor-pointer"
              />
            </div>
          </div>

          {/* Lightness slider */}
          <div className="mb-4">
            <div className="text-[10px] text-[#556067] uppercase tracking-wider font-medium mb-1.5">Lightness</div>
            <div className="relative h-5 flex items-center">
              <div className="absolute inset-x-0 rounded-full pointer-events-none" style={{ background: `linear-gradient(to right, #000, hsl(${hsl.h},100%,50%), #fff)`, height: 10, top: 5, borderRadius: 99 }} />
              <input
                type="range" min="0" max="100" value={hsl.l}
                onChange={e => {
                  const newHsl = { ...hsl, l: parseInt(e.target.value) };
                  onHslChange(newHsl);
                  onChange(colorKey, hslToHex(newHsl.h, newHsl.s, newHsl.l));
                }}
                className="color-picker-range relative w-full h-5 appearance-none bg-transparent cursor-pointer"
              />
            </div>
          </div>

          {/* Hex + Done row */}
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl border border-[#e0e3e6] shrink-0 shadow-inner" style={{ backgroundColor: previewHex }} />
            <input
              type="text"
              value={value}
              onChange={e => {
                const v = e.target.value;
                if (/^#[0-9A-Fa-f]{0,6}$/.test(v)) {
                  onChange(colorKey, v);
                  if (v.length === 7) onHslChange(hexToHsl(v));
                }
              }}
              className="flex-1 border border-[#bbcbb9] rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#006d2f] bg-white"
              placeholder="#000000"
              maxLength={7}
            />
            <button
              onClick={onClose}
              className="bg-[#006d2f] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow"
            >Done</button>
          </div>
        </div>
      </div>
    </div>
  );
};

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

// ✅ New brand color system (see design discussion): Tertiary and Element
// removed (they were unused across the real storefront), Font split into
// Header/Body, Secondary repurposed from "muted text" to "default/inactive
// state of toggles, checkboxes, progress bars" (muted text now comes from
// Font Body instead).

const BRAND_THEMES = [
  { name: 'Custom', emoji: '🎨' },
  { name: 'Forest', emoji: '🌿', colors: { primary: '#25D366', secondary: '#A8ADB3', background: '#FFFFFF', button: '#25D366', buttonLabel: '#005523', fontHeader: '#191C1E', fontBody: '#556067' } },
  { name: 'Ocean', emoji: '🌊', colors: { primary: '#0077B6', secondary: '#6DD5EA', background: '#F0F8FF', button: '#0077B6', buttonLabel: '#FFFFFF', fontHeader: '#03045E', fontBody: '#0096C7' } },
  { name: 'Sunset', emoji: '🌅', colors: { primary: '#FF6B35', secondary: '#FFB899', background: '#FFF8F5', button: '#FF6B35', buttonLabel: '#FFFFFF', fontHeader: '#2D1A0E', fontBody: '#7A3B1E' } },
  { name: 'Midnight', emoji: '🌙', colors: { primary: '#6C63FF', secondary: '#2D2B55', background: '#0F0F1A', button: '#6C63FF', buttonLabel: '#FFFFFF', fontHeader: '#FFFFFF', fontBody: '#B0AAFF' } },
  { name: 'Rose', emoji: '🌸', colors: { primary: '#E91E8C', secondary: '#F5A8D8', background: '#FFF5F9', button: '#E91E8C', buttonLabel: '#FFFFFF', fontHeader: '#4A0028', fontBody: '#9C2666' } },
  { name: 'Earth', emoji: '🪵', colors: { primary: '#8B4513', secondary: '#C9A882', background: '#FAF7F2', button: '#8B4513', buttonLabel: '#FFFFFF', fontHeader: '#2C1A0E', fontBody: '#6B4226' } },
  { name: 'Royal', emoji: '👑', colors: { primary: '#7B2FBE', secondary: '#C9A8FF', background: '#FAF7FF', button: '#7B2FBE', buttonLabel: '#FFFFFF', fontHeader: '#2D0063', fontBody: '#6B21A8' } },
  { name: 'Mint', emoji: '🍃', colors: { primary: '#00B894', secondary: '#7ADEC8', background: '#F5FFFD', button: '#00B894', buttonLabel: '#003D30', fontHeader: '#003D30', fontBody: '#2D7A6A' } },
  { name: 'Candy', emoji: '🍬', colors: { primary: '#FF4D8D', secondary: '#FF8BBB', background: '#FFF0F6', button: '#FF4D8D', buttonLabel: '#FFFFFF', fontHeader: '#3D0020', fontBody: '#A3004E' } },
  { name: 'Slate', emoji: '🩶', colors: { primary: '#475569', secondary: '#9AAFC4', background: '#F8FAFC', button: '#475569', buttonLabel: '#FFFFFF', fontHeader: '#0F172A', fontBody: '#64748B' } },
  { name: 'Saffron', emoji: '🟡', colors: { primary: '#F59E0B', secondary: '#FDD87A', background: '#FFFBEB', button: '#F59E0B', buttonLabel: '#451A03', fontHeader: '#1C1400', fontBody: '#92400E' } },
  { name: 'Arctic', emoji: '❄️', colors: { primary: '#38BDF8', secondary: '#7DD3FC', background: '#F0F9FF', button: '#38BDF8', buttonLabel: '#0C2A40', fontHeader: '#0C2A40', fontBody: '#0369A1' } },
  { name: 'Olive', emoji: '🫒', colors: { primary: '#65A30D', secondary: '#BEF264', background: '#F7FEE7', button: '#65A30D', buttonLabel: '#1A2E05', fontHeader: '#1A2E05', fontBody: '#3F6212' } },
  { name: 'Crimson', emoji: '🔴', colors: { primary: '#DC143C', secondary: '#FF9AA8', background: '#FFF8F9', button: '#DC143C', buttonLabel: '#FFFFFF', fontHeader: '#3D0010', fontBody: '#9B0E2A' } },
  { name: 'Dusk', emoji: '🌆', colors: { primary: '#C084FC', secondary: '#D4AAFF', background: '#FAF5FF', button: '#A855F7', buttonLabel: '#FFFFFF', fontHeader: '#3B0764', fontBody: '#7C3AED' } },
  // ── FASHION ──
  { name: 'Noir Light', emoji: '🖤', colors: { primary: '#1A1A1A', secondary: '#888888', background: '#FFFFFF', button: '#1A1A1A', buttonLabel: '#FFFFFF', fontHeader: '#000000', fontBody: '#555555' } },
  { name: 'Noir Dark', emoji: '🖤', colors: { primary: '#E0E0E0', secondary: '#666666', background: '#121212', button: '#E0E0E0', buttonLabel: '#121212', fontHeader: '#FFFFFF', fontBody: '#AAAAAA' } },
  { name: 'Blush Light', emoji: '🩷', colors: { primary: '#C9727A', secondary: '#F5C5C8', background: '#FFF0F2', button: '#C9727A', buttonLabel: '#FFFFFF', fontHeader: '#4A1A1D', fontBody: '#8B4A50' } },
  { name: 'Blush Dark', emoji: '🩷', colors: { primary: '#FF9AA2', secondary: '#8B3A42', background: '#2A1015', button: '#FF9AA2', buttonLabel: '#2A1015', fontHeader: '#FFD0D5', fontBody: '#CC7A82' } },
  { name: 'Denim Light', emoji: '👖', colors: { primary: '#1E3A5F', secondary: '#7A9CC0', background: '#F0F4F8', button: '#1E3A5F', buttonLabel: '#FFFFFF', fontHeader: '#0D1B2A', fontBody: '#3D5A7A' } },
  { name: 'Denim Dark', emoji: '👖', colors: { primary: '#5B8DB8', secondary: '#2A4A6B', background: '#0D1B2A', button: '#5B8DB8', buttonLabel: '#0D1B2A', fontHeader: '#B8D4EC', fontBody: '#7AAAD0' } },
  { name: 'Gold Light', emoji: '✨', colors: { primary: '#B8860B', secondary: '#FFD700', background: '#FFF8E7', button: '#B8860B', buttonLabel: '#3D2A00', fontHeader: '#3D2A00', fontBody: '#7A5C00' } },
  { name: 'Gold Dark', emoji: '✨', colors: { primary: '#FFD700', secondary: '#8B6500', background: '#1A1400', button: '#FFD700', buttonLabel: '#1A1400', fontHeader: '#FFE566', fontBody: '#C8A000' } },
  { name: 'Ivory Light', emoji: '🤍', colors: { primary: '#C8A882', secondary: '#E8D5B7', background: '#FDFAF6', button: '#A67C52', buttonLabel: '#3D2B1F', fontHeader: '#2C1A0E', fontBody: '#6B4226' } },
  { name: 'Ivory Dark', emoji: '🤍', colors: { primary: '#D4B896', secondary: '#6B4C30', background: '#1A1008', button: '#D4B896', buttonLabel: '#1A1008', fontHeader: '#F0E0CC', fontBody: '#AA8866' } },
  { name: 'Neon Light', emoji: '⚡', colors: { primary: '#CC00CC', secondary: '#00CCCC', background: '#F5F0FF', button: '#CC00CC', buttonLabel: '#FFFFFF', fontHeader: '#330033', fontBody: '#660066' } },
  { name: 'Neon Dark', emoji: '⚡', colors: { primary: '#FF00FF', secondary: '#00FFFF', background: '#0A0A0A', button: '#FF00FF', buttonLabel: '#000000', fontHeader: '#FFFFFF', fontBody: '#CCCCCC' } },
  { name: 'Khaki Light', emoji: '🪖', colors: { primary: '#556B2F', secondary: '#8B9D6A', background: '#F5F0EA', button: '#556B2F', buttonLabel: '#FFFFFF', fontHeader: '#1A2209', fontBody: '#3D4E22' } },
  { name: 'Khaki Dark', emoji: '🪖', colors: { primary: '#8BA05A', secondary: '#3D4E22', background: '#111A05', button: '#8BA05A', buttonLabel: '#111A05', fontHeader: '#C8D8A0', fontBody: '#7A9050' } },
  { name: 'Coral Light', emoji: '🪸', colors: { primary: '#FF6B35', secondary: '#FFB347', background: '#FFF5EE', button: '#FF6B35', buttonLabel: '#FFFFFF', fontHeader: '#3D1500', fontBody: '#7A3500' } },
  { name: 'Coral Dark', emoji: '🪸', colors: { primary: '#FF8C5A', secondary: '#994000', background: '#1A0800', button: '#FF8C5A', buttonLabel: '#1A0800', fontHeader: '#FFCCAA', fontBody: '#CC6633' } },
  { name: 'Zari Light', emoji: '🪡', colors: { primary: '#8B1A4A', secondary: '#D4648A', background: '#FFF0F5', button: '#8B1A4A', buttonLabel: '#FFE4F0', fontHeader: '#3D0020', fontBody: '#6B0035' } },
  { name: 'Zari Dark', emoji: '🪡', colors: { primary: '#D4648A', secondary: '#5C0D30', background: '#1A0010', button: '#D4648A', buttonLabel: '#1A0010', fontHeader: '#FFB8D4', fontBody: '#AA4466' } },
  { name: 'Indigo Light', emoji: '💙', colors: { primary: '#1C3557', secondary: '#D4AF37', background: '#F5F0FF', button: '#1C3557', buttonLabel: '#D4AF37', fontHeader: '#0D1B2A', fontBody: '#3D5A7A' } },
  { name: 'Indigo Dark', emoji: '💙', colors: { primary: '#4A7AAA', secondary: '#C8A030', background: '#080D14', button: '#4A7AAA', buttonLabel: '#C8A030', fontHeader: '#B0CCE8', fontBody: '#7AAAC8' } },
  // ── FOOD ──
  { name: 'Spice Light', emoji: '🌶️', colors: { primary: '#D4380D', secondary: '#FF9A6C', background: '#FFF7F0', button: '#D4380D', buttonLabel: '#FFFFFF', fontHeader: '#3D0C00', fontBody: '#873800' } },
  { name: 'Spice Dark', emoji: '🌶️', colors: { primary: '#FF6B3A', secondary: '#882200', background: '#1A0500', button: '#FF6B3A', buttonLabel: '#1A0500', fontHeader: '#FFCCAA', fontBody: '#CC5522' } },
  { name: 'Fresh Light', emoji: '🥗', colors: { primary: '#2D7A3A', secondary: '#7AC47F', background: '#F0FFF2', button: '#2D7A3A', buttonLabel: '#FFFFFF', fontHeader: '#092B00', fontBody: '#237804' } },
  { name: 'Fresh Dark', emoji: '🥗', colors: { primary: '#5AAA66', secondary: '#1A4422', background: '#050F06', button: '#5AAA66', buttonLabel: '#050F06', fontHeader: '#AADDAA', fontBody: '#448855' } },
  { name: 'Cocoa Light', emoji: '☕', colors: { primary: '#6F4E37', secondary: '#C49A6C', background: '#FDF8F3', button: '#6F4E37', buttonLabel: '#FFF8F0', fontHeader: '#2C1A0A', fontBody: '#8B6347' } },
  { name: 'Cocoa Dark', emoji: '☕', colors: { primary: '#C49A6C', secondary: '#4A3020', background: '#140A02', button: '#C49A6C', buttonLabel: '#140A02', fontHeader: '#E8CCAA', fontBody: '#AA8855' } },
  { name: 'Mango Light', emoji: '🥭', colors: { primary: '#E07B00', secondary: '#FFD166', background: '#FFFBE6', button: '#E07B00', buttonLabel: '#FFFFFF', fontHeader: '#3D2000', fontBody: '#7A4400' } },
  { name: 'Mango Dark', emoji: '🥭', colors: { primary: '#FFB347', secondary: '#8B4A00', background: '#1A0F00', button: '#FFB347', buttonLabel: '#1A0F00', fontHeader: '#FFDD99', fontBody: '#CC8822' } },
  { name: 'Tomato Light', emoji: '🍕', colors: { primary: '#C0392B', secondary: '#E8876A', background: '#FFF8F7', button: '#C0392B', buttonLabel: '#FFFFFF', fontHeader: '#3D0000', fontBody: '#7A1A0A' } },
  { name: 'Tomato Dark', emoji: '🍕', colors: { primary: '#FF6B5B', secondary: '#880022', background: '#1A0000', button: '#FF6B5B', buttonLabel: '#1A0000', fontHeader: '#FFBBAA', fontBody: '#CC4433' } },
  { name: 'Matcha Light', emoji: '🍵', colors: { primary: '#3A6B4A', secondary: '#86C29A', background: '#F0FFF4', button: '#3A6B4A', buttonLabel: '#FFFFF0', fontHeader: '#0D2B16', fontBody: '#2D5A3D' } },
  { name: 'Matcha Dark', emoji: '🍵', colors: { primary: '#66AA7A', secondary: '#224433', background: '#060F08', button: '#66AA7A', buttonLabel: '#060F08', fontHeader: '#AADDBB', fontBody: '#558866' } },
  { name: 'Saffron Light', emoji: '🫖', colors: { primary: '#C47E17', secondary: '#E8B96A', background: '#FFF9F0', button: '#8B5A00', buttonLabel: '#FFF3E0', fontHeader: '#3D2200', fontBody: '#7A4400' } },
  { name: 'Saffron Dark', emoji: '🫖', colors: { primary: '#E8A030', secondary: '#6B3A00', background: '#140C00', button: '#E8A030', buttonLabel: '#140C00', fontHeader: '#FFCC77', fontBody: '#CC8822' } },
  { name: 'Berry Light', emoji: '🫐', colors: { primary: '#6A1E8A', secondary: '#B87AC4', background: '#FDF5FF', button: '#6A1E8A', buttonLabel: '#FFE8FF', fontHeader: '#2D0040', fontBody: '#5C1A7A' } },
  { name: 'Berry Dark', emoji: '🫐', colors: { primary: '#AA55CC', secondary: '#440055', background: '#0D0014', button: '#AA55CC', buttonLabel: '#0D0014', fontHeader: '#DDAAEE', fontBody: '#9944BB' } },
  { name: 'Turmeric Light', emoji: '💛', colors: { primary: '#C8A000', secondary: '#E8D060', background: '#FFFDF0', button: '#A07800', buttonLabel: '#2D2000', fontHeader: '#1A1400', fontBody: '#5A4400' } },
  { name: 'Turmeric Dark', emoji: '💛', colors: { primary: '#E8C840', secondary: '#665500', background: '#100E00', button: '#E8C840', buttonLabel: '#100E00', fontHeader: '#FFEE99', fontBody: '#BBAA22' } },
  { name: 'Burgundy Light', emoji: '🍷', colors: { primary: '#6B1A26', secondary: '#A0536A', background: '#FFF5F7', button: '#6B1A26', buttonLabel: '#FFE8EC', fontHeader: '#2D0008', fontBody: '#5C1A22' } },
  { name: 'Burgundy Dark', emoji: '🍷', colors: { primary: '#AA4455', secondary: '#440010', background: '#120006', button: '#AA4455', buttonLabel: '#120006', fontHeader: '#DDAAAA', fontBody: '#993344' } },
  // ── TOYS ──
  { name: 'Playful Light', emoji: '🎮', colors: { primary: '#E63900', secondary: '#FFB347', background: '#FFFDE7', button: '#E63900', buttonLabel: '#FFFFFF', fontHeader: '#3D0A00', fontBody: '#7A2200' } },
  { name: 'Playful Dark', emoji: '🎮', colors: { primary: '#FF6633', secondary: '#CC6600', background: '#1A0A00', button: '#FF6633', buttonLabel: '#1A0A00', fontHeader: '#FFCCAA', fontBody: '#FF9955' } },
  { name: 'Rainbow Light', emoji: '🌈', colors: { primary: '#E91E63', secondary: '#FF9800', background: '#FFF8FF', button: '#E91E63', buttonLabel: '#FFFFFF', fontHeader: '#3D0020', fontBody: '#7A0035' } },
  { name: 'Rainbow Dark', emoji: '🌈', colors: { primary: '#FF6699', secondary: '#FF8800', background: '#1A0010', button: '#FF6699', buttonLabel: '#1A0010', fontHeader: '#FFBBDD', fontBody: '#FF4488' } },
  { name: 'Sky Light', emoji: '🚀', colors: { primary: '#0A1172', secondary: '#4FC3F7', background: '#E8F4FD', button: '#0A1172', buttonLabel: '#E0F7FF', fontHeader: '#000530', fontBody: '#0A2B6B' } },
  { name: 'Sky Dark', emoji: '🚀', colors: { primary: '#4488CC', secondary: '#112255', background: '#020510', button: '#4488CC', buttonLabel: '#020510', fontHeader: '#AACCEE', fontBody: '#3377BB' } },
  { name: 'Jungle Light', emoji: '🦁', colors: { primary: '#1B5E20', secondary: '#F9A825', background: '#F1F8E9', button: '#1B5E20', buttonLabel: '#FFFDE7', fontHeader: '#002200', fontBody: '#2E7D32' } },
  { name: 'Jungle Dark', emoji: '🦁', colors: { primary: '#44AA44', secondary: '#CC8800', background: '#030F03', button: '#44AA44', buttonLabel: '#030F03', fontHeader: '#AADDAA', fontBody: '#338833' } },
  { name: 'Bubblegum Light', emoji: '🩵', colors: { primary: '#E91E8C', secondary: '#F8BBD9', background: '#FFF0F8', button: '#E91E8C', buttonLabel: '#FFFFFF', fontHeader: '#3D0030', fontBody: '#7A005A' } },
  { name: 'Bubblegum Dark', emoji: '🩵', colors: { primary: '#FF55AA', secondary: '#880044', background: '#160008', button: '#FF55AA', buttonLabel: '#160008', fontHeader: '#FFBBDD', fontBody: '#CC3388' } },
  { name: 'Brick Light', emoji: '🟥', colors: { primary: '#B71C1C', secondary: '#FFD600', background: '#FFF8F8', button: '#B71C1C', buttonLabel: '#FFFF99', fontHeader: '#3D0000', fontBody: '#7A0000' } },
  { name: 'Brick Dark', emoji: '🟥', colors: { primary: '#EE4444', secondary: '#AA9900', background: '#140000', button: '#EE4444', buttonLabel: '#140000', fontHeader: '#FFAAAA', fontBody: '#CC3333' } },
  { name: 'Superhero Light', emoji: '⚡', colors: { primary: '#1A237E', secondary: '#E53935', background: '#EEF0FF', button: '#1A237E', buttonLabel: '#FFE0E0', fontHeader: '#000030', fontBody: '#1A237E' } },
  { name: 'Superhero Dark', emoji: '⚡', colors: { primary: '#4455CC', secondary: '#CC2222', background: '#050510', button: '#4455CC', buttonLabel: '#050510', fontHeader: '#AABBEE', fontBody: '#3344AA' } },
  { name: 'Rajput Light', emoji: '🏰', colors: { primary: '#7B0000', secondary: '#C8960C', background: '#FFF8F0', button: '#7B0000', buttonLabel: '#FFF3CC', fontHeader: '#2D0000', fontBody: '#5C2800' } },
  { name: 'Rajput Dark', emoji: '🏰', colors: { primary: '#CC2222', secondary: '#AA7700', background: '#140000', button: '#CC2222', buttonLabel: '#140000', fontHeader: '#FFAAAA', fontBody: '#AA3300' } },
  { name: 'Carousel Light', emoji: '🎠', colors: { primary: '#B07D62', secondary: '#D4B896', background: '#FDF5EE', button: '#8A5C42', buttonLabel: '#FFF8F2', fontHeader: '#3D2010', fontBody: '#6B4030' } },
  { name: 'Carousel Dark', emoji: '🎠', colors: { primary: '#D4AA88', secondary: '#6B4030', background: '#120A04', button: '#D4AA88', buttonLabel: '#120A04', fontHeader: '#EED4BB', fontBody: '#BB8866' } },
  { name: 'Warli Light', emoji: '🎨', colors: { primary: '#5D3A1A', secondary: '#D2691E', background: '#FFF8F0', button: '#5D3A1A', buttonLabel: '#FDEBD0', fontHeader: '#1A0A00', fontBody: '#4A2508' } },
  { name: 'Warli Dark', emoji: '🎨', colors: { primary: '#C87A3A', secondary: '#442210', background: '#0F0700', button: '#C87A3A', buttonLabel: '#0F0700', fontHeader: '#EEBB88', fontBody: '#AA6633' } }
];

const DEFAULT_BRAND_COLORS = {
  primary: '#25D366',
  secondary: '#A8ADB3',
  background: '#FFFFFF',
  button: '#25D366',
  buttonLabel: '#005523',
  fontHeader: '#191C1E',
  fontBody: '#556067',
};

// Merges saved brand colors with the new defaults. Existing stores saved
// before this change have the OLD shape (font/tertiary/element) — this
// migrates `font` -> `fontHeader` so nobody's saved header color silently
// resets, while tertiary/element are just left unused (harmless) rather
// than requiring a data migration.
const normalizeBrandColors = (saved) => {
  if (!saved) return { ...DEFAULT_BRAND_COLORS };
  return {
    ...DEFAULT_BRAND_COLORS,
    ...saved,
    fontHeader: saved.fontHeader || saved.font || DEFAULT_BRAND_COLORS.fontHeader,
  };
};

const Step1_BrandSetup = () => {
  const navigate = useNavigate();
  // ✅ FIX: Use `currentStoreId` and `tenantId` from context
  const { brandData, setBrandData, currentStoreId, tenantId, saveStore, storeType, setStoreType } = useStoreBuilder();
  const [validationError, setValidationError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // ✅ FIX: Prevent the button from working if IDs aren't loaded yet
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // ✅ FIX: Only require tenantId, not currentStoreId. A brand-new store
    // legitimately has no currentStoreId until the first save creates one —
    // requiring it here meant new store creation could never become "ready"
    // and Continue would be permanently blocked for first-time tenants.
    if (tenantId) {
      setIsReady(true);
    } else {
      setIsReady(false);
    }
  }, [currentStoreId, tenantId]);

  // Load from context on mount
  const [formData, setFormData] = useState({
    brandName: brandData.brandName || '',
    tagline: brandData.tagline || '',
    colors: normalizeBrandColors(brandData.brandColors),
    typography: {
      headingFont: brandData.headingFont || 'Inter',
      bodyFont: brandData.bodyFont || 'Inter',
      baseFontSize: brandData.baseFontSize || '16px',
    },
  });

  const [logoData, setLogoData] = useState(null);
  const [logoPreview, setLogoPreview] = useState(brandData.logoUrl || null);
  const [faviconData, setFaviconData] = useState(null);
  const [faviconPreview, setFaviconPreview] = useState(brandData.faviconUrl || null);
  const faviconInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const fontInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // ── Nav Tabs ──────────────────────────────────────────────────────────────
  const isServiceStore = (storeType || 'product') === 'service';
  const DEFAULT_NAV_TABS = [
    { id: 'home',    label: 'Home',                              icon: 'home',          customIcon: null },
    { id: 'cart',    label: isServiceStore ? 'Service' : 'Cart', icon: isServiceStore ? 'spa' : 'shopping_cart', customIcon: null },
    { id: 'orders',  label: isServiceStore ? 'Booking' : 'Orders', icon: isServiceStore ? 'event_note' : 'receipt_long', customIcon: null },
    { id: 'profile', label: 'Profile',                           icon: 'person',        customIcon: null },
  ];
  const [navTabs, setNavTabsLocal] = useState(brandData.navTabs || DEFAULT_NAV_TABS);
  const [tabDragging, setTabDragging] = useState(null); // index being dragged
  const [tabDragOver, setTabDragOver] = useState(null); // index hovered
  const navIconRefs = useRef([]);

  // Keep brandData in sync whenever navTabs changes
  useEffect(() => {
    setBrandData(prev => ({ ...prev, navTabs }));
  }, [navTabs, setBrandData]);

  // Helper: apply service/product overrides to the two dynamic tabs.
  // Skips tabs that have a customIcon (admin intentionally set their own icon).
  const applyStoreTypeToTabs = useCallback((tabs, isService) => {
    return tabs.map(t => {
      if (t.id === 'cart' && !t.customIcon)
        return { ...t, label: isService ? 'Service' : 'Cart', icon: isService ? 'spa' : 'shopping_cart' };
      if (t.id === 'orders' && !t.customIcon)
        return { ...t, label: isService ? 'Booking' : 'Orders', icon: isService ? 'event_note' : 'receipt_long' };
      return t;
    });
  }, []);

  // When tenant switches store type, update the two dynamic tab labels/icons immediately.
  useEffect(() => {
    setNavTabsLocal(prev => applyStoreTypeToTabs(prev, isServiceStore));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isServiceStore]);

  // Re-hydrate navTabs when an existing store loads, applying store type overrides.
  useEffect(() => {
    if (currentStoreId && brandData.navTabs) {
      setNavTabsLocal(applyStoreTypeToTabs(brandData.navTabs, isServiceStore));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStoreId]);

  const updateNavTab = (index, patch) => {
    setNavTabsLocal(prev => prev.map((t, i) => i === index ? { ...t, ...patch } : t));
  };

  const processNavIconFile = (file, index) => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showError('Icon must be PNG, JPG or WebP.');
      return;
    }
    if (file.size > 100 * 1024) {
      showError('Icon file too large. Maximum 100 KB.');
      return;
    }
    // Resize to 32×32 (2× for retina) using canvas, store as data URL
    const img = new Image();
    const reader = new FileReader();
    reader.onload = (ev) => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 32, 32);
        const dataUrl = canvas.toDataURL('image/png');
        updateNavTab(index, { customIcon: dataUrl });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Drag-to-reorder for nav tabs
  const handleTabDragStart = (e, index) => {
    setTabDragging(index);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleTabDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setTabDragOver(index);
  };
  const handleTabDrop = (e, dropIndex) => {
    e.preventDefault();
    if (tabDragging === null || tabDragging === dropIndex) return;
    setNavTabsLocal(prev => {
      const updated = [...prev];
      const [moved] = updated.splice(tabDragging, 1);
      updated.splice(dropIndex, 0, moved);
      return updated;
    });
    setTabDragging(null);
    setTabDragOver(null);
  };
  const handleTabDragEnd = () => {
    setTabDragging(null);
    setTabDragOver(null);
  };
  // ─────────────────────────────────────────────────────────────────────────

  // ✅ FIX: Re-hydrate the form once loadStore() actually finishes.
  // formData/logoPreview above are only captured once at mount, but loadStore()
  // is async and often hasn't resolved yet when this component first mounts —
  // so editing an existing store showed blank/default values. currentStoreId
  // only changes once loadStore's response has landed, so syncing on it here
  // (instead of on brandData) picks up the real data without looping against
  // the formData -> context effect below.
  useEffect(() => {
    if (currentStoreId) {
      setFormData({
        brandName: brandData.brandName || '',
        tagline: brandData.tagline || '',
        colors: normalizeBrandColors(brandData.brandColors),
        typography: {
          headingFont: brandData.headingFont || 'Inter',
          bodyFont: brandData.bodyFont || 'Inter',
          baseFontSize: brandData.baseFontSize || '16px',
        },
      });
      setLogoPreview(brandData.logoUrl || null);
      setFaviconPreview(brandData.faviconUrl || null);
      setFaviconData(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStoreId]);

  // Save to context whenever formData or logo changes.
  // ✅ FIX: This used to call the raw setBrandData(...) with a completely
  // different set of field names (logo/colors/fonts) than what saveStore()
  // and loadStore() actually use (logoUrl/brandColors/headingFont/bodyFont).
  // Since setBrandData replaces the whole object (it's the raw useState
  // setter, not a merge), this was destructively wiping out logoUrl,
  // brandColors, headingFont, bodyFont, and bannerUrl on every keystroke —
  // then saveStore() would persist those wiped-out nulls to the database.
  // That's why brand color/logo/font choices "disappeared" on the next
  // visit: they were being overwritten with null on every save, not just
  // failing to load. Now merges (via the functional update form) and uses
  // the correct field names throughout.
  useEffect(() => {
    setBrandData(prev => ({
      ...prev,
      brandName: formData.brandName,
      tagline: formData.tagline,
      // Only save server URL, not base64 preview
      logoUrl: logoPreview?.startsWith('data:') ? (brandData.logoUrl || null) : (logoPreview || null),
      faviconUrl: faviconPreview?.startsWith('data:') ? (brandData.faviconUrl || null) : (faviconPreview || null),
      brandColors: formData.colors,
      headingFont: formData.typography.bodyFont,
      bodyFont: formData.typography.bodyFont,
      baseFontSize: formData.typography.baseFontSize,
    }));
  }, [formData, logoPreview, faviconPreview, setBrandData]);

  const validateStoreName = () => {
    if (!formData.brandName || formData.brandName.trim() === '') {
      setValidationError('Store name is required');
      return false;
    }
    setValidationError('');
    return true;
  };

  // ✅ FIXED: correct ordering for both new and existing stores
  const handleContinue = async () => {
    if (!validateStoreName()) return;

    // 🛡️ Only tenantId needs to be ready — currentStoreId is legitimately
    // null for a brand-new store until the save below creates it.
    if (!isReady || !tenantId) {
      showError('Store is still loading. Please wait a moment and try again.');
      return;
    }

    setIsUploading(true);
    

    try {
      // ✅ FIX: Save FIRST so a brand-new store actually gets created (and
      // we get a real store ID back) before attempting anything that needs
      // one, like an image upload. The previous order uploaded the logo
      // first using currentStoreId — which is null for a new store, since
      // nothing has created it yet — permanently blocking first-time setup.
      let saveResult = await saveStore();

      if (!saveResult.success) {
        showError(saveResult.error || 'Failed to save. Please try again.');
        setIsUploading(false);
        return;
      }

      const savedStoreId = saveResult.data?.data?.id || currentStoreId;
      let needsResave = false;
      // URLs from uploads done in THIS click. The state hasn't re-rendered yet, so pass them to the re-save explicitly.
      const uploadedFields = {};

      // ── Upload logo if a new file was selected ────────────────────────────
      if (logoData && logoData.file) {
        const response = await imageService.uploadImage(
          savedStoreId,
          tenantId,
          'LOGO',
          logoData.file
        );

        if (!response.success) {
          showError(`Logo upload failed: ${response.error}`);
          setIsUploading(false);
          return;
        }

        setLogoPreview(response.data.url);
        uploadedFields.logoUrl = response.data.url;
        needsResave = true;
      }

      // ── Upload the favicon if a new file was selected ─────────────────────
      if (faviconData && faviconData.file) {
        const fr = await imageService.uploadImage(savedStoreId, tenantId, 'FAVICON', faviconData.file);
        if (!fr.success) {
          showError(`Favicon upload failed: ${fr.error}`);
          setIsUploading(false);
          return;
        }
        setFaviconPreview(fr.data.url);
        setFaviconData(null);
        uploadedFields.faviconUrl = fr.data.url;
        needsResave = true;
      }

      // ── Upload any nav tab icons that are still data URLs ─────────────────
      const pendingIconTabs = navTabs.filter(t => t.customIcon?.startsWith('data:'));
      if (pendingIconTabs.length > 0) {
        const uploadedTabs = [...navTabs];
        for (const tab of pendingIconTabs) {
          try {
            const iconRes = await imageService.uploadNavIcon(savedStoreId, tenantId, tab.id, tab.customIcon);
            if (iconRes.success && iconRes.data?.url) {
              const idx = uploadedTabs.findIndex(t => t.id === tab.id);
              if (idx !== -1) uploadedTabs[idx] = { ...uploadedTabs[idx], customIcon: iconRes.data.url };
            }
          } catch (iconErr) {
            console.warn(`Nav icon upload failed for tab "${tab.id}":`, iconErr);
            // Non-fatal: keep the data URL as fallback
          }
        }
        setNavTabsLocal(uploadedTabs);
        // setBrandData so saveStore picks up the CDN URLs
        setBrandData(prev => ({ ...prev, navTabs: uploadedTabs }));
        needsResave = true;
      }

      // ── Re-save if logo URL or nav icon URLs changed ──────────────────────
      if (needsResave) {
        saveResult = await saveStore(savedStoreId, uploadedFields);
        if (!saveResult.success) {
          showError(saveResult.error || 'Uploaded, but failed to save. Please try again.');
          setIsUploading(false);
          return;
        }
      }

      navigate(`/store-builder/step/2?storeId=${saveResult.data?.data?.id || savedStoreId}`);
    } catch (error) {
      console.error('❌ Save/upload error:', error);
      showError(error.response?.data?.error || error.message || 'Failed to save. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (!formData.brandName || formData.brandName.trim() === '') {
      setValidationError('Please enter a store name before closing');
      return;
    }
    navigate('/dashboard');
  };

  const freeFonts = [
    'Inter', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins',
    'Nunito', 'Quicksand', 'Manrope', 'Work Sans', 'Plus Jakarta Sans',
    'DM Sans', 'Karla', 'Figtree', 'Outfit', 'Epilogue', 'Public Sans', 'Sora',
    'Raleway', 'Josefin Sans', 'Urbanist', 'Jost', 'Lexend', 'Mulish',
    'Playfair Display', 'Merriweather', 'Lora', 'EB Garamond', 'Cormorant Garamond',
    'DM Serif Display', 'Libre Baskerville', 'Source Serif 4',
    'Pacifico', 'Lobster', 'Dancing Script', 'Righteous', 'Fredoka',
    'Noto Sans Devanagari', 'Mukta', 'Hind', 'Baloo 2', 'Tiro Devanagari', 'Rozha One',
  ];

  const [customFonts, setCustomFonts] = useState([]);

  // Load Google Fonts for preview in dropdown
  React.useEffect(() => {
    const fontQuery = freeFonts
      .map(f => f.replace(/ /g, '+'))
      .join('&family=');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${fontQuery}&display=swap`;
    document.head.appendChild(link);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [section, field] = name.split('.');
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value,
        },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (name === 'brandName' && validationError) {
      setValidationError('');
    }
  };

  const [selectedTheme, setSelectedTheme] = useState('Custom');
  const [activeColorKey, setActiveColorKey] = useState(null);

  // HSL <-> HEX helpers
  const hexToHsl = (hex) => {
    let r = 0, g = 0, b = 0;
    if (hex.length === 7) {
      r = parseInt(hex.slice(1,3),16)/255;
      g = parseInt(hex.slice(3,5),16)/255;
      b = parseInt(hex.slice(5,7),16)/255;
    }
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    let h = 0, s = 0, l = (max+min)/2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d/(2-max-min) : d/(max+min);
      if (max===r) h = ((g-b)/d + (g<b?6:0))/6;
      else if (max===g) h = ((b-r)/d + 2)/6;
      else h = ((r-g)/d + 4)/6;
    }
    return { h: Math.round(h*360), s: Math.round(s*100), l: Math.round(l*100) };
  };
  const hslToHex = (h, s, l) => {
    s /= 100; l /= 100;
    const k = n => (n + h/30) % 12;
    const a = s * Math.min(l, 1-l);
    const f = n => Math.round(255*(l - a*Math.max(-1, Math.min(k(n)-3, Math.min(9-k(n), 1)))));
    return `#${[f(0),f(8),f(4)].map(v=>v.toString(16).padStart(2,'0')).join('')}`;
  };
  const [pickerHsl, setPickerHsl] = useState({ h: 0, s: 0, l: 100 });
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [headingFontOpen, setHeadingFontOpen] = useState(false);
  const [bodyFontOpen, setBodyFontOpen] = useState(false);

  const [themeFilter, setThemeFilter] = useState('All'); // All, Fashion, Food, Toys
  const [themeMode, setThemeMode] = useState('Both'); // Both, Light, Dark

  const getFilteredThemes = () => {
    return BRAND_THEMES.filter(t => {
      const isIndustry = t.name.includes('Noir') || t.name.includes('Blush') || t.name.includes('Denim') || t.name.includes('Gold') || t.name.includes('Ivory') || t.name.includes('Neon') || t.name.includes('Khaki') || t.name.includes('Coral') || t.name.includes('Zari') || t.name.includes('Indigo');
      const isFood = t.name.includes('Spice') || t.name.includes('Fresh') || t.name.includes('Cocoa') || t.name.includes('Mango') || t.name.includes('Tomato') || t.name.includes('Matcha') || t.name.includes('Saffron') || t.name.includes('Berry') || t.name.includes('Turmeric') || t.name.includes('Burgundy');
      const isToys = t.name.includes('Playful') || t.name.includes('Rainbow') || t.name.includes('Sky') || t.name.includes('Jungle') || t.name.includes('Bubblegum') || t.name.includes('Brick') || t.name.includes('Superhero') || t.name.includes('Rajput') || t.name.includes('Carousel') || t.name.includes('Warli');
      const isOriginal = !isIndustry && !isFood && !isToys;

      const modeMatch = themeMode === 'Both' ? true : themeMode === 'Light' ? (t.name.endsWith('Light') || isOriginal) : t.name.endsWith('Dark');

      if (themeFilter === 'All') return modeMatch;
      if (themeFilter === 'Fashion') return isIndustry && modeMatch;
      if (themeFilter === 'Food') return isFood && modeMatch;
      if (themeFilter === 'Toys') return isToys && modeMatch;
      if (themeFilter === 'Classic') return isOriginal && modeMatch;
      return modeMatch;
    });
  };

  const handleThemeSelect = (theme) => {
    if (theme.name === 'Custom') return;
    setSelectedTheme(theme.name);
    setFormData(prev => ({ ...prev, colors: { ...theme.colors } }));
  };

  const handleColorChange = (colorKey, value) => {
    setSelectedTheme('Custom');
    setFormData((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        [colorKey]: value,
      },
    }));
  };

  const processLogoFile = (file) => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showError('Invalid format. Please upload a PNG or JPG image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      const fileMB = (file.size / 1024 / 1024).toFixed(1);
      showError('File too large (' + fileMB + 'MB). Maximum allowed: 2MB');
      return;
    }
    
    
    const reader = new FileReader();
    reader.onload = (e) => {
      setLogoPreview(e.target.result);
      setLogoData({
        file: file,        
        preview: e.target.result,
        name: file.name,
        size: file.size,
        type: file.type
      });
    };
    reader.readAsDataURL(file);
  };

  const processFaviconFile = (file) => {
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      showError('Invalid format. Please upload a PNG or JPG image.');
      return;
    }
    if (file.size > 1024 * 1024) {
      showError('File too large (' + (file.size / 1024 / 1024).toFixed(1) + 'MB). Maximum allowed: 1MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const probe = new Image();
      probe.onload = () => {
        if (probe.width < 32 || probe.height < 32) {
          showError('Image is too small (' + probe.width + '×' + probe.height + 'px). Use at least 32×32px, ideally 192×192px.');
          return;
        }
        setFaviconPreview(ev.target.result);
        setFaviconData({ file, preview: ev.target.result, name: file.name, size: file.size, type: file.type });
      };
      probe.onerror = () => showError('Could not read that image. Try another file.');
      probe.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleFaviconSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) processFaviconFile(file);
    e.target.value = '';
  };

  const handleRemoveFavicon = () => {
    setFaviconPreview(null);
    setFaviconData(null);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) processLogoFile(file);
  };

  const handleFontUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const fontName = file.name.replace(/\.[^/.]+$/, '');
      if (!customFonts.includes(fontName) && !freeFonts.includes(fontName)) {
        setCustomFonts([...customFonts, fontName]);
      }
    }
  };

  const handleUploadClick = () => fileInputRef.current?.click();
  const handleFontUploadClick = () => fontInputRef.current?.click();

  const handleDragEnter = useCallback((e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }, []);
  const handleDragOver = useCallback((e) => { e.preventDefault(); e.stopPropagation(); if (!isDragging) setIsDragging(true); }, [isDragging]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) processLogoFile(files[0]);
  }, []);

  const handleUseDefault = () => {
    setLogoPreview(null);
    setLogoData(null);
    
  };

  const colorOptions = [
    { key: 'primary', label: 'Primary', hint: 'Active/selected state (toggles, checkboxes, progress bar)' },
    { key: 'secondary', label: 'Secondary', hint: 'Default/inactive state of the same elements' },
    { key: 'background', label: 'Background', hint: 'Default background of every element' },
    { key: 'button', label: 'Button', hint: 'Call-to-action button fill' },
    { key: 'buttonLabel', label: 'Button Label', hint: 'Text on top of buttons' },
    { key: 'fontHeader', label: 'Header Color', hint: 'All heading/title text' },
    { key: 'fontBody', label: 'Font Body', hint: 'All body/paragraph text' },
  ];

  const allFonts = [...freeFonts, ...customFonts];

  return (
    <>
    <StoreBuilderLayout
      currentStep={1}
      totalSteps={8}
      title="Brand configuration"
      subtitle="Complete these details to personalize your Apna eStore store identity."
      onContinue={handleContinue}
      onClose={handleClose}
      isUploading={isUploading}
    >


      {/* Store Type */}
      <div className="mb-6">
        <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs block mb-3">Store Type</label>
        <div className={`grid gap-3 ${selectableStoreTypes(storeType).length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {selectableStoreTypes(storeType).map((value) => ({ value, icon: STORE_TYPES[value].icon, title: STORE_TYPES[value].label, desc: STORE_TYPES[value].desc })).map(({ value, icon, title, desc }) => (
            <button
              key={value}
              type="button"
              data-testid={`brand-type-${value}`}
              onClick={() => setStoreType(value)}
              className={`p-4 rounded-xl border-2 text-left transition-all ${(storeType || 'product') === value ? 'border-[#006d2f] bg-[#f0faf4]' : 'border-[#e0e3e6] bg-white hover:border-[#bbcbb9]'}`}
            >
              <div className="text-2xl mb-2">{icon}</div>
              <p className={`text-sm font-semibold mb-1 ${(storeType || 'product') === value ? 'text-[#006d2f]' : 'text-[#191c1e]'}`}>{title}</p>
              <p className="text-xs text-[#556067] leading-relaxed">{desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Brand Name */}
      <div className="space-y-4 mb-6">
        <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">
          Store Name <span className="text-red-500">*</span>
        </label>
        <Input 
          name="brandName" 
          value={formData.brandName} 
          onChange={handleChange} 
          placeholder="Enter store name"
          className={`bg-white border ${validationError ? 'border-red-500' : 'border-[#bbcbb9]'} rounded-lg`}
          required
        />
        {validationError && (
          <p className="text-red-500 text-xs mt-1">{validationError}</p>
        )}
        <p className="text-xs text-gray-400">This will be your store name and is required to continue.</p>
        <AIWriteButton
          type="store_name"
          label="Suggest names"
          askLabel="What do you sell?"
          askPlaceholder="e.g. women's kurtis, homemade snacks, salon services"
          getInput={(ask) => ({ businessType: ask, extraContext: `The store sells: ${ask}` })}
          onPick={(text) => handleChange({ target: { name: 'brandName', value: text } })}
        />
      </div>

      {/* Store Tagline */}
      <div className="space-y-4 mb-6">
        <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Store Tagline</label>
        <Input name="tagline" value={formData.tagline} onChange={handleChange} placeholder="Enter tagline" className="bg-white border border-[#bbcbb9] rounded-lg" />
        <AIWriteButton
          type="tagline"
          label="Suggest taglines"
          askLabel="What do you sell?"
          askPlaceholder="e.g. women's kurtis, homemade snacks, salon services"
          getInput={(ask) => ({ businessType: ask, businessName: formData.brandName || '', extraContext: `The store sells: ${ask}` })}
          onPick={(text) => handleChange({ target: { name: 'tagline', value: text } })}
        />
      </div>

      {/* Logo Upload */}
      <div className="space-y-4 mb-6">
        <div className="flex items-center justify-between">
          <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Logo Upload</label>
          <span className="text-xs text-gray-400">Recommended: 200×200px • Max 2MB • PNG/JPG</span>
        </div>
        
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={handleFileSelect} className="hidden" />
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileSelect} className="hidden" />
        <div
          onClick={handleUploadClick}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`bg-white border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer ${isDragging ? 'border-[#006d2f] bg-[#25D366]/10' : 'border-[#bbcbb9] hover:border-[#006d2f] hover:bg-[#f2f4f7]'} ${logoPreview ? 'py-4' : 'py-8'}`}
        >
          {logoPreview ? (
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="relative group">
                <img src={logoPreview} alt="Logo preview" className="w-24 h-24 rounded-full object-cover border-2 border-[#25D366]" />
                <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-xs font-semibold">Change</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#3c4a3d]">Logo uploaded</span>
                <button onClick={(e) => { e.stopPropagation(); handleUseDefault(); }} className="text-xs text-[#ba1a1a] font-semibold hover:underline">Remove</button>
              </div>
              <p className="font-caption text-caption text-[#556067] text-xs">Drag & drop a new image or click to replace</p>
            </div>
          ) : (
            <>
              <div className="w-20 h-20 bg-[#f2f4f7] flex items-center justify-center rounded-full mb-4">
                <span className="material-symbols-outlined text-4xl text-[#556067]">{isDragging ? 'file_upload' : 'storefront'}</span>
              </div>
              <p className="font-title-lg text-title-lg text-[#191c1e]">{isDragging ? 'Drop your logo here' : 'Drop your logo here or click to upload'}</p>
              <p className="font-caption text-caption text-[#556067] mt-1 text-xs">Recommended: 200×200px • Max 2MB • PNG/JPG</p>
              
              <div className="relative mt-4" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => document.getElementById('logo-upload-menu')?.classList.toggle('hidden')}
                  className="font-label-md text-label-md text-[#006d2f] border border-[#006d2f] px-4 py-2 rounded-lg hover:bg-[#25D366]/10 transition-colors flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">add_a_photo</span>
                  Upload Logo
                  <span className="material-symbols-outlined text-sm">expand_more</span>
                </button>
                <div id="logo-upload-menu" className="hidden absolute top-full left-0 mt-1 z-50 bg-white rounded-lg shadow-lg border border-[#e0e3e6] overflow-hidden w-36">
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#191c1e] hover:bg-[#f2f4f7] transition-colors"
                    onClick={() => { handleUploadClick(); document.getElementById('logo-upload-menu')?.classList.add('hidden'); }}
                  >
                    <span className="material-symbols-outlined text-sm">folder_open</span>Browse Files
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#191c1e] hover:bg-[#f2f4f7] transition-colors border-t border-[#e0e3e6]"
                    onClick={() => { cameraInputRef.current?.click(); document.getElementById('logo-upload-menu')?.classList.add('hidden'); }}
                  >
                    <span className="material-symbols-outlined text-sm">photo_camera</span>Take Photo
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        
        <ImageGuidelineBadge 
          size="200×200px" 
          format="PNG" 
          maxSize="2MB" 
          ratio="1:1" 
        />
        
        <div className="flex justify-center">
          <button onClick={handleUseDefault} className="font-label-md text-label-md text-[#006d2f] px-4 py-2 rounded-lg hover:bg-[#25D366]/10 transition-colors">Use Default Logo</button>
        </div>
      </div>

      {/* Favicon (browser tab icon) */}
      <div className="space-y-3 mb-6" data-testid="favicon-section">
        <div className="flex items-center justify-between">
          <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Favicon (optional)</label>
          <span className="text-xs text-gray-400">Square • at least 192×192px • Max 1MB • PNG/JPG</span>
        </div>
        <input ref={faviconInputRef} data-testid="favicon-input" type="file" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={handleFaviconSelect} className="hidden" />
        <div className="bg-white border border-[#bbcbb9] rounded-xl p-4 flex items-center gap-4">
          <div className="w-14 h-14 rounded-lg border border-[#e0e3e6] bg-[#f7f9fc] flex items-center justify-center overflow-hidden flex-shrink-0">
            {(faviconPreview || logoPreview)
              ? <img src={faviconPreview || logoPreview} alt="Favicon preview" data-testid="favicon-preview" className="w-8 h-8 object-contain" />
              : <span className="text-xs text-gray-400">none</span>}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-[#191c1e]">{faviconPreview ? 'Your favicon is set.' : (logoPreview ? 'No favicon yet. We will use your logo.' : 'No favicon yet. We will use the AapnaEstore icon until you add a logo or favicon.')}</p>
            <p className="text-xs text-[#556067] mt-0.5">This is the small icon people see in the browser tab and in bookmarks.</p>
          </div>
          <div className="flex flex-col gap-1 flex-shrink-0">
            <button type="button" onClick={() => faviconInputRef.current?.click()} className="font-label-md text-label-md text-[#006d2f] px-3 py-1.5 rounded-lg hover:bg-[#25D366]/10 transition-colors text-sm">{faviconPreview ? 'Change' : 'Upload'}</button>
            {faviconPreview && <button type="button" onClick={handleRemoveFavicon} data-testid="favicon-remove" className="text-xs text-[#ba1a1a] px-3 py-1 rounded-lg hover:bg-red-50">Remove</button>}
          </div>
        </div>
      </div>

      {/* Brand Colors */}
      <div className="space-y-4 mb-6">
        <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Brand Colors</label>
        <div className="mb-3">
          <label className="text-xs text-[#556067] mb-1 block">Start with a theme</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setThemeDropdownOpen(prev => !prev)}
              className="w-full border border-[#bbcbb9] rounded-lg px-3 py-2 text-sm bg-white text-[#191C1E] flex items-center justify-between cursor-pointer hover:border-[#25D366] transition-colors"
              style={{ borderColor: themeDropdownOpen ? '#25D366' : undefined }}
            >
              <div className="flex items-center gap-2">
                <span>{BRAND_THEMES.find(t => t.name === selectedTheme)?.emoji}</span>
                <span>{selectedTheme}</span>
                {selectedTheme !== 'Custom' && (
                  <div className="flex gap-1 ml-1">
                    {Object.values(BRAND_THEMES.find(t => t.name === selectedTheme)?.colors || {}).slice(0, 5).map((hex, i) => (
                      <div key={i} style={{ width: 12, height: 12, borderRadius: '50%', background: hex, border: '0.5px solid rgba(0,0,0,0.1)' }} />
                    ))}
                  </div>
                )}
              </div>
              <span className="material-symbols-outlined text-[#556067] text-lg" style={{ transform: themeDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>expand_more</span>
            </button>
            {themeDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-[#e0e3e6] rounded-lg shadow-lg overflow-hidden" style={{ maxHeight: 380, overflowY: 'auto' }}>
                {/* Filter tabs */}
                <div className="flex gap-1 p-2 border-b border-[#e0e3e6] bg-[#f8faf8] sticky top-0 z-10 flex-wrap">
                  {['All','Classic','Fashion','Food','Toys'].map(f => (
                    <button key={f} type="button" onClick={(e) => { e.stopPropagation(); setThemeFilter(f); }}
                      className="px-2 py-1 rounded-full text-xs font-semibold transition-colors"
                      style={{ background: themeFilter === f ? '#25D366' : '#e0e3e6', color: themeFilter === f ? '#005523' : '#556067' }}>
                      {f}
                    </button>
                  ))}
                  <div className="ml-auto flex gap-1">
                    {['Both','Light','Dark'].map(m => (
                      <button key={m} type="button" onClick={(e) => { e.stopPropagation(); setThemeMode(m); }}
                        className="px-2 py-1 rounded-full text-xs font-semibold transition-colors"
                        style={{ background: themeMode === m ? '#006d2f' : '#e0e3e6', color: themeMode === m ? '#fff' : '#556067' }}>
                        {m === 'Light' ? '☀️' : m === 'Dark' ? '🌙' : '⊕'} {m}
                      </button>
                    ))}
                  </div>
                </div>
                {getFilteredThemes().map((theme, idx) => {
                  const themes = getFilteredThemes();
                  const prev = themes[idx - 1];
                  const isFirstOriginal = !prev && themeFilter === 'All';
                  const prevWasOriginal = prev && !['Noir','Blush','Denim','Gold','Ivory','Neon','Khaki','Coral','Zari','Indigo','Spice','Fresh','Cocoa','Mango','Tomato','Matcha','Saffron','Berry','Turmeric','Burgundy','Playful','Rainbow','Sky','Jungle','Bubblegum','Brick','Superhero','Rajput','Carousel','Warli'].some(n => prev.name.includes(n));
                  const isFirstFashion = theme.name.includes('Noir') && (!prev || prevWasOriginal);
                  const isFirstFood = theme.name.includes('Spice') && prev && !prev.name.includes('Spice');
                  const isFirstToys = theme.name.includes('Playful') && prev && !prev.name.includes('Playful');
                  return (
                    <React.Fragment key={theme.name}>
                      {isFirstFashion && themeFilter === 'All' && <div className="px-3 py-1 text-xs font-bold text-[#006d2f] bg-[#f0faf4] border-y border-[#e0e3e6]">👗 Fashion</div>}
                      {isFirstFood && themeFilter === 'All' && <div className="px-3 py-1 text-xs font-bold text-[#006d2f] bg-[#f0faf4] border-y border-[#e0e3e6]">🍽️ Food</div>}
                      {isFirstToys && themeFilter === 'All' && <div className="px-3 py-1 text-xs font-bold text-[#006d2f] bg-[#f0faf4] border-y border-[#e0e3e6]">🧸 Toys</div>}
                      <button
                        type="button"
                        onClick={() => { handleThemeSelect(theme); setThemeDropdownOpen(false); }}
                        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-[#f0faf4] transition-colors text-sm"
                        style={{ background: selectedTheme === theme.name ? '#f0faf4' : undefined, borderLeft: selectedTheme === theme.name ? '3px solid #25D366' : '3px solid transparent' }}
                      >
                        <div className="flex items-center gap-2">
                          <span>{theme.emoji}</span>
                          <span className="font-medium text-[#191C1E]">{theme.name}</span>
                        </div>
                        {theme.colors && (
                          <div className="flex gap-1">
                            {Object.values(theme.colors).map((hex, i) => (
                              <div key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: hex, border: '0.5px solid rgba(0,0,0,0.1)' }} />
                            ))}
                          </div>
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <Card>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {colorOptions.map((color) => (
              <div key={color.key} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const next = activeColorKey === color.key ? null : color.key;
                    if (next) setPickerHsl(hexToHsl(formData.colors[next]));
                    setActiveColorKey(next);
                  }}
                  className="w-12 h-12 rounded-full border-2 border-white shadow-md hover:scale-105 transition-transform"
                  style={{ backgroundColor: formData.colors[color.key], outline: activeColorKey === color.key ? '3px solid #25D366' : 'none', outlineOffset: '2px' }}
                  title={color.hint}
                />
                <span className="font-caption text-caption text-[#556067] text-xs">{color.label}</span>
                <span className="text-[10px] font-mono text-[#bbcbb9]">{formData.colors[color.key]}</span>
                {activeColorKey === color.key && (
                  <HslColorPicker
                    label={color.label}
                    colorKey={color.key}
                    value={formData.colors[color.key]}
                    hsl={pickerHsl}
                    onHslChange={setPickerHsl}
                    onChange={handleColorChange}
                    onClose={() => setActiveColorKey(null)}
                    hexToHsl={hexToHsl}
                    hslToHex={hslToHex}
                  />
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Typography */}
      <div className="space-y-4 mb-6">
        <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs">Typography</label>
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-1">
            <span className="font-caption text-caption text-[#556067] text-xs">Font</span>
            <div className="relative">
              <button
                type="button"
                onClick={() => { setBodyFontOpen(p => !p); setHeadingFontOpen(false); }}
                className="w-full bg-white border border-[#bbcbb9] rounded-lg flex items-center justify-between px-3 py-2.5 hover:border-[#25D366] transition-colors"
                style={{ borderColor: bodyFontOpen ? '#25D366' : undefined }}
              >
                <span className="text-[#556067] text-sm" style={{ fontFamily: formData.typography.bodyFont }}>{formData.typography.bodyFont}</span>
                <span className="material-symbols-outlined text-[#556067] text-lg" style={{ transform: bodyFontOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>expand_more</span>
              </button>
              {bodyFontOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-[#e0e3e6] rounded-lg shadow-lg overflow-hidden" style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {allFonts.map(font => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => { handleChange({ target: { name: 'typography.bodyFont', value: font } }); setBodyFontOpen(false); }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-[#f0faf4] transition-colors"
                      style={{ fontFamily: font, color: formData.typography.bodyFont === font ? '#006d2f' : '#556067', background: formData.typography.bodyFont === font ? '#f0faf4' : undefined, borderLeft: formData.typography.bodyFont === font ? '3px solid #25D366' : '3px solid transparent' }}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="text-[11px] mt-1 block px-1" style={{ fontFamily: formData.typography.bodyFont, color: formData.colors.fontBody }}>
              The quick brown fox jumps
            </span>
          </div>
          <div className="md:col-span-2 space-y-1 hidden">
            <span className="font-caption text-caption text-[#556067] text-xs">Base Font Size</span>
            <Input type="text" name="typography.baseFontSize" value={formData.typography.baseFontSize} onChange={handleChange} className="bg-white border border-[#bbcbb9] rounded-lg" />
          </div>
        </div>
        <div className="mt-3">
          <input ref={fontInputRef} type="file" accept=".ttf,.otf,.woff,.woff2" className="hidden" />
          <button onClick={handleFontUploadClick} className="hidden flex items-center gap-2 text-[#006d2f] font-semibold text-sm hover:bg-[#25D366]/10 px-4 py-2 rounded-lg transition-colors">
            <span className="material-symbols-outlined text-base">upload_file</span> Upload Custom Font
          </button>
          {customFonts.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {customFonts.map((font) => <span key={font} className="bg-[#25D366]/10 text-[#005523] px-3 py-1 rounded-full text-xs font-medium">{font} ✓</span>)}
            </div>
          )}
        </div>
      </div>

      {/* Nav Tabs */}
      <div className="space-y-4 mb-6">
        <div>
          <label className="font-label-md text-label-md text-[#3c4a3d] uppercase tracking-wider text-xs block mb-1">Navigation Tabs</label>
          <p className="text-[11px] text-[#556067]">Tap any label to rename it · drag to reorder · Replace any icon · square image 16×16px · max 100 KB</p>
        </div>
        <div className="space-y-2">
          {navTabs.map((tab, index) => (
            <div
              key={tab.id}
              draggable
              onDragStart={e => handleTabDragStart(e, index)}
              onDragOver={e => handleTabDragOver(e, index)}
              onDrop={e => handleTabDrop(e, index)}
              onDragEnd={handleTabDragEnd}
              className={`flex items-center gap-3 bg-white border rounded-xl px-3 py-2.5 cursor-grab active:cursor-grabbing transition-all ${tabDragOver === index && tabDragging !== index ? 'border-[#25D366] shadow-md scale-[1.02]' : 'border-[#e0e3e6]'} ${tabDragging === index ? 'opacity-40' : 'opacity-100'}`}
            >
              {/* Drag handle */}
              <span className="material-symbols-outlined text-[#bbcbb9] text-lg select-none">drag_indicator</span>

              {/* Icon preview / upload */}
              <div className="relative flex-shrink-0">
                <button
                  type="button"
                  onClick={() => navIconRefs.current[index]?.click()}
                  className="w-9 h-9 rounded-lg border border-[#e0e3e6] flex items-center justify-center hover:border-[#25D366] transition-colors bg-[#f8faf8] group"
                  title="Upload custom icon"
                >
                  {tab.customIcon ? (
                    <img src={tab.customIcon} alt={tab.label} className="w-5 h-5 object-contain" />
                  ) : (
                    <span className="material-symbols-outlined text-[#556067] text-xl">{tab.icon}</span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="material-symbols-outlined text-white text-sm">upload</span>
                  </span>
                </button>
                <input
                  ref={el => navIconRefs.current[index] = el}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) processNavIconFile(f, index); e.target.value = ''; }}
                />
                {/* Reset icon */}
                {tab.customIcon && (
                  <button
                    type="button"
                    onClick={() => updateNavTab(index, { customIcon: null })}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#ba1a1a] flex items-center justify-center"
                    title="Remove custom icon"
                  >
                    <span className="material-symbols-outlined text-white text-[10px]">close</span>
                  </button>
                )}
              </div>

              {/* Label input */}
              <div className="flex-1 min-w-0 relative group/label">
                <input
                  type="text"
                  value={tab.label}
                  maxLength={12}
                  onChange={e => updateNavTab(index, { label: e.target.value })}
                  className="w-full bg-[#f4f6f4] hover:bg-[#edf0ed] focus:bg-white text-sm text-[#191c1e] font-medium outline-none border border-[#e0e3e6] focus:border-[#25D366] rounded-lg px-2.5 py-1.5 transition-all pr-7"
                  placeholder="Tab name"
                />
                <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[14px] text-[#aab4aa] group-focus-within/label:text-[#25D366] pointer-events-none transition-colors">edit</span>
              </div>

              {/* Position badge */}
              <span className="text-[10px] text-[#aab4aa] font-medium w-5 text-right">{index + 1}</span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setNavTabsLocal(applyStoreTypeToTabs(DEFAULT_NAV_TABS.map(t => ({ ...t, customIcon: null })), isServiceStore))}
          className="text-xs text-[#556067] hover:text-[#006d2f] flex items-center gap-1 transition-colors"
        >
          <span className="material-symbols-outlined text-sm">restart_alt</span>
          Reset to defaults
        </button>
      </div>

      {/* Brand Preview */}
      <Card className="relative overflow-hidden border border-[#bbcbb9]" style={{ backgroundColor: formData.colors.background }}>
        <div className="absolute top-3 right-3">
          <span className="font-label-md text-label-md bg-[#25D366]/20 text-[#005523] px-2 py-1 rounded text-xs">Live Preview</span>
        </div>
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-[#f2f4f7] flex-shrink-0" style={{ backgroundColor: formData.colors.primary }}>
            {logoPreview ? (
              <img className="w-full h-full object-cover" src={logoPreview} alt="Brand logo preview" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-3xl">storefront</span>
              </div>
            )}
          </div>
          <div>
            <h3 className="font-headline-md text-headline-md" style={{ color: formData.colors.fontHeader, fontFamily: formData.typography.headingFont }}>{formData.brandName || 'Your Brand Name'}</h3>
            <p className="font-body-md text-body-md" style={{ color: formData.colors.fontBody, fontFamily: formData.typography.bodyFont }}>{formData.tagline || 'Your tagline here'}</p>
          </div>
        </div>
        {/* Progress bar demo: Primary = active/filled, Secondary = default/inactive track */}
        <div className="mt-4 flex gap-2">
          <div className="h-1 flex-[2] rounded-full" style={{ backgroundColor: formData.colors.primary }} />
          <div className="h-1 flex-1 rounded-full" style={{ backgroundColor: formData.colors.secondary }} />
        </div>
        <div className="mt-3 pt-3 border-t border-[#e0e3e6]">
          <button className="w-full py-2 rounded-lg text-sm font-semibold transition-colors" style={{ backgroundColor: formData.colors.button, color: formData.colors.buttonLabel }}>Preview Button</button>
        </div>
      </Card>
      
    </StoreBuilderLayout>
  </>
  );
};

export default Step1_BrandSetup;