import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import './AcessosModal.css';

interface Cliente {
  id: number | string;
  codigo: string;
  nome: string;
  documento: string;
}

type RawCliente = number | string | { id?: number | string };

interface Acesso {
  id: number;
  descricao: string;
  usuario: string;
  senha: string;
  observacoes: string;
  categoria: string;
  cliente?: RawCliente;
}

interface Props {
  cliente: Cliente;
  onClose: () => void;
}

const API_BASE = (process.env.REACT_APP_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const buildHeaders = (): HeadersInit => {
  const token = localStorage.getItem('token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
};
const sameId = (a: RawCliente, b: number | string) => {
  const idA = typeof a === 'object' ? (a?.id as any) : a;
  return String(idA) === String(b);
};

const AcessosModal = ({ cliente, onClose }: Props) => {
  const [acessosSalvos, setAcessosSalvos] = useState<Acesso[]>([]);
  const [novoAcesso, setNovoAcesso] = useState({ descricao: '', usuario: '', senha: '', observacoes: '', categoria: '' });
  const [busca, setBusca] = useState('');
  const [senhasVisiveis, setSenhasVisiveis] = useState<{ [key: number]: boolean }>({});
  const [categorias, setCategorias] = useState<string[]>([]);
  const [novaCategoria, setNovaCategoria] = useState('');
  const [mostrarInputCategoria, setMostrarInputCategoria] = useState(false);
  const [mostrarListaExclusao, setMostrarListaExclusao] = useState(false);

  const mostrarToast = (msg: string) => {
    const t = document.createElement('div');
    t.className = 'toast-sucesso';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => document.body.contains(t) && document.body.removeChild(t), 2000);
  };

  const buscarCategorias = async () => {
    try {
      const r = await fetch(`${API_BASE}/api/categorias-acesso/`, { headers: buildHeaders() });
      const data = await r.json();
      const nomes = Array.isArray(data) ? data.map((c: any) => c.nome).filter(Boolean) : [];
      setCategorias(nomes);
    } catch (e) {
      console.error(e);
      setCategorias([]);
    }
  };

  const buscarAcessos = async () => {
    try {
      // 1) endpoint por cliente (preferencial)
      let r = await fetch(`${API_BASE}/api/acessos/cliente/${cliente.id}/`, { headers: buildHeaders() });
      let data: any = r.ok ? await r.json() : [];

      // 2) fallback: endpoint geral + filtro local
      if (!r.ok || !Array.isArray(data)) {
        r = await fetch(`${API_BASE}/api/acessos/`, { headers: buildHeaders() });
        data = await r.json();
      }

      const somenteDoCliente: Acesso[] = (Array.isArray(data) ? data : [])
        .filter((a: any) => a && (a.cliente !== undefined))
        .filter((a: any) => sameId(a.cliente, cliente.id));

      setAcessosSalvos(somenteDoCliente);
    } catch (e) {
      console.error('Erro ao buscar acessos:', e);
      setAcessosSalvos([]);
    }
  };

  useEffect(() => {
    buscarCategorias();
    buscarAcessos();
  }, [cliente.id]);

  const acessosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return acessosSalvos;
    return acessosSalvos.filter(a =>
      (a.categoria || '').toLowerCase().includes(q) ||
      (a.descricao || '').toLowerCase().includes(q) ||
      (a.usuario || '').toLowerCase().includes(q)
    );
  }, [busca, acessosSalvos]);

  const toggleSenha = (id: number) => setSenhasVisiveis(prev => ({ ...prev, [id]: !prev[id] }));

  const copiarTexto = async (texto: string, tipo: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast(`${tipo} copiado!`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); mostrarToast(`${tipo} copiado!`); }
      finally { document.body.removeChild(ta); }
    }
  };

  const editarAcesso = (a: Acesso) => {
    setNovoAcesso({ descricao: a.descricao, usuario: a.usuario, senha: a.senha, observacoes: a.observacoes, categoria: a.categoria });
    setAcessosSalvos(prev => prev.filter(x => x.id !== a.id));
    mostrarToast('✏️ Acesso carregado para edição!');
  };

  const excluirAcesso = async (id: number) => {
    try {
      const r = await fetch(`${API_BASE}/api/acessos/${id}/`, { method: 'DELETE', headers: buildHeaders() });
      if (!r.ok && r.status !== 204) throw new Error(String(r.status));
      await buscarAcessos();
      mostrarToast('🗑️ Acesso excluído!');
    } catch (e) {
      console.error(e);
      alert('Erro ao excluir acesso.');
    }
  };

  const salvarNovoAcesso = async () => {
    if (!novoAcesso.descricao || !novoAcesso.usuario || !novoAcesso.senha) return;
    try {
      const r = await fetch(`${API_BASE}/api/acessos/`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ ...novoAcesso, cliente: cliente.id }),
      });
      if (!r.ok) throw new Error(String(r.status));
      await buscarAcessos();
      setNovoAcesso({ descricao: '', usuario: '', senha: '', observacoes: '', categoria: '' });
      mostrarToast('✅ Acesso salvo com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar acesso.');
    }
  };

  const excluirCategoria = async (nomeCategoria: string) => {
    try {
      const r = await fetch(`${API_BASE}/api/categorias-acesso/`, { headers: buildHeaders() });
      const lista = await r.json();
      const item = (Array.isArray(lista) ? lista : []).find((c: any) => c.nome === nomeCategoria);
      if (!item) return alert('Categoria não encontrada.');

      const del = await fetch(`${API_BASE}/api/categorias-acesso/${item.id}/`, { method: 'DELETE', headers: buildHeaders() });
      if (!del.ok && del.status !== 204) throw new Error(String(del.status));

      setCategorias(prev => prev.filter(c => c !== nomeCategoria));
      if (novoAcesso.categoria === nomeCategoria) setNovoAcesso({ ...novoAcesso, categoria: '' });
      mostrarToast('🗑️ Categoria excluída!');
    } catch (e) {
      console.error(e);
      alert('Erro ao excluir categoria.');
    }
  };

  return ReactDOM.createPortal(
    <div className="acessos-modal-overlay">
      <div className="acessos-modal-box">
        {/* HEADER */}
        <div className="modal-header">
          <div className="header-info">
            <div className="header-icon">🔐</div>
            <div>
              <h3>Acessos de {cliente.nome}</h3>
              <span className="cliente-codigo">Código: {cliente.codigo}</span>
            </div>
          </div>
          <button className="btn-fechar" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {/* ESQUERDA */}
          <div className="lado-esquerdo">
            <div className="secao-header">
              <div className="titulo-com-contador">
                <h4>Acessos Salvos</h4>
                <span className="contador">{acessosFiltrados.length}</span>
              </div>
              <div className="busca-container">
                <input
                  type="text"
                  placeholder="Buscar acesso..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="input-busca"
                />
              </div>
            </div>

            <div className="lista-acessos">
              {acessosFiltrados.length === 0 ? (
                <div className="nenhum-resultado"><p>Nenhum acesso encontrado</p></div>
              ) : (
                acessosFiltrados.map((acesso) => (
                  <div key={acesso.id} className="card-acesso">
                    <div className="acesso-header d-flex justify-content-between align-items-center mb-2">
                      <div className="categoria-badge" data-categoria={acesso.categoria?.toLowerCase() || ''}>
                        {acesso.categoria || '—'}
                      </div>
                      <div className="d-flex gap-1">
                        <button className="btn btn-sm btn-outline-warning" onClick={() => editarAcesso(acesso)} title="Editar">
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => excluirAcesso(acesso.id)} title="Excluir">
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </div>

                    <h5 className="acesso-titulo">{acesso.descricao}</h5>

                    <div className="acesso-item">
                      <div className="item-info"><span>{acesso.usuario}</span></div>
                      <button className="btn-acao" onClick={() => copiarTexto(acesso.usuario, 'Usuário')} title="Copiar usuário">📋</button>
                    </div>

                    <div className="acesso-item">
                      <div className="item-info">
                        <span className="senha-texto">{senhasVisiveis[acesso.id] ? acesso.senha : '••••••••••'}</span>
                      </div>
                      <div className="acoes-senha">
                        <button className="btn-acao" onClick={() => toggleSenha(acesso.id)} title="Mostrar/ocultar">👁️</button>
                        <button className="btn-acao" onClick={() => copiarTexto(acesso.senha, 'Senha')} title="Copiar senha">📋</button>
                      </div>
                    </div>

                    {acesso.observacoes && <div className="acesso-observacoes"><span>{acesso.observacoes}</span></div>}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* DIREITA */}
          <div className="lado-direito">
            <div className="form-header"><h4>Adicionar Novo Acesso</h4></div>
            <div className="campo-grupo">
              <label>Categoria</label>
              <div className="categoria-container">
                <select
                  value={novoAcesso.categoria}
                  onChange={(e) => setNovoAcesso({ ...novoAcesso, categoria: e.target.value })}
                  className="select-form"
                >
                  <option value="">Selecione</option>
                  {categorias.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button type="button" className="btn-nova-categoria" onClick={() => setMostrarInputCategoria(v => !v)}>＋</button>
                <button type="button" className="btn-excluir-categorias" onClick={() => setMostrarListaExclusao(v => !v)}>🗑️</button>
              </div>

              {mostrarInputCategoria && (
                <div className="nova-categoria-input">
                  <input className="input-form" placeholder="Nome da nova categoria" value={novaCategoria} onChange={(e) => setNovaCategoria(e.target.value)} />
                  <div className="categoria-acoes">
                    <button
                      type="button"
                      className="btn-salvar-categoria"
                      onClick={async () => {
                        const nome = novaCategoria.trim();
                        if (!nome || categorias.includes(nome)) return;
                        try {
                          const r = await fetch(`${API_BASE}/api/categorias-acesso/`, {
                            method: 'POST',
                            headers: buildHeaders(),
                            body: JSON.stringify({ nome }),
                          });
                          if (!r.ok) throw new Error(String(r.status));
                          setCategorias(prev => [...prev, nome]);
                          setNovoAcesso({ ...novoAcesso, categoria: nome });
                          setNovaCategoria('');
                          setMostrarInputCategoria(false);
                          mostrarToast('✅ Categoria criada!');
                        } catch (e) {
                          console.error(e);
                          alert('Erro ao salvar categoria.');
                        }
                      }}
                    >✓</button>
                    <button type="button" className="btn-cancelar-categoria" onClick={() => { setNovaCategoria(''); setMostrarInputCategoria(false); }}>✕</button>
                  </div>
                </div>
              )}

              {mostrarListaExclusao && (
                <div className="lista-exclusao-categorias">
                  <div className="exclusao-header">
                    <h6>Excluir Categorias</h6>
                    <button type="button" className="btn-fechar-lista" onClick={() => setMostrarListaExclusao(false)}>✕</button>
                  </div>
                  <div className="categorias-para-excluir">
                    {categorias.length === 0 ? <p>Nenhuma categoria</p> : categorias.map(c =>
                      <div key={c} className="item-categoria-exclusao">
                        <span>{c}</span>
                        <button type="button" className="btn-excluir-item" onClick={() => excluirCategoria(c)}>🗑️</button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="form-conteudo">
              <div className="campo-grupo">
                <label>Descrição *</label>
                <input className="input-form" value={novoAcesso.descricao} onChange={(e) => setNovoAcesso({ ...novoAcesso, descricao: e.target.value })} />
              </div>
              <div className="campo-grupo">
                <label>Usuário *</label>
                <input className="input-form" value={novoAcesso.usuario} onChange={(e) => setNovoAcesso({ ...novoAcesso, usuario: e.target.value })} />
              </div>
              <div className="campo-grupo">
                <label>Senha *</label>
                <input className="input-form" value={novoAcesso.senha} onChange={(e) => setNovoAcesso({ ...novoAcesso, senha: e.target.value })} />
              </div>
              <div className="campo-grupo">
                <label>Observações</label>
                <textarea className="textarea-form" rows={3} value={novoAcesso.observacoes} onChange={(e) => setNovoAcesso({ ...novoAcesso, observacoes: e.target.value })} />
              </div>
              <button className="btn-salvar" onClick={salvarNovoAcesso}>Salvar Acesso</button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default AcessosModal;
