import { useEffect, useState } from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';
import { Clock, Coffee, TrendingUp, Users, Zap } from 'lucide-react';
import { supabase, getPhotoUrl } from '../supabase';
import type { Order, Product } from '../types';

interface DailySummary {
  total: number;
  count: number;
  topProduct: string | null;
  topEmployee: string | null;
}

export default function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [, setProducts] = useState<Product[]>([]);
  const [summary, setSummary] = useState<DailySummary>({ total: 0, count: 0, topProduct: null, topEmployee: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Load all in parallel
      const [ordersRes, productsRes] = await Promise.all([
        supabase
          .from('orders')
          .select('*, product:products(*), employee:employees(*)')
          .order('ordered_date', { ascending: false })
          .limit(50),
        supabase.from('products').select('*, category:categories(*)').eq('is_available', true),
      ]);

      const allOrders = (ordersRes.data || []) as Order[];
      const allProducts = (productsRes.data || []) as Product[];

      setOrders(allOrders);
      setProducts(allProducts);

      // Today's orders
      const todayFiltered = allOrders.filter((o) => o.ordered_date === today);

      // Summary
      const total = todayFiltered.reduce((sum, o) => sum + Number(o.total_price), 0);
      const count = todayFiltered.reduce((sum, o) => sum + o.quantity, 0);

      // Top product today
      const productCounts: Record<string, number> = {};
      todayFiltered.forEach((o) => {
        const name = o.product?.name || 'Desconocido';
        productCounts[name] = (productCounts[name] || 0) + o.quantity;
      });
      const topProduct = Object.entries(productCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

      // Top employee today
      const empCounts: Record<string, number> = {};
      todayFiltered.forEach((o) => {
        const name = o.employee?.name || 'Desconocido';
        empCounts[name] = (empCounts[name] || 0) + o.quantity;
      });
      const topEmployee = Object.entries(empCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

      setSummary({ total, count, topProduct, topEmployee });
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr + 'T00:00:00');
    if (isToday(d)) return 'Hoy';
    if (isYesterday(d)) return 'Ayer';
    return format(d, 'dd/MM', { locale: es });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
      </div>
    );
  }

  // Stats cards
  const stats = [
    { label: 'Gasto hoy', value: `$${summary.total.toFixed(2)}`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Productos hoy', value: `${summary.count}`, icon: Coffee, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: 'Más pedido', value: summary.topProduct || '—', icon: Zap, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'A quién pedí', value: summary.topEmployee || '—', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
  ];

  return (
    <div className="space-y-5">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`card ${s.bg} border-0`}>
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${s.color}`} />
                <span className="text-xs text-gray-500">{s.label}</span>
              </div>
              <p className={`mt-1 text-lg font-bold ${s.color} truncate`}>
                {s.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Today's Orders */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase tracking-wider">
          Últimos pedidos
        </h2>
        <div className="space-y-2">
          {orders.slice(0, 10).map((order) => (
            <div key={order.id} className="card flex items-center gap-3">
              {/* Product photo */}
              <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {order.product?.photo_url ? (
                  <img
                    src={getPhotoUrl(order.product.photo_url) || ''}
                    alt={order.product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-lg">
                    {order.product?.category?.icon || '📦'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-800 truncate">
                  {order.product?.name || 'Producto'}
                </p>
                <p className="text-xs text-gray-500">
                  {order.employee?.name || '—'} · {formatDate(order.ordered_date)}
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm font-bold text-brand-600">
                  ${Number(order.total_price).toFixed(2)}
                </p>
                {order.quantity > 1 && (
                  <p className="text-xs text-gray-400">x{order.quantity}</p>
                )}
              </div>
            </div>
          ))}

          {orders.length === 0 && (
            <div className="card py-8 text-center">
              <Clock className="mx-auto h-8 w-8 text-gray-300" />
              <p className="mt-2 text-sm text-gray-500">Todavía no hay pedidos</p>
              <p className="text-xs text-gray-400">Andá a "Pedir" para agregar el primero</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
