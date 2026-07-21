import { useEffect, useState, useRef } from 'react';
import { Plus, Pencil, Trash2, Camera, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase, getPhotoUrl, uploadPhoto, deletePhoto } from '../supabase';
import type { Employee } from '../types';

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [name, setName] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const { data } = await supabase.from('employees').select('*').order('name');
    setEmployees(data || []);
    setLoading(false);
  }

  function openCreate() {
    setEditing(null);
    setName('');
    setPhotoFile(null);
    setPhotoPreview(null);
    setShowForm(true);
  }

  function openEdit(emp: Employee) {
    setEditing(emp);
    setName(emp.name);
    setPhotoPreview(emp.photo_url ? getPhotoUrl(emp.photo_url) : null);
    setPhotoFile(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setName('');
    setPhotoFile(null);
    setPhotoPreview(null);
  }

  async function handleSave() {
    if (!name.trim()) {
      toast.error('Ingresá un nombre');
      return;
    }

    setSaving(true);
    try {
      let photo_url = editing?.photo_url || null;

      if (photoFile) {
        if (editing?.photo_url) {
          await deletePhoto(editing.photo_url);
        }
        const path = await uploadPhoto(photoFile, 'employees');
        if (path) photo_url = path;
      }

      if (editing) {
        const { error } = await supabase.from('employees').update({ name: name.trim(), photo_url }).eq('id', editing.id);
        if (error) throw error;
        toast.success('Empleado actualizado');
      } else {
        const { error } = await supabase.from('employees').insert({ name: name.trim(), photo_url });
        if (error) throw error;
        toast.success('Empleado agregado');
      }

      closeForm();
      loadData();
    } catch (err) {
      console.error('Error saving employee:', err);
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(emp: Employee) {
    // Check if employee has orders
    const { count } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('employee_id', emp.id);
    if (count && count > 0) {
      if (!confirm(`"${emp.name}" tiene ${count} pedido(s). ¿Desactivar en vez de eliminar?`)) return;
      await supabase.from('employees').update({ is_active: false }).eq('id', emp.id);
      toast.success('Empleado desactivado');
      loadData();
      return;
    }

    if (!confirm(`¿Eliminar a "${emp.name}"?`)) return;
    try {
      if (emp.photo_url) await deletePhoto(emp.photo_url);
      await supabase.from('employees').delete().eq('id', emp.id);
      toast.success('Empleado eliminado');
      loadData();
    } catch {
      toast.error('Error al eliminar');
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

  const activeEmps = employees.filter((e) => e.is_active);
  const inactiveEmps = employees.filter((e) => !e.is_active);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Empleados</h2>
        <button onClick={openCreate} className="btn-primary text-xs">
          <Plus className="h-4 w-4" />
          Agregar
        </button>
      </div>

      {/* Active */}
      <div className="grid grid-cols-2 gap-3">
        {activeEmps.map((emp) => (
          <div key={emp.id} className="card flex flex-col items-center gap-2 text-center">
            <div className="h-16 w-16 overflow-hidden rounded-full bg-gray-50">
              {emp.photo_url ? (
                <img src={getPhotoUrl(emp.photo_url) || ''} alt={emp.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-brand-100 text-2xl font-bold text-brand-600">
                  {emp.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <p className="text-sm font-medium text-gray-800">{emp.name}</p>
            <div className="flex gap-1.5">
              <button onClick={() => openEdit(emp)} className="btn-secondary px-2.5 py-1.5 text-xs">
                <Pencil className="h-3 w-3" />
              </button>
              <button onClick={() => handleDelete(emp)} className="btn-danger px-2.5 py-1.5 text-xs">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}

        {activeEmps.length === 0 && (
          <div className="col-span-2 card py-8 text-center text-sm text-gray-400">
            No hay empleados todavía
          </div>
        )}
      </div>

      {/* Inactive */}
      {inactiveEmps.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Inactivos
          </h3>
          <div className="space-y-1.5">
            {inactiveEmps.map((emp) => (
              <div key={emp.id} className="card flex items-center gap-2 py-2 opacity-50">
                <div className="h-8 w-8 overflow-hidden rounded-full bg-gray-100">
                  {emp.photo_url ? (
                    <img src={getPhotoUrl(emp.photo_url) || ''} alt={emp.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm font-bold text-gray-400">
                      {emp.name.charAt(0)}
                    </div>
                  )}
                </div>
                <p className="flex-1 text-sm text-gray-500">{emp.name}</p>
                <span className="badge bg-gray-100 text-gray-500">Inactivo</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-20 flex items-end sm:items-center justify-center bg-black/40">
          <div className="w-full max-w-lg rounded-t-2xl bg-white p-5 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800">
                {editing ? 'Editar empleado' : 'Nuevo empleado'}
              </h3>
              <button onClick={closeForm} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex justify-center">
                <label className="relative cursor-pointer">
                  <div className="h-24 w-24 overflow-hidden rounded-full bg-gray-100">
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Nombre del empleado"
                />
              </div>

              <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
                {saving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {editing ? 'Guardar cambios' : 'Agregar empleado'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
