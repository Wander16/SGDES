// =========================
// ELEMENTOS DO DOM
// =========================
const selectProduto = document.getElementById("produto");
const inputQuantidade = document.getElementById("quantidade");
const inputValorUnitario = document.getElementById("valorUnitario");
const formMovimentacao = document.getElementById("form-movimentacao");
const listaEstoque = document.getElementById("lista-estoque");
const mensagem = document.getElementById("mensagem");
const btnCancelar = document.getElementById("cancelar-movimentacao");

// Modal
const modalEdicao = document.getElementById("modal-edicao-movimentacao");
const formEdicao = document.getElementById("form-edicao-movimentacao");
const btnCancelarEdicao = document.getElementById("btn-cancelar-edicao");

// =========================
// CARREGAR PRODUTOS NO SELECT
// =========================
function carregarProdutos() {
  const produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];

  selectProduto.innerHTML = "";
  document.getElementById("edit-produto").innerHTML = "";

  if (produtos.length === 0) {
    const option = document.createElement("option");
    option.textContent = "Nenhum produto cadastrado";
    option.disabled = true;
    option.selected = true;
    selectProduto.appendChild(option);
    return;
  }

  produtos.forEach((produto) => {
    const option = document.createElement("option");
    option.value = produto.nome;
    option.textContent = `${produto.nome} - R$ ${produto.valor.toFixed(2).replace(".", ",")}`;
    selectProduto.appendChild(option);

    const optionEdit = option.cloneNode(true);
    document.getElementById("edit-produto").appendChild(optionEdit);
  });
}

// =========================
// ATUALIZAR VALOR UNITÁRIO AO SELECIONAR PRODUTO
// =========================
selectProduto.addEventListener("change", () => {
  const produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];
  const produtoSelecionado = produtos.find(p => p.nome === selectProduto.value);
  inputValorUnitario.value = produtoSelecionado ? produtoSelecionado.valor.toFixed(2).replace(".", ",") : "0,00";

  auditoria.registrar("Filtro aplicado", `Produto selecionado: ${selectProduto.value}`);
});

// =========================
// MENSAGENS
// =========================
function mostrarMensagem(texto, tipo = "sucesso") {
  mensagem.style.display = "block";
  mensagem.textContent = texto;
  mensagem.className = tipo;

  setTimeout(() => {
    mensagem.style.display = "none";
  }, 3000);
}

// =========================
// REGISTRAR MOVIMENTAÇÃO
// =========================
formMovimentacao.addEventListener("submit", function (e) {
  e.preventDefault();

  const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
  const produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];

    if (produtos.length === 0) {
    mostrarMensagem("Não é possível registrar movimentação: nenhum produto cadastrado.", "erro");
    auditoria.registrar("Erro Movimentação","Tentativa de registrar movimentação sem produtos cadastrados");
    return;
  }

  const produtoNome = selectProduto.value;
  const tipo = document.getElementById("tipo").value;
  const quantidade = Number(inputQuantidade.value);
  const valorUnitario = Number(inputValorUnitario.value.replace(",", "."));

  if (!produtoNome || !tipo || quantidade <= 0 || valorUnitario <= 0) {
    mostrarMensagem("Preencha todos os campos corretamente.", "erro");
    auditoria.registrar("Erro Movimentação", `Tentativa inválida: Produto=${produtoNome || "N/A"}, Tipo=${tipo || "N/A"}, Quantidade=${quantidade}, ValorUnitário=${valorUnitario}`);
    return;
  }

  // Bloquear saída se estoque insuficiente
  if (tipo === "Saída") {
    const totalEntrada = estoque.filter(m => m.produto === produtoNome && m.tipo === "Entrada").reduce((acc, m) => acc + m.quantidade, 0);
    const totalSaida = estoque.filter(m => m.produto === produtoNome && m.tipo === "Saída").reduce((acc, m) => acc + m.quantidade, 0);
    const saldoAtual = totalEntrada - totalSaida;

    if (saldoAtual <= 0) {
      mostrarMensagem("Não é possível realizar a saída: estoque zerado!", "erro");
      auditoria.registrar("Erro Movimentação", `Tentativa de saída sem saldo para ${produtoNome}`);
      return;
    }

    if (quantidade > saldoAtual) {
      mostrarMensagem(`Estoque insuficiente! Disponível: ${saldoAtual}`, "erro");
      auditoria.registrar("Erro Movimentação", `Tentativa de saída maior que saldo (${saldoAtual}) para ${produtoNome}`);
      return;
    }
  }

  const data = new Date();
  const dataFormatada = `${String(data.getDate()).padStart(2, "0")}/${String(data.getMonth()+1).padStart(2,"0")}/${data.getFullYear()}`;

  const novaMovimentacao = {
    id: Date.now(),
    produto: produtoNome,
    tipo,
    quantidade,
    valorUnitario,
    valorTotal: quantidade * valorUnitario,
    data: dataFormatada
  };

  estoque.push(novaMovimentacao);
  sessionStorage.setItem("estoque", JSON.stringify(estoque));
  atualizarStatusProdutos();

  mostrarMensagem("Movimentação registrada com sucesso!");
  formMovimentacao.reset();
  carregarEstoque();

  auditoria.registrar("Registrar Movimentação", `Produto: ${produtoNome}, Tipo: ${tipo}, Quantidade: ${quantidade}, Valor Unitário: ${valorUnitario}`);
});

// =========================
// CANCELAR PREENCHIMENTO
// =========================
btnCancelar.addEventListener("click", () => {
  if (!selectProduto.value && !inputQuantidade.value && !inputValorUnitario.value) return;
  if (!confirm("Deseja cancelar o preenchimento da movimentação?")) return;
  formMovimentacao.reset();
  auditoria.registrar("Cancelar Preenchimento", "Usuário cancelou o formulário de movimentação");
});

// ============================
// ATUALIZAR STATUS DO PRODUTO
// ===========================

function atualizarStatusProdutos() {
  const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
  let produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];

  const saldoPorProduto = {};

  estoque.forEach(m => {
    if (!saldoPorProduto[m.produto]) saldoPorProduto[m.produto] = 0;
    saldoPorProduto[m.produto] += m.tipo === "Entrada" ? m.quantidade : -m.quantidade;
  });

  produtos = produtos.map(produto => {
    const saldo = saldoPorProduto[produto.nome] || 0;

    return {
      ...produto,
      status: saldo > 0 ? "Disponível" : "Indisponível"
    };
  });

  sessionStorage.setItem("produtos", JSON.stringify(produtos));
}

// =========================
// VALIDAÇÃO DE CANCELAMENTO (VISUAL)
// =========================
function podeCancelarMovimentacao(mov, estoque) {
  // Não pode cancelar saída (venda)
  if (mov.tipo === "Saída") {
    return { permitido: false, motivo: "Venda vinculada" };
  }

  // Validação para entrada
  if (mov.tipo === "Entrada") {
    const totalEntrada = estoque
      .filter(m => m.produto === mov.produto && m.tipo === "Entrada")
      .reduce((acc, m) => acc + m.quantidade, 0);

    const totalSaida = estoque
      .filter(m => m.produto === mov.produto && m.tipo === "Saída")
      .reduce((acc, m) => acc + m.quantidade, 0);

    const saldoAtual = totalEntrada - totalSaida;

    if ((saldoAtual - mov.quantidade) < 0) {
      return { permitido: false, motivo: "Já utilizada em vendas" };
    }
  }

  return { permitido: true };
}


// =========================
// CARREGAR ESTOQUE NA TABELA
// =========================
function carregarEstoque(pagina = 1, registrosPorPagina = 10) {
  const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
  listaEstoque.innerHTML = "";

  if (estoque.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="8" style="text-align:center; padding:12px; font-weight:bold;">Nenhuma movimentação encontrada</td>`;
    listaEstoque.appendChild(tr);
    return;
  }

  estoque.sort((a, b) => b.id - a.id);

  const inicio = (pagina - 1) * registrosPorPagina;
  const registrosPagina = estoque.slice(inicio, inicio + registrosPorPagina);

  const saldoPorProduto = {};
  estoque.forEach(m => {
    if (!saldoPorProduto[m.produto]) saldoPorProduto[m.produto] = 0;
    saldoPorProduto[m.produto] += m.tipo === "Entrada" ? m.quantidade : -m.quantidade;
  });

  registrosPagina.forEach((mov) => {
    const validacao = podeCancelarMovimentacao(mov, estoque);
    const tr = document.createElement("tr");
    const saldoAtual = saldoPorProduto[mov.produto];

    if (saldoAtual === 0) tr.classList.add("estoque-zero");
    else if (saldoAtual <= 5) tr.classList.add("estoque-baixo");

    tr.innerHTML = `
      <td>${mov.produto}</td>
      <td>${mov.tipo}</td>
      <td>${mov.quantidade}</td>
      <td>R$ ${mov.valorUnitario.toFixed(2).replace(".", ",")}</td>
      <td>R$ ${mov.valorTotal.toFixed(2).replace(".", ",")}</td>
      <td>${mov.data}</td>
      <td>${saldoAtual}</td>
      <td>
          ${
      validacao.permitido
      ? `<button class="btn btn-cancelar" onclick="cancelarMovimentacao(${mov.id})">Cancelar</button>`
      : `<button class="btn btn-cancelar" disabled title="${validacao.motivo}" style="opacity:0.5; cursor:not-allowed;">
        Bloqueado
        </button>`
          }
      </td>
    `;
    listaEstoque.appendChild(tr);
  });

  const containerPaginacao = document.getElementById("paginacao");
  if (containerPaginacao) {
    containerPaginacao.innerHTML = "";
    const totalPaginas = Math.ceil(estoque.length / registrosPorPagina);

    for (let i = 1; i <= totalPaginas; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      btn.className = (i === pagina) ? "ativo" : "";
      btn.onclick = () => {
        auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de estoque`);
        carregarEstoque(i, registrosPorPagina);
      };
      containerPaginacao.appendChild(btn);
    }
  }
}

// =========================
// CANCELAR MOVIMENTAÇÃO
// =========================
function cancelarMovimentacao(id) {
  let estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
  const mov = estoque.find(m => m.id === id);

  if (!mov) return;

  // 🔒 BLOQUEAR SAÍDA (venda)
  if (mov.tipo === "Saída") {
    mostrarMensagem("Esta saída pertence a uma venda. Cancele pela tela de vendas.", "erro");
    return;
  }

  // 🔒 VALIDAÇÃO PARA ENTRADA
  if (mov.tipo === "Entrada") {
    const totalEntrada = estoque
      .filter(m => m.produto === mov.produto && m.tipo === "Entrada")
      .reduce((acc, m) => acc + m.quantidade, 0);

    const totalSaida = estoque
      .filter(m => m.produto === mov.produto && m.tipo === "Saída")
      .reduce((acc, m) => acc + m.quantidade, 0);

    const saldoAtual = totalEntrada - totalSaida;

    // 👉 Se ao remover essa entrada ficar negativo → bloqueia
    if ((saldoAtual - mov.quantidade) < 0) {
      mostrarMensagem(
        "Não é possível cancelar esta entrada: parte do estoque já foi utilizada em vendas.",
        "erro"
      );
      return;
    }
  }

  if (!confirm("Tem certeza que deseja cancelar esta movimentação?")) return;

  estoque = estoque.filter(m => m.id !== id);
  sessionStorage.setItem("estoque", JSON.stringify(estoque));

  atualizarStatusProdutos();
  carregarEstoque();

  auditoria.registrar(
    "Cancelar Movimentação",
    `Movimentação cancelada: Produto ${mov.produto}, Tipo ${mov.tipo}, Quantidade ${mov.quantidade}`
  );
}

// =========================
// EDITAR MOVIMENTAÇÃO
// =========================
function editarMovimentacao(id) {
  const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
  const mov = estoque.find(m => m.id === id);
  if (!mov) return;

  modalEdicao.classList.add("active");

  document.getElementById("edit-id").value = mov.id;
  document.getElementById("edit-produto").value = mov.produto;
  document.getElementById("edit-tipo").value = mov.tipo;
  document.getElementById("edit-quantidade").value = mov.quantidade;
  document.getElementById("edit-valorUnitario").value = mov.valorUnitario.toFixed(2).replace(".", ",");

  auditoria.registrar("Abrir Edição", `Movimentação ID ${mov.id} aberta para edição`);
}

// =========================
// SALVAR EDIÇÃO
// =========================
formEdicao.addEventListener("submit", (e) => {
  e.preventDefault();

  let estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
  const id = Number(document.getElementById("edit-id").value);

  const produto = document.getElementById("edit-produto").value;
  const tipo = document.getElementById("edit-tipo").value;
  const quantidade = Number(document.getElementById("edit-quantidade").value);
  const valorUnitario = Number(document.getElementById("edit-valorUnitario").value.replace(",", "."));

  estoque = estoque.map((mov) =>
    mov.id === id
      ? {
          ...mov,
          produto,
          tipo,
          quantidade,
          valorUnitario,
          valorTotal: quantidade * valorUnitario
        }
      : mov
  );

  sessionStorage.setItem("estoque", JSON.stringify(estoque));
  atualizarStatusProdutos();
  modalEdicao.classList.remove("active");
  mostrarMensagem("Movimentação atualizada com sucesso!");
  carregarEstoque();

  auditoria.registrar("Salvar Edição", `Movimentação ID ${id} atualizada: Produto ${produto}, Tipo ${tipo}, Quantidade ${quantidade}, Valor Unitário ${valorUnitario}`);
});

// =========================
// CANCELAR EDIÇÃO
// =========================
btnCancelarEdicao.addEventListener("click", () => {
  modalEdicao.classList.remove("active");
  auditoria.registrar("Cancelar Edição", "Usuário cancelou a edição de movimentação");
});

// =========================
// INICIALIZAÇÃO
// =========================
carregarProdutos();
atualizarStatusProdutos();
carregarEstoque();