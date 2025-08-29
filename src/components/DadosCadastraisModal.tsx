import React, { useEffect, useMemo, useState } from 'react';
import './DadosCadastraisModal.css';

type Telefone = { id?: number; numero?: string; tipo?: string };
type Email = { id?: number; email?: string; endereco?: string; tipo?: string };

type ClienteDetalhes = {
  id?: number | string;
  codigo?: string;
  cpf_cnpj?: string;
  razao_social?: string;
  nome_fantasia?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string; // UF
  inscricao_estadual?: string;
  ccm?: string;
  nire?: string;
  conselho_classe?: string;
  observacoes?: string;
  cliente_ativo?: boolean;
  telefones?: Telefone[];
  emails?: Email[];
};

type Props = {
  cliente: { id: number | string; nome?: string; codigo?: string };
  onClose: () => void;
};

// Base URL do .env, sem barra no fim
const API_BASE = (process.env.REACT_APP_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/, '');

// --- helpers ---
const buildHeaders = (): HeadersInit => {
  const token = localStorage.getItem('token');
  const h: Record<string, string> = {};
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h; // sempre um Record<string,string>, compatível com HeadersInit
};

const maskDoc = (v?: string) => {
  const d = (v || '').replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return v || '';
};
const maskCep = (v?: string) =>
  (v || '').replace(/\D/g, '').replace(/^(\d{5})(\d{0,3}).*/, '$1-$2');

const pickKey = (obj: any, keys: string[]): string | undefined =>
  keys.find(k => obj && obj[k] !== undefined && obj[k] !== null);

const getVal = <T,>(obj: any, alts: string[], def: T): T => {
  const key = pickKey(obj, alts);
  const val = key ? obj[key] : undefined;
  return (val ?? def) as T;
};

const normalizeCliente = (payload: any): ClienteDetalhes => ({
  id:            getVal<any>(payload, ['id'], undefined),
  codigo:        getVal<string>(payload, ['codigo', 'cod'], ''),
  cpf_cnpj:      getVal<string>(payload, ['cpf_cnpj', 'documento', 'cpf', 'cnpj'], ''),
  razao_social:  getVal<string>(payload, ['razao_social', 'nome_razao', 'nome'], ''),
  nome_fantasia: getVal<string>(payload, ['nome_fantasia', 'fantasia'], ''),
  cep:           getVal<string>(payload, ['cep'], ''),
  logradouro:    getVal<string>(payload, ['logradouro', 'endereco'], ''),
  numero:        getVal<string>(payload, ['numero', 'nro'], ''),
  complemento:   getVal<string>(payload, ['complemento', 'compl'], ''),
  bairro:        getVal<string>(payload, ['bairro'], ''),
  cidade:        getVal<string>(payload, ['cidade', 'municipio'], ''),
  estado:        getVal<string>(payload, ['estado', 'uf'], ''),
  inscricao_estadual: getVal<string>(payload, ['inscricao_estadual', 'ie'], ''),
  ccm:           getVal<string>(payload, ['ccm'], ''),
  nire:          getVal<string>(payload, ['nire'], ''),
  conselho_classe: getVal<string>(payload, ['conselho_classe'], ''),
  observacoes:   getVal<string>(payload, ['observacoes', 'obs'], ''),
  cliente_ativo: getVal<boolean>(payload, ['cliente_ativo', 'ativo'], true),
  telefones:     getVal<Telefone[]>(payload, ['telefones', 'telefone_set', 'phones'], []),
  emails:        getVal<Email[]>(payload, ['emails', 'email_set', 'mails'], []),
});

const DadosCadastraisModal: React.FC<Props> = ({ cliente, onClose }) => {
  const [detalhes, setDetalhes] = useState<ClienteDetalhes | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!cliente?.id) return;

    let active = true;

    (async () => {
      try {
        setLoading(true);
        setErro(null);

        const res = await fetch(`${API_BASE}/api/clientes/${cliente.id}/`, {
          headers: buildHeaders(),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const json = await res.json();
        if (!active) return;

        setDetalhes(normalizeCliente(json));
      } catch (e) {
        if (!active) return;
        console.error(e);
        setErro('Não foi possível carregar os dados do cliente.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [cliente?.id]);

  const headerTitulo = useMemo(() => {
    const nome = (detalhes?.razao_social || (cliente as any)?.nome || 'Cliente');
    return `Dados cadastrais de ${nome}`;
  }, [detalhes, cliente]);

  const irParaEdicao = () => {
    window.location.href = `/dashboard/clientes?edit=${cliente.id}`;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="dados-modal-overlay" onClick={handleOverlayClick}>
      <div className="dados-modal-box">
        {/* HEADER */}
        <div className="modal-header">
          <div className="header-info">
            <div className="header-icon"><i className="bi bi-person-lines-fill"></i></div>
            <div>
              <h3>{headerTitulo}</h3>
              <div className="cliente-codigo">Código: {detalhes?.codigo ?? (cliente as any)?.codigo ?? '—'}</div>
            </div>
          </div>

          <div className="header-actions">
            <button className="btn-editar-header" onClick={irParaEdicao} title="Editar dados cadastrais">
              <i className="bi bi-pencil"></i>
              <span className="d-none d-sm-inline ms-1">Editar</span>
            </button>
            <button className="btn-fechar" onClick={onClose} title="Fechar">
              <i className="bi bi-x-lg"></i>
            </button>
          </div>
        </div>

        {/* CORPO */}
        <div className="modal-body">
          <div className="conteudo-unico">
            {loading && (
              <div className="placeholder-unico">
                <i className="bi bi-arrow-repeat"></i>
                <p>Carregando dados...</p>
              </div>
            )}

            {!loading && erro && (
              <div className="placeholder-unico">
                <i className="bi bi-exclamation-triangle"></i>
                <p>{erro}</p>
              </div>
            )}

            {!loading && !erro && detalhes && (
              <div className="dados-wrap">
                {/* DADOS BÁSICOS */}
                <div className="secao">
                  <div className="secao-titulo"><i className="bi bi-journal-text"></i> Dados Básicos</div>
                  <div className="row g-2">
                    <div className="col-12 col-md-2">
                      <label className="campo-label">Cód</label>
                      <input className="input-form" value={detalhes.codigo || ''} disabled readOnly />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="campo-label">CPF/CNPJ</label>
                      <input className="input-form" value={maskDoc(detalhes.cpf_cnpj)} disabled readOnly />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="campo-label">Razão Social</label>
                      <input className="input-form" value={detalhes.razao_social || ''} disabled readOnly />
                    </div>

                    <div className="col-12">
                      <label className="campo-label">Nome Fantasia</label>
                      <input className="input-form" value={detalhes.nome_fantasia || ''} disabled readOnly />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="campo-label">Logradouro</label>
                      <input className="input-form" value={detalhes.logradouro || ''} disabled readOnly />
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="campo-label">Número</label>
                      <input className="input-form" value={detalhes.numero || ''} disabled readOnly />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="campo-label">Compl</label>
                      <input className="input-form" value={detalhes.complemento || ''} disabled readOnly />
                    </div>

                    <div className="col-12 col-md-3">
                      <label className="campo-label">Bairro</label>
                      <input className="input-form" value={detalhes.bairro || ''} disabled readOnly />
                    </div>
                    <div className="col-12 col-md-5">
                      <label className="campo-label">Cidade</label>
                      <input className="input-form" value={detalhes.cidade || ''} disabled readOnly />
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="campo-label">Estado</label>
                      <input className="input-form" value={detalhes.estado || ''} disabled readOnly />
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="campo-label">CEP</label>
                      <input className="input-form" value={maskCep(detalhes.cep)} disabled readOnly />
                    </div>
                  </div>
                </div>

                {/* CONTATOS */}
                <div className="secao">
                  <div className="secao-titulo"><i className="bi bi-telephone"></i> Contatos</div>
                  <div className="row g-2">
                    <div className="col-12 col-md-6">
                      <label className="campo-label">Telefones</label>
                      <div className="contatos-list">
                        {(detalhes.telefones || []).length === 0 && <span className="muted">—</span>}
                        {(detalhes.telefones || []).map((t, i) => (
                          <span key={t.id ?? i} className="chip">
                            {t.numero || ''}{t.tipo ? ` (${t.tipo})` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="campo-label">E-mails</label>
                      <div className="contatos-list">
                        {(detalhes.emails || []).length === 0 && <span className="muted">—</span>}
                        {(detalhes.emails || []).map((e, i) => (
                          <span key={e.id ?? i} className="chip">
                            {(e.email || e.endereco || '')}{e.tipo ? ` (${e.tipo})` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* REGISTROS */}
                <div className="secao">
                  <div className="secao-titulo"><i className="bi bi-clipboard-data"></i> Registros</div>
                  <div className="row g-2">
                    <div className="col-12 col-md-4">
                      <label className="campo-label">Inscrição Estadual</label>
                      <input className="input-form" value={detalhes.inscricao_estadual || ''} disabled readOnly />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="campo-label">CCM</label>
                      <input className="input-form" value={detalhes.ccm || ''} disabled readOnly />
                    </div>
                    <div className="col-6 col-md-4">
                      <label className="campo-label">NIRE</label>
                      <input className="input-form" value={detalhes.nire || ''} disabled readOnly />
                    </div>
                    <div className="col-12">
                      <label className="campo-label">Conselho de Classe</label>
                      <input className="input-form" value={detalhes.conselho_classe || ''} disabled readOnly />
                    </div>
                  </div>
                </div>

                {/* OBSERVAÇÕES E STATUS */}
                <div className="secao">
                  <div className="secao-titulo"><i className="bi bi-chat-left-text"></i> Observações e Status</div>
                  <div className="row g-2">
                    <div className="col-12">
                      <label className="campo-label">Observações</label>
                      <textarea className="textarea-form" value={detalhes.observacoes || ''} disabled readOnly />
                    </div>
                    <div className="col-12">
                      <div className="status-pill">
                        {detalhes.cliente_ativo ? (
                          <span className="pill pill-ok"><i className="bi bi-check-circle"></i> Cliente Ativo</span>
                        ) : (
                          <span className="pill pill-bad"><i className="bi bi-x-circle"></i> Inativo/Bloqueado</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DadosCadastraisModal;
