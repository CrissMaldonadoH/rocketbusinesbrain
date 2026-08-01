import bcrypt from "bcryptjs";
import { prisma } from "@/app/backend/db/prisma";
import { Usuario, UsuarioInput, UsuarioUpdateInput, UsuarioPrisma } from "@/types/types";

const SALT_ROUNDS = 10;

export class UsuarioNoAutorizadoError extends Error {}
export class CorreoDuplicadoError extends Error {}
export class UsuarioNoEncontradoError extends Error {}
export class CredencialesInvalidasError extends Error {}


function serializarUsuario(u: UsuarioPrisma): Usuario {
  return {
    id: u.id.toString(),
    nombre: u.nombre,
    apellido: u.apellido,
    correo: u.correo,
    telefono: u.telefono,
    estado: u.estado,
    fechaCreacion: u.fechaCreacion.toISOString(),
    fechaActualizacion: u.fechaActualizacion ? u.fechaActualizacion.toISOString() : null,
  };
}

export async function verificarUsuarioAutorizado(correo: string): Promise<boolean> {
  try {
    const usuario = await prisma.usuario.findUnique({ where: { correo } });
    return !!usuario && usuario.estado;
  } catch (err) {
    console.error("Error verificando autorización de usuario:", err);
    throw new Error("No se pudo verificar el usuario en este momento.");
  }
}

export async function verificarCredenciales(correo: string, password: string): Promise<Usuario> {
  const usuario = await prisma.usuario.findUnique({ where: { correo } });

  if (!usuario || !usuario.estado || !usuario.passwordHash) {
    throw new CredencialesInvalidasError("Correo o contraseña incorrectos.");
  }

  const passwordValido = await bcrypt.compare(password, usuario.passwordHash);
  if (!passwordValido) {
    throw new CredencialesInvalidasError("Correo o contraseña incorrectos.");
  }

  return serializarUsuario(usuario);
}

export async function listarUsuarios(): Promise<Usuario[]> {
  const usuarios = await prisma.usuario.findMany({ orderBy: { id: "asc" } });
  return usuarios.map(serializarUsuario);
}

export async function crearUsuario(input: UsuarioInput): Promise<Usuario> {
  const { nombre, apellido, correo, telefono, password } = input;

  if (!nombre?.trim() || !apellido?.trim() || !correo?.trim() || !telefono?.trim()) {
    throw new Error("Nombre, apellido, correo y teléfono son obligatorios.");
  }

  const passwordHash = password && password.trim().length > 0 ? await bcrypt.hash(password, SALT_ROUNDS) : null;

  try {
    const usuario = await prisma.usuario.create({
      data: {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        passwordHash,
        estado: true, 
      },
    });
    return serializarUsuario(usuario);
  } catch (err: any) {
    if (err?.code === "P2002") {
      throw new CorreoDuplicadoError(`El correo ${correo} ya está registrado.`);
    }
    console.error("Error creando usuario:", err);
    throw new Error("No se pudo crear el usuario.");
  }
}

export async function actualizarUsuario(id: string, input: UsuarioUpdateInput): Promise<Usuario> {
  const existente = await prisma.usuario.findUnique({ where: { id: BigInt(id) } });
  if (!existente) {
    throw new UsuarioNoEncontradoError(`No se encontró el usuario con id ${id}.`);
  }

  const data: Record<string, unknown> = {
    fechaActualizacion: new Date(), // se define en backend
  };

  if (input.nombre !== undefined) data.nombre = input.nombre.trim();
  if (input.apellido !== undefined) data.apellido = input.apellido.trim();
  if (input.correo !== undefined) data.correo = input.correo.trim();
  if (input.telefono !== undefined) data.telefono = input.telefono.trim();
  if (input.estado !== undefined) data.estado = input.estado;
  if (input.password !== undefined && input.password.trim().length > 0) {
    data.passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  }

  try {
    const usuario = await prisma.usuario.update({
      where: { id: BigInt(id) },
      data,
    });
    return serializarUsuario(usuario);
  } catch (err: any) {
    if (err?.code === "P2002") {
      throw new CorreoDuplicadoError(`El correo ${input.correo} ya está registrado.`);
    }
    console.error("Error actualizando usuario:", err);
    throw new Error("No se pudo actualizar el usuario.");
  }
}

export async function eliminarUsuario(id: string): Promise<void> {
  const existente = await prisma.usuario.findUnique({ where: { id: BigInt(id) } });
  if (!existente) {
    throw new UsuarioNoEncontradoError(`No se encontró el usuario con id ${id}.`);
  }

  try {
    await prisma.usuario.delete({ where: { id: BigInt(id) } });
  } catch (err) {
    console.error("Error eliminando usuario:", err);
    throw new Error("No se pudo eliminar el usuario.");
  }
}