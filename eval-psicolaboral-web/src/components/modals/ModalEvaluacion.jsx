import { useState, useEffect, useRef } from 'react';
import { analizarCvIA } from '../../services/ia';

function badgeColor(p) {
  if (p == null) return 'bg-secondary';
  if (p >= 70) return 'bg-success';
  if (p >= 40) return 'bg-warning';
  return 'bg-danger';
}

export default function ModalEvaluacion({
  solicitud,
  resultados = [],
  onClose,
  onCerrar,
  onGuardarEvaluacion,
  onGuardar,
  onCambiarEstado,
  onEliminar
}) {
  const cerrarModal = onClose || onCerrar || (() => {});
  const guardar = onGuardarEvaluacion || onGuardar || (() => {});
  const opcionesResultado = resultados?.length
    ? resultados
    : [
        { nombre: 'Recomendable' },
        { nombre: 'Recomendable con Observaciones' },
        { nombre: 'No Recomendable' }
      ];

  const [fechaEntrevista, setFechaEntrevista] = useState(solicitud?.fechaEntrevista || '');
  const [observacionesEvaluador, setObservacionesEvaluador] = useState(solicitud?.observacionesEvaluador || '');
  const [resultado, setResultado] = useState(solicitud?.resultado || '');
  const [estadoActual, setEstadoActual] = useState(solicitud?.estado || 'Pendiente');
  const [iniciandoEntrevista, setIniciandoEntrevista] = useState(false);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Archivos del expediente
  const [cvArchivo, setCvArchivo] = useState(solicitud?.cvArchivo || '');
  const [entrevistaArchivo, setEntrevistaArchivo] = useState(solicitud?.entrevistaArchivo || '');
  const [informeArchivo, setInformeArchivo] = useState(solicitud?.informeArchivo || '');

  // Control de menús desplegables (3 puntos)
  const [menuAbierto, setMenuAbierto] = useState(null); // 'cv' | 'pauta' | 'informe' | null

  // Referencias a inputs de archivos ocultos
  const cvInputRef = useRef(null);
  const pautaInputRef = useRef(null);
  const informeInputRef = useRef(null);

  const [analisisIa, setAnalisisIa] = useState(null);
  const [cargandoIA, setCargandoIA] = useState(false);
  const [errorIA, setErrorIA] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') cerrarModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cerrarModal]);

  if (!solicitud) return null;

  const handleDescargar = (archivo, tipo) => {
    alert(`Descargando ${tipo}: ${archivo}`);
  };

  const toggleMenu = (tipo, e) => {
    e.stopPropagation();
    setMenuAbierto(menuAbierto === tipo ? null : tipo);
  };

  const handleSeleccionArchivo = (tipo, e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (tipo === 'cv') setCvArchivo(file.name);
    if (tipo === 'pauta') setEntrevistaArchivo(file.name);
    if (tipo === 'informe') setInformeArchivo(file.name);

    setMenuAbierto(null);
    e.target.value = '';
  };

  const handleIniciarEntrevista = async () => {
    if (!onCambiarEstado) return;
    setIniciandoEntrevista(true);
    try {
      await onCambiarEstado(solicitud.id, 'En proceso');
      setEstadoActual('En proceso');
    } catch (err) {
      setError(err.message || 'No fue posible iniciar la entrevista.');
    } finally {
      setIniciandoEntrevista(false);
    }
  };

  const handleEliminar = async () => {
    if (!onEliminar) return;
    if (!window.confirm('¿Seguro que quieres eliminar este postulante?')) return;
    try {
      await onEliminar(solicitud.id);
      cerrarModal();
    } catch (err) {
      setError(err.message || 'No fue posible eliminar el postulante.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setGuardando(true);

    const nuevoEstado = resultado ? 'Finalizada' : (fechaEntrevista ? 'En proceso' : estadoActual);

    // Asignación de nombres si dictaminó y no adjuntó archivo manual
    const nombreInformeFinal = informeArchivo || (resultado ? `Informe_Psicolaboral_${solicitud.candidato.replace(/\s+/g, '_')}.pdf` : '');
    const nombrePautaFinal = entrevistaArchivo || (fechaEntrevista ? `Pauta_Entrevista_${solicitud.candidato.replace(/\s+/g, '_')}.pdf` : '');

    try {
      await guardar({
        ...solicitud,
        cvArchivo,
        fechaEntrevista: fechaEntrevista || null,
        observacionesEvaluador: observacionesEvaluador.trim() || null,
        resultado: resultado || null,
        estado: nuevoEstado,
        informeArchivo: nombreInformeFinal,
        entrevistaArchivo: nombrePautaFinal
      });
    } catch (err) {
      setError(err.message || 'No fue posible guardar la evaluación.');
    } finally {
      setGuardando(false);
    }
  };

  const handleAnalizarIA = async () => {
    setErrorIA('');
    setCargandoIA(true);
    setAnalisisIa(null);
    try {
      const resultadoIA = await analizarCvIA(solicitud.id);
      setAnalisisIa(resultadoIA);
    } catch (err) {
      setErrorIA(err.message || 'No fue posible analizar el CV.');
    } finally {
      setCargandoIA(false);
    }
  };

  return (
    <div
      className="modal show d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)', zIndex: 1055 }}
      onClick={() => {
        setMenuAbierto(null);
        cerrarModal();
      }}
    >
      <div
        className="modal-dialog modal-lg modal-dialog-centered"
        onClick={(e) => {
          e.stopPropagation();
          setMenuAbierto(null);
        }}
      >
        <div className="modal-content border-0 shadow-lg rounded-3">
          <div className="modal-header bg-light py-3">
            <h5 className="modal-title fw-bold text-primary mb-0">
              <i className="bi bi-clipboard2-pulse me-2"></i>
              Evaluación Psicolaboral & Dictamen Clínico
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Cerrar"
              onClick={cerrarModal}
            ></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              {/* 1. Resumen del Candidato */}
              <div className="d-flex justify-content-between align-items-center mb-3 p-3 bg-light rounded-3 border">
                <div>
                  <h6 className="fw-bold mb-1 text-dark">{solicitud.candidato}</h6>
                  <span className="text-muted small">
                    RUT: <strong>{solicitud.rut}</strong> · Cargo: <strong>{solicitud.cargo}</strong>
                  </span>
                </div>
                <div className="d-flex gap-2">
                  <span className={`badge ${solicitud.origen === 'Interno' ? 'bg-primary' : 'bg-secondary'}`}>
                    {solicitud.origen || 'Externo'}
                  </span>
                  <span className="badge bg-dark">{estadoActual}</span>
                </div>
              </div>

              {estadoActual === 'Pendiente' && (
                <div className="mb-3 text-end">
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={handleIniciarEntrevista}
                    disabled={iniciandoEntrevista}
                  >
                    {iniciandoEntrevista ? (
                      <><span className="spinner-border spinner-border-sm me-1"></span>Iniciando...</>
                    ) : (
                      <><i className="bi bi-play-circle me-1"></i>Iniciar entrevista</>
                    )}
                  </button>
                </div>
              )}

              {estadoActual === 'En proceso' && (
                <div className="mb-3 text-muted small">
                  <i className="bi bi-hourglass-split me-1"></i>Entrevista en proceso
                </div>
              )}

              {/* Asistente IA: compatibilidad CV vs cargo */}
              <div className="mb-4">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <label className="form-label small fw-bold text-dark d-flex align-items-center gap-1 mb-0">
                    <i className="bi bi-stars text-primary"></i>
                    <span>Análisis de Compatibilidad con IA</span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleAnalizarIA}
                    disabled={cargandoIA}
                  >
                    {cargandoIA ? (
                      <><span className="spinner-border spinner-border-sm me-1"></span>Analizando...</>
                    ) : (
                      <><i className="bi bi-stars me-1"></i>Analizar CV con IA</>
                    )}
                  </button>
                </div>

                {errorIA && <div className="alert alert-warning py-2 small mb-2">{errorIA}</div>}

                {analisisIa && (
                  <div className="card border" style={{ backgroundColor: 'var(--aqua-bg)' }}>
                    <div className="card-body p-3">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <span className="small fw-semibold text-dark">Compatibilidad:</span>
                        <span className={`badge ${badgeColor(analisisIa.porcentajeCompatibilidad)}`}>
                          {analisisIa.porcentajeCompatibilidad != null ? `${analisisIa.porcentajeCompatibilidad}%` : '—'}
                        </span>
                      </div>

                      {analisisIa.resumen && <p className="small text-muted mb-2">{analisisIa.resumen}</p>}

                      {Array.isArray(analisisIa.fortalezas) && analisisIa.fortalezas.length > 0 && (
                        <div className="mb-2">
                          <div className="small fw-semibold text-success mb-1"><i className="bi bi-check-circle me-1"></i>Fortalezas</div>
                          <ul className="small text-muted mb-0 ps-3">
                            {analisisIa.fortalezas.map((f, i) => <li key={i}>{f}</li>)}
                          </ul>
                        </div>
                      )}

                      {Array.isArray(analisisIa.brechas) && analisisIa.brechas.length > 0 && (
                        <div className="mb-2">
                          <div className="small fw-semibold text-warning mb-1"><i className="bi bi-exclamation-circle me-1"></i>Brechas</div>
                          <ul className="small text-muted mb-0 ps-3">
                            {analisisIa.brechas.map((b, i) => <li key={i}>{b}</li>)}
                          </ul>
                        </div>
                      )}

                      {Array.isArray(analisisIa.alertasInconsistencias) && analisisIa.alertasInconsistencias.length > 0 && (
                        <div className="mb-2">
                          <div className="small fw-semibold text-danger mb-1"><i className="bi bi-bell me-1"></i>Alertas a verificar</div>
                          <ul className="small text-muted mb-0 ps-3">
                            {analisisIa.alertasInconsistencias.map((a, i) => (
                              <li key={i}>
                                {typeof a === 'string' ? a : a.descripcion}
                                {typeof a === 'object' && a.severidad ? ` (${a.severidad})` : ''}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {Array.isArray(analisisIa.preguntasSugeridas) && analisisIa.preguntasSugeridas.length > 0 && (
                        <div className="mb-2">
                          <div className="small fw-semibold text-dark mb-1"><i className="bi bi-chat-dots me-1"></i>Preguntas sugeridas para la entrevista</div>
                          <ol className="small text-muted mb-0 ps-3">
                            {analisisIa.preguntasSugeridas.map((p, i) => <li key={i}>{p}</li>)}
                          </ol>
                        </div>
                      )}

                      {analisisIa.limitaciones && (
                        <p className="small text-muted fst-italic mb-0 border-top pt-2 mt-2">
                          <i className="bi bi-info-circle me-1"></i>{analisisIa.limitaciones}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Documentos del Expediente (CV, Pauta e Informe con menú de 3 puntos) */}
              <div className="mb-4">
                <label className="form-label small fw-bold text-dark d-flex align-items-center gap-1 mb-2">
                  <i className="bi bi-folder2-open text-primary"></i>
                  <span>Documentación del Expediente</span>
                </label>

                {/* Inputs ocultos activados por el menú */}
                <input
                  type="file"
                  ref={cvInputRef}
                  style={{ display: 'none' }}
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => handleSeleccionArchivo('cv', e)}
                />
                <input
                  type="file"
                  ref={pautaInputRef}
                  style={{ display: 'none' }}
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => handleSeleccionArchivo('pauta', e)}
                />
                <input
                  type="file"
                  ref={informeInputRef}
                  style={{ display: 'none' }}
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => handleSeleccionArchivo('informe', e)}
                />

                <div className="d-flex flex-column gap-2">
                  {/* Tarjeta 1: Currículum Vitae */}
                  <div className="p-2 px-3 bg-white border rounded d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center gap-2">
                      <i className="bi bi-file-earmark-person text-danger fs-5"></i>
                      <div>
                        <div className="small fw-semibold text-dark">Currículum Vitae (CV)</div>
                        <div className="text-muted small" style={{ fontSize: '0.8rem' }}>
                          {cvArchivo ? cvArchivo : 'Sin CV registrado'}
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-1 position-relative">
                      {cvArchivo && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm py-1 px-2"
                          onClick={() => handleDescargar(cvArchivo, 'CV')}
                          title="Descargar archivo"
                        >
                          <i className="bi bi-download me-1"></i>Descargar
                        </button>
                      )}

                      {/* Botón 3 puntos */}
                      <button
                        type="button"
                        className="btn btn-light btn-sm text-secondary px-2 border"
                        onClick={(e) => toggleMenu('cv', e)}
                        title="Opciones de archivo"
                      >
                        <i className="bi bi-three-dots-vertical"></i>
                      </button>

                      {menuAbierto === 'cv' && (
                        <div
                          className="dropdown-menu show shadow-sm position-absolute end-0 mt-1 py-1"
                          style={{ top: '100%', zIndex: 1060, minWidth: '170px' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="dropdown-item small py-1"
                            onClick={() => cvInputRef.current.click()}
                          >
                            <i className="bi bi-arrow-repeat me-2 text-primary"></i>
                            {cvArchivo ? 'Reemplazar CV' : 'Adjuntar CV'}
                          </button>
                          {cvArchivo && (
                            <button
                              type="button"
                              className="dropdown-item small py-1 text-danger"
                              onClick={() => {
                                setCvArchivo("");
                                setMenuAbierto(null);
                              }}
                            >
                              <i className="bi bi-trash me-2"></i>Quitar CV
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tarjeta 2: Pauta de Entrevista */}
                  <div className="p-2 px-3 bg-white border rounded d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center gap-2">
                      <i className="bi bi-file-earmark-text text-primary fs-5"></i>
                      <div>
                        <div className="small fw-semibold text-dark">Pauta de Entrevista / Test</div>
                        <div className="text-muted small" style={{ fontSize: '0.8rem' }}>
                          {entrevistaArchivo ? entrevistaArchivo : 'Sin pauta adjunta'}
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-1 position-relative">
                      {entrevistaArchivo && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm py-1 px-2"
                          onClick={() => handleDescargar(entrevistaArchivo, 'Pauta')}
                          title="Descargar archivo"
                        >
                          <i className="bi bi-download me-1"></i>Descargar
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn btn-light btn-sm text-secondary px-2 border"
                        onClick={(e) => toggleMenu('pauta', e)}
                        title="Opciones de archivo"
                      >
                        <i className="bi bi-three-dots-vertical"></i>
                      </button>

                      {menuAbierto === 'pauta' && (
                        <div
                          className="dropdown-menu show shadow-sm position-absolute end-0 mt-1 py-1"
                          style={{ top: '100%', zIndex: 1060, minWidth: '170px' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="dropdown-item small py-1"
                            onClick={() => pautaInputRef.current.click()}
                          >
                            <i className="bi bi-arrow-repeat me-2 text-primary"></i>
                            {entrevistaArchivo ? 'Reemplazar Pauta' : 'Adjuntar Pauta'}
                          </button>
                          {entrevistaArchivo && (
                            <button
                              type="button"
                              className="dropdown-item small py-1 text-danger"
                              onClick={() => {
                                setEntrevistaArchivo("");
                                setMenuAbierto(null);
                              }}
                            >
                              <i className="bi bi-trash me-2"></i>Quitar Pauta
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tarjeta 3: Informe Psicolaboral Oficial */}
                  <div className="p-2 px-3 bg-white border rounded d-flex align-items-center justify-content-between">
                    <div className="d-flex align-items-center gap-2">
                      <i className="bi bi-file-earmark-check text-success fs-5"></i>
                      <div>
                        <div className="small fw-semibold text-dark">Informe Psicolaboral Oficial</div>
                        <div className="text-muted small" style={{ fontSize: '0.8rem' }}>
                          {informeArchivo ? informeArchivo : 'Sin informe emitido'}
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-1 position-relative">
                      {informeArchivo && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm py-1 px-2"
                          onClick={() => handleDescargar(informeArchivo, 'Informe')}
                          title="Descargar archivo"
                        >
                          <i className="bi bi-download me-1"></i>Descargar
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn btn-light btn-sm text-secondary px-2 border"
                        onClick={(e) => toggleMenu('informe', e)}
                        title="Opciones de archivo"
                      >
                        <i className="bi bi-three-dots-vertical"></i>
                      </button>

                      {menuAbierto === 'informe' && (
                        <div
                          className="dropdown-menu show shadow-sm position-absolute end-0 mt-1 py-1"
                          style={{ top: '100%', zIndex: 1060, minWidth: '170px' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="dropdown-item small py-1"
                            onClick={() => informeInputRef.current.click()}
                          >
                            <i className="bi bi-arrow-repeat me-2 text-primary"></i>
                            {informeArchivo ? 'Reemplazar Informe' : 'Adjuntar Informe'}
                          </button>
                          {informeArchivo && (
                            <button
                              type="button"
                              className="dropdown-item small py-1 text-danger"
                              onClick={() => {
                                setInformeArchivo("");
                                setMenuAbierto(null);
                              }}
                            >
                              <i className="bi bi-trash me-2"></i>Quitar Informe
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Agendamiento y Dictamen */}
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Fecha de Entrevista Psicolaboral</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={fechaEntrevista}
                    onChange={(e) => setFechaEntrevista(e.target.value)}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Dictamen Final</label>
                  <select
                    className="form-select form-select-sm"
                    value={resultado}
                    onChange={(e) => setResultado(e.target.value)}
                  >
                    <option value="">-- Sin dictamen (En evaluación) --</option>
                    {opcionesResultado.map((opcion) => (
                      <option key={opcion.codigo || opcion.nombre} value={opcion.nombre}>
                        {opcion.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4. Observaciones Clínicas */}
              <div className="mb-2">
                <label className="form-label small fw-semibold">Observaciones Clínicas y Competencias Evaluadas</label>
                <textarea
                  rows="3"
                  className="form-control form-control-sm"
                  placeholder="Detallar apego a normas de seguridad en faena, tolerancia a turnos rotativos en aislamiento, trabajo en equipo y estabilidad emocional..."
                  value={observacionesEvaluador}
                  onChange={(e) => setObservacionesEvaluador(e.target.value)}
                ></textarea>
              </div>

              <div className="border-top pt-3 mt-3">
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={handleEliminar}
                >
                  <i className="bi bi-trash me-1"></i>Eliminar postulante
                </button>
              </div>
            </div>

            <div className="modal-footer bg-light py-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3"
                onClick={cerrarModal}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary btn-sm px-4" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar Evaluación y Archivos'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}