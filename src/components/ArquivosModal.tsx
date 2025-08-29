import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import './ArquivosModal.css';

interface Cliente {
  id: number | string;
  codigo: string;
  nome: string;
  documento: string;
}

type RawCliente = number | string | { id?: number | string };

interface Arquivo {
  id: number;
  nome: string;
  nome_original: string;
  categoria: string;
  tamanho: number;
  data_upload: string;
  data_vencimento: string;
  caminho_arquivo: string;
  tipo_arquivo: string;
  cliente: RawCliente;
  arquivo: string; // url ou path
}

interface NovoArquivo {
  categoria: string;
  nome: string;
  arquivo: File | null;
  data_vencimento: string;
}

interface Props {
  cliente: Cliente;
  onClose: () => void;
  onArquivoAdicionado?: () => void;
  filtroInicial?: string;
}

const API_BASE = (process.env.REACT_APP_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const buildHeaders = (): HeadersInit => {
  const token = localStorage.getItem('token');
  const h: Record<string, string> = {};
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
};
const sameId = (a: RawCliente, b: number | string) => {
  const idA = typeof a === 'object' ? (a?.id as any) : a;
  return String(idA) === String(b);
};
const makeUrl = (u: string) => (u?.startsWith('http') ? u : `${API_BASE}${u || ''}`);

const ArquivosModal = ({ cliente, onClose, onArquivoAdicionado, filtroInicial }: Props) => {
  const [arquivosSalvos, setArquivosSalvos] = useState<Arquivo[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [arquivoEditando, setArquivoEditando] = useState<number | null>(null);
  const [novoArquivo, setNovoArquivo] = useState<NovoArquivo>({ categoria: 'Geral', nome: '', arquivo: null, data_vencimento: '' });
  const [busca, setBusca] = useState(filtroInicial || '');

  const mostrarToast = (msg: string) => {
    const t = document.createElement('div');
    t.className = 'toast-sucesso';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => document.body.contains(t) && document.body.removeChild(t), 2500);
  };

  const buscarCategorias = async () => {
    try {
      const r = await fetch(`${API_BASE}/api/categorias-arquivo/`, { headers: buildHeaders() });
      const data = await r.json();
      setCategorias(Array.isArray(data) ? data.map((c: any) => c.nome).filter(Boolean) : []);
    } catch {
      setCategorias(['Contábil', 'Fiscal', 'RH/Folha', 'Bancário', 'Jurídico', 'Contratos', 'Certificados', 'Outros']);
    }
  };

  const buscarArquivos = async () => {
    try {
      setError(null);
      // preferir endpoint por cliente
      let r = await fetch(`${API_BASE}/api/arquivos/cliente/${cliente.id}/`, { headers: buildHeaders() });
      let data: any = r.ok ? await r.json() : [];

      // fallback geral + filtro local
      if (!r.ok || !Array.isArray(data)) {
        r = await fetch(`${API_BASE}/api/arquivos/`, { headers: buildHeaders() });
        data = await r.json();
      }

      const lista: Arquivo[] = (Array.isArray(data) ? data : []).filter((a: any) => sameId(a.cliente, cliente.id));
      setArquivosSalvos(lista);
    } catch (e: any) {
      console.error(e);
      setError(`Erro ao carregar arquivos: ${e.message || e}`);
      setArquivosSalvos([]);
    }
  };

  const carregarDados = async () => {
    setLoading(true);
    await Promise.all([buscarCategorias(), buscarArquivos()]);
    setLoading(false);
  };

  useEffect(() => { carregarDados(); }, [cliente.id]);

  const arquivosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return arquivosSalvos;
    return arquivosSalvos.filter(a =>
      (a.nome || '').toLowerCase().includes(q) ||
      (a.nome_original || '').toLowerCase().includes(q) ||
      (a.categoria || '').toLowerCase().includes(q)
    );
  }, [busca, arquivosSalvos]);

  const formatarTamanho = (bytes: number): string => {
    if (!bytes) return '—';
    const k = 1024, i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${['Bytes','KB','MB','GB'][i]}`;
  };

  const obterTipoArquivo = (nome: string): string => (nome.split('.').pop()?.toUpperCase() || 'ARQUIVO');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setNovoArquivo(prev => ({ ...prev, arquivo: file }));
  };

  const editarArquivo = (a: Arquivo) => {
    setNovoArquivo({ categoria: a.categoria || 'Geral', nome: a.nome, arquivo: null, data_vencimento: a.data_vencimento });
    setArquivoEditando(a.id);
    mostrarToast('✏️ Arquivo carregado para edição!');
  };

  const excluirArquivo = async (id: number) => {
    try {
      const r = await fetch(`${API_BASE}/api/arquivos/${id}/`, { method: 'DELETE', headers: buildHeaders() });
      if (!r.ok && r.status !== 204) throw new Error(String(r.status));
      await buscarArquivos();
      mostrarToast('🗑️ Arquivo excluído!');
    } catch (e) {
      console.error(e);
      mostrarToast('❌ Erro ao excluir');
    }
  };

  const abrirArquivo = (a: Arquivo) => {
    window.open(makeUrl(a.arquivo), '_blank');
    mostrarToast(`📂 Abrindo: ${a.nome_original || a.nome}`);
  };
  const baixarArquivo = (a: Arquivo) => {
    const link = document.createElement('a');
    link.href = makeUrl(a.arquivo);
    link.download = a.nome_original || a.nome || 'arquivo';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const salvarNovoArquivo = async () => {
    if (!novoArquivo.nome && !novoArquivo.data_vencimento) {
      mostrarToast('❌ Preencha nome ou data!');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('categoria', 'Geral');
      fd.append('nome', novoArquivo.nome || 'Controle de Vencimento');
      fd.append('cliente', String(cliente.id));

      if (novoArquivo.arquivo) {
        fd.append('arquivo', novoArquivo.arquivo);
        fd.append('nome_original', novoArquivo.arquivo.name);
        fd.append('tamanho', String(novoArquivo.arquivo.size));
        fd.append('tipo_arquivo', obterTipoArquivo(novoArquivo.arquivo.name));
      }

      if (novoArquivo.data_vencimento) {
        const [Y, M, D] = novoArquivo.data_vencimento.split('-').map(n => parseInt(n, 10));
        const dt = new Date(Y, M - 1, D);
        const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        fd.append('data_vencimento', iso);
      }

      // Se está editando, apaga o registro antigo (mantendo sem arquivo anterior)
      if (arquivoEditando !== null) {
        await fetch(`${API_BASE}/api/arquivos/${arquivoEditando}/`, { method: 'DELETE', headers: buildHeaders() });
      }

      const r = await fetch(`${API_BASE}/api/arquivos/`, { method: 'POST', headers: buildHeaders(), body: fd as any });
      if (!r.ok) throw new Error(String(r.status));

      await buscarArquivos();
      setArquivoEditando(null);
      setNovoArquivo({ categoria: 'Geral', nome: '', arquivo: null, data_vencimento: '' });
      const input = document.getElementById('arquivo-input') as HTMLInputElement | null;
      if (input) input.value = '';
      mostrarToast('✅ Arquivo salvo!');

      if (onArquivoAdicionado) onArquivoAdicionado();
    } catch (e) {
      console.error(e);
      mostrarToast('❌ Erro ao salvar');
    }
  };

  if (loading) {
    return ReactDOM.createPortal(
      <div className="arquivos-modal-overlay"><div className="arquivos-modal-box"><div className="modal-header"><div className="header-info"><div className="header-icon">📁</div><div><h3>Carregando arquivos...</h3></div></div><button className="btn-fechar" onClick={onClose}>✕</button></div><div style={{ padding: 20, textAlign: 'center' }}>Carregando…</div></div></div>,
      document.body
    );
  }

  if (error) {
    return ReactDOM.createPortal(
      <div className="arquivos-modal-overlay"><div className="arquivos-modal-box"><div className="modal-header"><div className="header-info"><div className="header-icon">❌</div><div><h3>Erro ao carregar</h3></div></div><button className="btn-fechar" onClick={onClose}>✕</button></div><div style={{ padding: 20, textAlign: 'center' }}><p>{error}</p><button onClick={carregarDados} style={{ marginTop: 10 }}>Tentar novamente</button></div></div></div>,
      document.body
    );
  }

  return ReactDOM.createPortal(
    <div className="arquivos-modal-overlay">
      <div className="arquivos-modal-box">
        <div className="modal-header">
          <div className="header-info">
            <div className="header-icon">📁</div>
            <div><h3>Arquivos de {cliente.nome}</h3><span className="cliente-codigo">Código: {cliente.codigo}</span></div>
          </div>
          <button className="btn-fechar" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="lado-esquerdo">
            <div className="secao-header">
              <div className="titulo-com-contador"><h4>Arquivos Salvos</h4><span className="contador">{arquivosFiltrados.length}</span></div>
              <div className="busca-container"><input className="input-busca" placeholder="Buscar arquivo..." value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
            </div>

            <div className="lista-arquivos">
              {arquivosFiltrados.length === 0 ? (
                <div className="nenhum-resultado"><p>Nenhum arquivo encontrado</p></div>
              ) : arquivosFiltrados.map(a => (
                <div key={a.id} className="card-arquivo">
                  <div className="arquivo-header">
                    <div className="categoria-badge" data-categoria={(a.categoria || '').toLowerCase()}>{a.categoria || 'Geral'}</div>
                    <div className="tipo-arquivo">{a.tipo_arquivo}</div>
                  </div>

                  <h5 className="arquivo-titulo">{a.nome}</h5>

                  <div className="arquivo-info">
                    <div className="info-item"><span>{a.nome_original || '—'}</span></div>
                    <div className="info-item"><span>{formatarTamanho(a.tamanho)}</span></div>
                    <div className={`info-item vencimento ${
                      a.data_vencimento
                        ? (new Date(a.data_vencimento) < new Date() ? 'vencido'
                            : (new Date(a.data_vencimento).getTime() - Date.now()) / 86400000 <= 30 ? 'proximo' : '')
                        : ''}`}>
                      <span>{a.data_vencimento ? new Date(a.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR') : 'Sem vencimento'}</span>
                    </div>
                  </div>

                  <div className="arquivo-acoes">
                    <button className="btn-abrir" onClick={() => abrirArquivo(a)} title="Abrir">🔎</button>
                    <button className="btn-baixar" onClick={() => baixarArquivo(a)} title="Baixar">⬇️</button>
                    <button className="btn-editar-arquivo" onClick={() => editarArquivo(a)} title="Editar">✏️</button>
                    <button className="btn-excluir-arquivo" onClick={() => excluirArquivo(a.id)} title="Excluir">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lado-direito">
            <div className="form-header"><h4>Adicionar Novo Arquivo</h4></div>
            <div className="form-conteudo">
              <div className="campo-grupo">
                <label>Nome do Arquivo</label>
                <input className="input-form" value={novoArquivo.nome} onChange={(e) => setNovoArquivo({ ...novoArquivo, nome: e.target.value })} />
              </div>
              <div className="campo-grupo">
                <label>Selecionar Arquivo</label>
                <div className="arquivo-input-container">
                  <input type="file" id="arquivo-input" onChange={handleFileChange} className="arquivo-input" accept="*/*" />
                  <label htmlFor="arquivo-input" className="arquivo-input-label">{novoArquivo.arquivo ? novoArquivo.arquivo.name : 'Escolher arquivo...'}</label>
                </div>
              </div>
              <div className="campo-grupo">
                <label>Data de Vencimento</label>
                <input type="date" className="input-form" value={novoArquivo.data_vencimento} onChange={(e) => setNovoArquivo({ ...novoArquivo, data_vencimento: e.target.value })} />
              </div>
              <button className="btn-salvar" onClick={salvarNovoArquivo}>Salvar Arquivo</button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ArquivosModal;
