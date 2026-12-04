import { api } from "../lib/api";

const EVALUACION_VACIA = {
  fechaEntrevista: "",
  resultado: "",
  observacionesEvaluador: "",
  archivoTranscripcion: "",
  archivoInformeFinal: ""
};

// Backend (SolicitudResponse) -> objeto que usa la UI
export function mapearSolicitud(s) {
  if (!s) return null;
  const ev = s.evaluacion || {};
  return {
    id: s.id,
    codigo: s.codigo ?? "",
    rut: s.rut,
    candidato: s.candidato,
    cargo: s.cargo,
    familiaCargo: s.familiaCargo,
    emisor: s.solicitadoPor ?? "",
    origen: "Externo",
    estado: s.estado,
    fecha: s.fechaSolicitud ?? s.fecha ?? null,
    contacto: s.telefono ?? "",
    email: s.correo ?? "",
    direccion: s.direccion ?? "",
    observaciones: s.observaciones ?? "",
    cvArchivo: s.cvAdjunto ?? "",
    entrevistaArchivo: ev.archivoTranscripcion || "",
    informeArchivo: ev.archivoInformeFinal || "",
    resultado: ev.resultado || "",
    fechaEntrevista: ev.fechaEntrevista || "",
    observacionesEvaluador: ev.observacionesEvaluador || "",
    evaluacion: { ...EVALUACION_VACIA, ...(ev || {}) },
    compatibilidad: null,
    comentarioIA: "",
    alertaCV: false,
    iaAnalisis: ev.analisisIa || null
  };
}

// Objeto de la UI -> payload del backend
function aBackend(s) {
  return {
    rut: s.rut || null,
    candidato: s.candidato,
    correo: s.email || null,
    telefono: s.contacto || null,
    direccion: s.direccion || null,
    cargo: s.cargo,
    familiaCargo: s.familiaCargo || null,
    fechaSolicitud: s.fecha || null,
    solicitadoPor: s.emisor || null,
    responsable: s.responsable || null,
    cvAdjunto: s.cvArchivo || null,
    estado: s.estado || null,
    observaciones: s.observaciones || null,
    evaluacion: {
      fechaEntrevista: s.fechaEntrevista || "",
      resultado: s.resultado || "",
      observacionesEvaluador: s.observacionesEvaluador || "",
      archivoTranscripcion: s.entrevistaArchivo || "",
      archivoInformeFinal: s.informeArchivo || ""
    }
  };
}

export async function listarSolicitudes() {
  const data = await api.get("/api/solicitudes?size=100");
  return (data.content || []).map(mapearSolicitud);
}

export async function crearSolicitud(solicitud, usuarioId = null) {
  const s = await api.post("/api/solicitudes", aBackend(solicitud));
  return mapearSolicitud(s);
}

export async function actualizarSolicitud(solicitud, usuarioId = null) {
  const s = await api.put(`/api/solicitudes/${solicitud.id}`, aBackend(solicitud));
  return mapearSolicitud(s);
}

export async function guardarEvaluacion(solicitud, usuarioId = null) {
  const body = {
    estado: solicitud.estado,
    evaluacion: {
      fechaEntrevista: solicitud.fechaEntrevista || "",
      resultado: solicitud.resultado || "",
      observacionesEvaluador: solicitud.observacionesEvaluador || "",
      archivoTranscripcion: solicitud.entrevistaArchivo || "",
      archivoInformeFinal: solicitud.informeArchivo || ""
    }
  };
  const s = await api.patch(`/api/solicitudes/${solicitud.id}/evaluacion`, body);
  return mapearSolicitud(s);
}

export async function eliminarSolicitud(id, usuarioId = null) {
  await api.del(`/api/solicitudes/${id}`);
}

export async function cambiarEstado(id, estado) {
  const s = await api.patch(`/api/solicitudes/${id}/estado`, { estado });
  return mapearSolicitud(s);
}

export async function subirCv(id, archivo) {
  const formData = new FormData();
  formData.append("archivo", archivo);
  await api.postForm(`/api/solicitudes/${id}/cv`, formData);
}
