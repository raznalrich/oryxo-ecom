export type Locale = 'en' | 'ar';

export interface Product {
  key: string;
  slug: string;
  name: string;
  sku: string;
  price: number | null;
  regularPrice: number | null;
  currency: string;
  description: string;
  shortDescription: string;
  categories: string[];
  tags: string[];
  attributes: Record<string, string>;
  images: string[];
  /** Pictures for the customization editor (front, back, right, left): from assets/<Category>/products/<product>/customize. */
  customizeImages?: string[];
  seoTitle: string;
  seoDescription: string;
}

export interface Term {
  slug: string;
  names: Partial<Record<Locale, string>>;
  description?: string;
}

export interface Page {
  key: string;
  slug: string;
  title: string;
  type: string;
  description: string;
  html: string;
  image: string;
}

export interface Post {
  key: string;
  slug: string;
  title: string;
  description: string;
  html: string;
  image: string;
  date: string;
  categories: string[];
}

export interface LineOptions {
  s?: 'printed' | 'embroidered'; // design style
  c?: string; // product colour
  m?: string; // material
  n?: string; // notes for delivery
}

export interface CartLine {
  k: string; // product key
  q: number; // quantity
  d?: string; // saved design id
  o?: LineOptions;
}

export interface PricedLine {
  line: CartLine;
  product: Product;
  unit: number; // price per piece incl. printing fee
  fee: number; // printing fee per piece (0 without a design)
  total: number;
}
