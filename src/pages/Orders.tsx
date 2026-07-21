import { useEffect, useState } from 'react';
import { format, isToday, isYesterday, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Trash2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase, getPhotoUrl } from '../supabase';
import type { Order } from '../types';

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'all' | 'today' | 'month'>('all');

  useEffect(() => {
    loadOrders();
  }, [viewMode]);

  async function loadOrders() {
    setLoading(true);
    try {
      let query = supabase
        .from('orders')
        .select('*, product:products(*, category:categories(*)), employee:employees(*)')
        .order('created_at', { ascending: false });

      if (viewMode === 'today') {
        const today = format(new Date(), 'yyyy-MM-dd');
        query = query.eq('ordered_date', today);
      } else if (viewMode === 'month') {
        const from = format(startOfMonth(new Date()), 'yyyy-MM-dd');
        query = query.gte('ordered_date', from);
      }

      const { data } = await query.limit(100);
      setOrders((data || []) as Order[]);
    } catch (err) {
      console.error('Error loading orders:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(order: Order) {
    if (!confirm(`¿Eliminar este pedido de ${order.product?.name}?`)) return;
    try {
      await supabase.from('orders').delete().eq('id', order.id);
      toast.success('Pedido eliminado');
      loadOrders();
    } catch {
      toast.error('Error al eliminar');
    }
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr + 'T00:00:00');
    if (isToday(d)) return 'Hoy';
    if (isYesterday(d)) return 'Ayer';
    return format(d, 'dd/MM/yyyy', { locale: es });
  }

  // Group by date
  const grouped: Record<string, Order[]> = {};
  orders.forEach((order) => {
    const key = order.ordered_date;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(order);
  });

  const totalSum = orders.reduce((sum, o) => sum + Number(o.total_price), 0);
  const totalItems = orders.reduce((sum, o) => sum + o.quantity, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Pedidos</h2>
        <div className="flex gap-1">
          {(['today', 'month', 'all'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-brand-500 text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              {mode === 'today' ? 'Hoy' : mode === 'month' ? 'Mes' : 'Todo'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary bar */}
      {orders.length > 0 && (
        <div className="card flex items-center justify-between bg-brand-50 border-brand-100">
          <div className="text-sm text-gray-600">
            <span className="font-semibold">{orders.length}</span> pedidos,{' '}
            <span className="font-semibold">{totalItems}</span> items
          </div>
          <div className="text-lg font-bold text-brand-600">${totalSum.toFixed(2)}</div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
        </div>
      ) : (
        <div className="space-y-3">
          {Object.entries(grouped).map(([date, dateOrders]) => (
            <div key={date}>
              <div className="mb-1.5 flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <span className="text-xs font-semibold text-gray-500">{formatDate(date)}</span>
                <span className="text-xs text-gray-400">
                  ({dateOrders.length} pedido{dateOrders.length !== 1 ? 's' : ''} · $
                  {dateOrders.reduce((s, o) => s + Number(o.total_price), 0).toFixed(2)})
                </span>
              </div>

              <div className="space-y-1.5">
                {dateOrders.map((order) => (
                  <div key={order.id} className="card flex items-center gap-3 py-2.5">
                    <div className="h-9 w-9 overflow-hidden rounded-lg bg-gray-50 shrink-0">
                      {order.product?.photo_url ? (
                        <img src={getPhotoUrl(order.product.photo_url) || ''} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-base">
                          {order.product?.category?.icon || '📦'}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {order.product?.name || 'Producto'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {order.employee?.name || '—'}
                        {order.quantity > 1 && ` · x${order.quantity}`}
                        {order.notes && ` · "${order.notes}"`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-brand-600">
                        ${Number(order.total_price).toFixed(2)}
                      </span>
                      <button
                        onClick={() => handleDelete(order)}
                        className="rounded-lg p-1.5 text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {orders.length === 0 && (
            <div className="card py-10 text-center">
              <RotateCcw className="mx-auto h-8 w-8 text-gray-300" />
              <p className="mt-2 text-sm text-gray-500">No hay pedidos</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
