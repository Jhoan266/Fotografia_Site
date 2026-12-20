import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

/**
 * Correos de cuentas existentes (lista separada por comas en EDITORIAL_PUBLISHERS) que pueden editar y
 * publicar el estudio sin ser administradores: no ven las sesiones ni las galerías de otros clientes.
 */
export function isEditorialPublisher(user: { email: string }, list = process.env.EDITORIAL_PUBLISHERS ?? ""): boolean {
  const email = user.email.trim().toLowerCase();
  return email !== "" && list.split(",").some((item) => item.trim().toLowerCase() === email);
}

/** Quién puede publicar o recuperar versiones: el propietario (administrador) y los publicadores autorizados. */
export function canPublishEditorial(user: { role: string; email: string }, list?: string): boolean {
  return user.role === "ADMIN" || isEditorialPublisher(user, list);
}

export async function requireEditor() {
  const user = await requireUser();
  if (!user) return null;
  if (canPublishEditorial(user)) return user;
  const permissions = await prisma.user.findUnique({
    where: { id: user.id },
    select: { editorialDesigner: true },
  });
  return permissions?.editorialDesigner ? user : null;
}
