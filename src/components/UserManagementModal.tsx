"use client";

import { useState, type FormEvent } from "react";
import type { Usuario } from "@/types/types";
import {
  crearUsuarioAction,
  actualizarUsuarioAction,
  eliminarUsuarioAction,
} from "@/app/backend/login/usuarios.actions";

interface FormState {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  password: string;
  estado: boolean;
}

const EMPTY_FORM: FormState = {
  nombre: "",
  apellido: "",
  correo: "",
  telefono: "",
  password: "",
  estado: true,
};

interface Props {
  usuariosIniciales: Usuario[];
}

export default function UserManagementModal({ usuariosIniciales }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [usuarios, setUsuarios] = useState<Usuario[]>(usuariosIniciales);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setIsCreating(false);
    setError(null);
  };

  const openModal = () => setIsOpen(true);
  const closeModal = () => {
    setIsOpen(false);
    resetForm();
  };

  const startCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setIsCreating(true);
    setError(null);
  };

  const startEdit = (usuario: Usuario) => {
    setForm({
      nombre: usuario.nombre,
      apellido: usuario.apellido ?? "",
      correo: usuario.correo,
      telefono: usuario.telefono ?? "",
      password: "",
      estado: usuario.estado,
    });
    setEditingId(usuario.id);
    setIsCreating(false);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.nombre.trim() || !form.apellido.trim() || !form.correo.trim() || !form.telefono.trim()) {
      setError("Nombre, apellido, correo y teléfono son obligatorios.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        const result = await actualizarUsuarioAction(editingId, {
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          correo: form.correo.trim(),
          telefono: form.telefono.trim(),
          estado: form.estado,
          password: form.password.trim() ? form.password : undefined,
        });
        if (!result.success || !result.data) {
          setError(result.error ?? "No se pudo actualizar el usuario.");
          return;
        }
        setUsuarios((prev) => prev.map((u) => (u.id === editingId ? result.data! : u)));
      } else {
        const result = await crearUsuarioAction({
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          correo: form.correo.trim(),
          telefono: form.telefono.trim(),
          password: form.password.trim() || undefined,
        });
        if (!result.success || !result.data) {
          setError(result.error ?? "No se pudo crear el usuario.");
          return;
        }
        setUsuarios((prev) => [...prev, result.data!]);
      }
      resetForm();
    } catch {
      setError("Ocurrió un error inesperado. Inténtalo de nuevo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Seguro que deseas eliminar este usuario? Esta acción no se puede deshacer.")) {
      return;
    }
    setDeletingId(id);
    setError(null);
    try {
      const result = await eliminarUsuarioAction(id);
      if (!result.success) {
        setError(result.error ?? "No se pudo eliminar el usuario.");
        return;
      }
      setUsuarios((prev) => prev.filter((u) => u.id !== id));
      if (editingId === id) resetForm();
    } catch {
      setError("Ocurrió un error inesperado al eliminar el usuario.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="shrink-0 rounded-lg bg-clinical-800 px-4 py-2.5 text-sm font-semibold text-brand-white shadow-sm transition hover:bg-clinical-700"
      >
        Administrar usuarios
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 px-4 py-8">
          <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-xl2 bg-brand-white shadow-card">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
              <h2 className="font-display text-lg font-bold text-clinical-900">
                Administración de usuarios
              </h2>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5">
              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-brand-red/30 bg-brand-red-soft px-4 py-3 text-sm text-brand-red-dark"
                >
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-red" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-neutral-600">
                  {usuarios.length} usuario{usuarios.length === 1 ? "" : "s"} registrado
                  {usuarios.length === 1 ? "" : "s"}
                </p>
                {!isCreating && !editingId && (
                  <button
                    type="button"
                    onClick={startCreate}
                    className="rounded-lg border border-clinical-700 px-3 py-1.5 text-xs font-semibold text-clinical-700 hover:bg-clinical-50"
                  >
                    + Nuevo usuario
                  </button>
                )}
              </div>

              {(isCreating || editingId) && (
                <form
                  onSubmit={handleSubmit}
                  className="mb-6 grid grid-cols-1 gap-3 rounded-xl2 border border-neutral-200 p-4 sm:grid-cols-2"
                >
                  <div className="sm:col-span-2">
                    <h3 className="text-sm font-semibold text-clinical-900">
                      {editingId ? "Editar usuario" : "Nuevo usuario"}
                    </h3>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Nombre
                    </label>
                    <input
                      value={form.nombre}
                      onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-clinical-700"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Apellido
                    </label>
                    <input
                      value={form.apellido}
                      onChange={(e) => setForm((f) => ({ ...f, apellido: e.target.value }))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-clinical-700"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Correo
                    </label>
                    <input
                      type="email"
                      value={form.correo}
                      onChange={(e) => setForm((f) => ({ ...f, correo: e.target.value }))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-clinical-700"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Teléfono
                    </label>
                    <input
                      value={form.telefono}
                      onChange={(e) => setForm((f) => ({ ...f, telefono: e.target.value }))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-clinical-700"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Contraseña{" "}
                      {editingId && (
                        <span className="normal-case text-neutral-400">(dejar en blanco para no cambiar)</span>
                      )}
                    </label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-clinical-700"
                      placeholder={editingId ? "••••••••" : "Opcional"}
                    />
                  </div>

                  {editingId && (
                    <div className="flex items-center gap-2">
                      <input
                        id="estado"
                        type="checkbox"
                        checked={form.estado}
                        onChange={(e) => setForm((f) => ({ ...f, estado: e.target.checked }))}
                        className="h-4 w-4 rounded border-neutral-300"
                      />
                      <label htmlFor="estado" className="text-sm text-neutral-700">
                        Usuario activo
                      </label>
                    </div>
                  )}

                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-lg bg-clinical-800 px-4 py-2 text-sm font-semibold text-brand-white hover:bg-clinical-700 disabled:opacity-60"
                    >
                      {isSubmitting ? "Guardando…" : editingId ? "Guardar cambios" : "Crear usuario"}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                      <th className="py-2 pr-4">Nombre</th>
                      <th className="py-2 pr-4">Correo</th>
                      <th className="py-2 pr-4">Teléfono</th>
                      <th className="py-2 pr-4">Estado</th>
                      <th className="py-2 pr-4"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((usuario) => (
                      <tr key={usuario.id} className="border-b border-neutral-100">
                        <td className="py-2 pr-4 text-neutral-900">
                          {usuario.nombre} {usuario.apellido}
                        </td>
                        <td className="py-2 pr-4 text-neutral-700">{usuario.correo}</td>
                        <td className="py-2 pr-4 text-neutral-700">{usuario.telefono}</td>
                        <td className="py-2 pr-4">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              usuario.estado ? "bg-vital-100 text-vital-600" : "bg-neutral-100 text-neutral-500"
                            }`}
                          >
                            {usuario.estado ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td className="py-2 pr-4">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(usuario)}
                              className="text-xs font-semibold text-clinical-700 hover:underline"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(usuario.id)}
                              disabled={deletingId === usuario.id}
                              className="text-xs font-semibold text-brand-red hover:underline disabled:opacity-60"
                            >
                              {deletingId === usuario.id ? "Eliminando…" : "Eliminar"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {usuarios.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-neutral-400">
                          No hay usuarios registrados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}