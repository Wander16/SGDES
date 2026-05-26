/* ===== Gerência de Produtos ===== */
document.addEventListener("DOMContentLoaded", () => {
  const formFiltroProdutos = document.getElementById("form-filtro-produtos");
  const tabela = document.getElementById("lista-relatorio-produtos");
  if (!formFiltroProdutos || !tabela) return;

  const filtroNome = document.getElementById("filtro-nome");
  const filtroCategoria = document.getElementById("filtro-categoria");
  const filtroStatus = document.getElementById("filtro-status");

  let paginaAtual = 1;
  const registrosPorPagina = 10;

  function getProdutos() {
    const produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];
    return produtos.map((p) => ({
      id: p.id || Date.now() + Math.floor(Math.random() * 1000),
      nome: p.nome || "",
      codigo: p.codigo || "",
      categoria: p.categoria || "",
      lote: p.lote || "",
      vencimento: p.vencimento || "",
      valor: Number(p.valor || 0),
      status: p.status || "Disponível",
      dataCadastro: p.dataCadastro || new Date().toISOString().split("T")[0]
    }));
  }

  function salvarProdutos(produtos) {
    sessionStorage.setItem("produtos", JSON.stringify(produtos));
  }

  function normalizar(texto) {
    return (texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }

  function formatarParaExibicao(iso) {
    if (!iso) return "";
    const [yyyy, mm, dd] = iso.split("-");
    return dd && mm && yyyy ? `${dd}/${mm}/${yyyy}` : iso;
  }

  function diasParaVencimento(dataISO) {
    if (!dataISO) return null;
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const venc = new Date(dataISO);
    venc.setHours(0, 0, 0, 0);
    const diff = venc - hoje;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  const mensagem = document.createElement("tr");
  mensagem.innerHTML = `<td colspan="8" style="text-align:center; padding:12px; font-weight:bold; color:#000;">Nenhum registro encontrado</td>`;
  mensagem.style.display = "none";

  function mostrarMensagem(texto, tipo) {
    const el = document.getElementById("mensagem");
    if (!el) return;
    el.className = tipo;
    el.textContent = texto;
    el.style.display = "block";
    setTimeout(() => {
      el.style.display = "none";
      el.className = "";
      el.textContent = "";
    }, 3000);
  }

  function carregarProdutos() {
    tabela.innerHTML = "";
    const produtos = getProdutos();

    const nomeFiltro = normalizar(filtroNome?.value);
    const categoriaFiltro = normalizar(filtroCategoria?.value);
    const statusFiltro = normalizar(filtroStatus?.value);

    const produtosFiltrados = produtos.filter((p) => {
      const nomeTabela = normalizar(p.nome);
      const categoriaTabela = normalizar(p.categoria);
      const statusTabela = normalizar(p.status);

      const matchNome = nomeFiltro === "" || nomeTabela.includes(nomeFiltro);
      const matchCategoria = categoriaFiltro === "" || categoriaTabela.includes(categoriaFiltro);
      const matchStatus = statusFiltro === "" || statusTabela === statusFiltro;

      return matchNome && matchCategoria && matchStatus;
    });

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const produtosPagina = produtosFiltrados.slice(inicio, fim);

    let encontrou = produtosPagina.length > 0;

    produtosPagina.forEach((p, idx) => {
      const tr = document.createElement("tr");

      const dias = diasParaVencimento(p.vencimento);
      if (dias !== null) {
        if (dias < 0) tr.classList.add("tr-vencido");
        else if (dias <= 7) tr.classList.add("tr-vencendo");
      }

      tr.innerHTML = `
        <td>${p.nome}</td>
        <td>${p.codigo}</td>
        <td>${p.categoria}</td>
        <td>${p.lote}</td>
        <td>${formatarParaExibicao(p.vencimento)}</td>
        <td>${p.valor ? Number(p.valor).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        }) : ""}</td>
        <td>${p.status}</td>
        <td>
          <button class="btn-acao editar" data-index="${produtos.indexOf(p)}">Editar</button>
          <button class="btn-acao excluir" data-index="${produtos.indexOf(p)}">Excluir</button>
        </td>
      `;

      tabela.appendChild(tr);
    });

    mensagem.style.display = encontrou ? "none" : "";
    if (!encontrou) tabela.appendChild(mensagem);

    renderPaginacao(produtosFiltrados.length);
  }

  function renderPaginacao(totalRegistros) {
    let container = document.getElementById("paginacao-produtos");

    if (!container) {
      container = document.createElement("div");
      container.id = "paginacao-produtos";
      container.className = "paginacao";
      tabela.parentElement.appendChild(container);
    }

    container.innerHTML = "";
    const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);

    for (let i = 1; i <= totalPaginas; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      btn.className = i === paginaAtual ? "ativo" : "";

      btn.addEventListener("click", () => {
        paginaAtual = i;
        carregarProdutos();
        auditoria.registrar(
          "Página alterada",
          `Usuário acessou página ${i} da listagem de produtos`
        );
      });

      container.appendChild(btn);
    }
  }

  carregarProdutos();

  [filtroNome, filtroCategoria].forEach(campo =>
    campo?.addEventListener("input", () => {
      paginaAtual = 1;
      carregarProdutos();
    })
  );

  filtroStatus?.addEventListener("change", () => {
    paginaAtual = 1;
    carregarProdutos();
  });

  formFiltroProdutos?.addEventListener("submit", (e) => {
    e.preventDefault();
    carregarProdutos();

    let detalhes = [];
    if (filtroNome.value) detalhes.push(`nome="${filtroNome.value}"`);
    if (filtroCategoria.value) detalhes.push(`categoria="${filtroCategoria.value}"`);
    if (filtroStatus.value) detalhes.push(`status="${filtroStatus.value}"`);

    if (detalhes.length > 0) {
      auditoria.registrar("Filtro aplicado", detalhes.join(", "));
    }
  });

  const btnLimpar = document.createElement("button");
  btnLimpar.type = "button";
  btnLimpar.textContent = "Limpar Filtros";
  btnLimpar.className = "btn btn-secondary";
  formFiltroProdutos.appendChild(btnLimpar);

  btnLimpar.addEventListener("click", () => {
    filtroNome.value = "";
    filtroCategoria.value = "";
    filtroStatus.value = "";
    paginaAtual = 1;
    carregarProdutos();
    auditoria.registrar("Filtro limpo", "Todos os filtros de produtos foram resetados");
  });

  tabela.addEventListener("click", (e) => {
    let produtos = getProdutos();
    const btn = e.target.closest("button.btn-acao");
    if (!btn) return;

    const index = btn.dataset.index;

    if (btn.classList.contains("excluir")) {
      if (confirm("Deseja realmente excluir este produto?")) {
        const produto = produtos[index];
        produtos.splice(index, 1);
        salvarProdutos(produtos);
        carregarProdutos();
        mostrarMensagem("Produto excluído com sucesso!", "erro");

        auditoria.registrar(
          "Produto excluído",
          `Produto: "${produto.nome}", código: ${produto.codigo}, categoria: ${produto.categoria}, lote: ${produto.lote}, vencimento: ${produto.vencimento}, valor: ${produto.valor}, status: ${produto.status}`
        );
      }
      return;
    }

       if (btn.classList.contains("editar")) {
      const p = produtos[index];
      document.getElementById("edit-index").value = index;
      document.getElementById("edit-nome").value = p.nome;
      document.getElementById("edit-codigo").value = p.codigo;
      document.getElementById("edit-categoria").value = p.categoria;
      document.getElementById("edit-lote").value = p.lote;
      document.getElementById("edit-vencimento").value = p.vencimento;
      document.getElementById("edit-valor").value = p.valor;
      document.getElementById("edit-status").value = p.status;
      document.getElementById("modal-edicao-produto").style.display = "flex";
      mostrarMensagem("Editando produto", "info");
    }
  });

  /* ===== Modal de edição ===== */
  const formEdicao = document.getElementById("form-edicao-produto");
  const btnCancelar = document.getElementById("btn-cancelar-produto");

  formEdicao.addEventListener("submit", (e) => {
    e.preventDefault();
    const index = document.getElementById("edit-index").value;
    let produtos = getProdutos();

    produtos[index] = {
      ...produtos[index],
      nome: document.getElementById("edit-nome").value,
      codigo: document.getElementById("edit-codigo").value,
      categoria: document.getElementById("edit-categoria").value,
      lote: document.getElementById("edit-lote").value,
      vencimento: document.getElementById("edit-vencimento").value,
      valor: Number(document.getElementById("edit-valor").value),
      status: document.getElementById("edit-status").value,
    };

    salvarProdutos(produtos);
    carregarProdutos();
    document.getElementById("modal-edicao-produto").style.display = "none";
    mostrarMensagem("Produto atualizado com sucesso!", "sucesso");

    const p = produtos[index];
    auditoria.registrar(
      "Produto editado",
      `Produto: "${p.nome}" atualizado com código: ${p.codigo}, categoria: ${p.categoria}, lote: ${p.lote}, vencimento: ${p.vencimento}, valor: ${p.valor}, status: ${p.status}`
    );
  });

  btnCancelar.addEventListener("click", () => {
    document.getElementById("modal-edicao-produto").style.display = "none";
  });
});