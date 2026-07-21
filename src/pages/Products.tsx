import { useEffect, useState, useRef } from 'react';
import { Plus, Pencil, Trash2, Camera, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase, getPhotoUrl, uploadPhoto, deletePhoto } from '../supabase';
import type { Product, Category } from '../types';

interface FormData {
  name: string;
  category_id: string;
  price: string;
}

const emptyForm: FormData = { name: '', category_id: '', price: '' };

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const [prodRes, catRes] = await Promise.all([
      supabase.from('products').select('*, category:categories(*)').order('name'),
      supabase.from('categories').select('*').order('sort_order'),
    ]);
    setProducts(prodRes.data || []);
    setCategories(catRes.data || []);
    setLoading(false);
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setPhotoPreview(null);
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      category_id: product.category_id || '',
      price: String(product.price),
    });
    setPhotoPreview(product.photo_url ? getPhotoUrl(product.photo_url) : null);
    setPhotoFile(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setPhotoPreview(null);
  }

  async function handleSave() {
    if (!form.name || !form.price) {
      toast.error('Completá nombre y precio');
      return;
    }

    setSaving(true);
    try {
      let photo_url = editing?.photo_url || null;

      // Upload new photo if selected
      if (photoFile) {
        // Delete old photo if exists
        if (editing?.photo_url) {
          await deletePhoto(editing.photo_url);
        }
        const path = await uploadPhoto(photoFile, 'products');
        if (path) photo_url = path;
      }

      const productData = {
        name: form.name,
        category_id: form.category_id || null,
        price: parseFloat(form.price),
        photo_url,
      };

      if (editing) {
        const { error } = await supabase.from('products').update(productData).eq('id', editing.id);
        if (error) throw error;
        toast.success('Producto actualizado');
      } else {
        const { error } = await supabase.from('products').insert(productData);
        if (error) throw error;
        toast.success('Producto creado');
      }

      closeForm();
      loadData();
    } catch (err) {
      console.error('Error saving product:', err);
      toast.error('Error al guardar producto');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    if (!confirm(`¿Eliminar "${product.name}"?`)) return;

    try {
      if (product.photo_url) {
        await deletePhoto(product.photo_url);
      }
      const { error } = await supabase.from('products').delete().eq('id', product.id);
      if (error) throw error;
      toast.success('Producto eliminado');
      loadData();
    } catch (err) {
      console.error('Error deleting product:', err);
      toast.error('Error al eliminar producto');
    }
  }

  async function toggleAvailability(product: Product) {
    try {
      await supabase.from('products').update({ is_available: !product.is_available }).eq('id', product.id);
      loadData();
    } catch {
      toast.error('Error al actualizar');
    }
  }

  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
      </div>
    );
  }

  // Group by category
  const grouped = categories.map((cat) => ({
    category: cat,
    products: products.filter((p) => p.category_id === cat.id),
  }));

  // Uncategorized
  const uncategorized = products.filter((p) => !p.category_id);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Productos</h2>
        <button onClick={openCreate} className="btn-primary text-xs">
          <Plus className="h-4 w-4" />
          Nuevo
        </button>
      </div>

      {/* Product list */}
      {grouped.map(({ category, products: catProducts }) =>
        catProducts.length > 0 && (
          <div key={category.id}>
            <h3 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {category.icon} {category.name}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {catProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onEdit={() => openEdit(product)}
                  onDelete={() => handleDelete(product)}
                  onToggle={() => toggleAvailability(product)}
                />
              ))}
            </div>
          </div>
        )
      )}

      {uncategorized.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            📦 Sin categoría
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {uncategorized.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onEdit={() => openEdit(product)}
                onDelete={() => handleDelete(product)}
                onToggle={() => toggleAvailability(product)}
              />
            ))}
          </div>
        </div>
      )}

      {products.length === 0 && (
        <div className="card py-8 text-center text-sm text-gray-400">
          No hay productos todavía. ¡Agregá el primero!
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-20 flex items-end sm:items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-t-2xl bg-white p-5 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800">
                {editing ? 'Editar producto' : 'Nuevo producto'}
              </h3>
              <button onClick={closeForm} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Photo */}
              <div className="flex justify-center">
                <label className="relative cursor-pointer">
                  <div className="h-24 w-24 overflow-hidden rounded-xl bg-gray-100">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Camera className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 rounded-full bg-brand-500 p-1.5 shadow">
                    <Camera className="h-4 w-4 text-white" />
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500">Nombre</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field mt-1"
                  placeholder="Ej: Jamón y queso"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500">Categoría</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="input-field mt-1"
                >
                  <option value="">Sin categoría</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500">Precio ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="input-field mt-1"
                  placeholder="0.00"
                />
              </div>

              <button
                onClick={handleSave}
                disabled={saving}
                className="btn-primary w-full"
              >
                {saving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {editing ? 'Guardar cambios' : 'Crear producto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Product Card Component
function ProductCard({
  product,
  onEdit,
  onDelete,
  onToggle,
}: {
  product: Product;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  return (
    <div className={`card flex flex-col gap-2 ${!product.is_available ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-2">
        <div className="h-10 w-10 overflow-hidden rounded-lg bg-gray-50">
          {product.photo_url ? (
            <img src={getPhotoUrl(product.photo_url) || ''} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-lg">
              {product.category?.icon || '📦'}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium truncate ${product.is_available ? 'text-gray-800' : 'text-gray-400'}`}>
            {product.name}
          </p>
          <p className="text-xs font-bold text-brand-600">
            ${Number(product.price).toFixed(2)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button onClick={onToggle} className="btn-secondary flex-1 py-1.5 text-xs">
          {product.is_available ? 'Disponible' : 'Oculto'}
        </button>
        <button onClick={onEdit} className="btn-secondary px-2.5 py-1.5">
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button onClick={onDelete} className="btn-danger px-2.5 py-1.5">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
