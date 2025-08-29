import React, { useState, useEffect, useMemo } from 'react';
import AcessosModal from '../components/AcessosModal';
import ArquivosModal from '../components/ArquivosModal';
import VencimentosModal from '../components/VencimentosModal';
import DadosCadastraisModal from '../components/DadosCadastraisModal';
import http from '../lib/http';
import HistoricoModal from '../components/Historicomodal';

type ClienteAPI = {
  id: number;
  codigo: string;
  razao_social: string;
  cpf_cnpj: string;
  cliente_ativo: boolean;
};

type ClienteUI = {
  id: number;
  codigo: string;
  nome: string;
  documento: string;
  status: 'ativo' | 'bloqueado' | 'pendente';
};

const shapeToArray = (data: any): any[] => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.value)) return data.value;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
};

const Consultar = (): React.ReactElement => {
  const [clientes, setClientes] = useState<ClienteUI[]>([]);
  const [busca, setBusca] = useState('');
  const [clientesFiltrados, setClientesFiltrados] = useState<ClienteUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [clienteSelecionado, setClienteSelecionado] = useState<ClienteUI | null>(null);
  const [abrirAcessos, setAbrirAcessos] = useState(false);
  const [abrirArquivos, setAbrirArquivos] = useState(false);
  const [abrirVencimentos, setAbrirVencimentos] = useState(false);
  const [abrirDadosCadastrais, setAbrirDadosCadastrais] = useState(false);
  const [abrirHistorico, setAbrirHistorico] = useState(false);

  const [ordenacao, setOrdenacao] = useState<{ campo: '' | 'codigo' | 'nome'; direcao: 'asc' | 'desc' }>({
    campo: '',
    direcao: 'asc',
  });

  const [vencimentos, setVencimentos] = useState({ vencidos: 0, proximos15d: 0, emDia: 0 });

  // ------- Data fetchers
  const buscarClientes = async () => {
    try {
      setLoading(true);
      setErro(null);
      const resp = await http.get('/api/clientes/');
      const arr = shapeToArray(resp.data) as ClienteAPI[];

      const clientesFormatados: ClienteUI[] = arr.map((c) => ({
        id: c.id,
        codigo: c.codigo,
        nome: c.razao_social,
        documento: c.cpf_cnpj,
        status: c.cliente_ativo ? 'ativo' : 'bloqueado',
      }));

      setClientes(clientesFormatados);
      setClientesFiltrados(clientesFormatados);
    } catch (e: any) {
      console.error('Erro ao buscar clientes:', e);
      setErro(e?.response?.status ? `Erro ${e.response.status}` : 'Falha ao carregar clientes');
      setClientes([]);
      setClientesFiltrados([]);
    } finally {
      setLoading(false);
    }
  };

  const calcularVencimentos = async (): Promise<void> => {
    try {
      const resp = await http.get('/api/arquivos/');
      const arquivos: any[] = shapeToArray(resp.data);

      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const em15Dias = new Date(hoje);
      em15Dias.setDate(hoje.getDate() + 15);
      em15Dias.setHours(23, 59, 59, 999);

      let vencidos = 0;
      let proximos15d = 0;
      let emDia = 0;

      arquivos.forEach((arquivo: any) => {
        if (!arquivo?.data_vencimento) return;
        const d = new Date(arquivo.data_vencimento);
        d.setHours(0, 0, 0, 0);
        if (d < hoje) vencidos++;
        else if (d <= em15Dias) proximos15d++;
        else emDia++;
      });

      setVencimentos({ vencidos, proximos15d, emDia });
    } catch (e) {
      console.error('Erro ao calcular vencimentos:', e);
      setVencimentos({ vencidos: 0, proximos15d: 0, emDia: 0 });
    }
  };

  useEffect(() => {
    buscarClientes();
    calcularVencimentos();
  }, []);

  // ------- Filtro
  const normaliza = (s: string) =>
    (s || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const filtrarClientes = (texto: string) => {
    setBusca(texto);
    const qNome = normaliza(texto);
    const qNum = (texto || '').replace(/\D/g, '');

    if (qNome.length === 0 && qNum.length === 0) {
      setClientesFiltrados(clientes);
      return;
    }

    if (/^\d{3}$/.test(qNum)) {
      setClientesFiltrados(clientes.filter((c) => c.codigo === qNum));
      return;
    }

    const resultado = clientes.filter((c) => {
      const nomeNorm = normaliza(c.nome);
      const docNum = (c.documento || '').replace(/\D/g, '');
      const matchNome = qNome.length > 0 && nomeNorm.includes(qNome);
      const matchDoc = qNum.length >= 3 && docNum.includes(qNum);
      return matchNome || matchDoc;
    });

    setClientesFiltrados(resultado);
  };

  // ------- Ações
  const editarCliente = (cliente: ClienteUI) => {
    window.location.href = `/dashboard/clientes?edit=${cliente.id}`;
  };

  const excluirCliente = async (cliente: ClienteUI) => {
    if (!window.confirm(`Tem certeza que deseja excluir o cliente ${cliente.nome}?`)) return;
    try {
      const resp = await http.delete(`/api/clientes/${cliente.id}/`);
      if (resp.status >= 200 && resp.status < 300) {
        const novos = clientes.filter((c) => c.id !== cliente.id);
        const novosF = clientesFiltrados.filter((c) => c.id !== cliente.id);
        setClientes(novos);
        setClientesFiltrados(novosF);
        alert('Cliente excluído com sucesso!');
      } else {
        alert('Erro ao excluir cliente. Tente novamente.');
      }
    } catch (e) {
      console.error('Erro ao excluir cliente:', e);
      alert('Erro de conexão. Tente novamente.');
    }
  };

  const ordenarClientes = (campo: 'codigo' | 'nome') => {
    const direcao = ordenacao.campo === campo && ordenacao.direcao === 'asc' ? 'desc' : 'asc';
    setOrdenacao({ campo, direcao });

    const sorted = [...clientesFiltrados].sort((a, b) => {
      const va = (a as any)[campo] ?? '';
      const vb = (b as any)[campo] ?? '';
      return direcao === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
    setClientesFiltrados(sorted);
  };

  // ------- Memo de totais por performance
  const totalAtivos = useMemo(() => clientes.filter((c) => c.status === 'ativo').length, [clientes]);

  return (
    <div className="container-fluid h-100 d-flex flex-column">
      <div className="text-center">
        <h3 className="fw-bold mb-1">
          <i className="bi bi-search me-2"></i>
          Consulta de Clientes
        </h3>
        <p className="text-muted mb-4">Consulte e gerencie todos os clientes cadastrados</p>
      </div>

      {/* KPIs + Busca */}
      <div className="d-flex flex-column align-items-center gap-3 mb-4">
        <div className="d-flex flex-wrap gap-3 justify-content-center">
          <div className="card shadow-sm border-0 text-center" style={{ width: '110px', height: '100px' }}>
            <div className="card-body p-2">
              <i className="bi bi-people-fill text-warning fs-4 mb-1"></i>
              <h6 className="mb-0">{loading ? '...' : clientes.length}</h6>
              <small className="text-muted">Total</small>
            </div>
          </div>

          <div className="card shadow-sm border-0 text-center" style={{ width: '110px', height: '100px' }}>
            <div className="card-body p-2">
              <i className="bi bi-person-check-fill text-success fs-4 mb-1"></i>
              <h6 className="mb-0">{loading ? '...' : totalAtivos}</h6>
              <small className="text-muted">Ativos</small>
            </div>
          </div>

          <div className="card shadow-sm border-0 text-center" style={{ width: '110px', height: '100px' }}>
            <div className="card-body p-2">
              <i className="bi bi-calendar-x-fill text-danger fs-4 mb-1"></i>
              <h6 className="mb-0">{vencimentos.vencidos}</h6>
              <small className="text-muted">Vencidos</small>
            </div>
          </div>

          <div className="card shadow-sm border-0 text-center" style={{ width: '110px', height: '100px' }}>
            <div className="card-body p-2">
              <i className="bi bi-calendar-event-fill text-warning fs-4 mb-1"></i>
              <h6 className="mb-0">{vencimentos.proximos15d}</h6>
              <small className="text-muted">Próx. 15d</small>
            </div>
          </div>

          <div className="card shadow-sm border-0 text-center" style={{ width: '110px', height: '100px' }}>
            <div className="card-body p-2">
              <i className="bi bi-calendar-check-fill text-success fs-4 mb-1"></i>
              <h6 className="mb-0">{vencimentos.emDia}</h6>
              <small className="text-muted">Em Dia</small>
            </div>
          </div>
        </div>

        <div style={{ minWidth: '250px', maxWidth: '600px', width: '100%' }}>
          <input
            type="text"
            value={busca}
            onChange={(e) => filtrarClientes(e.target.value)}
            className="form-control form-control-lg"
            placeholder="Buscar por código, nome ou CPF/CNPJ..."
          />
        </div>
      </div>

      {/* Tabela */}
      <div className="card shadow-sm mt-2 flex-grow-1 d-flex flex-column">
        <div className="card-body p-0 flex-grow-1 overflow-hidden">
          <table className="table mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: '10%', cursor: 'pointer' }} onClick={() => ordenarClientes('codigo')}>
                  Código {ordenacao.campo === 'codigo' && (ordenacao.direcao === 'asc' ? '↑' : '↓')}
                </th>
                <th style={{ width: '40%', cursor: 'pointer' }} onClick={() => ordenarClientes('nome')}>
                  Nome / Documento {ordenacao.campo === 'nome' && (ordenacao.direcao === 'asc' ? '↑' : '↓')}
                </th>
                <th style={{ width: '20%' }}>Status</th>
                <th style={{ width: '30%' }} className="text-end">Ações</th>
              </tr>
            </thead>
          </table>

          <div
            style={{ height: '700px', overflowY: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            className="tabela-scroll"
          >
            <table className="table table-hover mb-0">
              <tbody>
                {erro ? (
                  <tr><td colSpan={4} className="text-danger text-center py-4">{erro}</td></tr>
                ) : loading ? (
                  <tr><td colSpan={4} className="text-center py-4">Carregando…</td></tr>
                ) : clientesFiltrados.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-4 text-muted">Nenhum cliente encontrado.</td></tr>
                ) : (
                  clientesFiltrados.map((cliente) => (
                    <tr key={cliente.id}>
                      <td style={{ width: '10%' }}>{cliente.codigo}</td>
                      <td style={{ width: '40%' }}>
                        <div>{cliente.nome}</div>
                        <div className="text-muted small">{cliente.documento}</div>
                      </td>
                      <td style={{ width: '20%' }}>
                        <span className={`badge bg-${cliente.status === 'ativo' ? 'success' : cliente.status === 'pendente' ? 'warning' : 'secondary'}`}>
                          {cliente.status.charAt(0).toUpperCase() + cliente.status.slice(1)}
                        </span>
                      </td>
                      <td style={{ width: '30%' }}>
                        <div className="d-flex gap-1 justify-content-end">
                          <button className="btn btn-xs btn-outline-primary" onClick={() => { setClienteSelecionado(cliente); setAbrirAcessos(true); }} title="Acessos">
                            <i className="bi bi-key"></i>
                          </button>
                          <button className="btn btn-xs btn-outline-secondary" onClick={() => { setClienteSelecionado(cliente); setAbrirArquivos(true); }} title="Arquivos">
                            <i className="bi bi-folder"></i>
                          </button>
                          <button className="btn btn-xs btn-outline-success" onClick={() => { setClienteSelecionado(cliente); setAbrirVencimentos(true); }} title="Vencimentos">
                            <i className="bi bi-calendar"></i>
                          </button>
                          <button className="btn btn-xs btn-outline-info" onClick={() => { setClienteSelecionado(cliente); setAbrirDadosCadastrais(true); }} title="Dados cadastrais">
                            <i className="bi bi-person-lines-fill"></i>
                          </button>
<button
  className="btn btn-xs btn-outline-dark"
  onClick={() => { setClienteSelecionado(cliente); setAbrirHistorico(true); }}
  title="Histórico"
>
  <i className="bi bi-clock-history"></i>
</button>


                          <button className="btn btn-xs btn-outline-danger" onClick={() => excluirCliente(cliente)} title="Excluir">
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modais */}
      {abrirAcessos && clienteSelecionado && (
        <AcessosModal cliente={clienteSelecionado} onClose={() => setAbrirAcessos(false)} />
      )}
      {abrirArquivos && clienteSelecionado && (
        <ArquivosModal
          cliente={clienteSelecionado}
          onClose={() => setAbrirArquivos(false)}
          onArquivoAdicionado={calcularVencimentos}
        />
      )}
      {abrirVencimentos && clienteSelecionado && (
        <VencimentosModal cliente={clienteSelecionado} onClose={() => setAbrirVencimentos(false)} />
      )}
      {abrirDadosCadastrais && clienteSelecionado && (
        <DadosCadastraisModal cliente={clienteSelecionado} onClose={() => setAbrirDadosCadastrais(false)} />
      )}
{abrirHistorico && clienteSelecionado && (
  <HistoricoModal
    cliente={clienteSelecionado}
    onClose={() => setAbrirHistorico(false)}
  />
)}

    </div>
  );
};

// Oculta scrollbar no WebKit
const style = document.createElement('style');
style.textContent = `.tabela-scroll::-webkit-scrollbar{display:none}`;
document.head.appendChild(style);

export default Consultar;
