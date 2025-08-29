import axios from "axios";

/* =============================================================================
   CONFIG
   ========================================================================== */
declare global {
  interface Window {
    __API_BASE__?: string;
    __API_TOKEN__?: string;
  }
}

export const API_BASE: string =
  (typeof window !== "undefined" && window.__API_BASE__) ||
  (import.meta as any)?.env?.VITE_API_BASE ||
  "http://192.168.15.7:8000";

const API_PREFIX = ""; // se seu backend usa /api, coloque "/api"

const PATHS = {
  templates: "/processtemplates/",
  steps: "/processsteps/",
  links: "/processsteplinks/",
  models: "/processstepmodels/",
};

function url(p: string) {
  return `${API_BASE}${API_PREFIX}${p}`;
}

function authHeaders(): Record<string, string> {
  const token =
    (typeof window !== "undefined" && window.__API_TOKEN__) ||
    localStorage.getItem("access") ||
    localStorage.getItem("token") ||
    localStorage.getItem("jwt") ||
    "";
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/* =============================================================================
   TIPOS — RAW (como o backend envia) e DTO (como a sua tela consome)
   ========================================================================== */
// RAW (DRF)
type RawLink = { id: string | number; label: string; url: string };
type RawModel = {
  id: string | number;
  nome_original?: string;
  tamanho_bytes?: number;
  arquivo?: string; // FileField serializado (URL)
  url?: string;     // fallback, se vier assim
};
type RawStep = {
  id: string | number;
  template?: string | number;
  ordem?: number;
  titulo: string;
  descricao?: string;
  responsavel?: string;
  links?: RawLink[];
  models?: RawModel[];   // se serializer usa "models"
  modelos?: RawModel[];  // se veio direto do related_name
};
type RawTemplate = {
  id: string | number;
  nome: string;
  slug: string;
  descricao?: string;
  ativo?: boolean;
  steps?: RawStep[];   // se serializer usa "steps"
  etapas?: RawStep[];  // se veio direto do related_name
};

// DTO (compatível com Processos.tsx)
export type LinkItem = { id: string; label: string; url: string };
export type ModelDTO = RawModel; // sua tela usa os campos RAW (nome_original, tamanho_bytes)
export type StepDTO = {
  id: string | number;
  template?: string | number;
  ordem?: number;
  titulo: string;
  descricao?: string;
  responsavel?: string;
  links: LinkItem[]; // <- já normalizado
  models: ModelDTO[]; // <- mantém RAW; sua tela mapeia para "modelos" depois
};
export type TemplateDTO = {
  id: string | number;
  nome: string;
  slug: string;
  descricao?: string;
  ativo?: boolean;
  steps: StepDTO[];
};

/* =============================================================================
   HELPERS DE TIPO
   ========================================================================== */
type ListResponse<T> = T[] | { results: T[] };

function isPaginated<T>(d: unknown): d is { results: T[] } {
  return !!d && typeof d === "object" && Array.isArray((d as any).results);
}

function toLinkItem(raw: RawLink): LinkItem {
  return { id: String(raw.id), label: raw.label, url: raw.url };
}

function normalizeStep(rs: RawStep): StepDTO {
  const rawModels = Array.isArray(rs.models) ? rs.models : Array.isArray(rs.modelos) ? rs.modelos : [];
  const links = Array.isArray(rs.links) ? rs.links.map(toLinkItem) : [];
  return {
    id: rs.id,
    template: rs.template,
    ordem: rs.ordem,
    titulo: rs.titulo,
    descricao: rs.descricao,
    responsavel: rs.responsavel,
    links,
    models: rawModels, // mantém RAW; a tela converte para {label,url,size...}
  };
}

function normalizeTemplate(rt: RawTemplate): TemplateDTO {
  const rawSteps = Array.isArray(rt.steps) ? rt.steps : Array.isArray(rt.etapas) ? rt.etapas : [];
  return {
    id: rt.id,
    nome: rt.nome,
    slug: rt.slug,
    descricao: rt.descricao,
    ativo: rt.ativo,
    steps: rawSteps.map(normalizeStep),
  };
}

/* =============================================================================
   TEMPLATES
   ========================================================================== */
export async function apiListTemplates(): Promise<TemplateDTO[]> {
  const { data } = await axios.get<ListResponse<RawTemplate>>(url(PATHS.templates), {
    headers: authHeaders(),
  });
  const arr = Array.isArray(data) ? data : isPaginated<RawTemplate>(data) ? data.results : [];
  return arr.map(normalizeTemplate);
}

export async function apiCreateTemplate(body: { nome: string; descricao?: string }): Promise<TemplateDTO> {
  const { data } = await axios.post<RawTemplate>(url(PATHS.templates), body, {
    headers: { ...authHeaders(), "Content-Type": "application/json" },
  });
  return normalizeTemplate(data);
}

export async function apiUpdateTemplate(
  id: string | number,
  body: Partial<{ nome: string; descricao: string; ativo: boolean }>
): Promise<TemplateDTO> {
  const { data } = await axios.patch<RawTemplate>(url(`${PATHS.templates}${id}/`), body, {
    headers: { ...authHeaders(), "Content-Type": "application/json" },
  });
  return normalizeTemplate(data);
}

export async function apiDeleteTemplate(id: string | number): Promise<void> {
  await axios.delete(url(`${PATHS.templates}${id}/`), { headers: authHeaders() });
}

/* =============================================================================
   ETAPAS
   ========================================================================== */
export async function apiCreateEtapa(
  templateId: string | number,
  body: { ordem: number; titulo: string; descricao?: string; responsavel?: string }
): Promise<StepDTO> {
  const payload = { template: templateId, ...body };
  const { data } = await axios.post<RawStep>(url(PATHS.steps), payload, {
    headers: { ...authHeaders(), "Content-Type": "application/json" },
  });
  return normalizeStep(data);
}

export async function apiUpdateEtapa(
  stepId: string | number,
  body: Partial<{ ordem: number; titulo: string; descricao: string; responsavel: string }>
): Promise<StepDTO> {
  const { data } = await axios.patch<RawStep>(url(`${PATHS.steps}${stepId}/`), body, {
    headers: { ...authHeaders(), "Content-Type": "application/json" },
  });
  return normalizeStep(data);
}

export async function apiDeleteEtapa(stepId: string | number): Promise<void> {
  await axios.delete(url(`${PATHS.steps}${stepId}/`), { headers: authHeaders() });
}

/* =============================================================================
   LINKS
   ========================================================================== */
// Sua UI faz: [...e.links, novoLink] (sem map). Então devolvemos LinkItem pronto.
export async function apiCreateLink(
  stepId: string | number,
  body: { label: string; url: string }
): Promise<LinkItem> {
  const payload = { step: stepId, label: body.label, url: body.url };
  const { data } = await axios.post<RawLink>(url(PATHS.links), payload, {
    headers: { ...authHeaders(), "Content-Type": "application/json" },
  });
  return toLinkItem(data);
}

export async function apiDeleteLink(linkId: string | number): Promise<void> {
  await axios.delete(url(`${PATHS.links}${linkId}/`), { headers: authHeaders() });
}

/* =============================================================================
   MODELOS (UPLOAD)
   ========================================================================== */
export async function apiUploadModelo(stepId: string | number, file: File): Promise<ModelDTO> {
  const fd = new FormData();
  fd.append("step", String(stepId));
  fd.append("arquivo", file);

  const { data } = await axios.post<ModelDTO>(url(PATHS.models), fd, {
    headers: { ...authHeaders() }, // axios define boundary do multipart
  });
  return data; // sua tela lê nome_original/tamanho_bytes e transforma em ModeloItem
}

export async function apiDeleteModelo(modelId: string | number): Promise<void> {
  await axios.delete(url(`${PATHS.models}${modelId}/`), { headers: authHeaders() });
}

/* =============================================================================
   UTIL — prepareOrdem (usa leitura tipada)
   ========================================================================== */
async function getTemplateById(id: string | number): Promise<TemplateDTO> {
  const { data } = await axios.get<RawTemplate>(url(`${PATHS.templates}${id}/`), {
    headers: authHeaders(),
  });
  return normalizeTemplate(data);
}

export async function prepareOrdem(templateId: string | number): Promise<number> {
  const tpl = await getTemplateById(templateId);
  const ordens = (tpl.steps || [])
    .map((s) => (typeof s.ordem === "number" ? s.ordem : 0))
    .filter((n) => Number.isFinite(n));
  if (ordens.length === 0) return (tpl.steps?.length || 0) + 1;
  return Math.max(...ordens) + 1;
}
