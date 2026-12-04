import { api } from "../lib/api";

function mapearCuenta(u) {
  if (!u) return null;
  return {
    id: u.id,
    nombre: u.nombre,
    correo: u.correo,
    rol: u.rol,
    tituloRol: u.tituloRol || "",
    fechaAlta: u.fechaAlta || null,
    password: ""
  };
}

export async function listarCuentas() {
  const data = await api.get("/api/usuarios");
  return (data || []).map(mapearCuenta);
}

export async function crearCuenta(cuenta, usuarioId = null) {
  const u = await api.post("/api/usuarios", {
    correo: cuenta.correo,
    password: cuenta.password,
    nombre: cuenta.nombre,
    rol: cuenta.rol,
    tituloRol: cuenta.tituloRol || null
  });
  return mapearCuenta(u);
}

export async function actualizarCuenta(cuenta, usuarioId = null) {
  const u = await api.put(`/api/usuarios/${cuenta.id}`, {
    correo: cuenta.correo,
    password: cuenta.password || cuenta.nuevaPassword || null,
    nombre: cuenta.nombre,
    rol: cuenta.rol,
    tituloRol: cuenta.tituloRol || null
  });
  return mapearCuenta(u);
}

export async function eliminarCuenta(id, usuarioId = null) {
  await api.del(`/api/usuarios/${id}`);
}

// El login real se hace en App.jsx vía backendApi.login; esto queda como alias
// de compatibilidad para no romper los imports existentes.
export async function loginUsuario() {
  return null;
}
