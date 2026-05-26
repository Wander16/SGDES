document.addEventListener("DOMContentLoaded", () => {
  // CORREÇÃO: ID ajustado para bater com o HTML de fornecedores
  const formRelatorio = document.getElementById("form-filtro-fornecedores");
  const tabelaFornecedores = document.getElementById("tabela-fornecedores");
  const totalFornecedores = document.getElementById("total-usuarios");

  const btnPDF = document.querySelector(".acoes-relatorio button:nth-child(1)");
  const btnExcel = document.querySelector(".acoes-relatorio button:nth-child(2)");
  const btnGrafico = document.querySelector(".acoes-relatorio button:nth-child(3)");

  // Carrega dados do sessionStorage
  let fornecedores = JSON.parse(sessionStorage.getItem("fornecedores")) || [];
  let fornecedoresFiltrados = [...fornecedores];
  let grafico = null;

  // Configuração de paginação
  let paginaAtual = 1;
  const registrosPorPagina = 10;

  // =========================
  // TRATAMENTO DE DATAS
  // =========================
  function isValidDate(d) {
    return d instanceof Date && !isNaN(d.getTime());
  }

  function parseDataFlex(str) {
    if (!str || typeof str !== "string") return null;
    
    // Tenta formato YYYY-MM-DD (input date)
    let m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);

    // Tenta formato DD/MM/YYYY
    m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);

    const d = new Date(str);
    return isValidDate(d) ? d : null;
  }

  function formatarDataBR(data) {
    const d = parseDataFlex(data);
    return d ? d.toLocaleDateString("pt-BR") : "---";
  }

  // =========================
  // RENDERIZAÇÃO DA TABELA
  // =========================
  function renderTabela(dados) {
    tabelaFornecedores.innerHTML = "";

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const paginaDados = dados.slice(inicio, fim);

    if (paginaDados.length === 0) {
      const row = tabelaFornecedores.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5; // Nome, CNPJ, Status, Telefone, Data
      cell.innerHTML = "<strong>Nenhum fornecedor encontrado</strong>";
      cell.style.textAlign = "center";
    } else {
      paginaDados.forEach(f => {
        const row = tabelaFornecedores.insertRow();
        row.innerHTML = `
          <td>${f.nome || ""}</td>
          <td>${f.cnpj || ""}</td>
          <td>${f.status || ""}</td>
          <td>${f.telefone || ""}</td>
          <td>${formatarDataBR(f.dataCadastro)}</td>
        `;
      });
    }

    totalFornecedores.textContent = "Total de Fornecedores: " + dados.length;
    renderPaginacao(dados.length);
  }

function renderPaginacao(totalRegistros) {
  let container = document.getElementById("paginacao");

  // 🔥 garante que existe no DOM SEM depender de tabelaProdutos
  if (!container) {
    container = document.createElement("div");
    container.id = "paginacao";
    container.className = "paginacao";

    // coloca abaixo da tabela de fornecedores (correto no seu layout)
    const tabela = document.querySelector(".resultados");
    if (tabela) {
      tabela.appendChild(container);
    } else {
      document.body.appendChild(container);
    }
  }

  container.innerHTML = "";

  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);
  const paginas = totalPaginas > 0 ? totalPaginas : 1;

  for (let i = 1; i <= paginas; i++) {
    const btn = document.createElement("button");
    btn.textContent = i;

    if (i === paginaAtual) {
      btn.classList.add("ativo");
    }

    btn.addEventListener("click", () => {
      paginaAtual = i;
      renderTabela(fornecedoresFiltrados);

      if (typeof auditoria !== "undefined") {
        auditoria.registrar(
          "Página alterada",
          `Usuário acessou página ${i} da listagem de fornecedores`
        );
      }
    });

    container.appendChild(btn);
  }
}

  // =========================
  // LÓGICA DOS FILTROS (SUBMIT)
  // =========================
  if (formRelatorio) {
    formRelatorio.addEventListener("submit", e => {
      e.preventDefault();

      const inicioStr = document.getElementById("data-inicio").value;
      const fimStr = document.getElementById("data-fim").value;
      const nomeFiltro = document.getElementById("filtro-nome").value.trim().toLowerCase();
      const cnpjFiltro = document.getElementById("filtro-cnpj").value.replace(/\D/g, "");
      const telFiltro = document.getElementById("filtro-telefone").value.replace(/\D/g, "");
      const statusFiltro = document.getElementById("filtro-status").value;

      const dataInicio = inicioStr ? parseDataFlex(inicioStr) : null;
      const dataFim = fimStr ? parseDataFlex(fimStr) : null;
      if (dataFim) dataFim.setHours(23, 59, 59, 999);

      fornecedoresFiltrados = fornecedores.filter(f => {
        // Nome
        if (nomeFiltro && !(f.nome || "").toLowerCase().includes(nomeFiltro)) return false;
        
        // CNPJ (compara apenas números)
        const cnpjLimpo = (f.cnpj || "").replace(/\D/g, "");
        if (cnpjFiltro && !cnpjLimpo.includes(cnpjFiltro)) return false;

        // Telefone (compara apenas números)
        const telLimpo = (f.telefone || "").replace(/\D/g, "");
        if (telFiltro && !telLimpo.includes(telFiltro)) return false;

        // Status
        if (statusFiltro && (f.status || "").toLowerCase() !== statusFiltro.toLowerCase()) return false;

        // Datas
        const dataFornecedor = parseDataFlex(f.dataCadastro);
        if (dataInicio && (!dataFornecedor || dataFornecedor < dataInicio)) return false;
        if (dataFim && (!dataFornecedor || dataFornecedor > dataFim)) return false;

        return true;
      });

      paginaAtual = 1;
      renderTabela(fornecedoresFiltrados);
      if (typeof auditoria !== "undefined") {
        auditoria.registrar("Filtro aplicado", `Fornecedores encontrados: ${fornecedoresFiltrados.length}`);
      }
    });

    // Evento de Limpar
    formRelatorio.addEventListener("reset", () => {
      setTimeout(() => {
        fornecedoresFiltrados = [...fornecedores];
        paginaAtual = 1;
        renderTabela(fornecedoresFiltrados);
        if (grafico) { grafico.destroy(); grafico = null; }
      }, 0);
    });
  }

  // =========================
  // MÁSCARAS DE INPUT
  // =========================
  const cnpjInput = document.getElementById("filtro-cnpj");
  if (cnpjInput) {
    cnpjInput.addEventListener("input", e => {
      let v = e.target.value.replace(/\D/g, "");
      v = v.replace(/^(\d{2})(\d)/, "$1.$2");
      v = v.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
      v = v.replace(/\.(\d{3})(\d)/, ".$1/$2");
      v = v.replace(/(\d{4})(\d)/, "$1-$2");
      e.target.value = v.substring(0, 18);
    });
  }

 const telInput = document.getElementById("filtro-telefone");

if (telInput) {
  telInput.addEventListener("input", e => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 11); // 🔥 limita 11 dígitos

    if (v.length <= 2) {
      v = v.replace(/(\d{0,2})/, "($1");
    } else if (v.length <= 7) {
      v = v.replace(/(\d{2})(\d{0,5})/, "($1) $2");
    } else {
      v = v.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
    }

    e.target.value = v;
  });
}

  // =========================
  // EXPORTAÇÃO E GRÁFICOS
  // =========================
  btnPDF.addEventListener("click", () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) return;
    const doc = new jsPDF("landscape");

    // Título do Relatório
    doc.setFontSize(14);
    doc.text("Relatório de Fornecedores", 14, 15);

    doc.autoTable({
      startY: 25,
      head: [["Nome", "CNPJ", "Status", "Telefone", "Data de Cadastro"]],
      body: fornecedoresFiltrados.map(f => [
        f.nome || "",
        f.cnpj || "",
        f.status || "",
        f.telefone || "",
        formatarDataBR(f.dataCadastro)
      ]),
      // Configuração de Rodapé em cada página (Data e Página)
      didDrawPage: function (data) {
        const paginaAltura = doc.internal.pageSize.getHeight();
        const pageWidth = doc.internal.pageSize.getWidth();
        const agora = new Date();
        const dataHora = agora.toLocaleDateString("pt-BR") + " " + agora.toLocaleTimeString("pt-BR");

        doc.setFontSize(10);
        doc.text("Gerado em: " + dataHora, 14, paginaAltura - 10);

        const paginaAtual = doc.internal.getNumberOfPages();
        doc.text("Página " + paginaAtual, pageWidth - 40, paginaAltura - 10);
      }
    });

    // Texto de resumo após a tabela
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.text("Total de fornecedores: " + fornecedoresFiltrados.length, 14, finalY);

    // Inclusão do Gráfico (se existir o canvas na tela)
    const canvas = document.getElementById("graficoFornecedores");
    if (canvas && canvas.style.display !== "none") {
      try {
        const imgData = canvas.toDataURL("image/png", 1.0);
        const imgWidth = 120;
        const imgHeight = 80;
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        // Verifica se o gráfico cabe na página atual ou se precisa de uma nova
        const yGrafico = finalY + 15;
        const posX = (pageWidth - imgWidth) / 2;

        if (yGrafico + imgHeight > pageHeight - 20) {
          doc.addPage();
          doc.addImage(imgData, "PNG", posX, 20, imgWidth, imgHeight);
        } else {
          doc.addImage(imgData, "PNG", posX, yGrafico, imgWidth, imgHeight);
        }
      } catch (e) {
        console.error("Erro ao incluir gráfico no PDF:", e);
      }
    }

    // Registro na Auditoria
    if (typeof auditoria !== "undefined") {
      auditoria.registrar("Exportação PDF", `Total de fornecedores exportados: ${fornecedoresFiltrados.length}`);
    }

    doc.save("relatorio_fornecedores.pdf");
  });

  btnExcel.addEventListener("click", () => {
    const dados = fornecedoresFiltrados.map(f => ({
      Nome: f.nome, CNPJ: f.cnpj, Status: f.status, Telefone: f.telefone, Data: formatarDataBR(f.dataCadastro)
    }));
    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Relatório");
    XLSX.writeFile(wb, "relatorio_fornecedores.xlsx");
  });

  btnGrafico.addEventListener("click", () => {
    const ctx = document.getElementById("graficoFornecedores").getContext("2d");
    const ativos = fornecedoresFiltrados.filter(f => (f.status || "").toLowerCase() === "ativo").length;
    const inativos = fornecedoresFiltrados.length - ativos;

    if (grafico) grafico.destroy();
    grafico = new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Ativos", "Inativos"],
        datasets: [{ data: [ativos, inativos], backgroundColor: ["#4CAF50", "#F44336"] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  });

  // Inicialização
  renderTabela(fornecedores);
});