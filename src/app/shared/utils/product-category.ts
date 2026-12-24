/**
 * Guesses a product's category from its name, for the placeholder shown when a product has no image.
 * Rules are ordered: the first match wins (e.g. "Car Vacuum Cleaner" is Automotive, not Appliances).
 */
export interface ProductCategory {
  key: string;
  label: string;
  /** SVG inner markup (feather-style, 24x24 viewBox, stroke icons). */
  icon: string;
  /** Two-stop background gradient. */
  colors: [string, string];
  /** Icon / label colour. */
  ink: string;
}

const ICONS = {
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  watch: '<circle cx="12" cy="12" r="7"/><polyline points="12 9 12 12 13.5 13.5"/><path d="M16.51 17.35l-.35 3.83a2 2 0 0 1-2 1.82H9.83a2 2 0 0 1-2-1.82l-.35-3.83m.01-10.7l.35-3.83A2 2 0 0 1 9.83 1h4.35a2 2 0 0 1 2 1.82l.35 3.83"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  kitchen: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>',
  bag: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  beauty: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  sports: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  car: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
};

const RULES: Array<[RegExp, ProductCategory]> = [
  [/\bcar\b|tyre|dash cam|seat cover|motorcycle/i,
    { key: 'auto', label: 'Automotive', icon: ICONS.car, colors: ['#eef2f7', '#dbe3ee'], ink: '#334155' }],
  [/watch/i,
    { key: 'watch', label: 'Watches', icon: ICONS.watch, colors: ['#f5f0ff', '#e6dcff'], ink: '#5b3fb5' }],
  [/airpods|headphone|earbud|wh-1000|speaker/i,
    { key: 'audio', label: 'Audio', icon: ICONS.headphones, colors: ['#eef4ff', '#d9e6ff'], ink: '#2952cc' }],
  [/phone|galaxy|iphone|\bpro\b|selfie|sim adapter|wireless charger|memory card/i,
    { key: 'mobile', label: 'Mobiles & Accessories', icon: ICONS.phone, colors: ['#eef4ff', '#d9e6ff'], ink: '#2952cc' }],
  [/mouse|keyboard|usb|ssd|router|webcam|ring light|laptop|monitor/i,
    { key: 'computer', label: 'Computers', icon: ICONS.monitor, colors: ['#ecfbff', '#d3f1fb'], ink: '#0e7490' }],
  [/book|guide|novel|poetry|collection/i,
    { key: 'book', label: 'Books', icon: ICONS.book, colors: ['#fff7ec', '#fde7c7'], ink: '#a15c00' }],
  [/toy|lego|blocks|board game|action figure|remote control|drone|art supplies|educational/i,
    { key: 'toy', label: 'Toys & Games', icon: ICONS.gift, colors: ['#fff0f6', '#ffd9ea'], ink: '#be185d' }],
  [/table|chair|recliner|bookshelf|wardrobe|sofa|bed/i,
    { key: 'furniture', label: 'Furniture', icon: ICONS.home, colors: ['#f6f3ee', '#ebe3d6'], ink: '#7c5c32' }],
  [/fryer|kettle|cooker|toaster|mixer|grinder|cooktop|dinner set|container|bottle|vacuum/i,
    { key: 'home-kitchen', label: 'Home & Kitchen', icon: ICONS.kitchen, colors: ['#effcf4', '#d4f5e0'], ink: '#15803d' }],
  [/shirt|jacket|shoe|sneaker|belt|wallet|handbag|backpack|sunglasses/i,
    { key: 'fashion', label: 'Fashion', icon: ICONS.bag, colors: ['#fff3ee', '#ffe0d2'], ink: '#c2410c' }],
  [/perfume|lipstick|lotion|face wash|sunscreen|shaver|trimmer|hair dryer/i,
    { key: 'beauty', label: 'Beauty & Grooming', icon: ICONS.beauty, colors: ['#fdf2ff', '#f6dcff'], ink: '#a21caf' }],
  [/cricket|football|badminton|dumbbell|yoga|skipping|resistance|helmet|cycling/i,
    { key: 'sports', label: 'Sports & Fitness', icon: ICONS.sports, colors: ['#effcf4', '#d4f5e0'], ink: '#15803d' }],
];

const DEFAULT_CATEGORY: ProductCategory = {
  key: 'other',
  label: 'Product',
  icon: ICONS.box,
  colors: ['#f4f4fe', '#e4e4fb'],
  ink: '#4f46e5',
};

export function productCategory(name: string | null | undefined): ProductCategory {
  if (!name) return DEFAULT_CATEGORY;
  return RULES.find(([pattern]) => pattern.test(name))?.[1] ?? DEFAULT_CATEGORY;
}

/** "Sony WH-1000XM5" → "Sony" (the catalog names products as "<Brand> <Item>"). */
export function productBrand(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? '';
}
