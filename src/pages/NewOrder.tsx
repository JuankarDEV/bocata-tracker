import { useEffect, useState, useCallback } from 'react';
import { Search, Minus, Plus, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase, getPhotoUrl } from '../supabase';
import type { Product, Employee, Category, Order } from '../types';

export default function NewOrder() {
  const [products, setProducts] = useState<Product[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [step, setStep] = useState<'product' | 'employee' | 'confirm'>('product');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [prodRes, empRes, catRes] = await Promise.all([
        supabase.from('products').select('*, category:categories(*)').eq('is_available', true).order('name'),
        supabase.from('employees').select('*').eq('is_active', true).order('name'),
        supabase.from('categories').select('*').order('sort_order'),
      ]);

      setProducts(prodRes.data || []);
      setEmployees(empRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      console.error('Error loading data:', err);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }

  // Filter products by search and category
  const filteredProducts = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !categoryFilter || p.category_id === categoryFilter;
    return matchSearch && matchCategory;
  });

  const handleSubmit = useCallback(async () => {
    if (!selectedProduct || !selectedEmployee) return;

    setSubmitting(true);
    try {
      const total = Number(selectedProduct.price) * quantity;
      const today = new Date().toISOString().split('T')[0];

      const { error } = await supabase.from('orders').insert({
        product_id: selectedProduct.id,
        employee_id: selectedEmployee.id,
        quantity,
        unit_price: selectedProduct.price,
        total_price: total,
        notes: notes || null,
        ordered_date: today,
      });

      if (error) throw error;

      toast.success(
        `${selectedProduct.name} x${quantity} pedido${quantity > 1 ? 's' : ''} a ${selectedEmployee.name}!`
      );

      // Reset form
      setSelectedProduct(null);
      setSelectedEmployee(null);
      setQuantity(1);
      setNotes('');
      setStep('product');

      // Refresh recent list
      const { data: newOrders } = await supabase
        .from('orders')
        .select('*, product:products(*), employee:employees(*)')
        .eq('ordered_date', today)
        .order('created_at', { ascending: false })
        .limit(5);

      if (newOrders) setRecentOrders(newOrders as Order[]);
    } catch (err) {
      console.error('Error creating order:', err);
      toast.error('Error al guardar el pedido');
    } finally {
      setSubmitting(false);
    }
  }, [selectedProduct, selectedEmployee, quantity, notes]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Step indicator */}
      <div className="flex items-center gap-2 text-xs font-medium">
        {(['product', 'employee', 'confirm'] as const).map((s, i) => {
          const num = i + 1;
          const isCurrent = step === s;
          const isPast = (s === 'product' && step !== 'product') ||
                         (s === 'employee' && step === 'confirm');
          return (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center gap-1.5 ${isCurrent ? 'text-brand-600' : isPast ? 'text-brand-500' : 'text-gray-400'}`}>
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent || isPast ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-500'
                }`}>{num}</div>
                <span className={isCurrent ? 'font-semibold' : ''}>
                  {s === 'product' ? 'Producto' : s === 'employee' ? 'Persona' : 'Confirmar'}
                </span>
              </div>
              {num < 3 && <div className="h-px flex-1 bg-gray-200" />}
            </div>
          );
        })}
      </div>

      {/* Step 1: Select Product */}
      {step === 'product' && (
        <>
          {/* Search + Category filter */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar producto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field pl-9"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setCategoryFilter(null)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  !categoryFilter
                    ? 'bg-brand-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Todos
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-3 gap-3">
            {filteredProducts.map((product) => {
              const isSelected = selectedProduct?.id === product.id;
              return (
                <button
                  key={product.id}
                  onClick={() => {
                    setSelectedProduct(product);
                    setStep('employee');
                  }}
                  className={`card flex flex-col items-center gap-1.5 p-3 transition-all text-center ${
                    isSelected
                      ? 'ring-2 ring-brand-500 border-brand-500'
                      : 'hover:border-brand-200 hover:shadow-md'
                  }`}
                >
                  <div className="h-14 w-14 overflow-hidden rounded-xl bg-gray-50">
                    {product.photo_url ? (
                      <img
                        src={getPhotoUrl(product.photo_url) || ''}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl">
                        {product.category?.icon || '📦'}
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-medium text-gray-700 leading-tight line-clamp-2">
                    {product.name}
                  </p>
                  <p className="text-xs font-bold text-brand-600">
                    ${Number(product.price).toFixed(2)}
                  </p>
                </button>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-3 py-8 text-center text-sm text-gray-400">
                No hay productos que coincidan
              </div>
            )}
          </div>
        </>
      )}

      {/* Step 2: Select Employee */}
      {step === 'employee' && selectedProduct && (
        <>
          <div className="card flex items-center gap-3">
            <div className="h-12 w-12 overflow-hidden rounded-xl bg-gray-50">
              {selectedProduct.photo_url ? (
                <img src={getPhotoUrl(selectedProduct.photo_url) || ''} alt={selectedProduct.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-xl">
                  {selectedProduct.category?.icon || '📦'}
                </div>
              )}
            </div>
            <div>
              <p className="font-semibold text-gray-800">{selectedProduct.name}</p>
              <p className="text-sm text-brand-600 font-bold">${Number(selectedProduct.price).toFixed(2)}</p>
            </div>
            <button onClick={() => setStep('product')} className="ml-auto text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </button>
          </div>

          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
            ¿A quién se lo pedís?
          </h3>

          <div className="grid grid-cols-3 gap-3">
            {employees.map((emp) => {
              const isSelected = selectedEmployee?.id === emp.id;
              return (
                <button
                  key={emp.id}
                  onClick={() => {
                    setSelectedEmployee(emp);
                    setStep('confirm');
                  }}
                  className={`card flex flex-col items-center gap-1.5 p-3 transition-all text-center ${
                    isSelected
                      ? 'ring-2 ring-brand-500 border-brand-500'
                      : 'hover:border-brand-200 hover:shadow-md'
                  }`}
                >
                  <div className="h-14 w-14 overflow-hidden rounded-full bg-gray-50">
                    {emp.photo_url ? (
                      <img
                        src={getPhotoUrl(emp.photo_url) || ''}
                        alt={emp.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-brand-100 text-lg font-bold text-brand-600">
                        {emp.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-medium text-gray-700">{emp.name}</p>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Step 3: Confirm */}
      {step === 'confirm' && selectedProduct && selectedEmployee && (
        <div className="space-y-4">
          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
              Resumen del pedido
            </h3>

            <div className="flex items-center gap-3">
              <div className="h-12 w-12 overflow-hidden rounded-xl bg-gray-50">
                {selectedProduct.photo_url ? (
                  <img src={getPhotoUrl(selectedProduct.photo_url) || ''} alt={selectedProduct.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xl">
                    {selectedProduct.category?.icon || '📦'}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-800">{selectedProduct.name}</p>
                <p className="text-xs text-gray-500">${Number(selectedProduct.price).toFixed(2)} c/u</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 overflow-hidden rounded-full bg-gray-100">
                {selectedEmployee.photo_url ? (
                  <img src={getPhotoUrl(selectedEmployee.photo_url) || ''} alt={selectedEmployee.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-brand-100 text-sm font-bold text-brand-600">
                    {selectedEmployee.name.charAt(0)}
                  </div>
                )}
              </div>
              <p className="text-sm text-gray-700">
                Pedido a <span className="font-semibold">{selectedEmployee.name}</span>
              </p>
            </div>

            {/* Quantity selector */}
            <div className="flex items-center justify-between rounded-lg bg-gray-50 p-2">
              <span className="text-sm text-gray-600">Cantidad</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm hover:bg-gray-100"
                >
                  <Minus className="h-4 w-4 text-gray-600" />
                </button>
                <span className="w-8 text-center text-lg font-bold text-gray-800">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm hover:bg-gray-100"
                >
                  <Plus className="h-4 w-4 text-gray-600" />
                </button>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs font-medium text-gray-500">Notas (opcional)</label>
              <input
                type="text"
                placeholder="Ej: sin sal, cortado, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            {/* Total */}
            <div className="flex items-center justify-between rounded-lg bg-brand-50 p-3">
              <span className="text-sm font-semibold text-gray-700">Total</span>
              <span className="text-xl font-bold text-brand-600">
                ${(Number(selectedProduct.price) * quantity).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={() => setStep('employee')} className="btn-secondary flex-1">
              Atrás
            </button>
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex-1">
              {submitting ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Confirmar pedido
            </button>
          </div>
        </div>
      )}

      {/* Quick reorder - recent today */}
      {recentOrders.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Pedidos de hoy
          </h3>
          <div className="space-y-1.5">
            {recentOrders.map((order) => (
              <div key={order.id} className="card flex items-center gap-2 py-2">
                <span className="text-sm">{order.product?.category?.icon || '📦'}</span>
                <p className="flex-1 text-sm text-gray-600 truncate">
                  {order.product?.name} <span className="text-gray-400">x{order.quantity}</span>
                </p>
                <p className="text-xs text-gray-400">{order.employee?.name}</p>
                <p className="text-xs font-bold text-brand-600">${Number(order.total_price).toFixed(2)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
