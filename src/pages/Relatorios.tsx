import React, { useState } from 'react';
import './Relatorios.css';

// Interface para Cliente
interface Cliente {
  id: number;
  codigo: string;
  razao_social: string;
  cpf_cnpj: string;
}

const Relatorios = () => {
  const [loading, setLoading] = useState(false);
  const [buscaCliente, setBuscaCliente] = useState('');
  const [clientesEncontrados, setClientesEncontrados] = useState<Cliente[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [mostrarDropdown, setMostrarDropdown] = useState(false);

  // ✅ FUNÇÃO CORRIGIDA PARA BUSCAR CLIENTES COM FILTRO
  const buscarClientes = async (termo: string) => {
    if (termo.length < 2) {
      setClientesEncontrados([]);
      setMostrarDropdown(false);
      return;
    }

    try {
      console.log('🔍 Buscando:', termo);
      
      // ✅ URL CORRIGIDA COM PARÂMETRO DE BUSCA
      const response = await fetch(`http://192.168.15.7:8000/api/clientes/?search=${termo}`);
      console.log('📡 Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      console.log('👥 Dados recebidos:', data);
      
      // ✅ TRATAR RESPONSE DO DRF
      const clientes = data.results || data;
      
      // ✅ FILTRO ADICIONAL NO FRONTEND
const clientesFiltrados = clientes.filter((cliente: Cliente) => {
  const termoLower = termo.toLowerCase();
  
  // Buscar no CÓDIGO ou NOME (sem CNPJ)
  return cliente.codigo.toLowerCase().includes(termoLower) ||
         cliente.razao_social.toLowerCase().includes(termoLower);
});
      
      setClientesEncontrados(clientesFiltrados.slice(0, 5));
      setMostrarDropdown(true);
      
    } catch (error) {
      console.error('❌ Erro ao buscar clientes:', error);
      setClientesEncontrados([]);
    }
  };

  // Função para lidar com mudança no input
  const handleBuscaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valor = e.target.value;
    setBuscaCliente(valor);
    buscarClientes(valor);
  };

  // Função para selecionar cliente
  const selecionarCliente = (cliente: Cliente) => {
    setClienteSelecionado(cliente);
    setBuscaCliente(`${cliente.codigo} - ${cliente.razao_social}`);
    setMostrarDropdown(false);
    setClientesEncontrados([]);
  };

  // ✅ FUNÇÃO CORRIGIDA PARA GERAR RELATÓRIO POR CLIENTE
  const gerarRelatorioCliente = async () => {
    if (!clienteSelecionado) {
      alert('⚠️ Selecione um cliente primeiro!');
      return;
    }

    try {
      setLoading(true);
      
      // ✅ URL CORRIGIDA (removido 's' de relatorios)
      const response = await fetch(`http://192.168.15.7:8000/api/relatorio/${clienteSelecionado.id}/pdf/`);
      
      if (!response.ok) {
        throw new Error('Erro ao gerar relatório');
      }
      
      // Criar blob e fazer download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `relatorio_${clienteSelecionado.codigo}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('✅ Relatório gerado com sucesso!');
      
    } catch (error) {
      console.error('Erro:', error);
      alert('❌ Erro ao gerar relatório. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // ✅ FUNÇÃO CORRIGIDA PARA GERAR RELATÓRIO DE TODOS
  const gerarRelatorioTodos = async () => {
    try {
      setLoading(true);
      
      // ✅ URL CORRIGIDA
      const response = await fetch('http://192.168.15.7:8000/api/relatorio/todos/pdf/');
      
      if (!response.ok) {
        throw new Error('Erro ao gerar relatório');
      }
      
      // Criar blob e fazer download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `relatorio_todos_clientes_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      alert('✅ Relatório geral gerado com sucesso!');
      
    } catch (error) {
      console.error('Erro:', error);
      alert('❌ Erro ao gerar relatório. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relatorios-container">
      <h1 className="titulo-principal">
        📄 Relatórios
        <span className="descricao-principal">Gere relatórios do sistema de forma simples e rápida</span>
      </h1>

      <div className="bloco-relatorio">
        <h2 className="titulo-bloco laranja">🧑‍💼 Relatório por Cliente</h2>
        <p>Busque um cliente específico e gere seu relatório personalizado completo.</p>

        <label className="label-busca">🔍 Buscar Cliente</label>
        <div className="busca-container">
          <input 
            type="text" 
            placeholder="Digite código, nome ou CPF/CNPJ do cliente..."
            value={buscaCliente}
            onChange={handleBuscaChange}
            className="input-busca-cliente"
          />
          
          {/* Dropdown de resultados */}
          {mostrarDropdown && clientesEncontrados.length > 0 && (
            <div className="dropdown-clientes">
              {clientesEncontrados.map((cliente) => (
                <div 
                  key={cliente.id}
                  className="item-cliente"
                  onClick={() => selecionarCliente(cliente)}
                >
                  <strong>{cliente.codigo}</strong> - {cliente.razao_social}
                  <small>{cliente.cpf_cnpj}</small>
                </div>
              ))}
            </div>
          )}
        </div>

        {clienteSelecionado && (
          <button 
            className="btn-laranja"
            onClick={gerarRelatorioCliente}
            disabled={loading}
            style={{ marginTop: '15px' }}
          >
            {loading ? '📄 Gerando...' : '📄 Gerar PDF do Cliente'}
          </button>
        )}
      </div>

      <div className="bloco-relatorio">
        <h2 className="titulo-bloco laranja">👥 Relatório de Todos os Clientes</h2>
        <p>Gere um relatório completo com todos os clientes cadastrados no sistema.</p>

        <button 
          className="btn-laranja"
          onClick={gerarRelatorioTodos}
          disabled={loading}
        >
          {loading ? '📄 Gerando...' : '⬇️ Gerar PDF de Todos os Clientes'}
        </button>
      </div>
    </div>
  );
};

export default Relatorios;
