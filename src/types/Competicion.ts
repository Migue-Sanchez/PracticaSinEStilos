export type TipoCompeticion =
  | "liga"
  | "copa"
  | "continental"
  | "supercopa"
  | "selecciones"
  | "intercontinental"
  | "copaLiga";

export interface Competicion {
  id: IdEntidad;
  nombre: string;
  pais: string;
  anioFundacion: number;
  numeroEquipos?: number;
  tipo: TipoCompeticion;
  confederacion?: string;
  ultimoCampeon?: string;
  activa: boolean;
  notas?: string;
  caracteristicas?: string[];
  equiposParticipantes?: string[];
}

export type NuevaCompeticion = Omit<Competicion, "id">;

export const TIPOS_COMPETICION: readonly TipoCompeticion[] = [
  "liga",
  "copa",
  "continental",
  "supercopa",
  "selecciones",
  "intercontinental",
  "copaLiga",
];

export const ETIQUETAS_TIPO: Record<TipoCompeticion, string> = {
  liga: "Liga Nacional",
  copa: "Copa Doméstica",
  continental: "Torneo Continental",
  supercopa: "Supercopa",
  selecciones: "Selecciones",
  intercontinental: "Intercontinental",
  copaLiga: "Copa de la liga",
};

export type IdEntidad = number | string;

export interface Equipo {
  id: IdEntidad;
  nombre: string;
  ciudad: string;
  pais: string;
  fechaFuncadion: number;
  estadio: string;
  competicionesIds?: IdEntidad[];
  competicionId?: IdEntidad;
  activo: boolean;
  escudoUrl?: string;
}
export type NuevoEquipo = Omit<Equipo, "id">;
