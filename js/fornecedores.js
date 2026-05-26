// ===== Cadastro de Fornecedor =====
document.addEventListener("DOMContentLoaded", () => {
  const formFornecedor = document.getElementById("form-fornecedor");

  // Função para gerar data no formato DD/MM/AAAA
  function gerarDataCadastro() {
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, "0");
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const ano = hoje.getFullYear();
    return `${dia}/${mes}/${ano}`;
  }

  if (formFornecedor) {
    formFornecedor.addEventListener("submit", (e) => {
      e.preventDefault();

      const nome = document.getElementById("nome").value.trim();
      const cnpjEntrada = document.getElementById("cnpj").value.trim();
      const telefoneEntrada = document.getElementById("telefone").value.trim();
      const email = document.getElementById("email").value.trim();
      const endereco = document.getElementById("endereco").value.trim();
      const status = document.getElementById("status").value;

      // Validações
      if (!validarCNPJ(cnpjEntrada)) {
        mostrarMensagem("CNPJ inválido!", "erro");
        return;
      }
      if (!validarTelefone(telefoneEntrada)) {
        mostrarMensagem("Telefone inválido! Deve ter 10 ou 11 dígitos.", "erro");
        return;
      }
      if (!nome || !email || !endereco) {
        mostrarMensagem("Por favor, preencha todos os campos.", "erro");
        return;
      }

      // Padroniza dados
      const cnpj = aplicarMascaraCNPJ(cnpjEntrada);
      const telefone = aplicarMascaraTelefone(telefoneEntrada);

      // Busca e verifica duplicidade
      let fornecedores = JSON.parse(sessionStorage.getItem("fornecedores")) || [];
      const duplicado = fornecedores.some(f => f.cnpj === cnpj);
      if (duplicado) {
        mostrarMensagem("Já existe fornecedor com este CNPJ!", "erro");
        return;
      }

      // 👉 Data de cadastro automática
      const dataCadastro = gerarDataCadastro();

      // Salva
      fornecedores.push({ nome, cnpj, telefone, email, endereco, status, dataCadastro });
      sessionStorage.setItem("fornecedores", JSON.stringify(fornecedores));

      auditoria.registrar(
        "Cadastro de Fornecedor",
        `Fornecedor: "${nome}" cadastrado com CNPJ: ${cnpj}, telefone: ${telefone}, email: "${email}", endereço: ${endereco}, status: ${status}`
      );

      // Mensagem verde de sucesso
      mostrarMensagem("Fornecedor cadastrado com sucesso!", "sucesso");

      // 👉 Limpa automaticamente o formulário
      formFornecedor.reset();
    });
  }
});

// ===== Funções auxiliares =====
function aplicarMascaraCNPJ(input) {
  let valor = String(input.value || input).replace(/\D/g, "");
  if (valor.length > 14) valor = valor.slice(0, 14);
  const formatado = valor.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (typeof input === "object") input.value = formatado || valor;
  return formatado || valor;
}

function validarCNPJ(cnpj) {
  cnpj = String(cnpj).replace(/\D/g, "");
  if (cnpj.length !== 14) return false;
  if (/^(\d)\1+$/.test(cnpj)) return false;
  let tamanho = 12, numeros = cnpj.substring(0, tamanho), soma = 0, pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }
  let resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
  if (resultado !== parseInt(cnpj.charAt(12), 10)) return false;
  tamanho = 13; numeros = cnpj.substring(0, tamanho); soma = 0; pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }
  resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
  return resultado === parseInt(cnpj.charAt(13), 10);
}

function aplicarMascaraTelefone(input) {
  let valor = String(input.value || input).replace(/\D/g, "");
  if (valor.length > 11) valor = valor.slice(0, 11);
  let formatado = valor;
  if (valor.length === 11) {
    formatado = valor.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  } else if (valor.length === 10) {
    formatado = valor.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  }
  if (typeof input === "object") input.value = formatado;
  return formatado;
}

function validarTelefone(telefone) {
  const nums = String(telefone).replace(/\D/g, "");
  return nums.length === 10 || nums.length === 11;
}

// ===== Função de mensagens =====
function mostrarMensagem(texto, tipo) {
  let el = document.getElementById("mensagem");
  if (!el) {
    el = document.createElement("div");
    el.id = "mensagem";
    document.body.appendChild(el);
  }

  el.className = "";
  el.classList.add(tipo);
  el.textContent = texto;
  el.style.display = "block";

  setTimeout(() => {
    el.style.display = "none";
    el.className = "";
    el.textContent = "";
  }, 3000);
}