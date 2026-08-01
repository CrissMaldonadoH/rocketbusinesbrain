"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { listarUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario, CorreoDuplicadoError, UsuarioNoEncontradoError,
} from "@/app/backend/login/usuarios.model";
import type { ActionResult, Usuario, UsuarioInput, UsuarioUpdateInput } from "@/types/types";

async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new Error("No autorizado.");
  }
}

export async function listarUsuariosAction(): Promise<ActionResult<Usuario[]>> {
  try {
    await requireSession();
    const usuarios = await listarUsuarios();
    return { success: true, data: usuarios };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Error al listar usuarios." };
  }
}

export async function crearUsuarioAction(input: UsuarioInput): Promise<ActionResult<Usuario>> {
  try {
    await requireSession();
    const usuario = await crearUsuario(input);
    revalidatePath("/dashboard");
    return { success: true, data: usuario };
  } catch (err) {
    if (err instanceof CorreoDuplicadoError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: err instanceof Error ? err.message : "Error al crear el usuario." };
  }
}

export async function actualizarUsuarioAction(
  id: string,
  input: UsuarioUpdateInput,
): Promise<ActionResult<Usuario>> {
  try {
    await requireSession();
    const usuario = await actualizarUsuario(id, input);
    revalidatePath("/dashboard");
    return { success: true, data: usuario };
  } catch (err) {
    if (err instanceof CorreoDuplicadoError || err instanceof UsuarioNoEncontradoError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: err instanceof Error ? err.message : "Error al actualizar el usuario." };
  }
}

export async function eliminarUsuarioAction(id: string): Promise<ActionResult<null>> {
  try {
    await requireSession();
    await eliminarUsuario(id);
    revalidatePath("/dashboard");
    return { success: true, data: null };
  } catch (err) {
    if (err instanceof UsuarioNoEncontradoError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: err instanceof Error ? err.message : "Error al eliminar el usuario." };
  }
}