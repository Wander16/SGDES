document.addEventListener("DOMContentLoaded", () => {
    const tabelaEstoque = document.getElementById("tabela-estoque");

    // Botões
    const btnPDF = document.getElementById("btnPDF");
    const btnExcel = document.getElementById("btnExcel");
    const btnGrafico = document.getElementById("btnGrafico");
    
    // Alterar nome do botão de filtrar (assumindo que seja o botão de submit do form)
    const btnFiltrar = document.querySelector("#form-filtro-estoque button[type='submit']");
    if (btnFiltrar) btnFiltrar.innerText = "Gerar Relatório";

    let grafico;
    let produtosFiltrados = [];

    let paginaAtual = 1;
    const registrosPorPagina = 10;

    const filtroCodigo = document.getElementById("filtro-codigo");
    const filtroLote = document.getElementById("filtro-lote");
    const filtroProduto = document.getElementById("filtro-produto");
    const filtroCategoria = document.getElementById("filtro-categoria");
    const filtroStatus = document.getElementById("filtro-status");
    const filtroVencInicio = document.getElementById("filtro-vencimento-inicio");
    const filtroVencFim = document.getElementById("filtro-vencimento-fim");
    const formFiltro = document.getElementById("form-filtro-estoque");

    const produtosRaw = sessionStorage.getItem("produtos");
    const estoqueRaw = sessionStorage.getItem("estoque");

    if (!produtosRaw) {
        tabelaEstoque.innerHTML = `<tr><td colspan="8" style="text-align:center; font-weight:bold;">Nenhum registro encontrado</td></tr>`;
        return;
    }

    const produtosBase = JSON.parse(produtosRaw) || [];
    const movimentacoes = JSON.parse(estoqueRaw) || [];

    // =========================
    // UTILIDADES
    // =========================
    function formatarData(dataISO) {
        if (!dataISO) return "";
        // Adicionamos o fuso horário para evitar que a data "volte" um dia
        const d = new Date(dataISO + "T12:00:00");
        return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    }

    function calcularSaldo(nomeProduto) {
        const movs = movimentacoes.filter(m => m.produto === nomeProduto);
        const entradas = movs.filter(m => m.tipo === "Entrada").reduce((a, m) => a + Number(m.quantidade || 0), 0);
        const saidas = movs.filter(m => m.tipo === "Saída").reduce((a, m) => a + Number(m.quantidade || 0), 0);
        return entradas - saidas;
    }

    function popularCategorias() {
        const categorias = [...new Set(produtosBase.map(p => p.categoria).filter(Boolean))];
        filtroCategoria.innerHTML = `<option value="">Todas</option>`;
        categorias.forEach(cat => {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            filtroCategoria.appendChild(opt);
        });
    }
    popularCategorias();

    // =========================
    // RELATÓRIO / FILTROS (CORREÇÃO DA DATA AQUI)
    // =========================
    function carregarRelatorio() {
        produtosFiltrados = produtosBase.map(p => {
            const saldo = calcularSaldo(p.nome);
            return { ...p, saldo };
        }).filter(p => {
            if (filtroCodigo.value && !p.codigo?.toLowerCase().includes(filtroCodigo.value.toLowerCase())) return false;
            if (filtroLote.value && !p.lote?.toLowerCase().includes(filtroLote.value.toLowerCase())) return false;
            if (filtroProduto.value && !p.nome.toLowerCase().includes(filtroProduto.value.toLowerCase())) return false;
            if (filtroCategoria.value && p.categoria !== filtroCategoria.value) return false;

            if (filtroStatus.value) {
                const status = p.saldo > 0 ? "Disponível" : "Indisponível";
                if (status !== filtroStatus.value) return false;
            }

            // CORREÇÃO DOS FILTROS DE DATA
            if (p.vencimento) {
                const dataProd = new Date(p.vencimento + "T00:00:00");
                
                if (filtroVencInicio.value) {
                    const dInicio = new Date(filtroVencInicio.value + "T00:00:00");
                    if (dataProd < dInicio) return false;
                }
                if (filtroVencFim.value) {
                    const dFim = new Date(filtroVencFim.value + "T00:00:00");
                    if (dataProd > dFim) return false;
                }
            } else if (filtroVencInicio.value || filtroVencFim.value) {
                // Se o produto não tem data e o usuário filtrou por data, ele não aparece
                return false;
            }

            return true;
        });

        renderTabela(produtosFiltrados);
    }

    function renderTabela(dados = produtosFiltrados) {
        tabelaEstoque.innerHTML = "";
        const inicio = (paginaAtual - 1) * registrosPorPagina;
        const fim = inicio + registrosPorPagina;
        const paginaDados = dados.slice(inicio, fim);

        if (paginaDados.length === 0) {
            tabelaEstoque.innerHTML = `<tr><td colspan="8" style="text-align:center; font-weight:bold;">Nenhum produto encontrado</td></tr>`;
        } else {
            paginaDados.forEach(p => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${p.nome}</td>
                    <td>${p.codigo || ""}</td>
                    <td>${p.categoria || ""}</td>
                    <td>${p.lote || ""}</td>
                    <td>${p.saldo}</td>
                    <td>R$ ${Number(p.valor || 0).toFixed(2).replace(".", ",")}</td>
                    <td>${formatarData(p.vencimento)}</td>
                    <td>${p.saldo > 0 ? "Disponível" : "Indisponível"}</td>
                `;
                tabelaEstoque.appendChild(tr);
            });
        }
        document.getElementById("total-produtos").innerText = `Total de Itens: ${dados.length}`;
        renderPaginacao(dados.length);
    }

    function renderPaginacao(totalRegistros) {
        let container = document.getElementById("paginacao") || Object.assign(document.createElement("div"), {id:"paginacao", className:"paginacao"});
        if (!container.parentElement) tabelaEstoque.parentElement.appendChild(container);

        container.innerHTML = "";
        const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina) || 1;

        for (let i = 1; i <= totalPaginas; i++) {
            const btn = document.createElement("button");
            btn.textContent = i;
            if (i === paginaAtual) btn.className = "ativo";
            btn.addEventListener("click", () => {
                paginaAtual = i;
                renderTabela();
            });
            container.appendChild(btn);
        }
    }

    formFiltro.addEventListener("submit", e => {
        e.preventDefault();
        paginaAtual = 1;
        carregarRelatorio();
    });

    formFiltro.addEventListener("reset", () => {
        setTimeout(() => {
            paginaAtual = 1;
            carregarRelatorio();
            if (grafico) { grafico.destroy(); grafico = null; }
            const cv = document.getElementById("graficoEstoque");
            if (cv) cv.style.height = "0px";
        }, 0);
    });

// ==========================
  // Exportar PDF (Padronizado)
  // ==========================
  btnPDF.addEventListener("click", () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) return;
    
    const doc = new jsPDF("landscape");

    // 1. Título
    doc.setFontSize(14);
    doc.text("Relatório de Estoque", 14, 15);

    // 2. Tabela
    doc.autoTable({
        startY: 25,
        head: [["Produto", "Código", "Categoria", "Lote", "Qtd", "Valor", "Vencimento", "Status"]],
        body: produtosFiltrados.map(p => [
            p.nome || "",
            p.codigo || "",
            p.categoria || "",
            p.lote || "",
            p.saldo || 0,
            `R$ ${Number(p.valor || 0).toFixed(2).replace(".", ",")}`,
            formatarData(p.vencimento),
            p.saldo > 0 ? "Disponível" : "Indisponível"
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
    doc.text("Total de itens: " + produtosFiltrados.length, 14, finalY);

    // 4. Captura do Gráfico
    // Busca pelo ID definido para o gráfico de estoque
    const canvas = document.getElementById("graficoEstoque") || document.getElementById("canvasGrafico");

    if (canvas && canvas.height > 0) {
        try {
            // Converte o canvas para imagem
            const imgData = canvas.toDataURL("image/png", 1.0);
            
            const imgWidth = 140; 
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

    doc.save("relatorio_estoque.pdf");
});

    btnExcel.addEventListener("click", () => {
        const dados = produtosFiltrados.map(p => ({
            Produto: p.nome,
            Quantidade: p.saldo,
            Valor: Number(p.valor || 0),
            Vencimento: formatarData(p.vencimento)
        }));
        const ws = XLSX.utils.json_to_sheet(dados);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Estoque");
        XLSX.writeFile(wb, "relatorio_estoque.xlsx");
    });

    btnGrafico.addEventListener("click", () => {
        const canvas = document.getElementById("graficoEstoque");
        if (grafico) grafico.destroy();
        const disp = produtosFiltrados.filter(p => p.saldo > 0).length;
        const indisp = produtosFiltrados.length - disp;
        
        grafico = new Chart(canvas.getContext("2d"), {
            type: "pie",
            data: {
                labels: ["Disponível", "Indisponível"],
                datasets: [{ data: [disp, indisp], backgroundColor: ["#4CAF50", "#F44336"] }]
            }
        });
        canvas.style.height = "400px";
    });

    carregarRelatorio();
});