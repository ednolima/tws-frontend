import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import './VencimentosModal.css';

interface Cliente {
  id: number | string;
  codigo: string;
  nome: string;
  documento: string;
}

type RawCliente = number | string | { id?: number | string };

interface RawArquivo {
  id: number;
  cliente: RawCliente;
  nome: string;
  nome_original: string;
  categoria: string;
  data_vencimento: string; // ISO yyyy-mm-dd
}

type StatusTxt = 'Em dia' | 'Vencido' | 'Próximo ao vencimento';

interface Vencimento {
  id: number;
  cliente: string;
  documento: string;
  tipo: string;
  dataVencimento: string;
  status: StatusTxt;
  diasRestantes: number;
  categoria: string;
}

interface Props {
  cliente: Cliente;
  onClose: () => void;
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

const VencimentosModal = ({ cliente, onClose }: Props) => {
  const [vencimentos, setVencimentos] = useState<Vencimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<string>('Todos os status');
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [novaData, setNovaData] = useState('');

  const calcularStatus = (data: string): { status: StatusTxt; diasRestantes: number } => {
    const hoje = new Date(); hoje.setHours(0,0,0,0);
    const [Y,M,D] = data.split('-').map(n => parseInt(n, 10));
    const venc = new Date(Y, M-1, D); venc.setHours(0,0,0,0);
    const diffDays = Math.ceil((venc.getTime() - hoje.getTime()) / 86400000);
    if (diffDays < 0) return { status: 'Vencido', diasRestantes: diffDays };
    if (diffDays <= 30) return { status: 'Próximo ao vencimento', diasRestantes: diffDays };
    return { status: 'Em dia', diasRestantes: diffDays };
  };

  const buscarVencimentos = async () => {
    try {
      setLoading(true);
      setError(null);

      // preferir endpoint por cliente
      let r = await fetch(`${API_BASE}/api/arquivos/cliente/${cliente.id}/`, { headers: buildHeaders() });
      let data: any = r.ok ? await r.json() : [];

      // fallback: geral + filtro por cliente
      if (!r.ok || !Array.isArray(data)) {
        r = await fetch(`${API_BASE}/api/arquivos/`, { headers: buildHeaders() });
        data = await r.json();
      }

      const meus: RawArquivo[] = (Array.isArray(data) ? data : [])
        .filter((a: any) => a?.data_vencimento)
        .filter((a: any) => sameId(a.cliente, cliente.id));

      const formatados: Vencimento[] = meus.map(a => {
        const { status, diasRestantes } = calcularStatus(a.data_vencimento);
        return {
          id: a.id,
          cliente: cliente.nome,
          documento: a.nome_original || a.nome,
          tipo: a.categoria,
          dataVencimento: a.data_vencimento,
          status,
          diasRestantes,
          categoria: a.categoria
        };
      });

      setVencimentos(formatados);
    } catch (e: any) {
      console.error(e);
      setError(`Erro ao carregar vencimentos: ${e.message || e}`);
      setVencimentos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { buscarVencimentos(); }, [cliente.id]);

  const vencimentosFiltrados = useMemo(() => {
    switch (filtroStatus) {
      case 'Vencidos': return vencimentos.filter(v => v.status === 'Vencido');
      case 'Próximos 15 dias': return vencimentos.filter(v => v.diasRestantes >= 0 && v.diasRestantes <= 15);
      case 'Próximos 30 dias': return vencimentos.filter(v => v.diasRestantes >= 16 && v.diasRestantes <= 30);
      case 'Em dia': return vencimentos.filter(v => v.diasRestantes > 30);
      default: return vencimentos;
    }
  }, [filtroStatus, vencimentos]);

  const mostrarToast = (msg: string) => {
    const t = document.createElement('div'); t.className = 'toast-sucesso'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => document.body.contains(t) && document.body.removeChild(t), 2500);
  };

  const iniciarEdicao = (v: Vencimento) => { setEditandoId(v.id); setNovaData(v.dataVencimento); };
  const cancelarEdicao = () => { setEditandoId(null); setNovaData(''); };

  const salvarEdicao = async (id: number) => {
    if (!novaData) return;
    try {
      const [Y,M,D] = novaData.split('-').map(n => parseInt(n,10));
      const dt = new Date(Y, M-1, D);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;

      const r = await fetch(`${API_BASE}/api/arquivos/${id}/`, {
        method: 'PATCH',
        headers: { ...buildHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ data_vencimento: iso })
      });
      if (!r.ok) throw new Error(String(r.status));

      const { status, diasRestantes } = calcularStatus(iso);
      setVencimentos(prev => prev.map(v => v.id === id ? { ...v, dataVencimento: iso, status, diasRestantes } : v));
      cancelarEdicao();
      mostrarToast('✅ Vencimento atualizado!');
    } catch (e) {
      console.error(e);
      mostrarToast('❌ Erro ao salvar data');
    }
  };

  const getStatusClass = (s: StatusTxt) => s === 'Em dia' ? 'status-em-dia' : s === 'Vencido' ? 'status-vencido' : 'status-proximo';

  if (loading) {
    return ReactDOM.createPortal(
      <div className="vencimentos-modal-overlay"><div className="vencimentos-modal-box"><div className="modal-header"><div className="header-info"><div className="header-icon">📅</div><div><h3>Carregando...</h3></div></div><button className="btn-fechar" onClick={onClose}>✕</button></div></div></div>,
      document.body
    );
  }
  if (error) {
    return ReactDOM.createPortal(
      <div className="vencimentos-modal-overlay"><div className="vencimentos-modal-box"><div className="modal-header"><div className="header-info"><div className="header-icon">❌</div><div><h3>Erro ao carregar</h3></div></div><button className="btn-fechar" onClick={onClose}>✕</button></div><div style={{ padding:20, textAlign:'center' }}><p>{error}</p><button onClick={buscarVencimentos}>Tentar novamente</button></div></div></div>,
      document.body
    );
  }

  return ReactDOM.createPortal(
    <div className="vencimentos-modal-overlay">
      <div className="vencimentos-modal-box">
        <div className="modal-header">
          <div className="header-info">
            <div className="header-icon">📅</div>
            <div><h3>Vencimentos de {cliente.nome}</h3><span className="cliente-codigo">Código: {cliente.codigo}</span></div>
          </div>
          <button className="btn-fechar" onClick={onClose}>✕</button>
        </div>

        <div className="modal-content">
          <div className="cards-filtro-container">
            {['Todos os status','Vencidos','Próximos 15 dias','Próximos 30 dias','Em dia'].map(lbl => (
              <div key={lbl} className={`card-filtro ${lbl === 'Vencidos' ? 'vencidos' : lbl.includes('15') ? 'proximos-15' : lbl.includes('30') ? 'proximos-30' : lbl === 'Em dia' ? 'em-dia' : ''} ${filtroStatus === lbl ? 'ativo' : ''}`} onClick={() => setFiltroStatus(lbl as any)}>
                <div className="card-icon">📁</div>
                <div className="card-info">
                  <span className="card-numero">
                    {lbl === 'Todos os status' ? vencimentos.length :
                     lbl === 'Vencidos' ? vencimentos.filter(v => v.status === 'Vencido').length :
                     lbl === 'Próximos 15 dias' ? vencimentos.filter(v => v.diasRestantes >= 0 && v.diasRestantes <= 15).length :
                     lbl === 'Próximos 30 dias' ? vencimentos.filter(v => v.diasRestantes >= 16 && v.diasRestantes <= 30).length :
                     vencimentos.filter(v => v.diasRestantes > 30).length}
                  </span>
                  <span className="card-label">{lbl === 'Todos os status' ? 'Total' : lbl}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="lista-vencimentos">
            {vencimentosFiltrados.length === 0 ? (
              <div className="nenhum-resultado"><p>Nenhum vencimento encontrado</p></div>
            ) : (
              <div className="tabela-vencimentos">
                <div className="tabela-header">
                  <div className="coluna-cliente">Cliente</div>
                  <div className="coluna-documento">Documento</div>
                  <div className="coluna-tipo">Tipo</div>
                  <div className="coluna-vencimento">Data Vencimento</div>
                  <div className="coluna-status">Status</div>
                  <div className="coluna-dias">Dias Restantes</div>
                  <div className="coluna-acoes">Ações</div>
                </div>

                {vencimentosFiltrados.map(v => (
                  <div key={v.id} className={`tabela-linha ${getStatusClass(v.status)}`}>
                    <div className="coluna-cliente"><div className="cliente-info"><strong>{v.cliente}</strong><div className="cliente-codigo-pequeno">{cliente.codigo}</div></div></div>
                    <div className="coluna-documento"><div className="documento-info"><span className="quebra-documento">{v.documento}</span></div></div>
                    <div className="coluna-tipo"><span className="tipo-badge" data-categoria={v.categoria?.toLowerCase()}>{v.tipo}</span></div>
                    <div className="coluna-vencimento">
                      {editandoId === v.id ? (
                        <input type="date" value={novaData} onChange={(e) => setNovaData(e.target.value)} className="input-data-edicao" />
                      ) : (
                        <span>{new Date(v.dataVencimento + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                      )}
                    </div>
                    <div className="coluna-status"><div className={`status-badge ${getStatusClass(v.status)}`}><span>{v.status}</span></div></div>
                    <div className="coluna-dias"><span className={`dias-restantes ${v.diasRestantes < 0 ? 'negativo' : v.diasRestantes <= 30 ? 'atencao' : ''}`}>{v.diasRestantes < 0 ? `${Math.abs(v.diasRestantes)} dias atrás` : `${v.diasRestantes} dias`}</span></div>
                    <div className="coluna-acoes">
                      {editandoId === v.id ? (
                        <div className="acoes-edicao">
                          <button className="btn-salvar-edicao" onClick={() => salvarEdicao(v.id)} title="Salvar">✔️</button>
                          <button className="btn-cancelar-edicao" onClick={cancelarEdicao} title="Cancelar">✖️</button>
                        </div>
                      ) : (
                        <button className="btn-editar-vencimento" onClick={() => iniciarEdicao(v)} title="Editar">✏️</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default VencimentosModal;
