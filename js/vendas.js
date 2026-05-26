// Elementos da Página
const selectProduto = document.getElementById("produto");
const formVenda = document.getElementById("form-venda");
const listaVendas = document.getElementById("lista-vendas");
const mensagem = document.getElementById("mensagem");
const btnCancelar = document.getElementById("cancelar-venda");
const inputQuantidade = document.getElementById("quantidade");

// Carregar Produtos
function carregarProdutos() {
  const produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];
  selectProduto.innerHTML = "";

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
    option.textContent = `${produto.nome} - R$ ${(produto.valor || 0).toFixed(2).replace(".", ",")}`;
    selectProduto.appendChild(option);
  });
}

// Mensagens
function mostrarMensagem(texto, tipo = "sucesso") {
  mensagem.style.display = "block";
  mensagem.textContent = texto;
  mensagem.className = tipo;

  setTimeout(() => {
    mensagem.style.display = "none";
  }, 3000);
}

// Checar Estoque Dísponivel
function estoqueDisponivel(produtoNome) {
  const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];

  const totalEntrada = estoque
    .filter(m => m.produto === produtoNome && m.tipo === "Entrada")
    .reduce((acc, m) => acc + m.quantidade, 0);

  const totalSaida = estoque
    .filter(m => m.produto === produtoNome && m.tipo === "Saída")
    .reduce((acc, m) => acc + m.quantidade, 0);

  return totalEntrada - totalSaida;
}

// Registrar Venda
formVenda.addEventListener("submit", function (e) {
  e.preventDefault();

  const vendas = JSON.parse(sessionStorage.getItem("vendas")) || [];
  const estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];

  const produtoNome = selectProduto.value;
  const quantidade = Number(inputQuantidade.value);

  if (!produtoNome || quantidade <= 0) {
    mostrarMensagem("Preencha todos os campos corretamente.", "erro");
    auditoria.registrar("Erro ao Registrar Venda", 
      `Motivo: Campos inválidos | Produto: ${produtoNome} | Quantidade: ${quantidade}`);
    return;
  }

  const saldo = estoqueDisponivel(produtoNome);

  if (saldo <= 0) {
    mostrarMensagem("Estoque zerado! Não é possível vender.", "erro");
    auditoria.registrar("Erro ao Registrar Venda", 
      `Motivo: Estoque zerado | Produto: ${produtoNome} | Quantidade: ${quantidade}`);
    return;
  }

  if (quantidade > saldo) {
    mostrarMensagem(`Estoque insuficiente! Disponível: ${saldo}`, "erro");
    auditoria.registrar("Erro ao Registrar Venda", 
      `Motivo: Estoque insuficiente | Produto: ${produtoNome} | Quantidade: ${quantidade} | Saldo disponível: ${saldo}`);
    return;
  }

  // Registrar a venda
  const valorUnitario = JSON.parse(sessionStorage.getItem("produtos"))
    .find(p => p.nome === produtoNome)?.valor || 0;

  const novaVenda = {
    id: Date.now(),
    produto: produtoNome,
    quantidade,
    valorUnitario,
    valorTotal: quantidade * valorUnitario,
    data: new Date().toLocaleDateString("pt-BR"),
  };

  vendas.unshift(novaVenda);
  sessionStorage.setItem("vendas", JSON.stringify(vendas));

  // Registrar saída no estoque
  const saida = {
    id: novaVenda.id,
    produto: produtoNome,
    tipo: "Saída",
    quantidade,
    valorUnitario,
    valorTotal: quantidade * valorUnitario,
    data: novaVenda.data,
  };

  estoque.unshift(saida);
  sessionStorage.setItem("estoque", JSON.stringify(estoque));

  if (typeof carregarEstoque === "function") carregarEstoque();

  auditoria.registrar("Registrar Venda", 
    `Produto: ${produtoNome} | Quantidade: ${quantidade} | Valor Unitário: R$ ${valorUnitario.toFixed(2)} | Valor Total: R$ ${(quantidade * valorUnitario).toFixed(2)} | Data: ${novaVenda.data}`);

  mostrarMensagem("Venda registrada com sucesso!", "sucesso");
  formVenda.reset();
  carregarVendas();
});

// Cancelar Venda 
btnCancelar.addEventListener("click", () => {
  if (!selectProduto.value && !inputQuantidade.value) return;
  if (!confirm("Deseja cancelar o preenchimento da venda?")) return;
  formVenda.reset();

  auditoria.registrar("Cancelar Preenchimento", 
    `Produto: ${selectProduto.value} | Quantidade: ${inputQuantidade.value}`);
});

// Cancelar Venda Registrada e Devolver ao Estoque
function cancelarVenda(id) {
  if (!confirm("Tem certeza que deseja cancelar esta venda?")) return;

  let vendas = JSON.parse(sessionStorage.getItem("vendas")) || [];
  let estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];

  // 1. Localiza a venda antes de remover
  const vendaCancelada = vendas.find(v => v.id === id);
  if (!vendaCancelada) {
      alert("Venda não encontrada!");
      return;
  }

  // 2. Remove a venda da lista de vendas
  vendas = vendas.filter(v => v.id !== id);

  // 3. REGRA DE ESTOQUE: Em vez de apenas apagar, vamos adicionar uma linha de "Estorno"
  // ou simplesmente remover a saída original para o saldo voltar ao normal.
  // No seu caso, vamos manter a lógica de remover a movimentação vinculada:
  estoque = estoque.filter(m => m.idVenda === id || m.id !== id);

  // 4. Salva as listas atualizadas
  sessionStorage.setItem("vendas", JSON.stringify(vendas));
  sessionStorage.setItem("estoque", JSON.stringify(estoque));

  // 5. Atualiza as tabelas na tela
  if (typeof carregarEstoque === "function") carregarEstoque();
  if (typeof carregarVendas === "function") carregarVendas();

  // 6. Auditoria detalhada
  auditoria.registrar(
    "Cancelar Venda", 
    `Venda ID ${id} cancelada. Produto: ${vendaCancelada.produto}, Qtd: ${vendaCancelada.quantidade} retornou ao estoque.`
  );

  alert("Venda cancelada com sucesso!");
}

// Paginação
let paginaAtual = 1;
const vendasPorPagina = 10;

function carregarVendas() {
  const vendas = JSON.parse(sessionStorage.getItem("vendas")) || [];
  listaVendas.innerHTML = "";

  if (vendas.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td colspan="6" style="text-align:center; padding:12px; font-weight:bold;">
        Nenhuma venda registrada
      </td>
    `;
    listaVendas.appendChild(tr);
    return; // não precisa renderizar paginação
  }

  const inicio = (paginaAtual - 1) * vendasPorPagina;
  const fim = inicio + vendasPorPagina;
  const vendasPagina = vendas.slice(inicio, fim);

  vendasPagina.forEach((venda) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${venda.produto}</td>
      <td>${venda.quantidade}</td>
      <td>R$ ${venda.valorUnitario.toFixed(2).replace(".", ",")}</td>
      <td>R$ ${venda.valorTotal.toFixed(2).replace(".", ",")}</td>
      <td>${venda.data}</td>
      <td>
        <button class="btn btn-cancelar" onclick="cancelarVenda(${venda.id})">
          Cancelar
        </button>
      </td>
    `;
    listaVendas.appendChild(tr);
  });

  renderizarPaginacao(vendas.length);
}

function renderizarPaginacao(totalVendas) {
  const paginacao = document.getElementById("paginacao");
  paginacao.innerHTML = "";

  const totalPaginas = Math.ceil(totalVendas / vendasPorPagina);

  for (let i = 1; i <= totalPaginas; i++) {
    const btn = document.createElement("button");
    btn.textContent = i;
    btn.className = (i === paginaAtual) ? "ativo" : "";
    btn.addEventListener("click", () => {
      paginaAtual = i;
      carregarVendas();
      auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de vendas`);
    });
    paginacao.appendChild(btn);
  }
}

// Inicialização
carregarProdutos();
carregarVendas();