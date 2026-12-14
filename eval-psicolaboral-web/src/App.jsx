import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import { SOLICITUDES_INICIALES, CUENTAS_AUTORIZADAS } from './data/mockData';
import { supabaseConfigurado } from './lib/supabaseClient';
import { CATALOGOS_DEMO, listarCatalogos } from './services/catalogos';
import {
  listarSolicitudes,
  crearSolicitud,
  actualizarSolicitud,
  guardarEvaluacion,
  eliminarSolicitud,
  cambiarEstado,
  subirCv
} from './services/solicitudes';
import {
  listarCuentas,
  crearCuenta,
  actualizarCuenta,
  eliminarCuenta
} from './services/cuentas';
import { guardarAnalisisIASolicitud } from './services/ia';
import * as backendApi from './lib/api';

import HomePage from './pages/HomePage';
import PostularPage from './pages/PostularPage';
import LoginPage from './pages/LoginPage';
import PanelPage from './pages/PanelPage';
import OfertasPage from './pages/OfertasPage';
import OfertaDetallePage from './pages/OfertaDetallePage';

function leerSesionGuardada() {
  try {
    const guardada = sessionStorage.getItem('aquachile_session');
    return guardada ? JSON.parse(guardada) : null;
  } catch {
    sessionStorage.removeItem('aquachile_session');
    return null;
  }
}

const CLAVE_MODO_DEMO = 'aquachile_modo_demo';

function leerModoDemoInicial() {
  try {
    const guardado = sessionStorage.getItem(CLAVE_MODO_DEMO);
    if (guardado === '1') return true;
    if (guardado === '0') return false;
  } catch {
    // Sin sessionStorage disponible: se usa el valor por defecto.
  }
  return !supabaseConfigurado;
}

function guardarModoDemo(valor) {
  try {
    sessionStorage.setItem(CLAVE_MODO_DEMO, valor ? '1' : '0');
  } catch {
    // Sin sessionStorage disponible: no se persiste el modo.
  }
}

export default function App() {
  const modoDemoInicial = leerModoDemoInicial();
  const [solicitudes, setSolicitudes] = useState(
    modoDemoInicial ? SOLICITUDES_INICIALES : []
  );
  const [cuentas, setCuentas] = useState(
    modoDemoInicial ? CUENTAS_AUTORIZADAS : []
  );
  const [catalogos, setCatalogos] = useState(CATALOGOS_DEMO);
  const [usuarioActual, setUsuarioActual] = useState(leerSesionGuardada);
  const [modoDemo, setModoDemo] = useState(modoDemoInicial);
  const [avisoModo, setAvisoModo] = useState('');
  const [cargando, setCargando] = useState(
    !modoDemoInicial && backendApi.estaAutenticado()
  );
  const mostrarAccesosDemo =
    modoDemo || import.meta.env.VITE_MOSTRAR_ACCESOS_DEMO === 'true';
  const ubicacion = useLocation();
  const mostrarToggleModo =
    ubicacion.pathname === '/login' || ubicacion.pathname.startsWith('/panel');

  useEffect(() => {
    if (modoDemo || !backendApi.estaAutenticado()) {
      return undefined;
    }

    let activo = true;

    async function cargarDatos() {
      const usuario = backendApi.obtenerUsuario();

      try {
        const [solicitudesDb, catalogosDb] = await Promise.all([
          listarSolicitudes(),
          listarCatalogos()
        ]);
        if (!activo) return;
        setSolicitudes(solicitudesDb);
        setCatalogos(catalogosDb);
      } catch {
        if (!activo) return;
        // El backend no respondió: pasamos a modo demostración.
        setModoDemo(true);
        guardarModoDemo(true);
        setSolicitudes(SOLICITUDES_INICIALES);
        setCatalogos(CATALOGOS_DEMO);
        setCuentas(CUENTAS_AUTORIZADAS);
        setCargando(false);
        return;
      }

      if (usuario?.rol === 'ADMIN') {
        try {
          const cuentasDb = await listarCuentas();
          if (activo) setCuentas(cuentasDb);
        } catch {
          // Se conservan las cuentas actuales.
        }
      }
      if (activo) setCargando(false);
    }

    cargarDatos();
    return () => {
      activo = false;
    };
    // Se ejecuta una sola vez al montar; el modo se controla con el botón.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (usuarioActual) {
      sessionStorage.setItem('aquachile_session', JSON.stringify(usuarioActual));
    } else {
      sessionStorage.removeItem('aquachile_session');
    }
  }, [usuarioActual]);

  const refrescarSolicitudes = async () => {
    setSolicitudes(await listarSolicitudes());
  };

  const refrescarCuentas = async () => {
    setCuentas(await listarCuentas());
  };

  const cargarDatosSesion = async (usuario) => {
    try {
      setSolicitudes(await listarSolicitudes());
    } catch {
      // se deja vacío si falla
    }
    if (usuario && usuario.rol === 'ADMIN') {
      try {
        setCuentas(await listarCuentas());
      } catch {
        // se deja vacío si falla
      }
    }
    try {
      setCatalogos(await listarCatalogos());
    } catch {
      setCatalogos(CATALOGOS_DEMO);
    }
  };

  const handleLogin = async (correo, password) => {
    if (modoDemo) {
      const encontrado = cuentas.find(
        (cuenta) =>
          cuenta.correo.toLowerCase() === correo.trim().toLowerCase() &&
          cuenta.password === password
      );

      if (!encontrado) {
        throw new Error(
          'Credenciales incorrectas. Verifique el usuario de demostración.'
        );
      }

      setUsuarioActual(encontrado);
      return encontrado;
    }

    try {
      const encontrado = await backendApi.login(correo, password);
      setUsuarioActual(encontrado);
      setModoDemo(false);
      guardarModoDemo(false);
      await cargarDatosSesion(encontrado);
      return encontrado;
    } catch (backendError) {
      throw new Error(
        backendError.message || 'No fue posible iniciar sesión. Verifique sus credenciales.',
        { cause: backendError }
      );
    }
  };

  const handleLogout = async () => {
    await backendApi.logout();
    setUsuarioActual(null);
  };

  const handleCrearSolicitud = async (nueva, archivo = null) => {
    if (modoDemo) {
      const creada = {
        ...nueva,
        id: Date.now(),
        codigo: nueva.codigo || `SOL-DEMO-${Date.now()}`,
        fecha: nueva.fecha || new Date().toISOString().split('T')[0]
      };
      setSolicitudes((prev) => [creada, ...prev]);
      return creada;
    }

    const resultado = await crearSolicitud(nueva, usuarioActual?.id ?? null);
    if (archivo && resultado?.id) {
      await subirCv(resultado.id, archivo);
    }
    await refrescarSolicitudes();
    return resultado;
  };

  const handleEditarSolicitud = async (solicitudEditada) => {
    if (modoDemo) {
      setSolicitudes((prev) =>
        prev.map((solicitud) =>
          solicitud.id === solicitudEditada.id
            ? { ...solicitud, ...solicitudEditada }
            : solicitud
        )
      );
      return solicitudEditada;
    }

    await actualizarSolicitud(solicitudEditada, usuarioActual?.id ?? null);

    if (
      Object.prototype.hasOwnProperty.call(solicitudEditada, 'compatibilidad') ||
      Object.prototype.hasOwnProperty.call(solicitudEditada, 'comentarioIA') ||
      Object.prototype.hasOwnProperty.call(solicitudEditada, 'alertaCV')
    ) {
      await guardarAnalisisIASolicitud(
        {
          solicitudId: solicitudEditada.id,
          compatibilidad: solicitudEditada.compatibilidad,
          comentario: solicitudEditada.comentarioIA,
          alerta: solicitudEditada.alertaCV,
          analisis: solicitudEditada.iaAnalisis
        },
        usuarioActual?.id ?? null
      );
    }

    await refrescarSolicitudes();
    return solicitudEditada;
  };

  const handleEliminarSolicitud = async (id) => {
    if (modoDemo) {
      setSolicitudes((prev) => prev.filter((solicitud) => solicitud.id !== id));
      return;
    }

    await eliminarSolicitud(id, usuarioActual.id);
    await refrescarSolicitudes();
  };

  const handleGuardarEvaluacion = async (solicitudEvaluada) => {
    if (modoDemo) {
      setSolicitudes((prev) =>
        prev.map((solicitud) =>
          solicitud.id === solicitudEvaluada.id
            ? { ...solicitud, ...solicitudEvaluada }
            : solicitud
        )
      );
      return solicitudEvaluada;
    }

    await guardarEvaluacion(solicitudEvaluada, usuarioActual.id);
    await refrescarSolicitudes();
    return solicitudEvaluada;
  };

  const handleCambiarEstado = async (id, estado) => {
    if (modoDemo) {
      setSolicitudes((prev) =>
        prev.map((s) => (s.id === id ? { ...s, estado } : s))
      );
      return;
    }
    await cambiarEstado(id, estado);
    await refrescarSolicitudes();
  };

  const handleCrearUsuario = async (nuevo) => {
    if (modoDemo) {
      const creado = { ...nuevo, id: Date.now() };
      setCuentas((prev) => [...prev, creado]);
      return creado;
    }

    await crearCuenta(nuevo, usuarioActual.id);
    await refrescarCuentas();
  };

  const handleEditarUsuario = async (usuarioEditado) => {
    const datosBase = {
      id: usuarioEditado.id,
      nombre: usuarioEditado.nombre,
      correo: usuarioEditado.correo,
      rol: usuarioEditado.rol
    };

    if (modoDemo) {
      const actualizado = {
        ...usuarioEditado,
        password: usuarioEditado.nuevaPassword || usuarioEditado.password
      };
      delete actualizado.nuevaPassword;

      setCuentas((prev) =>
        prev.map((cuenta) =>
          cuenta.id === actualizado.id ? { ...cuenta, ...actualizado } : cuenta
        )
      );

      if (usuarioActual?.id === actualizado.id) {
        setUsuarioActual((prev) => ({ ...prev, ...actualizado }));
      }

      return actualizado;
    }

    await actualizarCuenta(usuarioEditado, usuarioActual.id);
    await refrescarCuentas();

    if (usuarioActual?.id === datosBase.id) {
      setUsuarioActual((prev) => ({ ...prev, ...datosBase }));
    }

    return datosBase;
  };

  const handleEliminarUsuario = async (id) => {
    if (modoDemo) {
      setCuentas((prev) => prev.filter((cuenta) => cuenta.id !== id));
      return;
    }

    await eliminarCuenta(id, usuarioActual.id);
    await refrescarCuentas();
  };

  const alternarModoDemo = async () => {
    if (!modoDemo) {
      // Modo funcional -> demostración
      setModoDemo(true);
      guardarModoDemo(true);
      setSolicitudes(SOLICITUDES_INICIALES);
      setCatalogos(CATALOGOS_DEMO);
      setCuentas(CUENTAS_AUTORIZADAS);
      setAvisoModo('');
      return;
    }

    // Modo demostración -> funcional (datos reales)
    setAvisoModo('');

    if (!backendApi.estaAutenticado()) {
      setModoDemo(false);
      guardarModoDemo(false);
      setUsuarioActual(null);
      setSolicitudes([]);
      setCatalogos(CATALOGOS_DEMO);
      setCuentas([]);
      return;
    }

    setCargando(true);
    try {
      const [solicitudesDb, catalogosDb] = await Promise.all([
        listarSolicitudes(),
        listarCatalogos()
      ]);
      setSolicitudes(solicitudesDb);
      setCatalogos(catalogosDb);

      if (backendApi.obtenerUsuario()?.rol === 'ADMIN') {
        try {
          setCuentas(await listarCuentas());
        } catch {
          setCuentas([]);
        }
      } else {
        setCuentas([]);
      }

      setModoDemo(false);
      guardarModoDemo(false);
    } catch {
      // Sin conexión: mantenemos la demostración para no quedar con datos vacíos.
      setModoDemo(true);
      guardarModoDemo(true);
      setSolicitudes(SOLICITUDES_INICIALES);
      setCatalogos(CATALOGOS_DEMO);
      setCuentas(CUENTAS_AUTORIZADAS);
      setAvisoModo(
        'No se pudo conectar con el servidor. Se mantiene el modo demostración.'
      );
      setTimeout(() => setAvisoModo(''), 5000);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) {
    return (
      <div className="min-vh-100 d-flex flex-column justify-content-center align-items-center bg-light gap-3">
        <div className="spinner-border text-primary" role="status"></div>
        <span className="text-muted small">Cargando datos...</span>
      </div>
    );
  }

  return (
    <>
      {avisoModo && (
        <div
          className="position-fixed top-0 start-50 translate-middle-x mt-3 px-3"
          style={{ zIndex: 2000 }}
        >
          <div className="alert alert-warning shadow-sm py-2 px-3 small mb-0" role="alert">
            {avisoModo}
          </div>
        </div>
      )}

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/ofertas" element={<OfertasPage />} />
        <Route path="/ofertas/:id" element={<OfertaDetallePage />} />

        <Route
          path="/postular"
          element={
            <PostularPage
              onCrearSolicitud={handleCrearSolicitud}
              cargos={catalogos.cargosNombres}
            />
          }
        />

        <Route
          path="/postular/:ofertaId"
          element={
            <PostularPage
              onCrearSolicitud={handleCrearSolicitud}
              cargos={catalogos.cargosNombres}
            />
          }
        />

        <Route
          path="/login"
          element={
            <LoginPage
              onLogin={handleLogin}
              mostrarAccesosDemo={mostrarAccesosDemo}
            />
          }
        />

        <Route
          path="/panel"
          element={
            <PanelPage
              usuarioActual={usuarioActual}
              onLogout={handleLogout}
              solicitudes={solicitudes}
              onCrearSolicitud={handleCrearSolicitud}
              onEditarSolicitud={handleEditarSolicitud}
              onEliminarSolicitud={handleEliminarSolicitud}
              onGuardarEvaluacion={handleGuardarEvaluacion}
              onCambiarEstado={handleCambiarEstado}
              cuentas={cuentas}
              onCrearUsuario={handleCrearUsuario}
              onEditarUsuario={handleEditarUsuario}
              onEliminarUsuario={handleEliminarUsuario}
              cargos={catalogos.cargosNombres}
              resultados={catalogos.resultados}
              modoDemo={modoDemo}
            />
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {mostrarToggleModo && (
        <div className="position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1080 }}>
          <button
            type="button"
            className="btn btn-sm btn-light border shadow d-flex align-items-center gap-2"
            onClick={alternarModoDemo}
            title={
              modoDemo
                ? 'Cambiar a modo funcional (datos reales)'
                : 'Cambiar a modo demostración (datos de ejemplo)'
            }
          >
            <span
              className={`badge rounded-pill ${
                modoDemo ? 'bg-warning text-dark' : 'bg-success'
              }`}
            >
              {modoDemo ? 'DEMO' : 'REAL'}
            </span>
            <span className="fw-semibold">
              {modoDemo ? 'Cambiar a modo real' : 'Cambiar a modo demo'}
            </span>
          </button>
        </div>
      )}
    </>
  );
}
