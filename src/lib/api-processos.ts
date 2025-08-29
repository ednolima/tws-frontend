// API Client para Processos
const API_BASE_URL = 'http://localhost:8000/nprocessos/api';

// Função para obter token de autenticação (ajuste conforme seu sistema)
const getAuthToken = () => {
  return localStorage.getItem('authToken') || '';
};

// Headers padrão
const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getAuthToken()}`,
});

// Headers para upload de arquivos
const getFileHeaders = () => ({
  'Authorization': `Bearer ${getAuthToken()}`,
});

export interface Categoria {
  id: number;
  nome: string;
  criado_em: string;
}

export interface ProcessoLink {
  id: number;
  label: string;
  url: string;
  tipo: 'interno' | 'externo';
  criado_em: string;
}

export interface ProcessoModelo {
  id: number;
  nome: string;
  arquivo: string;
  tamanho: number;
  tipo_arquivo: string;
  criado_em: string;
}

export interface Processo {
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

export interface ProcessoCreate {
  nome: string;
  descricao: string;
  categoria: number;
  links_data?: Array<{
    label: string;
    url: string;
    tipo: 'interno' | 'externo';
  }>;
  modelos_files?: File[];
}

// API de Categorias
export const categoriasAPI = {
  // Listar todas as categorias
  listar: async (): Promise<Categoria[]> => {
    const response = await fetch(`${API_BASE_URL}/categorias/`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Erro ao buscar categorias');
    return response.json();
  },

  // Criar nova categoria
  criar: async (nome: string): Promise<Categoria> => {
    const response = await fetch(`${API_BASE_URL}/categorias/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error('Erro ao criar categoria');
    return response.json();
  },

  // Atualizar categoria
  atualizar: async (id: number, nome: string): Promise<Categoria> => {
    const response = await fetch(`${API_BASE_URL}/categorias/${id}/`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ nome }),
    });
    if (!response.ok) throw new Error('Erro ao atualizar categoria');
    return response.json();
  },

  // Excluir categoria
  excluir: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/categorias/${id}/`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Erro ao excluir categoria');
  },
};

// API de Processos
export const processosAPI = {
  // Listar todos os processos
  listar: async (): Promise<Processo[]> => {
    const response = await fetch(`${API_BASE_URL}/processos/`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Erro ao buscar processos');
    return response.json();
  },

  // Criar novo processo
  criar: async (dados: ProcessoCreate): Promise<Processo> => {
    const formData = new FormData();
    
    formData.append('nome', dados.nome);
    formData.append('descricao', dados.descricao);
    formData.append('categoria', dados.categoria.toString());
    
    // Adicionar links
    if (dados.links_data) {
      formData.append('links_data', JSON.stringify(dados.links_data));
    }
    
    // Adicionar arquivos
    if (dados.modelos_files) {
      dados.modelos_files.forEach((file, index) => {
        formData.append(`modelos_files`, file);
      });
    }

    const response = await fetch(`${API_BASE_URL}/processos/`, {
      method: 'POST',
      headers: getFileHeaders(),
      body: formData,
    });
    
    if (!response.ok) throw new Error('Erro ao criar processo');
    return response.json();
  },

  // Atualizar processo
  atualizar: async (id: number, dados: ProcessoCreate): Promise<Processo> => {
    const formData = new FormData();
    
    formData.append('nome', dados.nome);
    formData.append('descricao', dados.descricao);
    formData.append('categoria', dados.categoria.toString());
    
    if (dados.links_data) {
      formData.append('links_data', JSON.stringify(dados.links_data));
    }
    
    if (dados.modelos_files) {
      dados.modelos_files.forEach((file) => {
        formData.append(`modelos_files`, file);
      });
    }

    const response = await fetch(`${API_BASE_URL}/processos/${id}/`, {
      method: 'PUT',
      headers: getFileHeaders(),
      body: formData,
    });
    
    if (!response.ok) throw new Error('Erro ao atualizar processo');
    return response.json();
  },

  // Excluir processo
  excluir: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/processos/${id}/`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Erro ao excluir processo');
  },

  // Adicionar link a um processo
  adicionarLink: async (processoId: number, link: { label: string; url: string; tipo: 'interno' | 'externo' }): Promise<ProcessoLink> => {
    const response = await fetch(`${API_BASE_URL}/processos/${processoId}/adicionar_link/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(link),
    });
    if (!response.ok) throw new Error('Erro ao adicionar link');
    return response.json();
  },

  // Adicionar modelo a um processo
  adicionarModelo: async (processoId: number, arquivo: File): Promise<ProcessoModelo> => {
    const formData = new FormData();
    formData.append('arquivo', arquivo);

    const response = await fetch(`${API_BASE_URL}/processos/${processoId}/adicionar_modelo/`, {
      method: 'POST',
      headers: getFileHeaders(),
      body: formData,
    });
    if (!response.ok) throw new Error('Erro ao adicionar modelo');
    return response.json();
  },
};

// API de Links
export const linksAPI = {
  excluir: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/links/${id}/`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Erro ao excluir link');
  },
};

// API de Modelos
export const modelosAPI = {
  excluir: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/modelos/${id}/`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error('Erro ao excluir modelo');
  },
};

