document.addEventListener("DOMContentLoaded", () => {
  const tabela = document.getElementById("tabela-vendas");
  const totalVendasEl = document.getElementById("total-vendas");

  const filtroProduto = document.getElementById("filtro-produto");
  const filtroCategoria = document.getElementById("filtro-categoria");
  const filtroStatus = document.getElementById("filtro-status");
  const dataInicio = document.getElementById("data-inicio");
  const dataFim = document.getElementById("data-fim");
  const formFiltro = document.getElementById("form-filtro-vendas");

  const btnExportPDF = document.getElementById("export-pdf");
  const btnExportExcel = document.getElementById("export-excel");
  const btnGerarGrafico = document.getElementById("gerar-grafico");
  const canvasGrafico = document.getElementById("graficoVendas");

  let grafico = null;

  // ===== Paginação =====
  let paginaAtual = 1;
  const registrosPorPagina = 10;

  // ==========================
  // Funções auxiliares
  // ==========================
  function getProdutos() {
    return JSON.parse(sessionStorage.getItem("produtos")) || [];
  }

  function getVendas() {
    return JSON.parse(sessionStorage.getItem("vendas")) || [];
  }

  function carregarCategorias() {
    const produtos = getProdutos();
    const categorias = [...new Set(produtos.map(p => p.categoria).filter(c => c))];
    filtroCategoria.innerHTML = "";
    filtroCategoria.appendChild(new Option("Todas", ""));
    categorias.forEach(cat => filtroCategoria.appendChild(new Option(cat, cat)));
  }

  function filtrarVendas() {
    let vendas = getVendas();
    const produtos = getProdutos();

    const nomeFiltro = filtroProduto.value.toLowerCase();
    const categoriaFiltro = filtroCategoria.value;
    const statusFiltro = filtroStatus.value;
    const inicio = dataInicio.value ? new Date(dataInicio.value) : null;
    const fim = dataFim.value ? new Date(dataFim.value) : null;

    const resultado = [];

    produtos.forEach(prod => {
      if (categoriaFiltro && prod.categoria !== categoriaFiltro) return;
      if (statusFiltro && prod.status !== statusFiltro) return;
      if (nomeFiltro && !prod.nome.toLowerCase().includes(nomeFiltro)) return;

      const vendasProduto = vendas
        .filter(v => v.produto === prod.nome)
        .filter(v => {
          const dataVenda = new Date(v.data.split("/").reverse().join("-"));
          if (inicio && dataVenda < inicio) return false;
          if (fim && dataVenda > fim) return false;
          return true;
        });

      vendasProduto.forEach(v => {
        resultado.push({
          produto: prod.nome,
          categoria: prod.categoria,
          quantidade: v.quantidade,
          data: v.data,
          valorTotal: v.quantidade * (prod.valor || 0),
          status: prod.status
        });
      });
    });

    return resultado;
  }

  // ==========================
  // Render tabela com paginação
  // ==========================
  function renderTabela(dados = filtrarVendas()) {
    tabela.innerHTML = "";

    const valorTotalGeral = dados.reduce((acc, v) => acc + v.valorTotal, 0);

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const paginaDados = dados.slice(inicio, fim);

    if (paginaDados.length === 0) {
      tabela.innerHTML = `<tr>
        <td colspan="6" style="text-align:center;">
          <strong>Nenhum registro encontrado</strong>
        </td>
      </tr>`;
    } else {
      paginaDados.forEach(v => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${v.produto}</td>
          <td>${v.categoria}</td>
          <td>${v.quantidade}</td>
          <td>${v.data}</td>
          <td>${v.valorTotal.toLocaleString("pt-BR", {style:"currency", currency:"BRL"})}</td>
          <td>${v.status}</td>
        `;
        tabela.appendChild(tr);
      });
    }

    totalVendasEl.textContent = `Total de Vendas: ${valorTotalGeral.toLocaleString("pt-BR", {style:"currency", currency:"BRL"})}`;
    renderPaginacao(dados.length);
  }

  function renderPaginacao(totalRegistros) {
    let container = document.getElementById("paginacao");
    if (!container) {
      container = document.createElement("div");
      container.id = "paginacao";
      container.className = "paginacao";
      tabela.parentElement.appendChild(container);
    }

    container.innerHTML = "";
    const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);
    const paginas = totalPaginas > 0 ? totalPaginas : 1;

    for (let i = 1; i <= paginas; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;

      if (i === paginaAtual) {
        btn.className = "ativo";
      }

      btn.addEventListener("click", () => {
        paginaAtual = i;
        renderTabela(filtrarVendas());
        auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de vendas`);
      });

      container.appendChild(btn);
    }
  }

  // ==========================
  // Exportar PDF
  // ==========================
 btnExportPDF.addEventListener("click", () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) return;
    
    const doc = new jsPDF("landscape");

    // 1. Título
    doc.setFontSize(14);
    doc.text("Relatório de Vendas", 14, 15);

    const vendasFiltradas = filtrarVendas();

    // 2. Tabela
    doc.autoTable({
        startY: 25,
        head: [["Produto", "Categoria", "Qtd", "Data da Venda", "Valor Total", "Status"]],
        body: vendasFiltradas.map(v => [
            v.produto || "",
            v.categoria || "",
            v.quantidade || 0,
            v.data || "",
            typeof v.valorTotal === "number" 
                ? v.valorTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) 
                : (v.valorTotal || ""),
            v.status || ""
        ]),
        didDrawPage: function (data) {
            const paginaAltura = doc.internal.pageSize.getHeight();
            const pageWidth = doc.internal.pageSize.getWidth();
            const agora = new Date();
            const dataHora = agora.toLocaleDateString("pt-BR") + " " + agora.toLocaleTimeString("pt-BR");

            doc.setFontSize(10);
            doc.text("Gerado em: " + dataHora, 14, paginaAltura - 10);
            doc.text("Página " + doc.internal.getNumberOfPages(), pageWidth - 40, paginaAltura - 10);
        }
    });

    // 3. Resumo Total
    let finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.text("Total de vendas: " + vendasFiltradas.length, 14, finalY);

    // 4. Captura do Gráfico (O PONTO CRÍTICO)
    // Tente buscar pelo ID que você definiu no HTML (pode ser "graficoVendas" ou "canvasGrafico")
    const canvas = document.getElementById("graficoVendas") || document.getElementById("canvasGrafico");

    if (canvas && canvas.height > 0) {
        try {
            // Converte o canvas para imagem
            const imgData = canvas.toDataURL("image/png", 1.0);
            
            const imgWidth = 140; // Aumentei um pouco a largura
            const imgHeight = 85; 
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const posX = (pageWidth - imgWidth) / 2;
            
            // Verifica se precisa de uma nova página para o gráfico
            if (finalY + imgHeight + 20 > pageHeight) {
                doc.addPage();
                finalY = 20; // Começa no topo da nova página
            } else {
                finalY += 15; // Espaçamento abaixo do texto de total
            }

            doc.addImage(imgData, "PNG", posX, finalY, imgWidth, imgHeight);
        } catch (e) {
            console.error("Erro ao processar imagem do gráfico:", e);
        }
    } else {
        console.warn("Canvas do gráfico não encontrado ou vazio no momento da exportação.");
    }

    doc.save("relatorio-vendas.pdf");
});

  // ==========================
  // Exportar Excel
  // ==========================
  btnExportExcel.addEventListener("click", () => {
    const vendasFiltradas = filtrarVendas();
    const dados = vendasFiltradas.map(v => ({
      Produto: v.produto,
      Categoria: v.categoria,
      Quantidade: v.quantidade,
      "Data da Venda": v.data,
      "Valor Total": v.valorTotal.toLocaleString("pt-BR", {style:"currency", currency:"BRL"}),
      Status: v.status
    }));

    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Vendas");
    XLSX.writeFile(wb, "relatorio-vendas.xlsx");

    auditoria.registrar("Exportação Excel", `Total de vendas exportadas: ${vendasFiltradas.length}`);
  });

  // ==========================
  // Gerar gráfico tipo Pie
  // ==========================
  btnGerarGrafico.addEventListener("click", () => {
    const vendasFiltradas = filtrarVendas();
    const produtos = [...new Set(vendasFiltradas.map(v => v.produto))];

    const data = produtos.map(p => 
      vendasFiltradas
        .filter(v => v.produto === p)
        .reduce((acc, v) => acc + v.valorTotal, 0)
    );
    const cores = ["#4CAF50", "#F44336", "#2196F3", "#FF9800", "#9C27B0", "#03A9F4"];

    if (grafico) grafico.destroy();

// Padronizando tamanho igual às outras páginas
canvasGrafico.style.height = "300px";
canvasGrafico.style.width = "300px";

grafico = new Chart(canvasGrafico.getContext("2d"), {
  type: "pie",
  data: {
    labels: produtos,
    datasets: [{
      data,
      backgroundColor: produtos.map((_, i) => cores[i % cores.length])
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom", labels: { color: "#333", font: { size: 12 } } }
    }
  }
});


       auditoria.registrar(
      "Gráfico gerado",
      `Total de vendas filtradas: ${vendasFiltradas.length} | Valor total: ${valorTotal.toLocaleString("pt-BR", {style:"currency", currency:"BRL"})} | Ativos: ${ativos} | Inativos: ${inativos}`
    );
  });

  // ==========================
  // Eventos de filtro
  // ==========================
  formFiltro.addEventListener("submit", e => { 
    e.preventDefault(); 
    const vendasFiltradas = filtrarVendas();
    const total = vendasFiltradas.length;
    const valorTotal = vendasFiltradas.reduce((acc, v) => acc + v.valorTotal, 0);

    auditoria.registrar(
      "Filtro aplicado", 
      `Total de vendas filtradas: ${total} | Valor total: ${valorTotal.toLocaleString("pt-BR", {style:"currency", currency:"BRL"})}`
    );

    paginaAtual = 1;
    renderTabela(vendasFiltradas);

    // Detalhes do filtro aplicado
    let detalhes = [];
    if (filtroProduto.value) detalhes.push(`produto="${filtroProduto.value}"`);
    if (filtroCategoria.value) detalhes.push(`categoria="${filtroCategoria.value}"`);
    if (filtroStatus.value) detalhes.push(`status="${filtroStatus.value}"`);
    if (dataInicio.value || dataFim.value) detalhes.push(`data="${dataInicio.value || '...'} - ${dataFim.value || '...'}"`);

    if (detalhes.length > 0) {
      auditoria.registrar("Filtro aplicado", detalhes.join(", "));
    }
  });

  formFiltro.addEventListener("reset", () => {
    setTimeout(() => {
      const vendasRestauradas = filtrarVendas();
      const total = vendasRestauradas.length;
      const valorTotal = vendasRestauradas.reduce((acc, v) => acc + v.valorTotal, 0);

      paginaAtual = 1;
      renderTabela(vendasRestauradas);

      auditoria.registrar(
        "Filtros limpos", 
        `Total de vendas restauradas: ${total} | Valor total: ${valorTotal.toLocaleString("pt-BR", {style:"currency", currency:"BRL"})}`
      );

      if (grafico) {
        grafico.destroy();
        grafico = null;
      }
      canvasGrafico.style.height = "0px";
    }, 0);
  });

  // ==========================
  // Inicialização
  // ==========================
  carregarCategorias();
  renderTabela();
});
