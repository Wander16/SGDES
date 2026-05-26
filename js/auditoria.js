window.auditoria = {
    CHAVE_LOGS: "logsSistema",
    CHAVE_SESSAO: "sessaoAtual",

    getSessao() {
        try {
            // Alterado para sessionStorage
            return JSON.parse(sessionStorage.getItem(this.CHAVE_SESSAO));
        } catch { 
            return null; 
        }
    },

    registrar(acao, detalhes = "", usuarioParam = null, emailParam = null) {
        try {
            const sessao = this.getSessao();
            const usuario = usuarioParam || sessao?.usuario || "Sistema/Anônimo";
            const email = emailParam || sessao?.email || "N/A";

            // Alterado para sessionStorage
            const logs = JSON.parse(sessionStorage.getItem(this.CHAVE_LOGS)) || [];

            logs.unshift({
                usuario,
                email,
                acao,
                detalhes: detalhes || `Ação em "${document.title}"`,
                dataHora: new Date().toLocaleString("pt-BR")
            });

            if (logs.length > 500) logs.pop();

            // Alterado para sessionStorage
            sessionStorage.setItem(this.CHAVE_LOGS, JSON.stringify(logs));
        } catch (e) {
            console.error("Erro ao salvar log:", e);
        }
    }
};

const auditoria = window.auditoria;

// ------------------------------
// Visualização da auditoria
// ------------------------------
function carregarauditoria(pagina = 1, registrosPorPagina = 10, logsParaExibir = null) {
    const tabelaBody = document.querySelector("#tabela-auditoria tbody");
    const containerPaginacao = document.getElementById("paginacao");
    
    if (!tabelaBody) return;

    // Alterado para sessionStorage no fallback
    const logs = logsParaExibir || JSON.parse(sessionStorage.getItem(auditoria.CHAVE_LOGS)) || [];
    tabelaBody.innerHTML = "";

    const inicio = (pagina - 1) * registrosPorPagina;
    const logsPagina = logs.slice(inicio, inicio + registrosPorPagina);

    logsPagina.forEach(log => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${log.dataHora}</td>
            <td><strong>${log.usuario}</strong></td>
            <td>${log.email}</td>
            <td><span class="badge">${log.acao}</span></td>
            <td><small>${log.detalhes}</small></td>
        `;
        tabelaBody.appendChild(tr);
    });

    if (containerPaginacao) {
        containerPaginacao.innerHTML = "";
        const totalPaginas = Math.ceil(logs.length / registrosPorPagina);
        
        if (totalPaginas > 1) { 
            for (let i = 1; i <= totalPaginas; i++) {
                const btn = document.createElement("button");
                btn.textContent = i;
                btn.className = i === pagina ? "ativo" : "";
                
                btn.onclick = () => {
                    auditoria.registrar(
                        "Página alterada", 
                        `Usuário acessou a página ${i} da listagem de auditoria`
                    );
                    carregarauditoria(i, registrosPorPagina, logsParaExibir);
                };

                containerPaginacao.appendChild(btn);
            }
        }
    }
}

// Variável global para rastrear o que está sendo filtrado
let logsFiltradosAtuais = null;

document.addEventListener("DOMContentLoaded", () => {
    const inputFiltro = document.getElementById("filtro-auditoria");

    if (inputFiltro) {
        inputFiltro.addEventListener("input", function() {
            const termo = this.value.toLowerCase().trim();
            // Alterado para sessionStorage
            const logsTotais = JSON.parse(sessionStorage.getItem(auditoria.CHAVE_LOGS)) || [];
            
            if (termo === "") {
                logsFiltradosAtuais = null;
                carregarauditoria(1); 
                return;
            }

            logsFiltradosAtuais = logsTotais.filter(log => {
                return (log.usuario || "").toLowerCase().includes(termo) ||
                       (log.email || "").toLowerCase().includes(termo) ||
                       (log.acao || "").toLowerCase().includes(termo) ||
                       (log.detalhes || "").toLowerCase().includes(termo) ||
                       (log.dataHora || "").includes(termo);
            });

            carregarauditoria(1, 10, logsFiltradosAtuais);
        });
    }
});

// ------------------------------
// Monitoramento
// ------------------------------
(function iniciarMonitoramentoRestrito() {

    window.__navegandoInternamente = false;

    document.addEventListener("click", function (e) {
        const link = e.target.closest("a");
        if (link && link.href) {
            window.__navegandoInternamente = true;
        }
    });

    window.addEventListener("load", () => {
        const navEntry = performance.getEntriesByType("navigation")[0];

        if (navEntry?.type === "reload") {
            sessionStorage.setItem("foiReload", "true");

            auditoria.registrar(
                "Página Atualizada",
                `Usuário atualizou a página: ${document.title}`
            );
        } else {
            // Alterado para sessionStorage
            const ultimoLog = (JSON.parse(sessionStorage.getItem(auditoria.CHAVE_LOGS)) || [])[0];

            if (!(ultimoLog && ultimoLog.acao === "Acesso" && ultimoLog.detalhes.includes(document.title))) {
                auditoria.registrar(
                    "Acesso",
                    `Usuário acessou a página: ${document.title}`
                );
            }
        }

        if (typeof carregarauditoria === "function") carregarauditoria();
    });

    function verificarSessaoUnica() {
        const sessao = auditoria.getSessao();
        if (!sessao?.idSessao) return;

        // Alterado para sessionStorage
        const sessoesAtivas = JSON.parse(sessionStorage.getItem("sessoesAtivas")) || {};
        const registroAtivo = sessoesAtivas[sessao.email];
        if (!registroAtivo) return;

        if (registroAtivo.idSessao !== sessao.idSessao) {
            auditoria.registrar(
                "Logout por Novo Login",
                `Sessão encerrada porque o usuário logou em outro dispositivo.`,
                sessao.usuario,
                sessao.email
            );
            // Alterado para sessionStorage
            sessionStorage.removeItem(auditoria.CHAVE_SESSAO);
            alert("Sua sessão foi encerrada porque você realizou login em outro dispositivo.");
            window.location.href = "index.html";
        }
    }
    setInterval(verificarSessaoUnica, 3000);

    window.sair = function () {
        const sessao = auditoria.getSessao();
        if (!sessao) return;

        window.__navegandoInternamente = true;

        auditoria.registrar(
            "Logout Manual",
            `Usuário ${sessao.usuario} saiu do sistema pelo botão Sair.`,
            sessao.usuario,
            sessao.email
        );

        // Alterado para sessionStorage
        const sessoesAtivas = JSON.parse(sessionStorage.getItem("sessoesAtivas")) || {};
        delete sessoesAtivas[sessao.email];
        sessionStorage.setItem("sessoesAtivas", JSON.stringify(sessoesAtivas));

        sessionStorage.removeItem(auditoria.CHAVE_SESSAO);

        window.location.href = "index.html";
    };

    window.addEventListener("beforeunload", function () {
        const sessao = auditoria.getSessao();
        if (!sessao) return;

        if (window.__navegandoInternamente || window.__bloqueioAcesso) return;
        if (window.location.pathname.includes("index.html") || document.title.includes("Login")) return;
        if (sessionStorage.getItem("foiReload") === "true") {
            sessionStorage.removeItem("foiReload");
            return;
        }

        auditoria.registrar(
            "Saída do Sistema",
            `Usuário ${sessao.usuario} fechou o sistema na página: ${document.title}`,
            sessao.usuario,
            sessao.email
        );
    });

    // Sincronização entre abas no SessionStorage é limitada, 
    // mas mantido o listener caso utilize eventos customizados.
    window.addEventListener("storage", function (event) {
        if (event.key === auditoria.CHAVE_SESSAO && event.newValue === null) {
            window.__navegandoInternamente = true;
            alert("Sua sessão foi encerrada em outra aba.");
            window.location.href = "index.html";
        }
    });

    (function monitorarInatividade() {
        if (window.location.pathname.includes("index.html") || document.title.includes("Login")) return;
        if (!auditoria.getSessao()) return;

        const TEMPO_LIMITE_MS = 5 * 60 * 1000; 
        const AVISO_MS = 1 * 60 * 1000; 
        let timeoutLogout, timeoutAviso;

        const modalAviso = document.createElement("div");
        modalAviso.style.position = "fixed";
        modalAviso.style.top = "0";
        modalAviso.style.left = "0";
        modalAviso.style.width = "100%";
        modalAviso.style.height = "100%";
        modalAviso.style.backgroundColor = "rgba(0,0,0,0.6)";
        modalAviso.style.display = "none";
        modalAviso.style.justifyContent = "center";
        modalAviso.style.alignItems = "center";
        modalAviso.style.zIndex = "9999";
        modalAviso.style.fontFamily = "Arial, sans-serif";
        modalAviso.style.transition = "opacity 0.3s ease";

        modalAviso.innerHTML = `
          <div style="background:#fff;padding:30px;border-radius:12px;text-align:center;max-width:350px;box-shadow:0 0 15px rgba(0,0,0,0.3);">
              <h2 style="margin-top:0;color:#333;">Atenção!</h2>
              <p>Você está inativo. Você será desconectado em <span id="contador">60</span> segundos.</p>
              <div style="margin-top:20px;">
                <button id="btnContinuar" style="padding:8px 15px;margin-right:10px;background:#4CAF50;color:#fff;border:none;border-radius:5px;cursor:pointer;">Continuar</button>
                <button id="btnSair" style="padding:8px 15px;background:#f44336;color:#fff;border:none;border-radius:5px;cursor:pointer;">Sair</button>
              </div>
              <div style="margin-top:15px;font-size:12px;color:#666;">Clique em "Continuar" para manter sua sessão ativa.</div>
          </div>
        `;

        document.body.appendChild(modalAviso);

        function mostrarAviso() {
            let contador = AVISO_MS / 1000;
            modalAviso.style.display = "flex";
            modalAviso.style.opacity = "0";
            setTimeout(() => modalAviso.style.opacity = "1", 10);

            const contadorElem = modalAviso.querySelector("#contador");
            contadorElem.textContent = contador;

            const intervalo = setInterval(() => {
                contador--;
                contadorElem.textContent = contador;
                if (contador <= 0) {
                    clearInterval(intervalo);
                    modalAviso.style.opacity = "0";
                    setTimeout(() => modalAviso.style.display = "none", 300);
                    executarLogout("Logout automático por inatividade");
                }
            }, 1000);

            modalAviso.querySelector("#btnContinuar").onclick = () => {
                clearInterval(intervalo);
                modalAviso.style.opacity = "0";
                setTimeout(() => modalAviso.style.display = "none", 300);
                resetarTimer();
            };

            modalAviso.querySelector("#btnSair").onclick = () => {
                clearInterval(intervalo);
                modalAviso.style.opacity = "0";
                setTimeout(() => modalAviso.style.display = "none", 300);
                executarLogout("Logout voluntário");
            };
        }

        function executarLogout(motivo) {
            const sessao = auditoria.getSessao();
            const usuario = sessao?.usuario || "Desconhecido";
            const email = sessao?.email || "N/A";

            auditoria.registrar(motivo, `Usuário ${usuario} (${email}) foi deslogado`);

            // Alterado para sessionStorage
            sessionStorage.removeItem(auditoria.CHAVE_SESSAO);
            window.location.href = "index.html";
        }

        function resetarTimer() {
            clearTimeout(timeoutLogout);
            clearTimeout(timeoutAviso);
            timeoutAviso = setTimeout(mostrarAviso, TEMPO_LIMITE_MS - AVISO_MS);
            timeoutLogout = setTimeout(() => executarLogout("Logout automático por inatividade"), TEMPO_LIMITE_MS);
        }

        ["click", "mousemove", "keydown", "scroll", "touchstart"].forEach(evento => {
            document.addEventListener(evento, resetarTimer);
        });

        window.addEventListener("load", resetarTimer);
    })();

    (function monitorarHeartbeat() {
        const INTERVALO = 5000; 
        const LIMITE = 15000;   

        function atualizarHeartbeat() {
            const sessao = auditoria.getSessao();
            if (!sessao?.idSessao) return;

            // Alterado para sessionStorage
            const heartbeats = JSON.parse(sessionStorage.getItem("heartbeats")) || {};
            heartbeats[sessao.idSessao] = Date.now();
            sessionStorage.setItem("heartbeats", JSON.stringify(heartbeats));
        }

        function verificarSessaoAnterior() {
            const sessao = auditoria.getSessao();
            if (!sessao?.idSessao) return;

            // Alterado para sessionStorage
            const heartbeats = JSON.parse(sessionStorage.getItem("heartbeats")) || {};
            const ultimo = heartbeats[sessao.idSessao];

            if (!ultimo) return;

            if (Date.now() - ultimo > LIMITE) {
                auditoria.registrar(
                    "Sessão Encerrada Inesperadamente",
                    `Sessão anterior do usuário ${sessao.usuario} foi encerrada inesperadamente.`,
                    sessao.usuario,
                    sessao.email
                );
            }
        }

        function limparAntigos() {
            const TEMPO_MAX = 60 * 60 * 1000; 
            // Alterado para sessionStorage
            const heartbeats = JSON.parse(sessionStorage.getItem("heartbeats")) || {};
            const agora = Date.now();

            for (const id in heartbeats) {
                if (agora - heartbeats[id] > TEMPO_MAX) {
                    delete heartbeats[id];
                }
            }

            sessionStorage.setItem("heartbeats", JSON.stringify(heartbeats));
        }

        window.addEventListener("load", () => {
            atualizarHeartbeat();
            verificarSessaoAnterior();
        });

        setInterval(atualizarHeartbeat, INTERVALO);
        setInterval(limparAntigos, 60000);
    })();

})();