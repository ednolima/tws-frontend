import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import './ProcessosModal.css';

// Interfaces
interface Categoria {
  id: number;
  nome: string;
  criado_em: string;
}

interface ProcessoLink {
  id: number;
  label: string;
  url: string;
  tipo: 'interno' | 'externo';
  criado_em: string;
}

interface ProcessoModelo {
  id: number;
  nome: string;
  arquivo: string;
  tamanho: number;
  tipo_arquivo: string;
  criado_em: string;
}

interface Processo {
  id: number;
  nome: string;
  descricao: string;
  categoria: number;
  categoria_nome: string;
  criado_por: number;
  criado_por_nome: string;
  criado_em: string;
  atualizado_em: string;
  links: ProcessoLink[];
  modelos: ProcessoModelo[];
}

interface ProcessosModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ProcessosModal: React.FC<ProcessosModalProps> = ({ isOpen, onClose }) => {
  // Estados
  const [processos, setProcessos] = useState<Processo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedProcessos, setExpandedProcessos] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  
  // Estados do formulário
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    categoria: '',
  });
  const [links, setLinks] = useState<Array<{ label: string; url: string; tipo: 'interno' | 'externo' }>>([]);
  const [modelos, setModelos] = useState<File[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // Estados dos modais
  const [showCategoriaModal, setShowCategoriaModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<() => void>(() => () => {});
  const [confirmMessage, setConfirmMessage] = useState('');
  
  // Estados da categoria
  const [novaCategoria, setNovaCategoria] = useState('');
  const [editingCategoriaId, setEditingCategoriaId] = useState<number | null>(null);

  // API Base URL
  const API_BASE_URL = 'http://192.168.15.7:8000/nprocessos/api';

  // Headers para requisições
  const getHeaders = () => ({
    'Content-Type': 'application/json',
    // 'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`, // Comentado por enquanto
  });

  const getFileHeaders = () => ({
    // 'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`, // Comentado por enquanto
  });

  // Carregar dados iniciais
  useEffect(() => {
    if (isOpen) {
      carregarDados();
    }
  }, [isOpen]);

  const carregarDados = async () => {
    setLoading(true);
    try {
      console.log('🔄 Carregando dados...');
      
      // Carregar categorias
      const categoriasResponse = await fetch(`${API_BASE_URL}/categorias/`, {
        headers: getHeaders(),
      });
      
      console.log('📋 Resposta categorias:', categoriasResponse.status);
      
      if (categoriasResponse.ok) {
        const categoriasData = await categoriasResponse.json();
        console.log('📋 Categorias carregadas:', categoriasData);
        setCategorias(categoriasData);
      } else {
        console.error('❌ Erro ao carregar categorias:', categoriasResponse.status);
      }

      // Carregar processos
      const processosResponse = await fetch(`${API_BASE_URL}/processos/`, {
        headers: getHeaders(),
      });
      
      console.log('📄 Resposta processos:', processosResponse.status);
      
      if (processosResponse.ok) {
        const processosData = await processosResponse.json();
        console.log('📄 Processos carregados:', processosData);
        setProcessos(processosData);
      } else {
        console.error('❌ Erro ao carregar processos:', processosResponse.status);
      }
    } catch (error) {
      console.error('💥 Erro ao carregar dados:', error);
      showToast('Erro ao carregar dados', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    console.log(`${type.toUpperCase()}: ${message}`);
    alert(`${type.toUpperCase()}: ${message}`); // Alert temporário para debug
  };

  // Filtrar processos
  const processosFiltrados = processos.filter(processo =>
    processo.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    processo.categoria_nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    processo.descricao.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Expandir/recolher processo
  const toggleExpanded = (id: number) => {
    const newExpanded = new Set(expandedProcessos);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedProcessos(newExpanded);
  };

  // Salvar processo
  const salvarProcesso = async () => {
    if (!formData.nome.trim() || !formData.categoria) {
      showToast('Nome e categoria são obrigatórios', 'error');
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('nome', formData.nome);
      formDataToSend.append('descricao', formData.descricao);
      formDataToSend.append('categoria', formData.categoria);
      
      if (links.length > 0) {
        formDataToSend.append('links_data', JSON.stringify(links));
      }
      
      modelos.forEach((file) => {
        formDataToSend.append('modelos_files', file);
      });

      const url = editingId 
        ? `${API_BASE_URL}/processos/${editingId}/`
        : `${API_BASE_URL}/processos/`;
      
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: getFileHeaders(),
        body: formDataToSend,
      });

      if (response.ok) {
        showToast(editingId ? 'Processo atualizado com sucesso!' : 'Processo criado com sucesso!');
        limparFormulario();
        carregarDados();
      } else {
        throw new Error('Erro na requisição');
      }
    } catch (error) {
      console.error('Erro ao salvar processo:', error);
      showToast('Erro ao salvar processo', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Editar processo
  const editarProcesso = (processo: Processo) => {
    setFormData({
      nome: processo.nome,
      descricao: processo.descricao,
      categoria: processo.categoria.toString(),
    });
    setLinks(processo.links.map(link => ({
      label: link.label,
      url: link.url,
      tipo: link.tipo
    })));
    setModelos([]);
    setEditingId(processo.id);
  };

  // Excluir processo
  const excluirProcesso = (id: number) => {
    setConfirmMessage('Tem certeza que deseja excluir este processo?');
    setConfirmAction(() => async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/processos/${id}/`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        if (response.ok) {
          showToast('Processo excluído com sucesso!');
          carregarDados();
        }
      } catch (error) {
        showToast('Erro ao excluir processo', 'error');
      }
      setShowConfirmModal(false);
    });
    setShowConfirmModal(true);
  };

  // Limpar formulário
  const limparFormulario = () => {
    setFormData({ nome: '', descricao: '', categoria: '' });
    setLinks([]);
    setModelos([]);
    setEditingId(null);
  };

  // Adicionar link
  const adicionarLink = () => {
    setLinks([...links, { label: '', url: '', tipo: 'externo' }]);
  };

  // Remover link
  const removerLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  // Atualizar link
  const atualizarLink = (index: number, campo: keyof typeof links[0], valor: string) => {
    const novosLinks = [...links];
    novosLinks[index] = { ...novosLinks[index], [campo]: valor };
    setLinks(novosLinks);
  };

  // Adicionar modelo
  const adicionarModelo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setModelos([...modelos, ...files]);
  };

  // Remover modelo
  const removerModelo = (index: number) => {
    setModelos(modelos.filter((_, i) => i !== index));
  };

  // Copiar link
  const copiarLink = (url: string) => {
    navigator.clipboard.writeText(url);
    showToast('Link copiado!');
  };

  // Abrir link
  const abrirLink = (url: string) => {
    if (url.startsWith('http') || url.startsWith('https')) {
      window.open(url, '_blank');
    } else if (url.startsWith('/') || url.startsWith('#')) {
      window.open(url, '_blank');
    } else {
      showToast('URL inválida', 'error');
    }
  };

  // Abrir modelo
  const abrirModelo = (modelo: ProcessoModelo) => {
    window.open(modelo.arquivo, '_blank');
  };

  // Gerenciar categorias - VERSÃO COM DEBUG
  const salvarCategoria = async () => {
    console.log('🔄 Tentando salvar categoria:', novaCategoria);
    
    if (!novaCategoria.trim()) {
      console.log('❌ Nome da categoria está vazio');
      showToast('Nome da categoria é obrigatório', 'error');
      return;
    }

    try {
      const url = editingCategoriaId 
        ? `${API_BASE_URL}/categorias/${editingCategoriaId}/`
        : `${API_BASE_URL}/categorias/`;
      
      const method = editingCategoriaId ? 'PUT' : 'POST';
      
      console.log('📡 Fazendo requisição:', { url, method, nome: novaCategoria });

      const response = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify({ nome: novaCategoria }),
      });

      console.log('📡 Resposta da API:', response.status, response.statusText);

      if (response.ok) {
        const responseData = await response.json();
        console.log('✅ Categoria salva com sucesso:', responseData);
        
        showToast(editingCategoriaId ? 'Categoria atualizada!' : 'Categoria criada!');
        setNovaCategoria('');
        setEditingCategoriaId(null);
        
        // Recarregar dados
        await carregarDados();
      } else {
        const errorData = await response.text();
        console.error('❌ Erro na resposta:', response.status, errorData);
        showToast(`Erro ao salvar categoria: ${response.status}`, 'error');
      }
    } catch (error) {
      console.error('💥 Erro na requisição:', error);
      showToast('Erro ao salvar categoria', 'error');
    }
  };

  const excluirCategoria = (id: number) => {
    setConfirmMessage('Tem certeza que deseja excluir esta categoria?');
    setConfirmAction(() => async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/categorias/${id}/`, {
          method: 'DELETE',
          headers: getHeaders(),
        });
        if (response.ok) {
          showToast('Categoria excluída!');
          carregarDados();
        }
      } catch (error) {
        showToast('Erro ao excluir categoria', 'error');
      }
      setShowConfirmModal(false);
    });
    setShowConfirmModal(true);
  };

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <>
      <div className="processos-modal-backdrop">
        <div className="processos-modal">
          <div className="processos-modal-header">
            <h2>
              <i className="bi bi-diagram-3-fill"></i>
              Processos Gerais
            </h2>
            <button className="processos-modal-close" onClick={onClose}>
              <i className="bi bi-x"></i>
            </button>
          </div>

          <div className="processos-modal-body">
            {/* Lado Esquerdo - Lista de Processos */}
            <div className="processos-modal-left">
              <div className="processos-header">
                <h3>
                  <i className="bi bi-list-ul"></i>
                  Processos Salvos
                  <span className="processos-count">{processosFiltrados.length}</span>
                </h3>
                <div className="processos-search">
                  <input
                    type="text"
                    placeholder="Buscar por nome ou categoria..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="processos-list">
                {loading ? (
                  <div className="processos-loading">Carregando...</div>
                ) : processosFiltrados.length === 0 ? (
                  <div className="processos-empty">
                    <i className="bi bi-inbox"></i>
                    <p>Nenhum processo encontrado</p>
                  </div>
                ) : (
                  processosFiltrados.map((processo) => (
                    <div key={processo.id} className="processo-card">
                      <div className="processo-header" onClick={() => toggleExpanded(processo.id)}>
                        <div className="processo-info">
                          <h4>{processo.nome}</h4>
                          <span className="processo-categoria">{processo.categoria_nome}</span>
                        </div>
                        <div className="processo-actions">
                          <button onClick={(e) => { e.stopPropagation(); editarProcesso(processo); }}>
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); excluirProcesso(processo.id); }}>
                            <i className="bi bi-trash"></i>
                          </button>
                          <i className={`bi bi-chevron-${expandedProcessos.has(processo.id) ? 'up' : 'down'}`}></i>
                        </div>
                      </div>

                      {expandedProcessos.has(processo.id) && (
                        <div className="processo-details">
                          {processo.descricao && (
                            <div className="processo-descricao">
                              <strong>Descrição:</strong>
                              <p>{processo.descricao}</p>
                            </div>
                          )}

                          {processo.links.length > 0 && (
                            <div className="processo-links">
                              <strong>Links:</strong>
                              {processo.links.map((link) => (
                                <div key={link.id} className="link-item">
                                  <span>{link.label}</span>
                                  <div className="link-actions">
                                    <button onClick={() => copiarLink(link.url)} title="Copiar">
                                      <i className="bi bi-clipboard"></i>
                                    </button>
                                    <button onClick={() => abrirLink(link.url)} title="Abrir">
                                      <i className="bi bi-box-arrow-up-right"></i>
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {processo.modelos.length > 0 && (
                            <div className="processo-modelos">
                              <strong>Modelos:</strong>
                              {processo.modelos.map((modelo) => (
                                <div key={modelo.id} className="modelo-item" onClick={() => abrirModelo(modelo)}>
                                  <i className="bi bi-file-earmark"></i>
                                  <span>{modelo.nome}</span>
                                  <small>({modelo.tipo_arquivo}, {(modelo.tamanho / 1024).toFixed(1)}KB)</small>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="processo-meta">
                            <small>Criado em: {new Date(processo.criado_em).toLocaleDateString()}</small>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Lado Direito - Formulário */}
            <div className="processos-modal-right">
              <div className="form-group">
                <label>Categoria *</label>
                <div className="categoria-input-group">
                  <select
                    value={formData.categoria}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                    required
                  >
                    <option value="">Selecione uma categoria</option>
                    {categorias.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.nome}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-add-categoria"
                    onClick={() => setShowCategoriaModal(true)}
                    title="Adicionar categoria"
                  >
                    <i className="bi bi-plus"></i>
                  </button>
                  <button
                    type="button"
                    className="btn-manage-categoria"
                    onClick={() => setShowCategoriaModal(true)}
                    title="Gerenciar categorias"
                  >
                    <i className="bi bi-gear"></i>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Nome do Processo *</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: Processo de Contratação"
                  required
                />
              </div>

              <div className="form-group">
                <label>Descrição</label>
                <textarea
                  value={formData.descricao}
                  onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                  placeholder="Descreva o processo..."
                  rows={8}
                  style={{ minHeight: '200px' }}
                />
              </div>

              {/* Seção de Links */}
              <div className="links-section">
                <div className="section-header">
                  <h4>
                    <i className="bi bi-link-45deg"></i>
                    Links ({links.length})
                  </h4>
                  <button type="button" className="btn-add" onClick={adicionarLink}>
                    <i className="bi bi-plus"></i> Adicionar
                  </button>
                </div>
                {links.map((link, index) => (
                  <div key={index} className="link-form-item">
                    <div className="link-form-row">
                      <input
                        type="text"
                        placeholder="Label do link"
                        value={link.label}
                        onChange={(e) => atualizarLink(index, 'label', e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <select
                        value={link.tipo}
                        onChange={(e) => atualizarLink(index, 'tipo', e.target.value as 'interno' | 'externo')}
                        style={{ width: '120px' }}
                      >
                        <option value="externo">Externo</option>
                        <option value="interno">Interno</option>
                      </select>
                    </div>
                    <div className="link-form-row">
                      <input
                        type="text"
                        placeholder="URL do link"
                        value={link.url}
                        onChange={(e) => atualizarLink(index, 'url', e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <button type="button" className="btn-remove" onClick={() => removerLink(index)}>
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Seção de Modelos */}
              <div className="modelos-section">
                <div className="section-header">
                  <h4>
                    <i className="bi bi-file-earmark"></i>
                    Modelos ({modelos.length})
                  </h4>
                  <label className="btn-add" style={{ cursor: 'pointer' }}>
                    <i className="bi bi-plus"></i> Adicionar
                    <input
                      type="file"
                      multiple
                      onChange={adicionarModelo}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                <div className="modelos-list">
                  {modelos.map((modelo, index) => (
                    <div key={index} className="modelo-form-item">
                      <div className="modelo-info">
                        <i className="bi bi-file-earmark"></i>
                        <span>{modelo.name}</span>
                        <small>({(modelo.size / 1024).toFixed(1)}KB)</small>
                      </div>
                      <button type="button" className="btn-remove" onClick={() => removerModelo(index)}>
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={salvarProcesso}
                  disabled={loading}
                >
                  {loading ? 'Salvando...' : editingId ? 'Atualizar Processo' : 'Salvar Processo'}
                </button>
                {editingId && (
                  <button type="button" className="btn-secondary" onClick={limparFormulario}>
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Categorias - COM DEBUG */}
      {showCategoriaModal && ReactDOM.createPortal(
        <div className="categoria-modal-backdrop">
          <div className="categoria-modal">
            <div className="categoria-modal-header">
              <h3>Gerenciar Categorias</h3>
              <button className="categoria-modal-close" onClick={() => setShowCategoriaModal(false)}>
                <i className="bi bi-x"></i>
              </button>
            </div>
            <div className="categoria-modal-body">
              <div className="categoria-form">
                <input
                  type="text"
                  placeholder="Nome da categoria"
                  value={novaCategoria}
                  onChange={(e) => {
                    console.log('📝 Digitando categoria:', e.target.value);
                    setNovaCategoria(e.target.value);
                  }}
                />
                <button onClick={() => {
                  console.log('🔘 Botão Adicionar clicado');
                  salvarCategoria();
                }}>
                  {editingCategoriaId ? 'Atualizar' : 'Adicionar'}
                </button>
              </div>
              <div className="categorias-list">
                {categorias.map((categoria) => (
                  <div key={categoria.id} className="categoria-item">
                    <span>{categoria.nome}</span>
                    <div>
                      <button onClick={() => {
                        setNovaCategoria(categoria.nome);
                        setEditingCategoriaId(categoria.id);
                      }}>
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button onClick={() => excluirCategoria(categoria.id)}>
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de Confirmação */}
      {showConfirmModal && ReactDOM.createPortal(
        <div className="confirm-modal-backdrop">
          <div className="confirm-modal">
            <div className="confirm-modal-body">
              <p>{confirmMessage}</p>
              <div className="confirm-modal-actions">
                <button onClick={confirmAction}>Sim</button>
                <button onClick={() => setShowConfirmModal(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>,
    document.body
  );
};

export default ProcessosModal;

