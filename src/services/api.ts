import type { Competicion, NuevaCompeticion } from "../types/Competicion";
import type { Equipo, IdEntidad, NuevoEquipo } from "../types/Competicion";

const BASE_URL = "http://localhost:3000";



function crearClienteRecurso<T, TNuevo>(recurso: string) {
  const urlRecurso = `${BASE_URL}/${recurso}`;

  async function getAll(signal?: AbortSignal): Promise<T[]> {
    const res = await fetch(urlRecurso, { signal });
    if (!res.ok) {
      throw new Error(`Error al cargar ${recurso} (HTTP ${res.status})`);
    }
    return (await res.json()) as T[];
  }

  async function create(datos: TNuevo): Promise<T> {
    const res = await fetch(urlRecurso, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) {
      throw new Error(`Error al crear en ${recurso} (HTTP ${res.status})`);
    }
    return (await res.json()) as T;
  }

  async function update(id: IdEntidad, datos: TNuevo): Promise<T> {
    const res = await fetch(`${urlRecurso}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) {
      throw new Error(`Error al actualizar en ${recurso} (HTTP ${res.status})`);
    }
    return (await res.json()) as T;
  }

  async function remove(id: IdEntidad): Promise<void> {
    const res = await fetch(`${urlRecurso}/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw new Error(`Error al eliminar en ${recurso} (HTTP ${res.status})`);
    }
  }

  return { getAll, create, update, remove };
}

export const competicionesApi = crearClienteRecurso<
  Competicion,
  NuevaCompeticion
>("competiciones");

export const equiposApi = crearClienteRecurso<Equipo, NuevoEquipo>("equipos");
