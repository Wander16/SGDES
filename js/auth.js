/**
 * SISTEMA DE AUTENTICAÇÃO UNIFICADO (Versão Session Storage)
 * Validação de Permissões + Trava Visual + Remoção de Elementos
 */
(function() {
    // --- 1. TRAVA VISUAL IMEDIATA ---
    // Esconde botões críticos via CSS antes da página carregar totalmente
    const travaVisual = document.createElement('style');
    travaVisual.id = "trava-seguranca-visual";
    travaVisual.innerHTML = `
        .excluir, .btn-admin-only, #btn-limpar-auditoria, .btn-deletar, .acao-perigosa { 
            display: none !important; 
        }
    `;
    document.head.appendChild(travaVisual);

    // --- 2. RECUPERAÇÃO DA SESSÃO ---
    const chaveSessao = window.auditoria?.CHAVE_SESSAO || "sessaoUsuario";
    const sessaoSalva = sessionStorage.getItem(chaveSessao);
    
    if (!sessaoSalva) {
        window.location.href = "index.html";
        return;
    }

    const sessao = JSON.parse(sessaoSalva);
    const emailLogado = (sessao.email || "").toLowerCase();
    const perfilLogado = sessao.perfil; // "Administrador" ou "Usuario"

    // --- 3. VERIFICAÇÃO DE ACESSO À PÁGINA ---
    const caminho = window.location.pathname.toLowerCase();
    
    // Mapeamento de termos na URL para chaves no objeto de permissões
    const regras = [
        { termo: "dashboard", chave: "dashboard" },
        { termo: "relatorios", chave: "acesso_aos_relatorios" },
        { termo: "configuracoes", chave: "acesso_as_configuracoes" },
        { termo: "usuarios", chave: "gerenciar_usuarios" },
        { termo: "produtos", chave: "gerenciar_produtos" },
        { termo: "fornecedores", chave: "gerenciar_fornecedores" },
        { termo: "vendas", chave: "gerenciar_vendas" },
        { termo: "estoque", chave: "gerenciar_estoque" },
        { termo: "suporte", chave: "acesso_ao_suporte_tecnico" }
    ];

    const regraAtiva = regras.find(r => caminho.includes(r.termo));

    // Se for Administrador, libera tudo imediatamente
    if (perfilLogado === "Administrador") {
        const trava = document.getElementById("trava-seguranca-visual");
        if (trava) trava.remove();
        console.log("Acesso total concedido ao Administrador.");
    } 
    // Se for Usuário Comum, valida as permissões do Session Storage
    else if (regraAtiva) {
        const permissoesSistema = JSON.parse(sessionStorage.getItem("permissoesSistema")) || {};
        const minhasPermissoes = permissoesSistema[emailLogado];

        // No seu padrão, verificamos o campo .user para usuários comuns
        const temAcesso = minhasPermissoes && minhasPermissoes[regraAtiva.chave]?.user;

        if (!temAcesso) {
            // Limpa o HTML para não vazar informações antes do redirecionamento
            document.documentElement.innerHTML = ""; 

            if (window.auditoria && typeof window.auditoria.registrar === "function") {
                window.auditoria.registrar(
                    "Acesso Negado", 
                    `Tentou acessar ${regraAtiva.termo} sem permissão.`,
                    sessao.usuario,
                    sessao.email
                );
            }

            alert("⚠️ Acesso Negado! Seu perfil de " + perfilLogado + " não tem permissão para esta área.");
            window.location.href = "dashboard.html";
            return;
        }

        // --- 4. PROTEÇÃO DO DOM (Pós-carregamento) ---
        // Se ele tem acesso à página mas NÃO é admin, removemos os botões de exclusão fisicamente
        document.addEventListener("DOMContentLoaded", () => {
            document.querySelectorAll(".excluir, .btn-admin-only, #btn-limpar-auditoria, .btn-deletar").forEach(el => {
                el.remove();
            });
            console.log("Elementos restritos removidos para o perfil Usuário.");
        });
    }

    // Notifica outros scripts que a validação terminou
    document.dispatchEvent(new CustomEvent("permissoesCarregadas"));

})();