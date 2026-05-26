// =========================
// RELATÓRIO DE USUÁRIOS
// =========================
document.addEventListener("DOMContentLoaded", () => {
  const formRelatorio = document.getElementById("form-relatorio");
  const tabelaUsuarios = document.getElementById("tabela-usuarios");
  const totalUsuarios = document.getElementById("total-usuarios");

  const btnPDF = document.querySelector(".acoes-relatorio button:nth-child(1)");
  const btnExcel = document.querySelector(".acoes-relatorio button:nth-child(2)");
  const btnGrafico = document.querySelector(".acoes-relatorio button:nth-child(3)");

  // Carrega todos os usuários do sessionStorage
  let usuarios = JSON.parse(sessionStorage.getItem("usuarios")) || [];
  let usuariosFiltrados = [...usuarios];

  // Preenche dinamicamente os cargos cadastrados
  function preencherCargos() {
    const filtroCargo = document.getElementById("cargo");
    const cargosUnicos = [...new Set(usuarios.map(u => u.cargo).filter(c => c))];
    filtroCargo.innerHTML = '<option value="">Todos</option>';
    cargosUnicos.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      filtroCargo.appendChild(opt);
    });
  }
  preencherCargos();

  // Converte string DD/MM/YYYY em objeto Date
  function parseDataCadastro(dataStr) {
    const [dia, mes, ano] = dataStr.split("/");
    return new Date(`${ano}-${mes}-${dia}`);
  }

  // Configuração de paginação
  let paginaAtual = 1;
  const registrosPorPagina = 10;

  function renderTabela(dados) {
    tabelaUsuarios.innerHTML = "";

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const paginaDados = dados.slice(inicio, fim);

    if (paginaDados.length === 0) {
      const row = tabelaUsuarios.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 6;
      cell.innerHTML = "<strong>Nenhum usuário encontrado</strong>";
      cell.style.textAlign = "center";
    } else {
      paginaDados.forEach(u => {
        const row = tabelaUsuarios.insertRow();
        row.innerHTML = `
          <td>${u.nome}</td>
          <td>${u.email}</td>
          <td>${u.status}</td>
          <td>${u.perfil}</td>
          <td>${u.cargo}</td>
          <td>${u.dataCadastro}</td>
        `;
      });
    }

    totalUsuarios.textContent = "Total de usuários: " + dados.length;
    renderPaginacao(dados.length);
  }

  // ===== Paginação =====
  function renderPaginacao() {
    let container = document.getElementById("paginacao");
    if (!container) {
      container = document.createElement("div");
      container.id = "paginacao";
      container.className = "paginacao";
      tabelaUsuarios.parentElement.appendChild(container);
    }

    container.innerHTML = "";
    const totalPaginas = Math.ceil(usuariosFiltrados.length / registrosPorPagina);
    const paginas = totalPaginas > 0 ? totalPaginas : 1;

    for (let i = 1; i <= paginas; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      if (i === paginaAtual) btn.className = "ativo";

      btn.addEventListener("click", () => {
        paginaAtual = i;
        renderTabela(usuariosFiltrados);
        auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de usuários`);
      });

      container.appendChild(btn);
    }
  }

  // Renderiza todos inicialmente
  renderTabela(usuarios);

  // ===== Filtros =====
  formRelatorio.addEventListener("submit", (e) => {
    e.preventDefault();

    const inicio = document.getElementById("data-inicio").value;
    const fim = document.getElementById("data-fim").value;
    const status = document.getElementById("status").value.trim();
    const perfil = document.getElementById("perfil").value.trim();
    const cargo = document.getElementById("cargo").value.trim();
    const nome = document.getElementById("filtro-nome").value.trim().toLowerCase();

    usuariosFiltrados = usuarios.filter(u => {
      const nomeUsuario = (u.nome || "").trim().toLowerCase();
  const statusUsuario = (u.status || "").trim().toLowerCase(); // Convertemos para minúsculo
  const perfilUsuario = (u.perfil || "").trim().toLowerCase();
  const cargoUsuario = (u.cargo || "").trim().toLowerCase();

  // Valores vindo do formulário (também convertidos para minúsculo)
  const filtroNome = nome.toLowerCase();
  const filtroStatus = status.toLowerCase();
  const filtroPerfil = perfil.toLowerCase();
  const filtroCargo = cargo.toLowerCase();

  if (nome && !nomeUsuario.includes(filtroNome)) return false;
  
  // Comparação de data
  const dataUsuario = parseDataCadastro(u.dataCadastro);
  if (inicio && dataUsuario < new Date(inicio)) return false;
  if (fim && dataUsuario > new Date(fim)) return false;

  // Filtros exatos (agora comparando tudo em minúsculo)
  if (status && statusUsuario !== filtroStatus) return false;
  if (perfil && perfilUsuario !== filtroPerfil) return false;
  if (cargo && cargoUsuario !== filtroCargo) return false;

  return true;
});
    paginaAtual = 1;
    renderTabela(usuariosFiltrados);
  });

  // ===== Limpar filtros =====
  formRelatorio.addEventListener("reset", () => {
    setTimeout(() => {
      usuariosFiltrados = [...usuarios];
      preencherCargos();
      paginaAtual = 1;
      renderTabela(usuariosFiltrados);

      if (grafico) {
        grafico.destroy();
        grafico = null;
      }

      auditoria.registrar("Filtros limpos", `Total de usuários: ${usuariosFiltrados.length}`);
    }, 0);
  });

  // ===== Exportar PDF =====
  btnPDF.addEventListener("click", () => {
    const doc = new window.jspdf.jsPDF("landscape");

    doc.setFontSize(14);
    doc.text("Relatório de Usuários", 14, 15);

    const dados = usuariosFiltrados.map(u => [
      u.nome || "",
      u.email || "",
      u.status || "",
      u.perfil || "",
      u.cargo || "",
      u.dataCadastro || ""
    ]);

    doc.autoTable({
      head: [["Nome", "Email", "Status", "Perfil", "Cargo", "Data de Cadastro"]],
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

    doc.text("Total de usuários: " + usuariosFiltrados.length, 14, doc.lastAutoTable.finalY + 10);

    // 🔹 Captura o gráfico do canvas e adiciona ao PDF
    const canvas = document.getElementById("graficoUsuarios");
    if (canvas && canvas.height > 0) {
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

        // redesenha rodapé na nova página
        const paginaAltura = doc.internal.pageSize.getHeight();
        const agora = new Date();
        const dataHora = agora.toLocaleDateString("pt-BR") + " " + agora.toLocaleTimeString("pt-BR");

        doc.setFontSize(10);
        doc.text("Gerado em: " + dataHora, 14, paginaAltura - 10);

        const paginaAtual = doc.internal.getNumberOfPages();
        doc.text("Página " + paginaAtual, doc.internal.pageSize.getWidth() - 40, paginaAltura - 10);
      } else {
        doc.addImage(imgData, "PNG", posX, finalY, imgWidth, imgHeight);
      }
    }

    doc.save("relatorio_usuarios.pdf");
    auditoria.registrar("Exportação PDF", `Total de usuários exportados: ${usuariosFiltrados.length}`);
  });

  // ===== Exportar Excel =====
  btnExcel.addEventListener("click", () => {
    const dados = usuariosFiltrados.map(u => ({
      Nome: u.nome,
      Email: u.email,
      Status: u.status,
      Perfil: u.perfil,
      Cargo: u.cargo,
      "Data de Cadastro": u.dataCadastro
    }));
    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Relatório");
    XLSX.writeFile(wb, "relatorio.xlsx");

    const total = usuariosFiltrados.length;
    auditoria.registrar("Exportação Excel", `Total de usuários exportados: ${total}`);
  });

  // ===== Gerar gráfico =====
  let grafico;
  btnGrafico.addEventListener("click", () => {
    const ctx = document.getElementById("graficoUsuarios").getContext("2d");

    const ativos = usuariosFiltrados.filter(u => u.status === "Ativo").length;
    const inativos = usuariosFiltrados.filter(u => u.status === "Inativo").length;
    const total = usuariosFiltrados.length;

    if (grafico) grafico.destroy();

    grafico = new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Ativos", "Inativos"],
        datasets: [{
          data: [ativos, inativos],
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
      `Total de usuários filtrados: ${total} | Ativos: ${ativos} | Inativos: ${inativos}`
    );
  });
});