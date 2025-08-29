// src/pages/Clientes.tsx
import React from "react";
import "./Clientes.css";
import http from "../lib/http";

// Tipagens do payload retornado pela API
type Telefone = { numero: string };
type Email    = { endereco: string };

interface ClienteDTO {
  id?: number;
  codigo?: string;
  cpf_cnpj?: string;
  razao_social?: string;
  nome_fantasia?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  cliente_ativo?: boolean;
  observacoes?: string;
  inscricao_estadual?: string;
  ccm?: string;
  nire?: string;
  conselho_classe?: string;
  telefones?: Telefone[];
  emails?: Email[];
}

const Clientes: React.FC = () => {
  // Flags e identificadores
  const [isEditing, setIsEditing] = React.useState(false);
  const [clienteId, setClienteId] = React.useState<number | null>(null);

  // Campos principais
  const [codigo, setCodigo] = React.useState("");
  const [cpfCnpj, setCpfCnpj] = React.useState("");
  const [razaoSocial, setRazaoSocial] = React.useState("");
  const [nomeFantasia, setNomeFantasia] = React.useState("");
  const [cep, setCep] = React.useState("");
  const [logradouro, setLogradouro] = React.useState("");
  const [numero, setNumero] = React.useState("");
  const [complemento, setComplemento] = React.useState("");
  const [bairro, setBairro] = React.useState("");
  const [cidade, setCidade] = React.useState("");
  const [estado, setEstado] = React.useState("");
  const [clienteAtivo, setClienteAtivo] = React.useState(true);
  const [observacoes, setObservacoes] = React.useState("");
  const [inscricaoEstadual, setInscricaoEstadual] = React.useState("");
  const [ccm, setCcm] = React.useState("");
  const [nire, setNire] = React.useState("");
  const [conselhoClasse, setConselhoClasse] = React.useState("");

  // Contatos e extras
  const [telefones, setTelefones] = React.useState<string[]>([]);
  const [emails, setEmails] = React.useState<string[]>([]);
  const [registrosExtras, setRegistrosExtras] = React.useState<{ titulo: string; valor: string }[]>([]);

  // Helpers de máscara/inputs
  const handleCpfCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, "");
    if (value.length <= 11) {
      value = value.replace(/(\d{3})(\d)/, "$1.$2");
      value = value.replace(/(\d{3})(\d)/, "$1.$2");
      value = value.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    } else {
      value = value.replace(/^(\d{2})(\d)/, "$1.$2");
      value = value.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
      value = value.replace(/\.(\d{3})(\d)/, ".$1/$2");
      value = value.replace(/(\d{4})(\d)/, "$1-$2");
    }
    setCpfCnpj(value);
  };

  const handleAddTelefone = () => setTelefones((prev) => [...prev, ""]);
  const handleRemoveTelefone = (i: number) => setTelefones((prev) => prev.filter((_, idx) => idx !== i));

  const handleAddEmail = () => setEmails((prev) => [...prev, ""]);
  const handleRemoveEmail = (i: number) => setEmails((prev) => prev.filter((_, idx) => idx !== i));

  const handleAddRegistro = () => setRegistrosExtras((prev) => [...prev, { titulo: "", valor: "" }]);
  const handleRemoveRegistro = (i: number) =>
    setRegistrosExtras((prev) => prev.filter((_, idx) => idx !== i));

  // CEP
  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, "");
    if (value.length > 5) value = value.replace(/^(\d{5})(\d)/, "$1-$2");
    setCep(value);
  };

  const buscarCep = async () => {
    const cepLimpo = cep.replace(/\D/g, "");
    if (cepLimpo.length === 0) return;
    if (cepLimpo.length !== 8) return alert("CEP deve ter 8 dígitos!");
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await r.json();
      if (!data?.erro) {
        setLogradouro(data.logradouro || "");
        setBairro(data.bairro || "");
        setCidade(data.localidade || "");
        setEstado(data.uf || "");
      } else {
        alert("CEP não encontrado!");
      }
    } catch (e) {
      console.error("Erro ao buscar CEP:", e);
      alert("Erro ao consultar CEP. Tente novamente.");
    }
  };

  // Receita (CNPJ)
  const buscarDadosReceita = async () => {
    const limpo = cpfCnpj.replace(/\D/g, "");
    if (limpo.length !== 14) return; // só quando CNPJ estiver completo
    try {
      const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${limpo}`);
      if (!r.ok) return;
      const data = await r.json();

      const _razao =
        data.legal_name ||
        data.company_name ||
        data.nome ||
        data.razao_social ||
        data.corporate_name ||
        "";
      const _fantasia =
        data.trade_name ||
        data.alias_name ||
        data.fantasia ||
        data.nome_fantasia ||
        data.fantasy_name ||
        "";

      if (_razao) setRazaoSocial(_razao);
      if (_fantasia) setNomeFantasia(_fantasia);

      const addr =
        data.address ||
        data.endereco || {
          zip_code: data.zip_code || data.cep,
          street: data.street || data.logradouro,
          number: data.number || data.numero,
          complement: data.complement || data.complemento,
          district: data.district || data.bairro,
          city: data.city || data.municipio,
          state: data.state || data.uf,
        };

      const zip = addr?.zip_code || addr?.cep;
      if (zip) setCep(String(zip).replace(/(\d{5})(\d{3})/, "$1-$2"));
      if (addr?.street || addr?.logradouro) setLogradouro(addr.street || addr.logradouro || "");
      if (addr?.number || addr?.numero) setNumero(addr.number || addr.numero || "");
      if (addr?.complement || addr?.complemento) setComplemento(addr.complement || addr.complemento || "");
      if (addr?.district || addr?.bairro) setBairro(addr.district || addr.bairro || "");
      if (addr?.city || addr?.municipio) setCidade(addr.city || addr.municipio || "");
      if (addr?.state || addr?.uf) setEstado(addr.state || addr.uf || "");
    } catch (e) {
      console.log("Consulta CNPJ falhou silenciosamente:", e);
    }
  };

  // Carregar cliente para edição
  const carregarClienteParaEdicao = async (id: number) => {
    try {
      const resp = await http.get<ClienteDTO>(`/api/clientes/${id}/`);
      const c = resp.data; // << agora 'c' é ClienteDTO, sem 'unknown'

      setCodigo(c.codigo || "");
      setCpfCnpj(c.cpf_cnpj || "");
      setRazaoSocial(c.razao_social || "");
      setNomeFantasia(c.nome_fantasia || "");
      setCep(c.cep || "");
      setLogradouro(c.logradouro || "");
      setNumero(c.numero || "");
      setComplemento(c.complemento || "");
      setBairro(c.bairro || "");
      setCidade(c.cidade || "");
      setEstado(c.estado || "");
      setClienteAtivo(!!c.cliente_ativo);
      setObservacoes(c.observacoes || "");
      setInscricaoEstadual(c.inscricao_estadual || "");
      setCcm(c.ccm || "");
      setNire(c.nire || "");
      setConselhoClasse(c.conselho_classe || "");
      setTelefones((c.telefones || []).map((t) => t.numero));
      setEmails((c.emails || []).map((e) => e.endereco));
    } catch (e) {
      console.error("Erro ao carregar cliente:", e);
      alert("Erro ao carregar dados do cliente.");
    }
  };

  // Detecta modo edição (?edit=ID)
  React.useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const editId = p.get("edit");
    if (editId) {
      setIsEditing(true);
      const id = Number(editId);
      setClienteId(id);
      carregarClienteParaEdicao(id);
    }
  }, []);

  // Submit (create/update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload: ClienteDTO = {
      codigo,
      cpf_cnpj: cpfCnpj,
      razao_social: razaoSocial,
      nome_fantasia: nomeFantasia,
      cep,
      logradouro,
      numero,
      complemento,
      bairro,
      cidade,
      estado,
      cliente_ativo: clienteAtivo,
      observacoes,
      inscricao_estadual: inscricaoEstadual,
      ccm,
      nire,
      conselho_classe: conselhoClasse,
      telefones: telefones.filter((t) => t.trim() !== "").map((t) => ({ numero: t })),
      emails: emails.filter((x) => x.trim() !== "").map((x) => ({ endereco: x })),
    };

    try {
      if (isEditing) {
        await http.put(`/api/clientes/${clienteId}/`, payload, { headers: { "Content-Type": "application/json" } });
      } else {
        await http.post(`/api/clientes/`, payload, { headers: { "Content-Type": "application/json" } });
      }

      // toast simples
      const msg = isEditing ? "Cliente atualizado com sucesso!" : "Cliente cadastrado com sucesso!";
      const el = document.createElement("div");
      el.innerHTML = `
        <div style="position:fixed;top:20px;right:20px;background:#28a745;color:#fff;padding:15px 20px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,.2);z-index:9999;font-family:Arial, sans-serif;">
          ✅ ${msg}
        </div>`;
      document.body.appendChild(el);
      setTimeout(() => document.body.removeChild(el), 2500);

      if (isEditing) {
        window.location.href = "/dashboard/consultar";
      } else {
        // reset de criação
        setCodigo("");
        setCpfCnpj("");
        setRazaoSocial("");
        setNomeFantasia("");
        setCep("");
        setLogradouro("");
        setNumero("");
        setComplemento("");
        setBairro("");
        setCidade("");
        setEstado("");
        setClienteAtivo(true);
        setObservacoes("");
        setInscricaoEstadual("");
        setCcm("");
        setNire("");
        setConselhoClasse("");
        setTelefones([]);
        setEmails([]);
        setRegistrosExtras([]);
      }
    } catch (err: any) {
      console.error("Erro no cadastro:", err?.response?.data || err);
      alert("Erro ao salvar cliente.");
    }
  };

  const isCpf = cpfCnpj.replace(/\D/g, "").length <= 11;

  return (
    <div className="container-fluid px-3">
      <div className="row">
        <div className="col-12">
          <form onSubmit={handleSubmit}>
            {/* Dados Básicos */}
            <div className="card mb-3">
              <div className="card-header bg-light">
                <h6 className="mb-0 text-primary">
                  <i className="bi bi-person-badge" /> Dados Básicos
                </h6>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-2">
                    <label className="form-label">Cód*</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      maxLength={6}
                      required
                      value={codigo}
                      onChange={(e) => setCodigo(e.target.value)}
                    />
                  </div>

                  <div className="col-4">
                    <label className="form-label">CPF/CNPJ*</label>
                    <input
                      type="text"
                      name="cpf_cnpj"
                      className="form-control form-control-sm"
                      value={cpfCnpj}
                      onChange={handleCpfCnpjChange}
                      onBlur={buscarDadosReceita}
                      maxLength={18}
                      required
                    />
                  </div>

                  <div className="col-6">
                    <label className="form-label">Razão Social*</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      maxLength={200}
                      required
                      value={razaoSocial}
                      onChange={(e) => setRazaoSocial(e.target.value)}
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="col-9">
                    <label className="form-label">Nome Fantasia</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      maxLength={200}
                      value={nomeFantasia}
                      onChange={(e) => setNomeFantasia(e.target.value)}
                    />
                  </div>

                  <div className="col-3">
                    <label className="form-label">CEP</label>
                    <div className="input-group">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="00000-000"
                        value={cep}
                        onChange={handleCepChange}
                        onBlur={buscarCep}
                        maxLength={9}
                      />
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={buscarCep}>
                        <i className="bi bi-search" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="col-7">
                    <label className="form-label">Logradouro</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={logradouro}
                      onChange={(e) => setLogradouro(e.target.value)}
                    />
                  </div>

                  <div className="col-2">
                    <label className="form-label">Número</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                    />
                  </div>

                  <div className="col-3">
                    <label className="form-label">Compl</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                    />
                  </div>
                </div>

                <div className="row">
                  <div className="col-4">
                    <label className="form-label">Bairro</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                    />
                  </div>

                  <div className="col-5">
                    <label className="form-label">Cidade</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                    />
                  </div>

                  <div className="col-3">
                    <label className="form-label">Estado</label>
                    <select
                      className="form-select form-select-sm"
                      value={estado}
                      onChange={(e) => setEstado(e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {[
                        "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
                        "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"
                      ].map((uf) => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Contatos */}
            <div className="card mb-3">
              <div className="card-header bg-light d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center">
                  <i className="bi bi-telephone me-2 text-success" />
                  <h6 className="mb-0 text-success fw-semibold">Contatos</h6>
                </div>
                <div className="position-absolute start-50 translate-middle-x d-flex gap-3">
                  <button type="button" className="btn btn-link btn-sm text-decoration-none" onClick={handleAddTelefone}>
                    <i className="bi bi-plus-circle me-1" /> Telefone
                  </button>
                  <button type="button" className="btn btn-link btn-sm text-decoration-none" onClick={handleAddEmail}>
                    <i className="bi bi-plus-circle me-1" /> E-mail
                  </button>
                </div>
              </div>

              <div className="card-body row">
                <div className="col-6">
                  <label className="form-label">Telefones</label>
                  {telefones.map((tel, i) => (
                    <div className="input-group mb-2" key={i}>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="(00) 99999-9999"
                        value={tel}
                        onChange={(e) => {
                          const novos = [...telefones];
                          novos[i] = e.target.value;
                          setTelefones(novos);
                        }}
                      />
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleRemoveTelefone(i)}>
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="col-6">
                  <label className="form-label">E-mails</label>
                  {emails.map((email, i) => (
                    <div className="input-group mb-2" key={i}>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        value={email}
                        onChange={(e) => {
                          const novos = [...emails];
                          novos[i] = e.target.value;
                          setEmails(novos);
                        }}
                      />
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleRemoveEmail(i)}>
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Registros extras (UI) */}
            <div className="card mb-3 shadow-sm">
              <div className="card-header bg-light d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center">
                  <i className="bi bi-geo-alt me-2 text-warning" />
                  <h6 className="mb-0 text-warning fw-semibold">Registros</h6>
                </div>
                <div className="position-absolute start-50 translate-middle-x">
                  <button type="button" className="btn btn-link btn-sm text-decoration-none" onClick={handleAddRegistro}>
                    <i className="bi bi-plus-circle me-1" /> Adicionar
                  </button>
                </div>
              </div>

              <div className="card-body">
                <div className="row mb-3">
                  <div className="col-md-4">
                    <label className="form-label">Inscrição Estadual</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={inscricaoEstadual}
                      onChange={(e) => setInscricaoEstadual(e.target.value)}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">CCM</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={ccm}
                      onChange={(e) => setCcm(e.target.value)}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">NIRE</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={nire}
                      onChange={(e) => setNire(e.target.value)}
                    />
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-4">
                    <label className="form-label">Conselho de Classe</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ex: CRC, OAB, CRN"
                      value={conselhoClasse}
                      onChange={(e) => setConselhoClasse(e.target.value)}
                    />
                  </div>
                </div>

                {registrosExtras.map((item, index) => (
                  <div className="row mb-2" key={index}>
                    <div className="col-md-5">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Título do Registro"
                        value={item.titulo}
                        onChange={(e) => {
                          const novos = [...registrosExtras];
                          novos[index].titulo = e.target.value;
                          setRegistrosExtras(novos);
                        }}
                      />
                    </div>
                    <div className="col-md-5">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Valor do Registro"
                        value={item.valor}
                        onChange={(e) => {
                          const novos = [...registrosExtras];
                          novos[index].valor = e.target.value;
                          setRegistrosExtras(novos);
                        }}
                      />
                    </div>
                    <div className="col-md-2 d-flex align-items-center">
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleRemoveRegistro(index)}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Observações e Status */}
            <div className="card mb-4">
              <div className="card-header bg-light">
                <h6 className="mb-0 text-info">
                  <i className="bi bi-chat-text" /> Observações e Status
                </h6>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <label className="form-label">Observações</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                  />
                </div>
                <div className="form-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    id="ativo"
                    checked={clienteAtivo}
                    onChange={(e) => setClienteAtivo(e.target.checked)}
                  />
                  <label htmlFor="ativo" className="form-check-label">Cliente Ativo</label>
                </div>
              </div>
            </div>

            {/* Botões */}
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-success">
                <i className="bi bi-check-lg" /> Salvar
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => (window.location.href = "/dashboard/consultar")}
              >
                <i className="bi bi-x-circle" /> Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Clientes;
