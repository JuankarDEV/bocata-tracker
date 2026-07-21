export interface Category {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  category_id: string | null;
  price: number;
  photo_url: string | null;
  is_available: boolean;
  created_at: string;
  // Joined
  category?: Category;
}

export interface Employee {
  id: string;
  name: string;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  product_id: string;
  employee_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes: string | null;
  ordered_date: string;
  created_at: string;
  // Joined
  product?: Product;
  employee?: Employee;
}

export type TabName = 'dashboard' | 'new-order' | 'products' | 'employees' | 'orders' | 'prices';
