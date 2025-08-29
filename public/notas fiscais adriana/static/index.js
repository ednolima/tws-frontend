document.addEventListener("DOMContentLoaded", () => {
  const meses = [
    "janeiro","fevereiro","marco","abril","maio","junho",
    "julho","agosto","setembro","outubro","novembro","dezembro"
  ];

  // Mapeamento dos campos de ano
  const mapeamentoAnos = {
    'ano_jan': 'ano_jan',
    'ano_fev': 'ano_fev',
    'ano_mar': 'ano_mar',
    'ano_abr': 'ano_abr',
    'ano_mai': 'ano_mai',
    'ano_jun': 'ano_jun',
    'ano_jul': 'ano_jul',
    'ano_ago': 'ano_ago',
    'ano_set': 'ano_set',
    'ano_out': 'ano_out',
    'ano_nov': 'ano_nov',
    'ano_dez': 'ano_dez'
  };

  // -------- CORREÇÃO DO TOTAL RBT12 --------
  function calcularTotal() {
    let total = 0;

    // usa o "meses" já declarado fora (não redeclarar aqui)
    meses.forEach(mes => {
      const campo = document.getElementById(mes);
      if (campo && campo.value.trim() !== "") {
        const valor = parseFloat(
          campo.value.replace(/\./g, "").replace(",", ".")
        ) || 0;
        total += valor;
      }
    });

    // Atualiza no campo total
    document.getElementById("total_rbt12").value = total.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Escuta alterações nos campos dos meses
  meses.forEach(mes => {
    const el = document.getElementById(mes);
    if (el) el.addEventListener("input", calcularTotal);
  });

  // -------- CARREGAR RBT12 --------
  document.getElementById("abrirRbt12").addEventListener("click", async () => {
    try {
      const resp = await fetch("/rbt12");
      const dados = await resp.json();

      // Limpar campos
      meses.forEach(m => document.getElementById(m).value = "");
      document.getElementById("total_rbt12").value = "";
      document.getElementById("aliquota_efetiva_view").value = "";
      document.getElementById("aliquota_iss").value = "";
      document.getElementById("aliquota_das_sem_iss").value = "";
      document.getElementById("mes_calculo").value = "";
      document.getElementById("ano_calculo").value = "";

      // Limpa os anos
      Object.keys(mapeamentoAnos).forEach(campo => {
        const elemento = document.getElementById(campo);
        if (elemento) elemento.value = "";
      });

      // Preenche dados se existirem
      if (dados && dados.mes_calculo) {
        // Meses
        meses.forEach(m => {
          if (dados[m] !== undefined) {
            const valor = parseFloat(dados[m] || 0);
            document.getElementById(m).value = valor.toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            });
          }
        });

        // >>> Anos de cada mês (o que estava faltando)
        Object.keys(mapeamentoAnos).forEach(campo => {
          if (dados[campo] !== undefined) {
            const el = document.getElementById(campo);
            if (el) el.value = dados[campo] || "";
          }
        });

        // Total e alíquotas
        document.getElementById("total_rbt12").value = parseFloat(dados.total || 0).toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        document.getElementById("aliquota_efetiva_view").value = dados.aliquota_efetiva || "";
        document.getElementById("aliquota_iss").value = dados.aliquota_iss || "";
        document.getElementById("aliquota_das_sem_iss").value = dados.aliquota_das_sem_iss || "";

        // Mês/Ano de cálculo
        document.getElementById("mes_calculo").value = dados.mes_calculo;
        document.getElementById("ano_calculo").value = dados.ano_calculo;
      }
    } catch (e) {
      console.error("Erro ao carregar RBT12:", e);
      alert("Erro ao carregar dados do RBT12.");
    }
  });

  // -------- SALVAR RBT12 --------
  document.getElementById("salvarRbt12").addEventListener("click", async () => {
    try {
      const mesCalculo = document.getElementById("mes_calculo").value;
      const anoCalculo = document.getElementById("ano_calculo").value;

      if (!mesCalculo || !anoCalculo) {
        alert("Selecione o mês e o ano de cálculo!");
        return;
      }

      // Coleta meses
      const dadosMeses = {};
      meses.forEach(mes => {
        const valorString = document.getElementById(mes).value.replace(/\./g, "").replace(",", ".");
        dadosMeses[mes] = parseFloat(valorString || 0);
      });

      // Coleta anos
      Object.keys(mapeamentoAnos).forEach(id => {
        const elemento = document.getElementById(id);
        dadosMeses[id] = elemento ? elemento.value : "";
      });

      // Calcula total
      let totalCalculado = 0;
      meses.forEach(mes => {
        const valorString = document.getElementById(mes).value.replace(/\./g, "").replace(",", ".");
        totalCalculado += parseFloat(valorString || 0);
      });

      const payload = {
        mes: mesCalculo,
        ano: anoCalculo,
        ...dadosMeses,
        valor: totalCalculado,
        aliquota_efetiva: parseFloat(document.getElementById("aliquota_efetiva_view").value.replace(",", ".") || 0),
        aliquota_iss: parseFloat(document.getElementById("aliquota_iss").value.replace(",", ".") || 0),
        aliquota_das_sem_iss: parseFloat(document.getElementById("aliquota_das_sem_iss").value.replace(",", ".") || 0)
      };

      const resp = await fetch("/salvar_rbt12", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const resultado = await resp.json();
      if (resultado.status === "ok") {
        alert("RBT12 salvo com sucesso!");
        document.getElementById("aliquota_iss_view").value = document.getElementById("aliquota_iss").value;
      } else {
        alert("Erro ao salvar RBT12.");
      }
    } catch (e) {
      console.error("Erro ao salvar RBT12:", e);
      alert("Erro ao salvar RBT12.");
    }
  });
});

// -------- BOTÃO CALCULAR ISS --------
document.getElementById("calcularIss").addEventListener("click", () => {
  const totalValue = document.getElementById("total_rbt12").value
    .replace(/\./g, "")
    .replace(",", ".");
  const total = parseFloat(totalValue) || 0;

  if (total <= 0) {
    alert("Informe um valor válido para o Total RBT12.");
    return;
  }

  let aliquotaNominal = 0;
  let parcelaADeduzir = 0;
  let percentualIss = 0;

  // Tabela oficial - Anexo IV
  if (total <= 180000) {
    aliquotaNominal = 4.5;
    parcelaADeduzir = 0;
    percentualIss = 44.5;
  } else if (total <= 360000) {
    aliquotaNominal = 9.0;
    parcelaADeduzir = 8100;
    percentualIss = 40.0;
  } else if (total <= 720000) {
    aliquotaNominal = 10.2;
    parcelaADeduzir = 12420;
    percentualIss = 40.0;
  } else if (total <= 1800000) {
    aliquotaNominal = 14.0;
    parcelaADeduzir = 39780;
    percentualIss = 40.0;
  } else if (total <= 3600000) {
    aliquotaNominal = 22.0;
    parcelaADeduzir = 183780;
    percentualIss = 40.0;
  } else if (total <= 4800000) {
    aliquotaNominal = 33.0;
    parcelaADeduzir = 828000;
    percentualIss = 0;
  } else {
    alert("Receita bruta excede o limite do Simples Nacional (R$ 4.800.000).");
    return;
  }

  // Fórmula oficial da alíquota efetiva
  const aliquotaEfetiva = ((total * (aliquotaNominal / 100)) - parcelaADeduzir) / total * 100;

  // ISS
  let aliquotaIss = (aliquotaEfetiva * percentualIss) / 100;
  if (total > 1800000 && aliquotaEfetiva > 12.5) {
    aliquotaIss = 5.0;
  } else if (aliquotaIss > 5.0) {
    aliquotaIss = 5.0;
  }

  // DAS sem ISS
  const aliquotaDasSemIss = aliquotaEfetiva - aliquotaIss;

  // Preenche os campos
  document.getElementById("aliquota_efetiva_view").value = aliquotaEfetiva.toFixed(2);
  document.getElementById("aliquota_iss").value = aliquotaIss.toFixed(2);
  document.getElementById("aliquota_das_sem_iss").value = aliquotaDasSemIss.toFixed(2);
});

// -------- TELA PRINCIPAL: carregar Aliq. ISS ao selecionar Mês/Ano --------
async function atualizarAliquotaISSPrincipal() {
  const mes = (document.getElementById('select_mes')?.value || '').trim();
  const ano = (document.getElementById('select_ano')?.value || '').trim();
  const campoAliq = document.getElementById('aliquota_iss_view');

  if (!campoAliq) return;

  // Se não tem período, zera visualmente
  if (!mes || !ano) {
    campoAliq.value = "0,00";
    return;
  }

  try {
    const resp = await fetch(`/rbt12_por_periodo?ano=${encodeURIComponent(ano)}&mes=${encodeURIComponent(mes)}`);
    const dados = await resp.json();

    if (dados && typeof dados.aliquota_iss !== 'undefined' && dados.aliquota_iss !== null) {
      const aliq = parseFloat(dados.aliquota_iss) || 0;
      campoAliq.value = aliq.toFixed(2).replace('.', ',');
    } else {
      // Período sem registro -> deixa 0,00
      campoAliq.value = "0,00";
    }
  } catch (e) {
    console.error("Erro ao buscar alíquota ISS por período:", e);
    campoAliq.value = "0,00";
  }
}

// Listeners dos controles de período da tela principal
document.getElementById('select_mes')?.addEventListener('change', atualizarAliquotaISSPrincipal);
document.getElementById('select_ano')?.addEventListener('input', atualizarAliquotaISSPrincipal);

// Opcional: tenta carregar ao abrir a página (se já houver valores)
atualizarAliquotaISSPrincipal();

// Preencher os dados do cliente ao selecionar no dropdown
document.getElementById("clienteSelecionado").addEventListener("change", async (e) => {
  const clienteId = e.target.value;

  // Limpar os campos caso nenhum cliente seja selecionado
  if (!clienteId) {
    document.getElementById("codigoCliente").value = "";
    document.getElementById("nomeCliente").value = "";
    document.getElementById("cnpjCliente").value = "";
    document.getElementById("servicoCliente").value = "";
    document.getElementById("valorServico").value = "";
    return;
  }

  try {
    // Faz requisição para buscar os dados do cliente
    const resp = await fetch(`/cliente/${clienteId}`);
    const dados = await resp.json();

    if (dados.erro) {
      alert("Cliente não encontrado!");
      return;
    }

    // Preenche os campos
    document.getElementById("codigoCliente").value = dados.codigo;
    document.getElementById("nomeCliente").value = dados.nome;
    document.getElementById("cnpjCliente").value = dados.cnpj;
    document.getElementById("servicoCliente").value = dados.servico;
    document.getElementById("valorServico").value = `R$ ${dados.valor.toFixed(2).replace('.', ',')}`;

  } catch (err) {
    console.error("Erro ao carregar cliente:", err);
    alert("Erro ao buscar dados do cliente.");
  }
});

// ================== CÁLCULO DA NOTA ==================
function parseBRLToNumber(str) {
  // Remove tudo que não for dígito, vírgula ou sinal; troca milhar e vírgula
  if (!str) return 0;
  const limpo = String(str).replace(/[^\d,-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = parseFloat(limpo);
  return isNaN(n) ? 0 : n;
}
function formatBRL(n) {
  return (Number(n) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
// alinha valores à direita em colunas fixas
function padLeft(s, width) {
  s = String(s);
  return s.length >= width ? s : " ".repeat(width - s.length) + s;
}

function gerarResumoNota() {
  const descricao = (document.getElementById("servicoCliente")?.value || "").trim() || "—";
  const valorStr  = document.getElementById("valorServico")?.value || "";
  const valor     = parseBRLToNumber(valorStr);

  // Pega alíquotas da tela principal
  const issPerc  = parseFloat((document.getElementById("aliquota_iss_view")?.value || "0").replace(",", ".")) || 0;
  const inssPerc = parseFloat((document.getElementById("aliquota_inss")?.value || "0").replace(",", ".")) || 0;

  // Calcula retenções
  const issValor  = +(valor * (issPerc  / 100)).toFixed(2);
  const inssValor = +(valor * (inssPerc / 100)).toFixed(2);
  const totalRet  = +(issValor + inssValor).toFixed(2);
  const liquido   = +(valor - totalRet).toFixed(2);

  // Função para alinhar com pontinhos
  function alinhar(textoEsq, valorDir) {
    const largura = 40; // define a largura total antes do valor
    return `${textoEsq}`.padEnd(largura, ".") + " " + valorDir;
  }

  // Monta texto alinhado com pontos
  let out = "";
  out += "DESCRIÇÃO DOS SERVIÇOS:\n";
  out += `${descricao}\n\n`;
  out += alinhar("VALOR DOS SERVIÇOS:", formatBRL(valor)) + "\n";
  out += "RETENÇÕES NA FONTE:\n";
  out += alinhar(`ISS: ${issPerc.toFixed(2)}%`, formatBRL(issValor)) + "\n";
  out += alinhar(`INSS: ${inssPerc.toFixed(2)}%`, formatBRL(inssValor)) + "\n";
  out += alinhar("TOTAL DAS RETENÇÕES:", formatBRL(totalRet)) + "\n";
  out += alinhar("VALOR LÍQUIDO A RECEBER:", formatBRL(liquido)) + "\n";
 
// >>> INÍCIO DO BLOCO FIXO DE PAGAMENTO
  out += "\n";
  out += "Dados de Pagamento:\n";
  out += "Banco Bradesco S/A\n";
  out += "Ag: 0137\n";
  out += "C/C: 21016-1\n";
  out += "PIX: 26.146.448/0001-01\n";
  out += "Vencimento: 05/08/2025\n"; // deixado em branco, como solicitado
  // >>> FIM DO BLOCO FIXO

  const ta = document.getElementById("resumoNota");
  if (ta) ta.value = out;
}


// Botão Calcular Nota
document.getElementById("btnCalcularNota")?.addEventListener("click", gerarResumoNota);

// Se usuário alterar mês/ano (mudando ISS) ou INSS, reprocessa ao clicar
document.getElementById("aliquota_inss")?.addEventListener("input", () => {
  // Não recalcula automaticamente para não surpreender. O clique no botão consolida.
});

// Botão Copiar
document.getElementById("btnCopiarResumo")?.addEventListener("click", async () => {
  const ta = document.getElementById("resumoNota");
  if (!ta || !ta.value.trim()) {
    alert("Gere os dados da nota antes de copiar.");
    return;
  }
  try {
    await navigator.clipboard.writeText(ta.value);
    alert("Dados copiados para a área de transferência.");
  } catch (e) {
    console.error("Falha ao copiar:", e);
    // fallback
    ta.select();
    document.execCommand("copy");
    alert("Dados copiados.");
  }
});
