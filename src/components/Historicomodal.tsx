import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import './historicomodal.css';

type Cliente = {
  id: number | string;
  codigo: string;
  nome: string;
  documento: string;
};

type HistoricoItem = {
  id: number;
  data: string;            // ISO date (yyyy-mm-dd ou ISO)
  titulo: string;
  departamento: string;
  responsavel: string;
  descricao?: string;
  arquivoNome?: string;
  arquivoBlobUrl?: string; // pré-visualização/local
};

type Props = {
  cliente: Cliente;
  onClose: () => void;
  filtroInicial?: string;
};

const API_BASE = (process.env.REACT_APP_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const buildHeaders = (): HeadersInit => {
  const token = localStorage.getItem('token');
  const h: Record<string, string> = {};
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
};

const HistoricoModal = ({ cliente, onClose, filtroInicial }: Props) => {
  // -------------------- Estados de UI/dados --------------------
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Lista + filtro
  const [itens, setItens] = useState<HistoricoItem[]>([]);
  const [busca, setBusca] = useState(filtroInicial || '');
  const [expandido, setExpandido] = useState<number | null>(null); // id expandido

  // Departamentos
  const [departamentos, setDepartamentos] = useState<string[]>([
    'Contábil',
    'Fiscal',
    'RH/Folha',
    'Financeiro',
    'Jurídico',
    'Atendimento',
  ]);
  const [novoDepto, setNovoDepto] = useState('');
  const [editandoDepto, setEditandoDepto] = useState<{ idx: number; valor: string } | null>(null);
// controla a exibição do painel de edição de departamentos
  const [editModeDepto, setEditModeDepto] = useState(false);

  // Form do Histórico
  const [data, setData] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [responsavel, setResponsavel] = useState<string>('');
  const [titulo, setTitulo] = useState<string>('');
  const [departamento, setDepartamento] = useState<string>('Contábil');
  const [descricao, setDescricao] = useState<string>('');
  const [arquivo, setArquivo] = useState<File | null>(null);

  // -------------------- Toast simples --------------------
  const toast = (msg: string) => {
    const t = document.createElement('div');
    t.className = 'hist-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => document.body.contains(t) && document.body.removeChild(t), 2200);
  };

  // -------------------- Carga inicial (placeholder) --------------------
  const carregarHistorico = async () => {
    setLoading(true);
    setErro(null);
    try {
      // TODO (futuro): buscar do backend
      // const r = await fetch(`${API_BASE}/api/historico/cliente/${cliente.id}/`, { headers: buildHeaders() });
      // const dataApi = await r.json();
      // setItens(Array.isArray(dataApi) ? dataApi : []);

      const hoje = new Date();
      const isoHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
      const ontem = new Date(Date.now() - 86400000);
      const isoOntem = `${ontem.getFullYear()}-${String(ontem.getMonth() + 1).padStart(2, '0')}-${String(ontem.getDate()).padStart(2, '0')}`;

      setItens([
        {
          id: 1,
          data: isoHoje,
          titulo: 'Envio de balancete',
          departamento: 'Contábil',
          responsavel: 'Marcos',
          descricao: 'Balancete do mês enviado ao cliente por e-mail.',
        },
        {
          id: 2,
          data: isoOntem,
          titulo: 'Folha processada',
          departamento: 'RH/Folha',
          responsavel: 'Heloísa',
          descricao: 'Folha de julho/2025 processada e conferida.',
        },
      ]);
    } catch (e: any) {
      console.error(e);
      setErro(`Erro ao carregar histórico: ${e?.message || e}`);
      setItens([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarHistorico();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cliente.id]);

  // -------------------- Filtro local --------------------
  const itensFiltrados = useMemo(() => {
    const q = (busca || '').trim().toLowerCase();
    if (!q) return itens;
    return itens.filter((i) =>
      (i.titulo || '').toLowerCase().includes(q) ||
      (i.departamento || '').toLowerCase().includes(q) ||
      (i.responsavel || '').toLowerCase().includes(q) ||
      (i.descricao || '').toLowerCase().includes(q)
    );
  }, [busca, itens]);

  // -------------------- Departamentos (CRUD local) --------------------
  const addDepto = () => {
    const v = novoDepto.trim();
    if (!v) return;
    if (departamentos.includes(v)) {
      toast('Departamento já existe');
      return;
    }
    setDepartamentos((prev) => [...prev, v]);
    setNovoDepto('');
    setDepartamento(v);
  };

  const startEditDepto = (idx: number) => {
    setEditandoDepto({ idx, valor: departamentos[idx] });
  };

  const saveEditDepto = () => {
    if (!editandoDepto) return;
    const v = editandoDepto.valor.trim();
    if (!v) return;
    setDepartamentos((prev) => prev.map((d, i) => (i === editandoDepto.idx ? v : d)));
    // se o dep. em uso no form foi alterado, atualiza
    if (departamento === departamentos[editandoDepto.idx]) setDepartamento(v);
    setEditandoDepto(null);
  };

  const deleteDepto = (idx: number) => {
    const del = departamentos[idx];
    const resto = departamentos.filter((_, i) => i !== idx);
    setDepartamentos(resto);
    // se o deletado era o selecionado, cai para o primeiro (se existir)
    if (departamento === del) setDepartamento(resto[0] || '');
  };

  // -------------------- Manipulação de arquivo --------------------
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setArquivo(f);
  };

  // -------------------- Gravar (local) --------------------
  const gravarHistorico = async () => {
    if (!titulo.trim()) {
      toast('Informe o título');
      return;
    }
    if (!responsavel.trim()) {
      toast('Informe o responsável');
      return;
    }
    if (!data) {
      toast('Informe a data');
      return;
    }

    // TODO (futuro): enviar ao backend
    // const fd = new FormData();
    // fd.append('cliente', String(cliente.id));
    // fd.append('data', data);
    // fd.append('titulo', titulo);
    // fd.append('departamento', departamento);
    // fd.append('responsavel', responsavel);
    // fd.append('descricao', descricao || '');
    // if (arquivo) fd.append('arquivo', arquivo);
    // await fetch(`${API_BASE}/api/historico/`, { method: 'POST', headers: buildHeaders(), body: fd as any });

    const novo: HistoricoItem = {
      id: Date.now(),
      data,
      titulo: titulo.trim(),
      departamento: departamento || 'Geral',
      responsavel: responsavel.trim(),
      descricao: (descricao || '').trim(),
      arquivoNome: arquivo?.name,
      arquivoBlobUrl: arquivo ? URL.createObjectURL(arquivo) : undefined,
    };

    // adiciona no topo
    setItens((prev) => [novo, ...prev]);
    setExpandido(null);
    // limpa form
    setTitulo('');
    setDescricao('');
    setArquivo(null);
    toast('Histórico gravado!');

    // foca no filtro pelo título recém-criado (facilita encontrar)
    setBusca(novo.titulo);
  };

  // -------------------- UI de carregamento/erro --------------------
  if (loading) {
    return ReactDOM.createPortal(
      <div className="historico-modal-overlay">
        <div className="historico-modal-box">
          <div className="modal-header">
            <div className="header-info">
              <div className="header-icon">🕘</div>
              <div>
                <h3>Carregando histórico...</h3>
                <span className="cliente-codigo">Código: {cliente.codigo}</span>
              </div>
            </div>
            <button className="btn-fechar" onClick={onClose}>✕</button>
          </div>
          <div className="modal-loading">Carregando…</div>
        </div>
      </div>,
      document.body
    );
  }

  if (erro) {
    return ReactDOM.createPortal(
      <div className="historico-modal-overlay">
        <div className="historico-modal-box">
          <div className="modal-header">
            <div className="header-info">
              <div className="header-icon">⚠️</div>
              <div>
                <h3>Erro ao carregar</h3>
                <span className="cliente-codigo">Código: {cliente.codigo}</span>
              </div>
            </div>
            <button className="btn-fechar" onClick={onClose}>✕</button>
          </div>
          <div className="modal-erro">
            <p>{erro}</p>
            <button onClick={carregarHistorico} className="btn-retry">Tentar novamente</button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  // -------------------- UI principal --------------------
  return ReactDOM.createPortal(
    <div className="historico-modal-overlay">
      <div className="historico-modal-box">
        <div className="modal-header">
          <div className="header-info">
            <div className="header-icon">🕘</div>
            <div>
              <h3>Histórico de {cliente.nome}</h3>
              <span className="cliente-codigo">Código: {cliente.codigo}</span>
            </div>
          </div>
          <button className="btn-fechar" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body modal-body-invert"> {/* direita maior (60%) */}
          {/* Coluna ESQUERDA (≈40%): Lista + filtro */}
          <div className="lado-esquerdo">
            <div className="secao-header">
              <div className="titulo-com-contador">
                <h4>Registros</h4>
                <span className="contador">{itensFiltrados.length}</span>
              </div>
              <div className="busca-container">
                <input
                  className="input-busca"
                  placeholder="Buscar por título, descrição, departamento ou responsável…"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>
            </div>

            <div className="lista-historico">
              {itensFiltrados.length === 0 ? (
                <div className="nenhum-resultado"><p>Nenhum registro encontrado</p></div>
              ) : (
                itensFiltrados.map((i) => {
                  const aberto = expandido === i.id;
                  return (
                    <div key={i.id} className={`hist-row ${aberto ? 'aberto' : ''}`}>
                      <button
                        className="hist-row-titulo"
                        onClick={() => setExpandido((prev) => (prev === i.id ? null : i.id))}
                        title="Clique para expandir"
                      >
                        <div className="titulo-texto">{i.titulo}</div>
                        <div className="meta-min">{i.data}</div>
                      </button>

                      {aberto && (
                        <div className="hist-row-detalhes">
                          <div className="detalhe-grid">
                            <div><label>Data</label><div className="val">{i.data}</div></div>
                            <div><label>Departamento</label><div className="val">{i.departamento}</div></div>
                            <div><label>Responsável</label><div className="val">{i.responsavel}</div></div>
                          </div>
                          {i.descricao && (
                            <div className="detalhe-bloco">
                              <label>Descrição</label>
                              <p className="val">{i.descricao}</p>
                            </div>
                          )}
                          {i.arquivoNome && (
                            <div className="detalhe-bloco">
                              <label>Arquivo</label>
                              {i.arquivoBlobUrl ? (
                                <a href={i.arquivoBlobUrl} target="_blank" rel="noreferrer">{i.arquivoNome}</a>
                              ) : (
                                <span className="val">{i.arquivoNome}</span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Coluna DIREITA (≈60%): Formulário */}
          <div className="lado-direito">
            <div className="card-config">
              <h4>Novo histórico de serviço</h4>
              <div className="form-grid-2">
                <div className="campo-grupo">
                  <label>Data da ação</label>
                  <input type="date" className="input-form" value={data} onChange={(e) => setData(e.target.value)} />
                </div>
                <div className="campo-grupo">
                  <label>Responsável</label>
                  <input className="input-form" value={responsavel} onChange={(e) => setResponsavel(e.target.value)} placeholder="Quem realizou / registrou" />
                </div>
              </div>

              <div className="campo-grupo">
                <label>Título</label>
                <input className="input-form" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Entrega de balancete, Geração de guias, Atendimento..." />
              </div>

              <div className="campo-grupo">
  <label>Departamento</label>

  {/* linha principal: select + ações discretas */}
  <div className="depto-row">
    <select
      className="input-form"
      value={departamento}
      onChange={(e) => setDepartamento(e.target.value)}
    >
      {departamentos.map((d, idx) => (
        <option key={idx} value={d}>{d}</option>
      ))}
    </select>

    <div className="depto-inline-actions">
      <button
        type="button"
        className="btn-link"
        onClick={() => setEditModeDepto((v) => !v)}
      >
        {editModeDepto ? 'Fechar edição' : 'Editar departamentos'}
      </button>

      {editModeDepto && (
        <>
          <input
            className="input-form input-mini"
            placeholder="Novo depto."
            value={novoDepto}
            onChange={(e) => setNovoDepto(e.target.value)}
          />
          <button type="button" className="btn-ghost-min" onClick={addDepto}>
            Adicionar
          </button>
        </>
      )}
    </div>
  </div>

  {/* painel de edição só quando estiver em modo edição */}
  {editModeDepto && (
    <div className="depto-edit-panel">
      {departamentos.map((d, idx) => (
        <div key={idx} className="depto-pill">
          {editandoDepto?.idx === idx ? (
            <>
              <input
                className="input-inline"
                value={editandoDepto.valor}
                onChange={(e) => setEditandoDepto({ idx, valor: e.target.value })}
              />
              <button type="button" className="btn-mini" onClick={saveEditDepto}>Salvar</button>
              <button type="button" className="btn-mini" onClick={() => setEditandoDepto(null)}>Cancelar</button>
            </>
          ) : (
            <>
              <span>{d}</span>
              <button type="button" className="btn-mini" onClick={() => startEditDepto(idx)}>Editar</button>
              <button type="button" className="btn-mini btn-danger" onClick={() => deleteDepto(idx)}>Excluir</button>
            </>
          )}
        </div>
      ))}
    </div>
  )}
</div>


              <div className="campo-grupo">
                <label>Arquivo (opcional)</label>
                <div className="arquivo-input-container">
                  <input type="file" id="hist-arquivo" onChange={onFileChange} className="arquivo-input" />
                  <label htmlFor="hist-arquivo" className="arquivo-input-label">
                    {arquivo ? arquivo.name : 'Escolher arquivo...'}
                  </label>
                </div>
              </div>

              <div className="campo-grupo">
  <label>Descrição</label>
  <textarea
    className="input-form textarea-grande"
    rows={12}
    value={descricao}
    onChange={(e) => setDescricao(e.target.value)}
    placeholder="Detalhe o que foi feito, prazos, evidências, observações, etc."
  ></textarea>
</div>

<div className="form-actions-right form-actions-bottom">
  <button className="btn-primary" onClick={gravarHistorico}>Gravar histórico</button>
</div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default HistoricoModal;
