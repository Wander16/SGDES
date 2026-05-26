    // Exibe o nome do usuário logado no elemento HTML correspondente
    function exibirNomeUsuario() {
    const sessaoSalva = sessionStorage.getItem(auditoria.CHAVE_SESSAO);
    if (!sessaoSalva) return;

    const dadosSessao = JSON.parse(sessaoSalva);
    const elementoNome = document.getElementById("nome-usuario-logado");

    if (elementoNome) {
        // Tenta pegar o nome salvo ou o perfil (Administrador/Usuario) como reserva
        const nomeParaExibir = dadosSessao.usuario || dadosSessao.perfil || "Usuário";
        elementoNome.textContent = nomeParaExibir;
    }
}
    
    // Função para restringir o menu baseado nas permissões do usuário logado
    function aplicarPermissoesMenu() {
    // ✅ Padronizado para usar a chave correta da sessão
    const sessaoSalva = sessionStorage.getItem(auditoria.CHAVE_SESSAO);
    if (!sessaoSalva) return;

    const dadosSessao = JSON.parse(sessaoSalva);
    const emailLogado = (dadosSessao.email || "").toLowerCase();
    const perfilLogado = dadosSessao.perfil; // "Administrador" ou "Usuario"

    if (emailLogado === "admin@sistema.com" || perfilLogado === "Administrador") return;

    const permissoesSistema = JSON.parse(sessionStorage.getItem("permissoesSistema")) || {};
    const permissoesUsuario = permissoesSistema[emailLogado];

    if (!permissoesUsuario) return;

    const mapaMenu = {
    gerenciar_usuarios: "menu-usuarios",
    gerenciar_produtos: "menu-produtos",
    gerenciar_fornecedores: "menu-fornecedores",
    gerenciar_vendas: "menu-vendas",
    gerenciar_estoque: "menu-estoque",
    acesso_aos_relatorios: "menu-relatorios",
    acesso_as_configuracoes: "menu-configuracoes",
    acesso_ao_suporte_tecnico: "menu-suporte"
};


    Object.keys(mapaMenu).forEach(chavePermissao => {
        const elementoLI = document.getElementById(mapaMenu[chavePermissao]);
        if (elementoLI) {
            const tipoAcesso = (perfilLogado === "Administrador") ? "admin" : "user";
            const temPermissao = permissoesUsuario[chavePermissao]?.[tipoAcesso];
            if (temPermissao === false) {
                elementoLI.style.display = "none";
            }
        }
    });
}

// Chame a função dentro do DOMContentLoaded existente
document.addEventListener("DOMContentLoaded", () => {
    aplicarPermissoesMenu();
    exibirNomeUsuario();
});

// Função de logout no escopo global
function sair() {
    const sessao = auditoria.getSessao();
    if (!sessao) {
        alert("Você saiu do sistema."); 
        window.location.href = "index.html";
        return;
    }

    auditoria.registrar(
        "Logout Manual",
        `Usuário ${sessao.usuario} saiu do sistema pelo botão Sair.`,
        sessao.usuario,
        sessao.email
    );

    // ✅ Padronizado: remove apenas a chave correta
    sessionStorage.removeItem(auditoria.CHAVE_SESSAO);

    alert("Você saiu do sistema.");
    window.location.href = "index.html";
}

// Registrar acesso ao Dashboard
document.addEventListener("DOMContentLoaded", () => {
  auditoria.registrar("Acesso ao Dashboard", "Usuário entrou na página principal");
});

// Verificação de sessão e auditoria de cliques
document.addEventListener("DOMContentLoaded", () => {
  const sessao = sessionStorage.getItem(auditoria.CHAVE_SESSAO);
  if (!sessao) {
    window.location.href = "index.html";
    return;
  }

  document.querySelectorAll(".menu a").forEach(link => {
    link.addEventListener("click", () => {
      const destino = link.getAttribute("href");
      auditoria.registrar("Acesso a página", `Usuário clicou em: ${destino}`);
    });
  });

  const TEMPO_LIMITE = 10 * 60 * 1000;
  let timer;

  function resetarTimer() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // ✅ Padronizado: remove a chave correta
      sessionStorage.removeItem(auditoria.CHAVE_SESSAO);

      alert("Sessão expirada por inatividade.");
      window.location.href = "index.html";
    }, TEMPO_LIMITE);
  }

  ["click", "mousemove", "keydown"].forEach(evt => {
    document.addEventListener(evt, resetarTimer);
  });

  resetarTimer();
});
