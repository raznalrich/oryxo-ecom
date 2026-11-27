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

export interface CartLine {
  k: string; // product key
  q: number; // quantity
  d?: string; // saved design id
}

export interface PricedLine {
  line: CartLine;
  product: Product;
  unit: number;
  total: number;
}
