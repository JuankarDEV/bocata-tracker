import { useEffect, useState } from 'react';
import { supabase, getPhotoUrl } from '../supabase';
import type { Product, Category } from '../types';

export default function PriceTable() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const [prodRes, catRes] = await Promise.all([
      supabase.from('products').select('*, category:categories(*)').eq('is_available', true).order('name'),
      supabase.from('categories').select('*').order('sort_order'),
    ]);
    setProducts(prodRes.data || []);
    setCategories(catRes.data || []);
    setLoading(false);
  }

  // Group by category
  const grouped = categories.map((cat) => ({
    category: cat,
    products: products.filter((p) => p.category_id === cat.id),
  }));

  const uncategorized = products.filter((p) => !p.category_id);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-gray-800">Tabla de precios</h2>
        <p className="text-xs text-gray-400 mt-0.5">Todos los productos disponibles</p>
      </div>

      {grouped.map(({ category, products: catProducts }) =>
        catProducts.length > 0 && (
          <div key={category.id}>
            <div className="mb-2 flex items-center gap-2">
              <span className="text-lg">{category.icon}</span>
              <h3 className="text-sm font-semibold text-gray-700">{category.name}</h3>
              <span className="text-xs text-gray-400">({catProducts.length})</span>
            </div>

            <div className="space-y-1.5">
              {catProducts.map((product) => (
                <div
                  key={product.id}
                  className="card flex items-center gap-3 py-2.5"
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-50">
                    {product.photo_url ? (
                      <img
                        src={getPhotoUrl(product.photo_url) || ''}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-lg">
                        {category.icon}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {product.name}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold text-brand-600">
                      ${Number(product.price).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {uncategorized.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-700">📦 Otros</h3>
          <div className="space-y-1.5">
            {uncategorized.map((product) => (
              <div key={product.id} className="card flex items-center gap-3 py-2.5">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-50">
                  {product.photo_url ? (
                    <img src={getPhotoUrl(product.photo_url) || ''} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-lg">📦</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-brand-600">${Number(product.price).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {products.length === 0 && (
        <div className="card py-10 text-center text-sm text-gray-400">
          No hay productos cargados
        </div>
      )}
    </div>
  );
}
