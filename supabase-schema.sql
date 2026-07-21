-- Bocata Tracker - Esquema de Supabase
-- Ejecutar en el SQL Editor de Supabase

-- 1. Tabla de categorías de productos
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL DEFAULT '📦',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabla de productos
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  photo_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Tabla de empleados (a quienes se les pide)
CREATE TABLE employees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  photo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Tabla de pedidos
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  notes TEXT,
  ordered_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Bucket de Storage para fotos
-- Ejecutar en SQL Editor o crear manualmente:
-- Storage -> Create bucket -> "photos" -> público

-- Políticas de seguridad (Row Level Security)
-- Como es una app de un solo usuario, abrimos todo con clave anónima

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on categories" ON categories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on employees" ON employees FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on orders" ON orders FOR ALL USING (true) WITH CHECK (true);

-- 6. Bucket policy (ejecutar después de crear el bucket)
-- CREATE POLICY "Allow public read on photos" ON storage.objects FOR SELECT USING (bucket_id = 'photos');
-- CREATE POLICY "Allow public insert on photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'photos');
-- CREATE POLICY "Allow public update on photos" ON storage.objects FOR UPDATE USING (bucket_id = 'photos') WITH CHECK (bucket_id = 'photos');
-- CREATE POLICY "Allow public delete on photos" ON storage.objects FOR DELETE USING (bucket_id = 'photos');

-- 7. Índices para consultas rápidas
CREATE INDEX idx_orders_date ON orders(ordered_date DESC);
CREATE INDEX idx_orders_product ON orders(product_id);
CREATE INDEX idx_orders_employee ON orders(employee_id);
CREATE INDEX idx_products_category ON products(category_id);

-- 8. Insertar categorías por defecto
INSERT INTO categories (name, icon, sort_order) VALUES
  ('Bocatas', '🥪', 1),
  ('Cafés', '☕', 2),
  ('Bebidas', '🥤', 3),
  ('Bollería', '🥐', 4),
  ('Otros', '📦', 5);
