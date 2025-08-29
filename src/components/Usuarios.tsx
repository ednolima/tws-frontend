import React, { useState, useEffect } from 'react';
import './Usuarios.css';

interface Usuario {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  nome_completo: string;
  is_active: boolean;
  status: string;
  date_joined: string;
  last_login?: string;
}

interface NovoUsuario {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  password_confirm: string;
}

const Usuarios = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [novoUsuario, setNovoUsuario] = useState<NovoUsuario>({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    password_confirm: ''
  });

  // ✅ FUNÇÃO PARA VERIFICAR AUTENTICAÇÃO
  const verificarAutenticacao = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('❌ Sessão expirada. Faça login novamente.');
      window.location.href = '/';
      return false;
    }
    return token;
  };

  // ✅ FUNÇÃO PARA LIMPAR FORMULÁRIO
  const limparFormulario = () => {
    setNovoUsuario({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      password: '',
      password_confirm: ''
    });
  };

  // ✅ FUNÇÃO PARA ABRIR FORMULÁRIO LIMPO
  const abrirFormulario = () => {
    limparFormulario(); // Limpa primeiro
    setMostrarForm(true);
  };

  // ✅ FUNÇÃO PARA CANCELAR E LIMPAR
  const cancelarFormulario = () => {
    limparFormulario(); // Limpa os dados
    setMostrarForm(false);
  };

  // ✅ CARREGAR USUÁRIOS COM TRATAMENTO DE ERRO
  const carregarUsuarios = async () => {
    try {
      const token = verificarAutenticacao();
      if (!token) return;

      console.log('🔑 Carregando usuários com token:', token.substring(0, 20) + '...');

      const response = await fetch('http://192.168.15.7:8000/api/usuarios/', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      console.log('📡 Status da resposta:', response.status);

      if (response.status === 401) {
        alert('❌ Sessão expirada. Faça login novamente.');
        localStorage.removeItem('token');
        window.location.href = '/';
        return;
      }

      if (response.ok) {
        const data = await response.json();
        console.log('👥 Usuários carregados:', data);
        setUsuarios(data.results || data);
      } else {
        const errorData = await response.json();
        console.error('❌ Erro ao carregar usuários:', errorData);
        alert(`❌ Erro ao carregar usuários: ${errorData.detail || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('❌ Erro de rede:', error);
      alert('❌ Erro de conexão. Verifique sua internet.');
    }
  };

  // ✅ CRIAR USUÁRIO COM TRATAMENTO COMPLETO
  const criarUsuario = async () => {
    if (!novoUsuario.username || !novoUsuario.email || !novoUsuario.first_name || !novoUsuario.password) {
      alert('⚠️ Preencha todos os campos obrigatórios!');
      return;
    }

    if (novoUsuario.password !== novoUsuario.password_confirm) {
      alert('❌ As senhas não coincidem!');
      return;
    }

    if (novoUsuario.password.length < 6) {
      alert('❌ A senha deve ter pelo menos 6 caracteres!');
      return;
    }

    try {
      setLoading(true);
      const token = verificarAutenticacao();
      if (!token) return;

      console.log('👤 Criando usuário:', { ...novoUsuario, password: '***', password_confirm: '***' });
      
      const response = await fetch('http://192.168.15.7:8000/api/usuarios/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(novoUsuario)
      });

      console.log('📡 Status da criação:', response.status);

      if (response.status === 401) {
        alert('❌ Sessão expirada. Faça login novamente.');
        localStorage.removeItem('token');
        window.location.href = '/';
        return;
      }

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Usuário criado:', result);
        alert('✅ Usuário criado com sucesso!');
        cancelarFormulario();
        carregarUsuarios();
      } else {
        const error = await response.json();
        console.error('❌ Erro detalhado:', error);
        
        // ✅ TRATAMENTO ESPECÍFICO DE ERROS
        if (error.username) {
          alert(`❌ Nome de usuário: ${Array.isArray(error.username) ? error.username.join(', ') : error.username}`);
        } else if (error.email) {
          alert(`❌ Email: ${Array.isArray(error.email) ? error.email.join(', ') : error.email}`);
        } else if (error.password) {
          alert(`❌ Senha: ${Array.isArray(error.password) ? error.password.join(', ') : error.password}`);
        } else if (error.detail) {
          alert(`❌ Erro: ${error.detail}`);
        } else if (error.non_field_errors) {
          alert(`❌ Erro: ${Array.isArray(error.non_field_errors) ? error.non_field_errors.join(', ') : error.non_field_errors}`);
        } else {
          alert(`❌ Erro desconhecido. Verifique o console para detalhes.`);
        }
      }
    } catch (error) {
      console.error('❌ Erro de rede:', error);
      alert('❌ Erro de conexão ao criar usuário');
    } finally {
      setLoading(false);
    }
  };

  // ✅ TOGGLE ATIVO COM TRATAMENTO DE ERRO
  const toggleAtivo = async (usuarioId: number) => {
    try {
      const token = verificarAutenticacao();
      if (!token) return;

      const response = await fetch(`http://192.168.15.7:8000/api/usuarios/${usuarioId}/toggle_ativo/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      if (response.status === 401) {
        alert('❌ Sessão expirada. Faça login novamente.');
        localStorage.removeItem('token');
        window.location.href = '/';
        return;
      }

      if (response.ok) {
        carregarUsuarios();
        alert('✅ Status do usuário alterado!');
      } else {
        const error = await response.json();
        alert(`❌ Erro: ${error.detail || error.message || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('❌ Erro:', error);
      alert('❌ Erro de conexão');
    }
  };

  // ✅ FUNÇÃO DE DEBUG PARA TESTAR TOKEN
  const testarToken = async () => {
    const token = localStorage.getItem('token');
    console.log('🔍 Testando token...');
    console.log('Token:', token ? token.substring(0, 50) + '...' : 'null');
    
    if (!token) {
      alert('❌ Nenhum token encontrado!');
      return;
    }

    try {
      const response = await fetch('http://192.168.15.7:8000/api/usuarios/me/', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log('Status do teste:', response.status);
      const data = await response.json();
      console.log('Dados do usuário:', data);
      
      if (response.ok) {
        alert(`✅ Token válido! Usuário: ${data.username}`);
      } else {
        alert(`❌ Token inválido: ${data.detail}`);
      }
    } catch (error) {
      console.error('Erro no teste:', error);
      alert('❌ Erro ao testar token');
    }
  };

  // ✅ CARREGAR USUÁRIOS AO INICIAR
  useEffect(() => {
    carregarUsuarios();
  }, []);

  return (
    <div className="usuarios-container">
      <div className="header-usuarios">
  <h1>👥 Gestão de Usuários</h1>
  <button 
    className="btn-novo-usuario"
    onClick={() => {
      if (mostrarForm) {
        cancelarFormulario();
      } else {
        abrirFormulario();
      }
    }}
  >
    {mostrarForm ? '❌ Cancelar' : '➕ Novo Usuário'}
  </button>
</div>


      {/* Formulário de Novo Usuário */}
      {mostrarForm && (
        <div className="form-usuario">
          <h3>✨ Criar Novo Usuário</h3>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Nome de usuário *"
              value={novoUsuario.username}
              onChange={(e) => setNovoUsuario({...novoUsuario, username: e.target.value})}
              autoComplete="off"
            />
            <input
              type="email"
              placeholder="Email *"
              value={novoUsuario.email}
              onChange={(e) => setNovoUsuario({...novoUsuario, email: e.target.value})}
              autoComplete="off"
            />
            <input
              type="text"
              placeholder="Primeiro nome *"
              value={novoUsuario.first_name}
              onChange={(e) => setNovoUsuario({...novoUsuario, first_name: e.target.value})}
              autoComplete="off"
            />
            <input
              type="text"
              placeholder="Sobrenome"
              value={novoUsuario.last_name}
              onChange={(e) => setNovoUsuario({...novoUsuario, last_name: e.target.value})}
              autoComplete="off"
            />
            <input
              type="password"
              placeholder="Senha * (mín. 6 caracteres)"
              value={novoUsuario.password}
              onChange={(e) => setNovoUsuario({...novoUsuario, password: e.target.value})}
              autoComplete="new-password"
            />
            <input
              type="password"
              placeholder="Confirmar senha *"
              value={novoUsuario.password_confirm}
              onChange={(e) => setNovoUsuario({...novoUsuario, password_confirm: e.target.value})}
              autoComplete="new-password"
            />
          </div>
          
          <div className="form-buttons">
            <button 
              className="btn-criar-usuario"
              onClick={criarUsuario}
              disabled={loading}
            >
              {loading ? '⏳ Criando...' : '✅ Criar Usuário'}
            </button>
            
            <button 
              className="btn-limpar"
              onClick={limparFormulario}
              type="button"
            >
              🧹 Limpar Campos
            </button>
          </div>
        </div>
      )}

      {/* Lista de Usuários */}
      <div className="lista-usuarios">
        <h3>📋 Usuários Cadastrados ({usuarios.length})</h3>
        {usuarios.length === 0 ? (
          <p>Nenhum usuário encontrado. <button onClick={carregarUsuarios}>🔄 Recarregar</button></p>
        ) : (
          <div className="tabela-usuarios">
            {usuarios.map((usuario) => (
              <div key={usuario.id} className="card-usuario">
                <div className="usuario-info">
                  <h4>{usuario.nome_completo}</h4>
                  <p>👤 {usuario.username}</p>
                  <p>📧 {usuario.email}</p>
                  <p>📅 Criado em: {new Date(usuario.date_joined).toLocaleDateString('pt-BR')}</p>
                  {usuario.last_login && (
                    <p>🕐 Último acesso: {new Date(usuario.last_login).toLocaleString('pt-BR')}</p>
                  )}
                </div>
                <div className="usuario-acoes">
                  <span className={`status ${usuario.is_active ? 'ativo' : 'inativo'}`}>
                    {usuario.status}
                  </span>
                  <button 
                    className={`btn-toggle ${usuario.is_active ? 'desativar' : 'ativar'}`}
                    onClick={() => toggleAtivo(usuario.id)}
                  >
                    {usuario.is_active ? '🚫 Desativar' : '✅ Ativar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Usuarios;
