export interface PublicProduct {
  id: string;
  name: string;
  color: string | null;
  size?: string | null;
  number?: string | null;
  selling_price: number | null;
  quantity: number | null;
  image_url: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface Product extends PublicProduct {
  cost_price: number | null;
}

export const COLORS = ["بلا", "أسود", "أبيض", "أحمر", "أزرق", "أخضر", "ذهبي", "فضي"];
export const DEFAULT_COLOR = "بلا";
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
