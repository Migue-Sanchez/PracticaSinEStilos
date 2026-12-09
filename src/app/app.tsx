import { useEffect, useMemo, useRef, useState } from "react";
import { CompeticionCard } from "../componentes/CompeticionCard";
import { CompeticionDetalle } from "../componentes/CompeticionDetalle";
import { CompeticionForm } from "../componentes/CompeticionFormulario";
import { EquipoCard } from "../componentes/EquipoCard";
import { EquipoFormulario } from "../componentes/EquipoFormulario";
import Boton from "../componentes/Boton";
import Modal from "../componentes/Modal";
import { Tabla, type Columna } from "../componentes/Tabla";
import { BanderaPais, EscudoIniciales } from "../componentes/Visuales";
import { competicionesApi, equiposApi } from "../services/api";
import {
  ETIQUETAS_TIPO,
  TIPOS_COMPETICION,
  type Competicion,
  type NuevaCompeticion,
} from "../types/Competicion";
import type { Equipo, IdEntidad, NuevoEquipo } from "../types/Competicion";

const CLAVE_BUSQUEDA = "busquedaCompeticiones";
const CLAVE_FAVORITOS = "competiciones-favoritas";

function cargarFavoritos(): IdEntidad[] {
  const raw = localStorage.getItem(CLAVE_FAVORITOS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as IdEntidad[];
  } catch {
    return [];
  }
}

function guardarFavoritos(ids: IdEntidad[]): void {
  localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(ids));
}

function obtenerIdsCompeticionesEquipo(eq: Equipo): string[] {
  if (Array.isArray(eq.competicionesIds)) {
    return eq.competicionesIds.map(String);
  }
  if (eq.competicionId !== undefined && eq.competicionId !== "") {
    return [String(eq.competicionId)];
  }
  return [];
}

export function App() {
  const [seccionActiva, setSeccionActiva] = useState<
    "competiciones" | "equipos"
  >("competiciones");

  const [competiciones, setCompeticiones] = useState<Competicion[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState<string>(
    () => localStorage.getItem(CLAVE_BUSQUEDA) ?? "",
  );
  const [busquedaDebounced, setBusquedaDebounced] = useState<string>(busqueda);
  const timerRef = useRef<number | null>(null);

  // Filtros adicionales para Competiciones
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [filtroEstadoComp, setFiltroEstadoComp] = useState<
    "todas" | "activas" | "extintas"
  >("todas");
  const [favoritos, setFavoritos] = useState<IdEntidad[]>(() =>
    cargarFavoritos(),
  );
  const [soloFavoritas, setSoloFavoritas] = useState<boolean>(false);
  const [vistaCompeticiones, setVistaCompeticiones] = useState<
    "tabla" | "cards"
  >("tabla");

  // Filtros y vista para Equipos
  const [filtroCompeticionId, setFiltroCompeticionId] =
    useState<string>("todas");
  const [filtroEstadoEquipo, setFiltroEstadoEquipo] = useState<
    "todos" | "activos" | "inactivos"
  >("todos");
  const [vistaEquipos, setVistaEquipos] = useState<"tabla" | "cards">("tabla");

  // Modales de Competiciones
  const [modalCompAbierto, setModalCompAbierto] = useState<boolean>(false);
  const [compEnEdicion, setCompEnEdicion] = useState<Competicion | null>(null);
  const [detalleSeleccionado, setDetalleSeleccionado] =
    useState<Competicion | null>(null);

  // Modales de Equipos
  const [modalEquipoAbierto, setModalEquipoAbierto] = useState<boolean>(false);
  const [equipoEnEdicion, setEquipoEnEdicion] = useState<Equipo | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setError(null);

    Promise.all([
      competicionesApi.getAll(controller.signal),
      equiposApi.getAll(controller.signal),
    ])
      .then(([datosComp, datosEq]) => {
        setCompeticiones(datosComp);
        setEquipos(datosEq);
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Error desconocido al cargar los datos",
        );
      })
      .finally(() => {
        setCargando(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    localStorage.setItem(CLAVE_BUSQUEDA, busqueda);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setBusquedaDebounced(busqueda);
    }, 300);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [busqueda]);

  useEffect(() => {
    guardarFavoritos(favoritos);
  }, [favoritos]);

  const nombresCompeticionPorId = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const c of competiciones) {
      mapa.set(String(c.id), c.nombre);
    }
    return mapa;
  }, [competiciones]);

  const competicionesFiltradas = useMemo(() => {
    const texto = busquedaDebounced.trim().toLowerCase();

    return competiciones.filter((c) => {
      const caracteristicasTexto = (c.caracteristicas ?? [])
        .join(" ")
        .toLowerCase();

      const coincideTexto =
        texto === "" ||
        c.nombre.toLowerCase().includes(texto) ||
        c.pais.toLowerCase().includes(texto) ||
        (c.notas ?? "").toLowerCase().includes(texto) ||
        caracteristicasTexto.includes(texto);

      const coincideTipo = filtroTipo === "todos" || c.tipo === filtroTipo;

      const coincideEstado =
        filtroEstadoComp === "todas" ||
        (filtroEstadoComp === "activas" && c.activa) ||
        (filtroEstadoComp === "extintas" && !c.activa);

      const coincideFav =
        !soloFavoritas ||
        favoritos.some((favId) => String(favId) === String(c.id));

      return coincideTexto && coincideTipo && coincideEstado && coincideFav;
    });
  }, [
    competiciones,
    busquedaDebounced,
    filtroTipo,
    filtroEstadoComp,
    soloFavoritas,
    favoritos,
  ]);

  const equiposFiltrados = useMemo(() => {
    const texto = busquedaDebounced.trim().toLowerCase();

    return equipos.filter((eq) => {
      const coincideTexto =
        texto === "" ||
        eq.nombre.toLowerCase().includes(texto) ||
        eq.ciudad.toLowerCase().includes(texto) ||
        eq.pais.toLowerCase().includes(texto) ||
        eq.estadio.toLowerCase().includes(texto);

      const idsComp = obtenerIdsCompeticionesEquipo(eq);

      const coincideComp =
        filtroCompeticionId === "todas" ||
        (filtroCompeticionId === "sin-asignar" && idsComp.length === 0) ||
        idsComp.includes(filtroCompeticionId);

      const coincideEstado =
        filtroEstadoEquipo === "todos" ||
        (filtroEstadoEquipo === "activos" && eq.activo) ||
        (filtroEstadoEquipo === "inactivos" && !eq.activo);

      return coincideTexto && coincideComp && coincideEstado;
    });
  }, [equipos, busquedaDebounced, filtroCompeticionId, filtroEstadoEquipo]);

  function resetearFiltros() {
    setBusqueda("");
    setBusquedaDebounced("");
    if (seccionActiva === "competiciones") {
      setFiltroTipo("todos");
      setFiltroEstadoComp("todas");
      setSoloFavoritas(false);
    } else {
      setFiltroCompeticionId("todas");
      setFiltroEstadoEquipo("todos");
    }
  }

  // --- CRUD Competiciones ---
  function abrirCrearComp() {
    setErrorAccion(null);
    setCompEnEdicion(null);
    setModalCompAbierto(true);
  }

  function abrirEditarComp(comp: Competicion) {
    setErrorAccion(null);
    setCompEnEdicion(comp);
    setModalCompAbierto(true);
  }

  async function handleGuardarComp(datos: NuevaCompeticion) {
    setErrorAccion(null);
    if (compEnEdicion) {
      const actualizada = await competicionesApi.update(
        compEnEdicion.id,
        datos,
      );
      setCompeticiones((prev) =>
        prev.map((c) =>
          String(c.id) === String(compEnEdicion.id) ? actualizada : c,
        ),
      );
    } else {
      const creada = await competicionesApi.create(datos);
      setCompeticiones((prev) => [...prev, creada]);
    }
    setModalCompAbierto(false);
    setCompEnEdicion(null);
  }

  async function handleBorrarComp(id: IdEntidad) {
    try {
      setErrorAccion(null);
      await competicionesApi.remove(id);
      setCompeticiones((prev) =>
        prev.filter((c) => String(c.id) !== String(id)),
      );
      setFavoritos((prev) =>
        prev.filter((favId) => String(favId) !== String(id)),
      );
    } catch (err: unknown) {
      setErrorAccion(
        err instanceof Error ? err.message : "Error al eliminar la competición",
      );
    }
  }

  function handleToggleFavorita(id: IdEntidad) {
    setFavoritos((prev) =>
      prev.some((item) => String(item) === String(id))
        ? prev.filter((item) => String(item) !== String(id))
        : [...prev, id],
    );
  }

  // --- CRUD Equipos ---
  function abrirCrearEquipo() {
    setErrorAccion(null);
    setEquipoEnEdicion(null);
    setModalEquipoAbierto(true);
  }

  function abrirEditarEquipo(equipo: Equipo) {
    setErrorAccion(null);
    setEquipoEnEdicion(equipo);
    setModalEquipoAbierto(true);
  }

  async function handleGuardarEquipo(datos: NuevoEquipo) {
    setErrorAccion(null);
    if (equipoEnEdicion) {
      const actualizado = await equiposApi.update(equipoEnEdicion.id, datos);
      setEquipos((prev) =>
        prev.map((eq) =>
          String(eq.id) === String(equipoEnEdicion.id) ? actualizado : eq,
        ),
      );
    } else {
      const creado = await equiposApi.create(datos);
      setEquipos((prev) => [...prev, creado]);
    }
    setModalEquipoAbierto(false);
    setEquipoEnEdicion(null);
  }

  async function handleBorrarEquipo(id: IdEntidad) {
    try {
      setErrorAccion(null);
      await equiposApi.remove(id);
      setEquipos((prev) => prev.filter((eq) => String(eq.id) !== String(id)));
    } catch (err: unknown) {
      setErrorAccion(
        err instanceof Error ? err.message : "Error al eliminar el equipo",
      );
    }
  }

  async function handleAsignarCompeticionAEquipo(
    equipo: Equipo,
    competicionIdSeleccionada: string,
  ) {
    if (!competicionIdSeleccionada) return;

    try {
      setErrorAccion(null);

      const idsActuales = obtenerIdsCompeticionesEquipo(equipo);
      if (idsActuales.includes(competicionIdSeleccionada)) {
        return;
      }

      const nuevosIds = [...idsActuales, competicionIdSeleccionada];
      const equipoActualizado = await equiposApi.update(equipo.id, {
        ...equipo,
        competicionesIds: nuevosIds,
      });

      setEquipos((prev) =>
        prev.map((item) =>
          String(item.id) === String(equipo.id) ? equipoActualizado : item,
        ),
      );

      const compObjetivo = competiciones.find(
        (c) => String(c.id) === competicionIdSeleccionada,
      );
      if (compObjetivo) {
        const yaEstaEnLista = (compObjetivo.equiposParticipantes ?? []).some(
          (nombreEq) =>
            nombreEq.trim().toLowerCase() ===
            equipo.nombre.trim().toLowerCase(),
        );

        if (!yaEstaEnLista) {
          const compActualizada = await competicionesApi.update(
            compObjetivo.id,
            {
              ...compObjetivo,
              equiposParticipantes: [
                ...(compObjetivo.equiposParticipantes ?? []),
                equipo.nombre,
              ],
            },
          );
          setCompeticiones((prev) =>
            prev.map((c) =>
              String(c.id) === String(compObjetivo.id) ? compActualizada : c,
            ),
          );
        }
      }
    } catch (err: unknown) {
      setErrorAccion(
        err instanceof Error
          ? err.message
          : "No se pudo asignar la competición al equipo",
      );
    }
  }

  async function handleQuitarCompeticionDeEquipo(
    equipo: Equipo,
    competicionIdAQuitar: string,
  ) {
    try {
      setErrorAccion(null);

      const idsRestantes = obtenerIdsCompeticionesEquipo(equipo).filter(
        (id) => id !== competicionIdAQuitar,
      );

      const equipoActualizado = await equiposApi.update(equipo.id, {
        ...equipo,
        competicionesIds: idsRestantes,
      });

      setEquipos((prev) =>
        prev.map((item) =>
          String(item.id) === String(equipo.id) ? equipoActualizado : item,
        ),
      );
    } catch (err: unknown) {
      setErrorAccion(
        err instanceof Error
          ? err.message
          : "No se pudo quitar la competición del equipo",
      );
    }
  }

  const columnasCompeticiones: Columna<Competicion>[] = [
    {
      key: "fav",
      titulo: "Fav",
      render: (c) => (
        <button
          type="button"
          onClick={() => handleToggleFavorita(c.id)}
          aria-label="Marcar favorita"
        >
          {favoritos.some((favId) => String(favId) === String(c.id))
            ? "★"
            : "☆"}
        </button>
      ),
    },
    {
      key: "nombre",
      titulo: "Competición",
      render: (c) => <strong>{c.nombre}</strong>,
    },
    {
      key: "pais",
      titulo: "País / Ámbito",
      render: (c) => (
        <span>
          <BanderaPais pais={c.pais} /> <span>{c.pais}</span>
        </span>
      ),
    },
    { key: "anioFundacion", titulo: "Fundación" },
    {
      key: "tipo",
      titulo: "Formato",
      render: (c) => ETIQUETAS_TIPO[c.tipo] ?? c.tipo,
    },
    {
      key: "activa",
      titulo: "Estado",
      render: (c) => <span>{c.activa ? "Activa" : "Extinta"}</span>,
    },
    {
      key: "acciones",
      titulo: "Acciones",
      render: (c) => (
        <div>
          <Boton
            type="button"
            variante="secondary"
            tamano="sm"
            onClick={() => setDetalleSeleccionado(c)}
          >
            Detalle
          </Boton>
          <Boton
            type="button"
            variante="primary"
            tamano="sm"
            onClick={() => abrirEditarComp(c)}
          >
            Editar
          </Boton>
          <Boton
            type="button"
            variante="danger"
            tamano="sm"
            onClick={() => handleBorrarComp(c.id)}
          >
            Borrar
          </Boton>
        </div>
      ),
    },
  ];

  const columnasEquipos: Columna<Equipo>[] = [
    {
      key: "nombre",
      titulo: "Equipo",
      render: (eq) => (
        <span>
          <EscudoIniciales nombre={eq.nombre} escudoUrl={eq.escudoUrl} />{" "}
          <strong>{eq.nombre}</strong>
        </span>
      ),
    },
    { key: "ciudad", titulo: "Ciudad" },
    {
      key: "pais",
      titulo: "País",
      render: (eq) => (
        <span>
          <BanderaPais pais={eq.pais} /> <span>{eq.pais}</span>
        </span>
      ),
    },
    {
      key: "fechaFuncadion",
      titulo: "Fundación",
      render: (eq) => eq.fechaFuncadion,
    },
    { key: "estadio", titulo: "Estadio" },
    {
      key: "competicionesIds",
      titulo: "Competiciones",
      render: (eq) => {
        const idsAsignados = obtenerIdsCompeticionesEquipo(eq);
        const asignadasConNombre = idsAsignados
          .map((id) => ({
            id,
            nombre: nombresCompeticionPorId.get(id),
          }))
          .filter((item): item is { id: string; nombre: string } =>
            Boolean(item.nombre),
          );

        const competicionesDisponibles = competiciones.filter(
          (comp) => !idsAsignados.includes(String(comp.id)),
        );

        return (
          <div>
            {asignadasConNombre.length === 0 ? (
              <span>Sin asignar</span>
            ) : (
              <div>
                {asignadasConNombre.map((item) => (
                  <span key={item.id}>
                    <span>{item.nombre}</span>
                    <button
                      type="button"
                      aria-label={`Quitar ${item.nombre} de ${eq.nombre}`}
                      onClick={() =>
                        void handleQuitarCompeticionDeEquipo(eq, item.id)
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {competicionesDisponibles.length > 0 && (
              <select
                aria-label={`Añadir competición a ${eq.nombre}`}
                value=""
                onChange={(e) => {
                  const valor = e.target.value;
                  if (valor) {
                    void handleAsignarCompeticionAEquipo(eq, valor);
                  }
                }}
              >
                <option value="">+ Añadir a competición...</option>
                {competicionesDisponibles.map((comp) => (
                  <option key={comp.id} value={String(comp.id)}>
                    {comp.nombre}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      },
    },
    {
      key: "activo",
      titulo: "Estado",
      render: (eq) => <span>{eq.activo ? "Activo" : "Inactivo"}</span>,
    },
    {
      key: "acciones",
      titulo: "Acciones",
      render: (eq) => (
        <div>
          <Boton
            type="button"
            variante="primary"
            tamano="sm"
            onClick={() => abrirEditarEquipo(eq)}
          >
            Editar
          </Boton>
          <Boton
            type="button"
            variante="danger"
            tamano="sm"
            onClick={() => handleBorrarEquipo(eq.id)}
          >
            Borrar
          </Boton>
        </div>
      ),
    },
  ];

  return (
    <main>
      <header>
        <div>
          <h1>Gestor de Fútbol Europeo</h1>
          <p>Administración de competiciones y clubes vinculados.</p>
        </div>

        <nav aria-label="Secciones">
          <Boton
            type="button"
            variante={
              seccionActiva === "competiciones" ? "primary" : "secondary"
            }
            onClick={() => setSeccionActiva("competiciones")}
          >
            Competiciones ({competiciones.length})
          </Boton>
          <Boton
            type="button"
            variante={seccionActiva === "equipos" ? "primary" : "secondary"}
            onClick={() => setSeccionActiva("equipos")}
          >
            Equipos ({equipos.length})
          </Boton>
        </nav>
      </header>

      <section aria-label="Filtros y acciones">
        <div>
          <label>
            <span>Buscar</span>
            <input
              type="text"
              value={busqueda}
              placeholder={
                seccionActiva === "competiciones"
                  ? "Nombre, país, VAR, notas..."
                  : "Nombre, ciudad, país, estadio..."
              }
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setBusqueda(e.target.value)
              }
            />
          </label>

          {seccionActiva === "competiciones" ? (
            <>
              <label>
                <span>Formato</span>
                <select
                  value={filtroTipo}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setFiltroTipo(e.target.value)
                  }
                >
                  <option value="todos">Todos los formatos</option>
                  {TIPOS_COMPETICION.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {ETIQUETAS_TIPO[tipo] ?? tipo}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Estado</span>
                <select
                  value={filtroEstadoComp}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setFiltroEstadoComp(
                      e.target.value as "todas" | "activas" | "extintas",
                    )
                  }
                >
                  <option value="todas">Todas</option>
                  <option value="activas">Activas</option>
                  <option value="extintas">Extintas</option>
                </select>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={soloFavoritas}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSoloFavoritas(e.target.checked)
                  }
                />
                <span>Solo favoritas ({favoritos.length})</span>
              </label>
            </>
          ) : (
            <>
              <label>
                <span>Competición</span>
                <select
                  value={filtroCompeticionId}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setFiltroCompeticionId(e.target.value)
                  }
                >
                  <option value="todas">Todas las competiciones</option>
                  <option value="sin-asignar">Sin asignar</option>
                  {competiciones.map((comp) => (
                    <option key={comp.id} value={String(comp.id)}>
                      {comp.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Estado</span>
                <select
                  value={filtroEstadoEquipo}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setFiltroEstadoEquipo(
                      e.target.value as "todos" | "activos" | "inactivos",
                    )
                  }
                >
                  <option value="todos">Todos</option>
                  <option value="activos">Activos</option>
                  <option value="inactivos">Inactivos</option>
                </select>
              </label>
            </>
          )}
        </div>

        <div>
          <Boton
            type="button"
            variante="ghost"
            tamano="sm"
            onClick={resetearFiltros}
          >
            Limpiar filtros
          </Boton>

          <div>
            {seccionActiva === "competiciones" ? (
              <>
                <Boton
                  type="button"
                  variante="secondary"
                  tamano="sm"
                  onClick={() =>
                    setVistaCompeticiones(
                      vistaCompeticiones === "tabla" ? "cards" : "tabla",
                    )
                  }
                >
                  Vista {vistaCompeticiones === "tabla" ? "Cards" : "Tabla"}
                </Boton>
                <Boton
                  type="button"
                  variante="exito"
                  tamano="sm"
                  onClick={abrirCrearComp}
                >
                  + Nueva Competición
                </Boton>
              </>
            ) : (
              <>
                <Boton
                  type="button"
                  variante="secondary"
                  tamano="sm"
                  onClick={() =>
                    setVistaEquipos(
                      vistaEquipos === "tabla" ? "cards" : "tabla",
                    )
                  }
                >
                  Vista {vistaEquipos === "tabla" ? "Cards" : "Tabla"}
                </Boton>
                <Boton
                  type="button"
                  variante="exito"
                  tamano="sm"
                  onClick={abrirCrearEquipo}
                >
                  + Nuevo Equipo
                </Boton>
              </>
            )}
          </div>
        </div>
      </section>

      {cargando && <p>Cargando datos desde la API...</p>}
      {error && <p role="alert">Error: {error}</p>}
      {errorAccion && (
        <p role="alert">
          <strong>Aviso:</strong> {errorAccion}
        </p>
      )}

      {!cargando && !error && seccionActiva === "competiciones" && (
        <section>
          <p>
            Mostrando {competicionesFiltradas.length} de {competiciones.length}{" "}
            competiciones.
          </p>

          {vistaCompeticiones === "tabla" ? (
            <Tabla
              datos={competicionesFiltradas}
              columnas={columnasCompeticiones}
              keyExtractor={(c) => c.id}
            />
          ) : competicionesFiltradas.length === 0 ? (
            <p>No se encontraron competiciones con esos filtros.</p>
          ) : (
            <div>
              {competicionesFiltradas.map((comp) => (
                <CompeticionCard
                  key={comp.id}
                  competicion={comp}
                  esFavorita={favoritos.some(
                    (favId) => String(favId) === String(comp.id),
                  )}
                  onToggleFavorita={handleToggleFavorita}
                  onVerDetalle={setDetalleSeleccionado}
                  onEditar={abrirEditarComp}
                  onBorrar={handleBorrarComp}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {!cargando && !error && seccionActiva === "equipos" && (
        <section>
          <p>
            Mostrando {equiposFiltrados.length} de {equipos.length} equipos.
          </p>

          {vistaEquipos === "tabla" ? (
            <Tabla
              datos={equiposFiltrados}
              columnas={columnasEquipos}
              keyExtractor={(eq) => eq.id}
            />
          ) : equiposFiltrados.length === 0 ? (
            <p>No se encontraron equipos con esos filtros.</p>
          ) : (
            <div>
              {equiposFiltrados.map((eq) => (
                <EquipoCard
                  key={eq.id}
                  equipo={eq}
                  competiciones={competiciones}
                  onEditar={abrirEditarEquipo}
                  onBorrar={handleBorrarEquipo}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <Modal
        abierto={modalCompAbierto}
        onCerrar={() => {
          setModalCompAbierto(false);
          setCompEnEdicion(null);
        }}
        titulo={
          compEnEdicion
            ? `Editar: ${compEnEdicion.nombre}`
            : "Nueva Competición Europea"
        }
      >
        <CompeticionForm
          key={compEnEdicion ? String(compEnEdicion.id) : "nueva-comp"}
          inicial={compEnEdicion ?? undefined}
          modo={compEnEdicion ? "editar" : "crear"}
          onGuardar={handleGuardarComp}
          onCancelar={() => {
            setModalCompAbierto(false);
            setCompEnEdicion(null);
          }}
        />
      </Modal>

      <Modal
        abierto={modalEquipoAbierto}
        onCerrar={() => {
          setModalEquipoAbierto(false);
          setEquipoEnEdicion(null);
        }}
        titulo={
          equipoEnEdicion ? `Editar: ${equipoEnEdicion.nombre}` : "Nuevo Equipo"
        }
      >
        <EquipoFormulario
          key={equipoEnEdicion ? String(equipoEnEdicion.id) : "nuevo-equipo"}
          inicial={equipoEnEdicion ?? undefined}
          competiciones={competiciones}
          modo={equipoEnEdicion ? "editar" : "crear"}
          onGuardar={handleGuardarEquipo}
          onCancelar={() => {
            setModalEquipoAbierto(false);
            setEquipoEnEdicion(null);
          }}
        />
      </Modal>

      <Modal
        abierto={detalleSeleccionado !== null}
        onCerrar={() => setDetalleSeleccionado(null)}
        titulo={detalleSeleccionado ? detalleSeleccionado.nombre : ""}
      >
        {detalleSeleccionado && (
          <CompeticionDetalle competicion={detalleSeleccionado} />
        )}
      </Modal>
    </main>
  );
}

export default App;
