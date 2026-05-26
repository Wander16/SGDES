document.addEventListener("DOMContentLoaded", () => {
  const formRelatorio = document.getElementById("form-filtro-produtos");
  const tabelaProdutos = document.getElementById("lista-relatorio-produtos");
  const totalProdutos = document.getElementById("total-produtos");

  const btnPDF = document.querySelector(".acoes-relatorio button:nth-child(1)");
  const btnExcel = document.querySelector(".acoes-relatorio button:nth-child(2)");
  const btnGrafico = document.querySelector(".acoes-relatorio button:nth-child(3)");

  // ===== Utilitários =====
  function formatarDataBR(iso) {
    if (!iso) return "";
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function parseISO(iso) {
    if (!iso || typeof iso !== "string" || !iso.includes("-")) return null;
    const [ano, mes, dia] = iso.split("-");
    const d = new Date(`${ano}-${mes}-${dia}`);
    return isNaN(d.getTime()) ? null : d;
  }

  // ===== Normalização/Migração =====
  function normalizarProdutos(lista) {
    const hojeISO = new Date().toISOString().split("T")[0];
    return (lista || []).map(p => {
      const out = { ...p };

      if (!out.dataCadastro) {
        out.dataCadastro = hojeISO;
      } else if (out.dataCadastro.includes("/") || /^\d{2}-\d{2}-\d{4}$/.test(out.dataCadastro)) {
        const [dd, mm, yyyy] = out.dataCadastro.replace(/\//g, "-").split("-");
        out.dataCadastro = `${yyyy}-${mm}-${dd}`;
      }

      if (!out.vencimento) {
        out.vencimento = "";
      } else if (out.vencimento.includes("/") || /^\d{2}-\d{2}-\d{4}$/.test(out.vencimento)) {
        const [dd, mm, yyyy] = out.vencimento.replace(/\//g, "-").split("-");
        out.vencimento = `${yyyy}-${mm}-${dd}`;
      }

      if (typeof out.valor === "string") {
        const num = Number(out.valor.replace(",", "."));
        out.valor = isNaN(num) ? out.valor : num;
      }

      if (typeof out.quantidade === "string") {
        const q = parseInt(out.quantidade, 10);
        out.quantidade = isNaN(q) ? out.quantidade : q;
      }

      if (out.status) {
        const s = out.status.toLowerCase();
        out.status = s === "disponível" ? "Disponível" : s === "indisponível" ? "Indisponível" : out.status;
      }

      return out;
    });
  }

  // ===== Carrega e normaliza produtos =====
  let produtosRaw = JSON.parse(sessionStorage.getItem("produtos")) || [];
  let produtos = normalizarProdutos(produtosRaw);

  if (JSON.stringify(produtosRaw) !== JSON.stringify(produtos)) {
    sessionStorage.setItem("produtos", JSON.stringify(produtos));
  }

  let produtosFiltrados = [...produtos];

  // ===== Função para calcular saldo por produto =====
  function calcularSaldoEstoque() {
    const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
    const saldoPorProduto = {};
    estoque.forEach(m => {
      if (!saldoPorProduto[m.produto]) saldoPorProduto[m.produto] = 0;
      saldoPorProduto[m.produto] += m.tipo === "Entrada" ? m.quantidade : -m.quantidade;
    });
    return saldoPorProduto;
  }

  // ===== Preenche categorias =====
  function preencherCategorias() {
    const filtroCategoria = document.getElementById("filtro-categoria");
    if (!filtroCategoria) return;
    const categoriasUnicas = [...new Set(produtos.map(p => p.categoria).filter(c => c))];
    filtroCategoria.innerHTML = '<option value="">Todos</option>';
    categoriasUnicas.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.toLowerCase();
      opt.textContent = c;
      filtroCategoria.appendChild(opt);
    });
  }
  preencherCategorias();

  // ===== Paginação =====
  let paginaAtual = 1;
  const registrosPorPagina = 10;

  function renderTabela(dados) {
    tabelaProdutos.innerHTML = "";
    const saldoEstoque = calcularSaldoEstoque();

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const paginaDados = dados.slice(inicio, fim);

    if (!Array.isArray(paginaDados) || paginaDados.length === 0) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td colspan="7" style="text-align:center; padding:12px;"><strong>Nenhum produto encontrado</strong></td>`;
      tabelaProdutos.appendChild(tr);
    } else {
      paginaDados.forEach(p => {
        const saldo = saldoEstoque[p.nome] ?? 0;
        const status = saldo > 0 ? "Disponível" : "Indisponível";

        const row = tabelaProdutos.insertRow();
        row.innerHTML = `
          <td>${p.nome || ""}</td>
          <td>${p.categoria || ""}</td>
          <td>${saldo}</td>
          <td>${typeof p.valor === "number" ? p.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : (p.valor || "")}</td>
          <td>${status}</td>
          <td>${formatarDataBR(p.dataCadastro) || ""}</td>
          <td>${formatarDataBR(p.vencimento) || ""}</td>
        `;
      });
    }

    totalProdutos.textContent = "Total de produtos: " + dados.length;
    renderPaginacao(dados.length);
  }

  renderTabela(produtos);

  // ===== Paginação =====
  function renderPaginacao(totalRegistros) {
    let container = document.getElementById("paginacao");
    if (!container) {
      container = document.createElement("div");
      container.id = "paginacao";
      container.className = "paginacao";
      tabelaProdutos.parentElement.appendChild(container);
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
        renderTabela(produtosFiltrados);
        auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de produtos`);
      });

      container.appendChild(btn);
    }
  }

  // ===== Filtros =====
  formRelatorio.addEventListener("submit", (e) => {
    e.preventDefault();

    const inicio = document.getElementById("data-inicio").value;
    const fim = document.getElementById("data-fim").value;
    const nome = document.getElementById("filtro-produto").value.trim().toLowerCase();
    const categoria = document.getElementById("filtro-categoria").value.trim().toLowerCase();
    const statusFiltro = document.getElementById("filtro-status").value.trim().toLowerCase();
    const vencInicio = document.getElementById("vencimento-inicio")?.value;
    const vencFim = document.getElementById("vencimento-fim")?.value;

    produtosFiltrados = produtos.filter(p => {
      if (nome && !(p.nome || "").toLowerCase().includes(nome)) return false;
      if (categoria && (p.categoria || "").toLowerCase() !== categoria) return false;

      const dc = parseISO(p.dataCadastro);
      if (!dc) return false;
      if (inicio && dc < new Date(inicio)) return false;
      if (fim) {
        const df = new Date(fim);
        df.setHours(23, 59, 59, 999);
        if (dc > df) return false;
      }

      const dv = parseISO(p.vencimento);
      if (vencInicio && (!dv || dv < new Date(vencInicio))) return false;
      if (vencFim && (!dv || dv > new Date(vencFim))) return false;

      const saldo = calcularSaldoEstoque()[p.nome] ?? 0;
      const statusProduto = saldo > 0 ? "disponível" : "indisponível";
      if (statusFiltro && statusProduto !== statusFiltro) return false;

      return true;
    });

       paginaAtual = 1;
    renderTabela(produtosFiltrados);

    const total = produtosFiltrados.length; 
    auditoria.registrar("Filtro aplicado", `Total de produtos filtrados: ${total}`);
  });

  // ===== Reset =====
  formRelatorio.addEventListener("reset", () => {
    setTimeout(() => {
      produtosFiltrados = [...produtos];
      preencherCategorias();

      paginaAtual = 1;
      renderTabela(produtosFiltrados);

      const total = produtosFiltrados.length;
      auditoria.registrar("Filtros limpos", `Total de produtos restaurados: ${total}`);

      // Limpar gráfico
      if (grafico) {
        grafico.destroy();
        grafico = null;
      }
      const canvas = document.getElementById("graficoProdutos");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }, 0);
  });

  // ===== Exportar PDF =====
  btnPDF?.addEventListener("click", () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) return;
    const doc = new jsPDF("landscape");

    doc.setFontSize(14);
    doc.text("Relatório de Produtos", 14, 15);

    const saldoEstoque = calcularSaldoEstoque();
    const dados = produtosFiltrados.map(p => {
      const saldo = saldoEstoque[p.nome] ?? 0;
      const status = saldo > 0 ? "Disponível" : "Indisponível";
      return [
        p.nome || "",
        p.categoria || "",
        saldo,
        typeof p.valor === "number" ? p.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : (p.valor || ""),
        status,
        formatarDataBR(p.dataCadastro) || "",
        formatarDataBR(p.vencimento) || ""
      ];
    });

    doc.autoTable({
      head: [["Produto", "Categoria", "Quantidade", "Valor", "Status", "Data de Cadastro", "Data de Vencimento"]],
      body: dados,
      startY: 25,
      didDrawPage: function () {
        const paginaAltura = doc.internal.pageSize.getHeight();
        const agora = new Date();
        const dataHora = agora.toLocaleDateString("pt-BR") + " " + agora.toLocaleTimeString("pt-BR");

        doc.setFontSize(10);
        doc.text("Gerado em: " + dataHora, 14, paginaAltura - 10);

        const paginaAtual = doc.internal.getNumberOfPages();
        doc.text("Página " + paginaAtual, doc.internal.pageSize.getWidth() - 40, paginaAltura - 10);
      }
    });

    doc.text("Total de produtos: " + produtosFiltrados.length, 14, doc.lastAutoTable.finalY + 10);

    const canvas = document.getElementById("graficoProdutos");
    if (canvas) {
      const imgData = canvas.toDataURL("image/png", 1.0);
      const imgWidth = 120;
      const imgHeight = 80;
      const pageWidth = doc.internal.pageSize.getWidth();
      const finalY = doc.lastAutoTable.finalY + 20;
      const posX = (pageWidth - imgWidth) / 2;
      const pageHeight = doc.internal.pageSize.getHeight();

      if (finalY + imgHeight > pageHeight) {
        doc.addPage();
        doc.addImage(imgData, "PNG", posX, 40, imgWidth, imgHeight);
      } else {
        doc.addImage(imgData, "PNG", posX, finalY, imgWidth, imgHeight);
      }
    }

    auditoria.registrar("Exportação PDF", `Total de produtos exportados: ${produtosFiltrados.length}`);
    doc.save("relatorio_produtos.pdf");
  });

  // ===== Exportar Excel =====
  btnExcel?.addEventListener("click", () => {
    const saldoEstoque = calcularSaldoEstoque();
    const dados = produtosFiltrados.map(p => {
      const saldo = saldoEstoque[p.nome] ?? 0;
      const status = saldo > 0 ? "Disponível" : "Indisponível";
      return {
        Produto: p.nome || "",
        Categoria: p.categoria || "",
        Quantidade: saldo,
        Valor: typeof p.valor === "number" ? p.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : (p.valor || ""),
        Status: status,
        "Data de Cadastro": formatarDataBR(p.dataCadastro) || "",
        "Data de Vencimento": formatarDataBR(p.vencimento) || ""
      };
    });

    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Relatório");
    XLSX.writeFile(wb, "relatorio_produtos.xlsx");

    auditoria.registrar("Exportação Excel", `Total de produtos exportados: ${produtosFiltrados.length}`);
  });

  // ===== Gráfico =====
  let grafico;
  btnGrafico?.addEventListener("click", () => {
    const canvas = document.getElementById("graficoProdutos");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const saldoEstoque = calcularSaldoEstoque();
    const disponiveis = produtosFiltrados.filter(p => (saldoEstoque[p.nome] ?? 0) > 0).length;
    const indisponiveis = produtosFiltrados.filter(p => (saldoEstoque[p.nome] ?? 0) <= 0).length;

    if (grafico) grafico.destroy();

    grafico = new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Disponíveis", "Indisponíveis"],
        datasets: [{
          data: [disponiveis, indisponiveis],
          backgroundColor: ["#4CAF50", "#F44336"]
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
      `Total de produtos filtrados: ${produtosFiltrados.length} | Disponíveis: ${disponiveis} | Indisponíveis: ${indisponiveis}`
    );
  });
});