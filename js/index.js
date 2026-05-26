document.addEventListener("DOMContentLoaded", () => {

  // ✅ Cria usuário administrador padrão dentro do JS
  const admin = {
    nome: "Administrador",
    email: "admin@sistema.com",
    senha: "12345",
    perfil: "Administrador",
    cargo: "Administrador de Sistema",
    status: "Ativo",
    dataCadastro: "19/03/2026"
  };
    // ✅ Inicializa lista de usuários no sessionStorage
  let usuarios = JSON.parse(sessionStorage.getItem("usuarios")) || [];

  // === ✅ Inicialização de Produtos Padrão ===
  let produtos = JSON.parse(sessionStorage.getItem("produtos")) || [];
  if (produtos.length === 0) {
    const produtoInicial = {
      id: Date.now(),
      nome: "Arroz Vasconcelos 5 Kg",
      codigo: "PRD001",
      categoria: "Carboidratos",
      lote: "L-2026",
      vencimento: "2026-12-31",
      valor: 26.90,
      status: "Disponível",
      dataCadastro: "2026-03-19"
    };
    produtos.push(produtoInicial);
    sessionStorage.setItem("produtos", JSON.stringify(produtos));
  }

// === ✅ Inicialização de Fornecedores Padrão ===
  let fornecedores = JSON.parse(sessionStorage.getItem("fornecedores")) || [];
  if (fornecedores.length === 0) {
    const fornecedorInicial = {
      id: Date.now() + 1,
      nome: "Moc Global Ltda",
      cnpj: "52.643.229/0001-48",
      telefone: "(38) 3229-0000",
      email: "moc@global.com",
      endereco: "Av. Industrial, 500, Todos os Santos, Montes Claros MG",
      status: "Ativo",
      dataCadastro: "2026-04-27"
    };
    fornecedores.push(fornecedorInicial);
    sessionStorage.setItem("fornecedores", JSON.stringify(fornecedores));
  }

// === ✅ Inicialização de Estoque Padrão ===
let estoque = JSON.parse(sessionStorage.getItem("estoque")) || [];
if (estoque.length === 0) {
  const movimentacaoInicial = {
    id: Date.now() + 500,
    produto: "Arroz Vasconcelos 5 Kg", // Nome idêntico ao produto
    tipo: "Entrada",
    quantidade: 30, // Exemplo: entraram 10 pacotes
    valorUnitario: 26.90,
    valorTotal: 807.00, // 300 x 26.90
    data: "2026-04-27",
    saldoAtual: 10
  };
  estoque.push(movimentacaoInicial);
  sessionStorage.setItem("estoque", JSON.stringify(estoque));
}

  // Se ainda não existir o admin, adiciona
  const existeAdmin = usuarios.some(u => u.email === admin.email);
  if (!existeAdmin) {
    usuarios.push(admin);
    sessionStorage.setItem("usuarios", JSON.stringify(usuarios));
  }

  // 🔴 CORREÇÃO CRÍTICA: Inicializa o objeto de permissões se ele não existir
  if (!sessionStorage.getItem("permissoesSistema")) {
      const permissoesIniciais = {
          "admin@sistema.com": {
              gerenciar_usuarios: { admin: true, user: false },
              gerenciar_produtos: { admin: true, user: false },
              gerenciar_fornecedores: { admin: true, user: false },
              gerenciar_vendas: { admin: true, user: false },
              gerenciar_estoque: { admin: true, user: false },
              acesso_aos_relatorios: { admin: true, user: false },
              acesso_as_configuracoes: { admin: true, user: false },
              acesso_ao_suporte_tecnico: { admin: true, user: false }
          }
      };
      sessionStorage.setItem("permissoesSistema", JSON.stringify(permissoesIniciais));
  }

  // ✅ Limpa sessão antiga ao entrar na página de login
  sessionStorage.removeItem(auditoria.CHAVE_SESSAO);

  // 🔹 Remove usuário de sessões ativas ao entrar na página de login
  const sessoesAtivas = JSON.parse(sessionStorage.getItem("sessoesAtivas")) || {};
  Object.keys(sessoesAtivas).forEach(email => {
    const sessao = sessoesAtivas[email];
    if (sessao?.idSessao) delete sessoesAtivas[email];
  });
  sessionStorage.setItem("sessoesAtivas", JSON.stringify(sessoesAtivas));

  const formLogin = document.getElementById("form-login");
  const usuarioInput = document.getElementById("usuario");
  const senhaInput = document.getElementById("senha");
  const lembrarCheck = document.getElementById("lembrar");

  function detectarSistema() {
      const ua = navigator.userAgent;
      if (ua.includes("Windows NT 10.0")) return "Windows 10/11";
      if (ua.includes("Windows NT 6.3")) return "Windows 8.1";
      if (ua.includes("Windows NT 6.2")) return "Windows 8";
      if (ua.includes("Windows NT 6.1")) return "Windows 7";
      if (ua.includes("Mac OS X")) return "Mac OS";
      if (ua.includes("Linux")) return "Linux";
      if (/Android/.test(ua)) return "Android";
      if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
      return ua;
  }

  if (formLogin) {
    formLogin.addEventListener("submit", (e) => {
      e.preventDefault();

      const usuarioDigitado = usuarioInput.value.trim();
      const senhaDigitada = senhaInput.value.trim();

      const usuarios = JSON.parse(sessionStorage.getItem("usuarios")) || [];
      const usuarioNormalizado = usuarioDigitado.toLowerCase();

      const encontrado = usuarios.find(
        (u) =>
          (u.nome.toLowerCase() === usuarioNormalizado ||
            u.email.toLowerCase() === usuarioNormalizado) &&
          u.senha === senhaDigitada
      );

      if (encontrado) {
        const idSessao = crypto.randomUUID();
        const dispositivo = detectarSistema();
        const dataLogin = new Date().toLocaleString("pt-BR");

        const sessoesAtivas = JSON.parse(sessionStorage.getItem("sessoesAtivas")) || {};
        const sessaoAnterior = sessoesAtivas[encontrado.email];

        if (sessaoAnterior && sessaoAnterior.idSessao !== idSessao) {
            auditoria.registrar(
                "Sessão Encerrada por Novo Login",
                `Novo login em ${dataLogin}.\nDispositivo anterior: ${sessaoAnterior.dispositivo}`,
                encontrado.nome,
                encontrado.email
            );
        }

        sessoesAtivas[encontrado.email] = {
            idSessao,
            dispositivo,
            dataLogin
        };
        sessionStorage.setItem("sessoesAtivas", JSON.stringify(sessoesAtivas));

        auditoria.registrar(
            "Login Realizado",
            `Usuário ${encontrado.nome} logou com sucesso em ${dataLogin} usando ${dispositivo}`,
            encontrado.nome,
            encontrado.email
        );

        sessionStorage.setItem(auditoria.CHAVE_SESSAO, JSON.stringify({
          usuario: encontrado.nome,
          email: encontrado.email,
          perfil: encontrado.perfil,
          status: encontrado.status,
          horaLogin: new Date().toISOString(),
          idSessao,
          dispositivo,
          dataLogin
        }));

        if (lembrarCheck.checked) {
          sessionStorage.setItem("usuarioLembrado", usuarioDigitado);
        } else {
          sessionStorage.removeItem("usuarioLembrado");
        }

        window.location.href = "dashboard.html";

      } else {
        auditoria.registrar("Falha de Login", `Tentativa inválida: "${usuarioDigitado}"`);
        alert("Usuário ou senha inválidos.");
      }
    });
  }
});

