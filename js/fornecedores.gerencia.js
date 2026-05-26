/* ===== Gerenciamento de Fornecedores ===== */
document.addEventListener("DOMContentLoaded", () => {
  const tabela = document.getElementById("lista-relatorio-fornecedores");
  const modal = document.getElementById("modal-editar");
  const formEditar = document.getElementById("form-editar");
  const formFiltro = document.getElementById("form-filtro-fornecedores");
  const btnCancelar = document.getElementById("btn-cancelar-produto");

  const filtroNome = document.getElementById("filtro-nome");
  const filtroCnpj = document.getElementById("filtro-cnpj");
  const filtroStatus = document.getElementById("filtro-status");

  let fornecedores = [];
  let mensagem;

  // ===== Utilitários =====
  function carregarFornecedores() {
    fornecedores = JSON.parse(sessionStorage.getItem("fornecedores")) || [];
  }

  function salvarFornecedores() {
    sessionStorage.setItem("fornecedores", JSON.stringify(fornecedores));
  }

  function exibirMensagem(texto, tipo = "sucesso") {
    let msgBox = document.getElementById("mensagem");
    if (!msgBox) {
      msgBox = document.createElement("div");
      msgBox.id = "mensagem";
      document.body.prepend(msgBox);
    }
    msgBox.textContent = texto;
    msgBox.className = tipo;
    msgBox.style.display = "block";

    setTimeout(() => msgBox.remove(), 3000);
  }

  // ===== Renderização =====
  let paginaAtual = 1;
  const registrosPorPagina = 10;

  function renderTabela() {
    tabela.innerHTML = "";

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const fornecedoresPagina = fornecedores.slice(inicio, fim);

    fornecedoresPagina.forEach((f, index) => {
      const row = tabela.insertRow();
      row.innerHTML = `
        <td>${f.nome}</td>
        <td>${f.cnpj}</td>
        <td>${f.telefone}</td>
        <td>${f.email}</td>
        <td>${f.endereco}</td>
        <td>${f.status}</td>
        <td>
          <button class="btn-acao editar" data-index="${inicio + index}">Editar</button>
          <button class="btn-acao excluir" data-index="${inicio + index}">Excluir</button>
        </td>
      `;
    });

    mensagem = document.createElement("tr");
    mensagem.innerHTML = `
      <td colspan="7" style="text-align:center; padding:12px; font-weight:bold;">
        Nenhum resultado encontrado
      </td>
    `;
    mensagem.style.display = fornecedoresPagina.length ? "none" : "";
    tabela.appendChild(mensagem);

    renderPaginacao();
  }

  // ===== Paginação =====
  function renderPaginacao() {
    let container = document.getElementById("paginacao");
    if (!container) {
      container = document.createElement("div");
      container.id = "paginacao";
      container.className = "paginacao";
      tabela.parentElement.appendChild(container);
    }

    container.innerHTML = "";
    const totalPaginas = Math.ceil(fornecedores.length / registrosPorPagina);

    for (let i = 1; i <= totalPaginas; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      btn.className = i === paginaAtual ? "ativo" : "";
      btn.addEventListener("click", () => {
        paginaAtual = i;
        renderTabela();
        aplicarFiltros();
        auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de fornecedores`);
      });
      container.appendChild(btn);
    }
  }

  // ===== Filtros =====
  function aplicarFiltros() {
    const nome = filtroNome.value.trim().toLowerCase();
    const cnpj = filtroCnpj.value.trim().toLowerCase();
    const status = filtroStatus.value.trim().toLowerCase();

    const linhas = Array.from(tabela.getElementsByTagName("tr"));
    let encontrou = false;

    linhas.forEach(linha => {
      if (linha === mensagem) return;

      const colunas = linha.getElementsByTagName("td");
      if (colunas.length < 7) return;

      const nomeTabela = colunas[0].textContent.toLowerCase();
      const cnpjTabela = colunas[1].textContent.toLowerCase();
      const statusTabela = colunas[5].textContent.toLowerCase();

      const match =
        nomeTabela.includes(nome) &&
        cnpjTabela.includes(cnpj) &&
        (status === "" || statusTabela === status);

      linha.style.display = match ? "" : "none";
      if (match) encontrou = true;
    });

    mensagem.style.display = encontrou ? "none" : "";
  }

  // ===== Eventos =====
  [filtroNome, filtroCnpj].forEach((campo) => {
    campo.addEventListener("input", aplicarFiltros);
  });
  filtroStatus.addEventListener("change", aplicarFiltros);

  formFiltro.addEventListener("submit", (e) => {
    e.preventDefault();
    aplicarFiltros();

    let detalhes = [];
    if (filtroNome.value) detalhes.push(`nome="${filtroNome.value}"`);
    if (filtroCnpj.value) detalhes.push(`cnpj="${filtroCnpj.value}"`);
    if (filtroStatus.value) detalhes.push(`status="${filtroStatus.value}"`);

    if (detalhes.length > 0) {
      auditoria.registrar("Filtro aplicado", detalhes.join(", "));
    }
  });

  tabela.addEventListener("click", e => {
    const index = e.target.dataset.index;

    if (e.target.classList.contains("excluir")) {
      if (confirm("Deseja realmente excluir este fornecedor?")) {
        const fornecedor = fornecedores[index];
        fornecedores.splice(index, 1);
        salvarFornecedores();
        renderTabela();
        aplicarFiltros();
        exibirMensagem("Fornecedor excluído com sucesso!", "erro");

        auditoria.registrar(
          "Fornecedor excluído",
          `Fornecedor: "${fornecedor.nome}" com CNPJ: ${fornecedor.cnpj}, telefone: ${fornecedor.telefone}, email: "${fornecedor.email}", endereço: ${fornecedor.endereco}, status: ${fornecedor.status}`
        );
      }
    }

    if (e.target.classList.contains("editar")) {
      const fornecedor = fornecedores[index];
      document.getElementById("editar-id").value = index;
      document.getElementById("editar-nome").value = fornecedor.nome;
      document.getElementById("editar-cnpj").value = aplicarMascaraCNPJ(fornecedor.cnpj);
      document.getElementById("editar-telefone").value = fornecedor.telefone;
      document.getElementById("editar-email").value = fornecedor.email;
      document.getElementById("editar-endereco").value = fornecedor.endereco;
      document.getElementById("editar-status").value = fornecedor.status;
      modal.style.display = "flex";
      exibirMensagem("Editando fornecedor...", "info");
    }
  });

  btnCancelar.addEventListener("click", () => modal.style.display = "none");

  formEditar.addEventListener("submit", e => {
    e.preventDefault();
    const index = document.getElementById("editar-id").value;

    fornecedores[index] = {
      ...fornecedores[index],
      nome: document.getElementById("editar-nome").value.trim(),
      cnpj: aplicarMascaraCNPJ(document.getElementById("editar-cnpj").value.trim()),
      telefone: document.getElementById("editar-telefone").value.trim(),
      email: document.getElementById("editar-email").value.trim(),
      endereco: document.getElementById("editar-endereco").value.trim(),
      status: document.getElementById("editar-status").value
    };

    salvarFornecedores();
    modal.style.display = "none";
    renderTabela();
    aplicarFiltros();
    exibirMensagem("Fornecedor atualizado com sucesso!", "sucesso");

    const f = fornecedores[index];
    auditoria.registrar(
      "Fornecedor editado",
      `Fornecedor: "${f.nome}" atualizado com CNPJ: ${f.cnpj}, telefone: ${f.telefone}, email: "${f.email}", endereço: ${f.endereco}, status: ${f.status}`
    );
  });

  // ===== Inicialização =====
  carregarFornecedores();
  renderTabela();
  aplicarFiltros();

  const btnLimpar = document.createElement("button");
  btnLimpar.type = "button";
  btnLimpar.textContent = "Limpar Filtros";
  btnLimpar.className = "btn btn-secondary";
  formFiltro.appendChild(btnLimpar);

  btnLimpar.addEventListener("click", () => {
    filtroNome.value = "";
    filtroCnpj.value = "";
    filtroStatus.value = "";
    aplicarFiltros();
    auditoria.registrar("Filtro limpo", "Todos os filtros foram resetados");
  });
});

// ===== Função máscara CNPJ =====
function aplicarMascaraCNPJ(input) {
  let valor = String(input.value || input).replace(/\D/g, "");
  if (valor.length > 14) valor = valor.slice(0, 14);

  let formatado = valor;
  if (valor.length >= 3) formatado = valor.replace(/^(\d{2})(\d)/, "$1.$2");
  if (valor.length >= 6) formatado = formatado.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
  if (valor.length >= 9) formatado = formatado.replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3/$4");
  if (valor.length >= 13) formatado = formatado.replace(/^(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})(\d)/, "$1.$2.$3/$4-$5");

  if (typeof input === "object") input.value = formatado;
  return formatado;
}