import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Outlet } from 'react-router-dom';
import { NavLink } from 'react-router-dom';
import './Dashboard.css';
import { getUsernameFromToken } from '../utils/getUsername'; // ajuste o caminho se necessário
import ArquivosModal from '../components/ArquivosModal';
import VencimentosModal from '../components/VencimentosModal';

import {
  Users,
  BarChart,
  FileText,
  Folder,
  Archive,
  Search,
  Clock,
  ChevronLeftCircle,
  ChevronRightCircle,
  AlertTriangle,
  CheckCircle,
  Activity,
  TrendingUp,
  Calendar,
  Settings,
  LogOut,
  DollarSign,
  User
} from 'lucide-react';

const Dashboard: React.FC = () => {
  const [menuExpandido, setMenuExpandido] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [totalClientes, setTotalClientes] = useState(0);
  const [docsVencendo, setDocsVencendo] = useState(0);
  const [docsVencidos, setDocsVencidos] = useState(0);
  const [docsVencendo30d, setDocsVencendo30d] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [tipoVencimento, setTipoVencimento] = useState<string>('');
  const [listaVencimentos, setListaVencimentos] = useState<any[]>([]);
  const [arquivosModalAberto, setArquivosModalAberto] = useState<boolean>(false);
  const [vencimentosModalAberto, setVencimentosModalAberto] = useState<boolean>(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<any>(null);
  const [filtroDocumento, setFiltroDocumento] = useState<string>('');
  
  const location = useLocation();
  const navigate = useNavigate();
  const username = getUsernameFromToken();

  // ============= FUNÇÃO HELPER PARA FETCH COM TOKEN =============
  const fetchComToken = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      console.error('Token não encontrado!');
      navigate('/'); // Redireciona para login se não houver token
      return null;
    }
    
    return fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
  };

  // Função para buscar dados do dashboard
  const buscarDadosDashboard = async () => {
    try {
      setLoading(true);
      
      // Buscar total de clientes COM TOKEN
      const responseClientes = await fetchComToken('http://192.168.15.7:8000/api/clientes/');
      if (!responseClientes) return;
      
      const dataClientes = await responseClientes.json();
      setTotalClientes(dataClientes.length || 0);
      
      // Buscar todos os arquivos COM TOKEN
      const responseArquivos = await fetchComToken('http://192.168.15.7:8000/api/arquivos/');
      if (!responseArquivos) return;
      
      const arquivos = await responseArquivos.json();
      
      // Filtrar apenas arquivos com data de vencimento
      const arquivosComVencimento = arquivos.filter((arquivo: any) => arquivo.data_vencimento);
      
      // Calcular contadores por tipo de vencimento
      let contadorVencidos = 0;
      let contadorVencendo15d = 0;
      let contadorVencendo30d = 0;
      
      arquivosComVencimento.forEach((arquivo: any) => {
        const { diasRestantes } = calcularStatus(arquivo.data_vencimento);
        
        if (diasRestantes < 0) {
          contadorVencidos++;
        } else if (diasRestantes >= 0 && diasRestantes <= 15) {
          contadorVencendo15d++;
        } else if (diasRestantes >= 16 && diasRestantes <= 30) {
          contadorVencendo30d++;
        }
      });
      
      setDocsVencidos(contadorVencidos);
      setDocsVencendo(contadorVencendo15d);
      setDocsVencendo30d(contadorVencendo30d);
      
    } catch (error) {
      console.error('Erro ao buscar dados do dashboard:', error);
      setDocsVencidos(0);
      setDocsVencendo(0);
      setDocsVencendo30d(0);
    } finally {
      setLoading(false);
    }
  };

  const contentAreaStyle = {
    width: '100%',
    marginLeft: menuExpandido ? '240px' : '110px',
    transition: 'margin-left 0.3s ease'
  };

  // Verificar se está na rota raiz do dashboard
  const isRootDashboard = location.pathname === '/dashboard';

  // Executar ao carregar o componente
  React.useEffect(() => {
    if (isRootDashboard) {
      buscarDadosDashboard();
    }
  }, [isRootDashboard]);

  // Função para calcular status dos vencimentos
  const calcularStatus = (dataVencimento: string) => {
    const hoje = new Date();
    const vencimento = new Date(dataVencimento);
    const diffTime = vencimento.getTime() - hoje.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { status: 'Vencido', diasRestantes: diffDays };
    } else if (diffDays <= 30) {
      return { status: 'Próximo ao vencimento', diasRestantes: diffDays };
    } else {
      return { status: 'Em dia', diasRestantes: diffDays };
    }
  };

  // Função para abrir modal de vencimentos
  const abrirModal = async (tipo: string) => {
    try {
      setTipoVencimento(tipo);
      setModalAberto(true);
      setLoading(true);
      
      // Buscar todos os arquivos e clientes COM TOKEN
      const responseArquivos = await fetchComToken('http://192.168.15.7:8000/api/arquivos/');
      const responseClientes = await fetchComToken('http://192.168.15.7:8000/api/clientes/');
      
      if (!responseArquivos || !responseClientes) {
        setListaVencimentos([]);
        return;
      }
      
      const arquivos = await responseArquivos.json();
      const clientes = await responseClientes.json();
      
      // Criar mapa de clientes para busca rápida
      const clientesMap = new Map();
      clientes.forEach((cliente: any) => {
        clientesMap.set(cliente.id, cliente);
      });
      
      // Filtrar e formatar vencimentos baseado no tipo
      const vencimentosFiltrados = arquivos
        .filter((arquivo: any) => arquivo.data_vencimento) // Só arquivos com vencimento
        .map((arquivo: any) => {
          const cliente = clientesMap.get(arquivo.cliente);
          const { status, diasRestantes } = calcularStatus(arquivo.data_vencimento);

          return {
            id: arquivo.id,
            cliente_id: arquivo.cliente,
            cliente_codigo: cliente?.codigo || 'N/A',
            cliente_nome: cliente?.razao_social || cliente?.nome || 'Cliente não encontrado',
            documento: arquivo.nome_original || arquivo.nome || 'Documento sem nome',
            dataVencimento: arquivo.data_vencimento,
            categoria: arquivo.categoria || 'Sem categoria',
            status,
            diasRestantes
          };
        })
        .filter((vencimento: any) => {
          // Filtrar baseado no tipo do card clicado
          switch(tipo) {
            case 'vencidos':
              return vencimento.diasRestantes < 0;
            case '15dias':
              return vencimento.diasRestantes >= 0 && vencimento.diasRestantes <= 15;
            case '30dias':
              return vencimento.diasRestantes >= 16 && vencimento.diasRestantes <= 30;
            default:
              return false;
          }
        });

      setListaVencimentos(vencimentosFiltrados);
      
    } catch (error) {
      console.error('Erro ao buscar vencimentos:', error);
      setListaVencimentos([]);
    } finally {
      setLoading(false);
    }
  };

  // Função para abrir modal de arquivos
  const abrirModalArquivos = (vencimento: any) => {
    console.log('📄 Vencimento clicado:', vencimento);

    const clienteParaModal = {
      id: vencimento.cliente_id,
      codigo: vencimento.cliente_codigo,
      nome: vencimento.cliente_nome
    };
    
    setClienteSelecionado(clienteParaModal);
    setFiltroDocumento(vencimento.documento); // ← GUARDAR O DOCUMENTO AQUI
    setArquivosModalAberto(true);
    
    console.log('📤 Filtro documento:', vencimento.documento);
  };

  // Função para abrir modal de vencimentos
  const abrirModalVencimentos = (vencimento: any) => {
    // Preparar dados do cliente no formato esperado pelo modal
    const clienteParaModal = {
      id: vencimento.cliente_id,
      codigo: vencimento.cliente_codigo,
      nome: vencimento.cliente_nome
    };
    
    setClienteSelecionado(clienteParaModal);
    setVencimentosModalAberto(true);
  };

// === LINK PARA O MICROSERVIÇO DE O.S. (porta 8001) ===
const openOS = (e: React.MouseEvent<HTMLAnchorElement>) => {
  e.preventDefault();
  const osURL = `${window.location.protocol}//${window.location.hostname}:8001/`;
  window.open(osURL, '_blank', 'noopener');
};



  // Função para fechar modais
  const fecharModais = () => {
    setArquivosModalAberto(false);
    setVencimentosModalAberto(false);
    setClienteSelecionado(null);
  };

  // Função de logout
  const handleLogout = () => {
    if (window.confirm('Tem certeza que deseja sair do sistema?')) {
      localStorage.removeItem('token');
      sessionStorage.clear();
      navigate('/');
    }
    setDropdownOpen(false);
  };

  // Fechar dropdown ao clicar fora
  const handleClickOutside = (e: React.MouseEvent) => {
    if (dropdownOpen) {
      setDropdownOpen(false);
    }
  };

  // Conteúdo da página inicial do dashboard
  const renderDashboardHome = () => (
    <div className="home-container">
      {/* Header da página inicial */}
      <div className="welcome-section">
        <h2 className="welcome-title">Bem-vindo ao Sistema de Gestão</h2>
        <p className="welcome-subtitle">
          Gerencie seus clientes, arquivos e vencimentos de forma eficiente
        </p>
      </div>

      {/* Cards de estatísticas principais */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Users size={22} color="#3b82f6" />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{loading ? '...' : totalClientes}</h3>
            <p className="stat-label">Total de Clientes</p>
            <span className="stat-change">Dados atualizados</span>
          </div>
        </div>

        <div className="stat-card clickable-card" onClick={() => abrirModal('vencidos')}>
          <div className="stat-icon">
            <AlertTriangle size={22} color="#ef4444" />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{loading ? '...' : docsVencidos}</h3>
            <p className="stat-label">Documentos Vencidos</p>
            <span className="stat-change">Ação necessária</span>
          </div>
        </div>

        <div className="stat-card clickable-card" onClick={() => abrirModal('15dias')}>
          <div className="stat-icon">
            <AlertTriangle size={22} color="#f59e0b" />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{loading ? '...' : docsVencendo}</h3>
            <p className="stat-label">Vencimentos</p>
            <span className="stat-change">Próximos 15 dias</span>
          </div>
        </div>

        <div className="stat-card clickable-card" onClick={() => abrirModal('30dias')}>
          <div className="stat-icon">
            <Clock size={22} color="#8b5cf6" />
          </div>
          <div className="stat-content">
            <h3 className="stat-number">{loading ? '...' : docsVencendo30d}</h3>
            <p className="stat-label">Vencimentos</p>
            <span className="stat-change">Próximos 30 dias</span>
          </div>
        </div>
      </div>

      {/* Seção de ações rápidas */}
      <div className="quick-actions-section">
        <div className="section-header">
          <h3 className="section-title">
            <TrendingUp size={20} style={{ marginRight: '8px' }} />
            Ações Rápidas
          </h3>
        </div>
        
        <div className="quick-actions-grid">
          <Link to="/dashboard/clientes" className="quick-action-card quick-action-link">
            <Users size={24} color="#3b82f6" />
            <h4 className="quick-action-title">Adicionar Cliente</h4>
            <p className="quick-action-desc">Cadastre um novo cliente no sistema</p>
          </Link>

          <Link to="/dashboard/consultar" className="quick-action-card quick-action-link">
            <Search size={24} color="#10b981" />
            <h4 className="quick-action-title">Consultar Clientes</h4>
            <p className="quick-action-desc">Busque e consulte informações dos clientes</p>
          </Link>

          <Link to="/dashboard/relatorios" className="quick-action-card quick-action-link">
            <BarChart size={24} color="#8b5cf6" />
            <h4 className="quick-action-title">Relatórios</h4>
            <p className="quick-action-desc">Gere relatórios e análises do sistema</p>
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dashboard-wrapper" onClick={handleClickOutside}>
      {/* Barra lateral */}
      <div className="sidebar">
        <Link to="/dashboard">
          <Users className="sidebar-icon" />
        </Link>
       <Link to="/dashboard/os" title="Ordens de Serviço">
    <DollarSign className="sidebar-icon" />
  </Link>

        <Link to="/dashboard/nota-fiscal">
          <Folder className="sidebar-icon" />
        </Link>
        <Folder className="sidebar-icon" />
        <Link to="/dashboard/unificar-pdf">
          <Archive className="sidebar-icon" />
        </Link>
        <div style={contentAreaStyle}></div>
      </div>
      
      <div className={`sidebar-texto ${menuExpandido ? 'expanded' : 'collapsed'}`}>
        <div className="toggle-btn" onClick={() => setMenuExpandido(!menuExpandido)}>
          {menuExpandido ? <ChevronLeftCircle size={24} /> : <ChevronRightCircle size={24} />}
        </div>

        <NavLink
          to="/dashboard"
          className={({ isActive }) => {
            const isExactlyDashboard = location.pathname === '/dashboard';
            return `menu-item ${isExactlyDashboard ? 'menu-item-active' : ''}`;
          }}
          end
        >
          <Folder className="icon-texto" />
          {menuExpandido && <span>Inicio</span>}
        </NavLink>

        <NavLink
          to="/dashboard/consultar"
          className={({ isActive }) => `menu-item ${isActive ? 'menu-item-active' : ''}`}
        >
          <Search className="icon-texto" />
          {menuExpandido && <span>Consultar</span>}
        </NavLink>

        <NavLink
          to="/dashboard/clientes"
          className={({ isActive }) => `menu-item ${isActive ? 'menu-item-active' : ''}`}
        >
          <Users className="icon-texto" />
          {menuExpandido && <span>Clientes</span>}
        </NavLink>

        <NavLink
          to="/dashboard/relatorios"
          className={({ isActive }) => `menu-item ${isActive ? 'menu-item-active' : ''}`}
        >
          <BarChart className="icon-texto" />
          {menuExpandido && <span>Relatórios</span>}
        </NavLink>

        <NavLink
          to="/dashboard/processos"
          className={({ isActive }) => `menu-item ${isActive ? 'menu-item-active' : ''}`}
        >
          <Activity className="icon-texto" />
          {menuExpandido && <span>Processos</span>}
        </NavLink>
      </div>

      {/* Conteúdo principal */}
      <div style={contentAreaStyle}>
        <header className="dashboard-header">
          <div className="left-content">
            <span className="welcome-text">
              Olá, <strong>{username?.toUpperCase() || 'USUÁRIO'}</strong>!
            </span>
          </div>
          <div className="right-content">
            {/* Dropdown de configurações */}
            <div className="dropdown-container">
              <div 
                className="icon-placeholder"
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen(!dropdownOpen);
                }}
              >
                <Settings size={20} />
              </div>
              
              {dropdownOpen && (
                <div className="dropdown">
                  <div className="dropdown-item">
                    <User size={16} />
                    <span>Meu Perfil</span>
                  </div>
                  
                  <div className="dropdown-item">
                    <Settings size={16} />
                    <span>Configurações</span>
                  </div>
                  
                  <Link to="/dashboard/usuarios" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                    <Users size={16} />
                    <span>Gerenciar Usuários</span>
                  </Link>
                  
                  <hr className="dropdown-separator" />
                  
                  <div className="dropdown-item dropdown-logout" onClick={handleLogout}>
                    <LogOut size={16} />
                    <span>Sair do Sistema</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="dashboard-main">
          {isRootDashboard ? renderDashboardHome() : <Outlet />}
        </main>
      </div>

      {/* Modal de vencimentos */}
      {modalAberto && (
        <div className="dashboard-modal-overlay" onClick={() => setModalAberto(false)}>
          <div className="dashboard-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="dashboard-modal-header">
              <h3>
                {tipoVencimento === 'vencidos' && 'Documentos Vencidos'}
                {tipoVencimento === '15dias' && 'Vencimentos - Próximos 15 dias'}
                {tipoVencimento === '30dias' && 'Vencimentos - Próximos 30 dias'}
              </h3>
              <button 
                className="dashboard-btn-fechar"
                onClick={() => setModalAberto(false)}
              >
                ×
              </button>
            </div>
            
            <div className="dashboard-modal-body">
              {loading ? (
                <div className="dashboard-modal-loading">Carregando...</div>
              ) : listaVencimentos.length === 0 ? (
                <div className="dashboard-modal-empty">Nenhum vencimento encontrado</div>
              ) : (
                <div className="dashboard-vencimentos-table">
                  <div className="dashboard-table-header">
                    <div>Código</div>
                    <div>Cliente</div>
                    <div>Documento</div>
                    <div>Vencimento</div>
                    <div>Ações</div>
                  </div>
                  
                  {listaVencimentos.map((vencimento: any) => (
                    <div key={vencimento.id} className="dashboard-table-row">
                      <div>{vencimento.cliente_codigo}</div>
                      <div>{vencimento.cliente_nome}</div>
                      <div title={vencimento.documento}>{vencimento.documento}</div>
                      <div>
                        {new Date(vencimento.dataVencimento).toLocaleDateString('pt-BR')}
                        {vencimento.diasRestantes < 0 && (
                          <span className="dashboard-dias-atrasado">
                            ({Math.abs(vencimento.diasRestantes)} dias atrás)
                          </span>
                        )}
                        {vencimento.diasRestantes >= 0 && vencimento.diasRestantes <= 30 && (
                          <span className="dashboard-dias-restantes">
                            ({vencimento.diasRestantes} dias)
                          </span>
                        )}
                      </div>

                      <div className="dashboard-acoes-buttons">
                        <button 
                          className="dashboard-btn-editar-arquivo"
                          onClick={() => abrirModalArquivos(vencimento)}
                        >
                          Editar Arquivo
                        </button>
                        <button 
                          className="dashboard-btn-editar-vencimento"
                          onClick={() => abrirModalVencimentos(vencimento)}
                        >
                          Editar Vencimento
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Arquivos */}
      {arquivosModalAberto && clienteSelecionado && (
        <ArquivosModal
          cliente={clienteSelecionado}
          onClose={fecharModais}
          filtroInicial={filtroDocumento}
        />
      )}

      {/* Modal de Vencimentos */}
      {vencimentosModalAberto && clienteSelecionado && (
        <VencimentosModal
          cliente={clienteSelecionado}
          onClose={fecharModais}
        />
      )}
    </div>
  );
};

export default Dashboard;