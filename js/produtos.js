/* ===== Cadastro de Produto ===== */
document.addEventListener("DOMContentLoaded", () => {
  const formProduto = document.getElementById("form-produto");
  const campoQuantidade = document.getElementById("quantidade");
  const campoValor = document.getElementById("valor");

  function mostrarMensagem(texto, tipo = "info") {
    const divMsg = document.createElement("div");
    divMsg.className = `mensagem mensagem-${tipo}`;
    divMsg.textContent = texto;
    divMsg.style.position = "fixed";
    divMsg.style.top = "50%";
    divMsg.style.left = "50%";
    divMsg.style.transform = "translate(-50%, -50%)";
    divMsg.style.zIndex = "9999";
    document.body.appendChild(divMsg);
    setTimeout(() => divMsg.remove(), 3000);
  }

  if (formProduto) {
    formProduto.addEventListener("submit", (e) => {
      e.preventDefault();

      const nome = document.getElementById("nome").value.trim();
      const codigo = document.getElementById("codigo").value.trim();
      const categoria = document.getElementById("categoria").value.trim();
      const lote = document.getElementById("lote").value.trim();
      const vencimento = document.getElementById("vencimento").value;
      const quantidade = campoQuantidade.value.trim();

      // Converte valor direto do input
      const valorNumerico = parseFloat(
        campoValor.value.replace(/[^\d,.-]/g, "").replace(",", ".")
      );

      if (!/^\d+$/.test(quantidade)) {
        mostrarMensagem("A quantidade deve ser um número inteiro.", "erro");
        return;
      }

      if (isNaN(valorNumerico)) {
        mostrarMensagem("O valor deve ser um número válido.", "erro");
        return;
      }

      if (!nome || !codigo || !categoria || !lote || !vencimento) {
        mostrarMensagem("Por favor, preencha todos os campos.", "erro");
        return;
      }

      const produto = {
        id: Date.now(),
        nome,
        codigo,
        categoria,
        lote,
        vencimento,
        valor: valorNumerico,
        status: Number(quantidade) > 0 ? "Disponível" : "Indisponível",
        dataCadastro: new Date().toISOString().split("T")[0]
      };

      // ✅ Agora usando sessionStorage
      let produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];
      produtos.push(produto);
      sessionStorage.setItem("produtos", JSON.stringify(produtos));

      // Registrar entrada automática no estoque se houver quantidade
      if (Number(quantidade) > 0) {
        let estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];

        const data = new Date();
        const dataFormatada = `${String(data.getDate()).padStart(2, "0")}/${String(data.getMonth()+1).padStart(2,"0")}/${data.getFullYear()}`;

        const movimentacaoInicial = {
          id: Date.now() + 1, // evita conflito com ID do produto
          produto: nome,
          tipo: "Entrada",
          quantidade: Number(quantidade),
          valorUnitario: valorNumerico,
          valorTotal: Number(quantidade) * valorNumerico,
          data: dataFormatada
        };

        estoque.push(movimentacaoInicial);
        sessionStorage.setItem("estoque", JSON.stringify(estoque));

        // Auditoria da entrada automática
        auditoria.registrar(
          "Entrada Inicial Automática",
          `Produto ${nome} entrou no estoque com ${quantidade} unidades`
        );
      }

      mostrarMensagem("Produto cadastrado com sucesso!", "sucesso");

      // ✅ Auditoria de cadastro
      auditoria.registrar(
        "Produto cadastrado",
        `Produto: "${produto.nome}" cadastrado com código: ${produto.codigo}, categoria: ${produto.categoria}, lote: ${produto.lote}, vencimento: ${produto.vencimento}, valor: ${produto.valor}, status: ${produto.status}`
      );

      formProduto.reset();
    });
  }

  // Máscara quantidade
  if (campoQuantidade) {
    campoQuantidade.addEventListener("input", () => {
      campoQuantidade.value = campoQuantidade.value.replace(/\D/g, "");
    });
  }

  // Máscara valor (corrigida)
  if (campoValor) {
    campoValor.addEventListener("input", () => {
      let valor = campoValor.value.replace(/\D/g, ""); // remove tudo que não é número
      if (valor) {
        const valorNumerico = (parseInt(valor, 10) / 100).toFixed(2);
        campoValor.dataset.valorNumerico = valorNumerico;

        let exibicao = valorNumerico.replace(".", ",");
        exibicao = exibicao.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        campoValor.value = "R$ " + exibicao;
      } else {
        campoValor.dataset.valorNumerico = "";
        campoValor.value = "";
      }
    });
  }
});