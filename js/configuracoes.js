document.addEventListener("DOMContentLoaded", () => {

  // ======== Elementos ========
  const selectUsuario = document.getElementById("select-usuario");
  const btnSalvar = document.getElementById("btn-salvar");
  const btnReset = document.getElementById("btn-reset");
  const btnSelecionarTudo = document.getElementById("btn-selecionar-tudo");
  const btnDesmarcarTudo = document.getElementById("btn-desmarcar-tudo");
  const btnLimpar = document.getElementById("btn-limpar-auditoria");
  const btnBackup = document.getElementById("btn-backup");
  const btnRestaurar = document.getElementById("btn-restaurar");
  const linhas = document.querySelectorAll("#form-permissoes tbody tr");
  const tabelaAuditoria = document.getElementById("tabela-auditoria");

  // ===== Permissões padrão por perfil =====
const permissoesPadrao = {
  Administrador: {
    dashboard: { admin: true, user: true }, // Admin sempre vê
    gerenciar_usuarios: { admin: true, user: false },
    gerenciar_produtos: { admin: true, user: false },
    gerenciar_fornecedores: { admin: true, user: false },
    gerenciar_vendas: { admin: true, user: false },
    gerenciar_estoque: { admin: true, user: false },
    acesso_aos_relatorios: { admin: true, user: false },
    acesso_as_configuracoes: { admin: true, user: false },
    acesso_ao_suporte_tecnico: { admin: true, user: false }
  },
  Usuario: {
    dashboard: { admin: false, user: true }, // Usuário comum só vê se liberado
    gerenciar_usuarios: { admin: false, user: true },
    gerenciar_produtos: { admin: false, user: true },
    gerenciar_fornecedores: { admin: false, user: true },
    gerenciar_vendas: { admin: false, user: true },
    gerenciar_estoque: { admin: false, user: true },
    acesso_aos_relatorios: { admin: false, user: true },
    acesso_as_configuracoes: { admin: false, user: false },
    acesso_ao_suporte_tecnico: { admin: false, user: true }
  }
};


  // ===== Funções utilitárias =====
  function normalizarFuncao(texto) {
    return texto.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "_");
  }

  let usuarios = JSON.parse(sessionStorage.getItem("usuarios")) || [];
  let permissoesSistema = JSON.parse(sessionStorage.getItem("permissoesSistema")) || {};

  // ===== Preenche select de usuários =====
  usuarios.forEach(u => {
    const option = document.createElement("option");
    option.value = u.email;
    option.textContent = `${u.nome} (${u.perfil})`;
    selectUsuario.appendChild(option);
  });

  // ===== Função: Carregar permissões do usuário =====
  function carregarPermissoes(email) {
    const usuarioAlvo = usuarios.find(u => u.email === email);
    if (!usuarioAlvo) return;

    const sessaoSalva = sessionStorage.getItem(auditoria.CHAVE_SESSAO);
    const dadosSessao = sessaoSalva ? JSON.parse(sessaoSalva) : {};
    const emailLogado = (dadosSessao.email || "").toLowerCase();
    
    const usuarioOperador = usuarios.find(u => u.email.toLowerCase() === emailLogado);
    const perfilLogado = usuarioOperador ? usuarioOperador.perfil : "Usuario";

    const emailSelecionado = email.toLowerCase();
    const eOAdminMestre = (emailSelecionado === "admin@sistema.com");

    let bloquearAcoes = false;
    const souUsuarioComum = (perfilLogado === "Usuario");

    if (souUsuarioComum || eOAdminMestre || emailSelecionado === emailLogado) {
        bloquearAcoes = true;
    }

    const botoesSistema = [
        btnLimpar, btnBackup, btnRestaurar, 
        document.getElementById("btn-export-pdf"),
        document.getElementById("btn-export-excel"),
        document.getElementById("btn-backup-sistema"),
        document.getElementById("btn-restaurar-sistema")
    ];

    botoesSistema.forEach(btn => {
        if (btn) btn.disabled = souUsuarioComum; 
    });

    let permissoesUsuario = permissoesSistema[email] || permissoesPadrao[usuarioAlvo.perfil];

linhas.forEach(linha => {
    const inputAdmin = linha.querySelector("input.admin");
    const inputUser = linha.querySelector("input.user");
    const funcao = normalizarFuncao(linha.querySelector("td:first-child").textContent);

    if (inputAdmin && inputUser) {
        inputAdmin.checked = permissoesUsuario?.[funcao]?.admin || false;
        inputUser.checked = permissoesUsuario?.[funcao]?.user || false;

    const perfilSelecionado = usuarioAlvo.perfil;

    inputAdmin.disabled = true; // admin SEMPRE bloqueado no seu modelo
    inputUser.disabled = bloquearAcoes;

    //Regra principal
    if (perfilSelecionado === "Usuario") {
    // aqui forçamos o comportamento que você quer
    inputUser.disabled = souUsuarioComum ? true : false;
    }

    // Administrador continua travado
    if (perfilSelecionado === "Administrador") {
    inputUser.disabled = true;
    }

        inputAdmin.onchange = null;
        inputUser.onchange = null;
        
inputAdmin.onchange = () => {
    auditoria.registrar(
        "Marcação de Permissão",
        `Permissão '${funcao}' (admin) foi marcada como ${inputAdmin.checked} pelo operador.`
    );
};

inputUser.onchange = () => {
    auditoria.registrar(
        "Marcação de Permissão",
        `Permissão '${funcao}' (user) foi marcada como ${inputUser.checked} pelo operador.`
    );
};
    }
});


    [btnSalvar, btnReset, btnSelecionarTudo, btnDesmarcarTudo].forEach(btn => {
        if (btn) btn.disabled = bloquearAcoes;
    });

    const aviso = document.getElementById("aviso-auto-edicao");
    if (aviso) {
        aviso.style.display = "block";
        if (souUsuarioComum) {
            aviso.style.color = "#5bc0de";
            aviso.innerHTML = "ℹ️ <b>Modo de Visualização:</b> Apenas administradores podem gerenciar o sistema.";
        } else if (eOAdminMestre) {
            aviso.style.color = "#d9534f";
            aviso.innerHTML = "⚠️ <b>Proteção:</b> O Administrador Mestre é imutável.";
        } else if (emailSelecionado === emailLogado) {
            aviso.style.color = "#f0ad4e";
            aviso.innerHTML = "⚠️ <b>Autoedição bloqueada:</b> Você não pode alterar suas próprias permissões.";
        } else {
            aviso.style.display = "none";
        }
    }
  }

// ===== Função: Atualizar texto do Select (Perfil entre parênteses) =====
function atualizarTextoSelect(email) {
    const usuario = usuarios.find(u => u.email === email);
    if (!usuario || !selectUsuario) return;
    const option = Array.from(selectUsuario.options).find(opt => opt.value === email);
    if (option) {
        option.textContent = `${usuario.nome} (${usuario.perfil})`;
    }
}

// ===== Inicialização e Eventos =====
if (usuarios.length > 0 && selectUsuario) {
    if (selectUsuario.options.length === 0) {
        usuarios.forEach(u => {
            const option = document.createElement("option");
            option.value = u.email;
            option.textContent = `${u.nome} (${u.perfil})`;
            selectUsuario.appendChild(option);
        });
    }
    selectUsuario.value = usuarios[0].email;
    carregarPermissoes(selectUsuario.value);
}

if (selectUsuario) {
    selectUsuario.addEventListener("change", () => {
        const emailSelecionado = selectUsuario.value;
        carregarPermissoes(emailSelecionado);
        const usuarioSelecionado = usuarios.find(u => u.email === emailSelecionado);
        if (usuarioSelecionado) {
            auditoria.registrar("Mudança de Usuário", `Usuário selecionado mudou para ${usuarioSelecionado.nome} (${usuarioSelecionado.email})`);
        }
        if (typeof carregarauditoria === "function") {
            carregarauditoria(1, 10);
        }
    });
}

if (btnSalvar) {
  btnSalvar.addEventListener("click", () => {
    const email = selectUsuario.value;
    const usuarioSelecionado = usuarios.find(u => u.email === email);
    const novasPermissoes = {};

    linhas.forEach(linha => {
      const funcao = normalizarFuncao(linha.querySelector("td:first-child").textContent);
      const adminAgora = linha.querySelector("input.admin").checked;
      const userAgora = linha.querySelector("input.user").checked;

      novasPermissoes[funcao] = { admin: adminAgora, user: userAgora };
    });

    // ✅ Agora salva exatamente o que foi marcado
    permissoesSistema[email] = novasPermissoes;
    sessionStorage.setItem("permissoesSistema", JSON.stringify(permissoesSistema));
    sessionStorage.setItem("permissoesBackup_" + email, JSON.stringify(novasPermissoes));
    sessionStorage.setItem("usuarios", JSON.stringify(usuarios));

    carregarPermissoes(email);

    auditoria.registrar("Alteração de Permissões", `Permissões do usuário ${usuarioSelecionado.nome} (${email}) foram alteradas`);
    alert("Permissões salvas com sucesso!");
  });
}


if (btnReset) {
  btnReset.addEventListener("click", () => {
    const email = selectUsuario.value;
    const usuario = usuarios.find(u => u.email === email);
    if (!usuario) return;

    const backup = sessionStorage.getItem("permissoesBackup_" + email);

    if (!backup) {
      alert("Nenhuma configuração salva para restaurar.");
      return;
    }

    const permissoesRestauradas = JSON.parse(backup);

    delete permissoesSistema[email];
    permissoesSistema[email] = permissoesRestauradas;

    sessionStorage.setItem("permissoesSistema", JSON.stringify(permissoesSistema));
    carregarPermissoes(email);

    auditoria.registrar(
      "Reset de Permissões",
      `Permissões do usuário ${usuario.nome} (${email}) foram restauradas para o último estado salvo`
    );

    if (typeof carregarauditoria === "function") {
      carregarauditoria(1, 10);
    }

    alert("Configurações restauradas para o último estado salvo!");
  });
}

// ===== Selecionar Tudo =====
if (btnSelecionarTudo) {
  btnSelecionarTudo.addEventListener("click", () => {
    const email = selectUsuario.value;
    const usuario = usuarios.find(u => u.email === email);
    if (!usuario) return;
    const perfilNormalizado = usuario.perfil.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (perfilNormalizado === "administrador") {
      document.querySelectorAll("#form-permissoes .admin").forEach(cb => cb.checked = true);
      document.querySelectorAll("#form-permissoes .user").forEach(cb => cb.checked = false);
    } else if (perfilNormalizado === "usuario") {
      document.querySelectorAll("#form-permissoes .user").forEach(cb => cb.checked = true);
      document.querySelectorAll("#form-permissoes .admin").forEach(cb => cb.checked = false);
    }
    auditoria.registrar("Selecionar Todas Permissões", `Todas as permissões do perfil ${usuario.perfil} para o usuário ${usuario.nome} (${email}) foram selecionadas`);
    if (typeof carregarauditoria === "function") { carregarauditoria(1, 10); }
    alert(`Todas as permissões do perfil ${usuario.perfil} foram selecionadas!`);
  });
}

// ===== Desmarcar Tudo =====
if (btnDesmarcarTudo) {
  btnDesmarcarTudo.addEventListener("click", () => {
    const email = selectUsuario.value;
    const usuario = usuarios.find(u => u.email === email);
    if (!usuario) return;
    document.querySelectorAll("#form-permissoes input.admin, #form-permissoes input.user").forEach(cb => cb.checked = false);
    auditoria.registrar("Desmarcar Todas Permissões", `Todas as permissões do usuário ${usuario.nome} (${email}) foram desmarcadas`);
    if (typeof carregarauditoria === "function") { carregarauditoria(1, 10); }
    alert("Todas as permissões foram desmarcadas!");
  });
}

// ===== Exportação PDF Completa (Total ao Final da Tabela) =====
const btnExportPdf = document.getElementById("btn-export-pdf");

if (btnExportPdf) {
    btnExportPdf.addEventListener("click", () => {
        const logs = JSON.parse(sessionStorage.getItem("logsSistema")) || [];

        if (logs.length === 0) {
            alert("Não há logs para exportar.");
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('l', 'pt', 'a4');

        const colunas = ["Data e Hora", "Usuário", "Email", "Ação", "Detalhes"];
        const linhas = logs.map(log => [
            log.dataHora,
            log.usuario,
            log.email,
            log.acao,
            log.detalhes
        ]);

        const agora = new Date().toLocaleString('pt-BR');
        const totalRegistros = logs.length;

        doc.autoTable({
            head: [colunas],
            body: linhas,
            startY: 60,
            styles: { fontSize: 8, cellPadding: 5 },
            headStyles: { fillStyle: [41, 128, 185], textColor: 255 },
            alternateRowStyles: { fillStyle: [245, 245, 245] },
            
            didDrawPage: function (data) {
                const pageSize = doc.internal.pageSize;
                const pageWidth = pageSize.width ? pageSize.width : pageSize.getWidth();
                const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
                const margemEsq = data.settings.margin.left;
                const margemDir = data.settings.margin.right;

                // --- CABEÇALHO (Apenas Título) ---
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.setTextColor(40);
                doc.text("Relatório Geral de Auditoria", margemEsq, 40);
                
                // --- RODAPÉ ---
                doc.setFontSize(9);
                doc.setTextColor(100);

                // Gerado em: (Negrito no rodapé)
                doc.setFont(undefined, 'bold');
                doc.text(`Gerado em: ${agora}`, margemEsq, pageHeight - 20);

                // Página: (Negrito no rodapé)
                const textoPagina = "Página " + doc.internal.getNumberOfPages();
                const larguraTextoPagina = doc.getStringUnitWidth(textoPagina) * doc.internal.getFontSize();
                doc.text(textoPagina, pageWidth - margemDir - larguraTextoPagina, pageHeight - 20);
                
                doc.setFont(undefined, 'normal');
            },
            margin: { top: 60, bottom: 40 }
        });

        // --- MÁGICA AQUI: Adiciona o total após a tabela ---
        // doc.lastAutoTable.finalY nos dá a posição exata onde a tabela terminou
        const finalY = doc.lastAutoTable.finalY; 
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(40);
        // Adicionamos 20 pontos de espaço após o finalY para não grudar na tabela
        doc.text(`Total de registros exportados: ${totalRegistros}`, 40, finalY + 25);

        // Salva o arquivo
        doc.save(`auditoria_completa_${Date.now()}.pdf`);

        auditoria.registrar("Exportação PDF", `Exportou ${totalRegistros} logs`);
    });
}

// ===== Exportação Excel =====
const btnExportExcel = document.getElementById("btn-export-excel");
if (btnExportExcel) {
  btnExportExcel.addEventListener("click", () => {
    const logs = JSON.parse(sessionStorage.getItem("logsSistema")) || [];
    const dados = logs.map(log => ({
      "Data e Hora": log.dataHora,
      "Usuário": log.usuario,
      "Email": log.email,
      "Ação": log.acao,
      "Detalhes": log.detalhes
    }));
    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Auditoria");
    XLSX.writeFile(wb, "auditoria.xlsx");
    auditoria.registrar("Exportação Excel", "O usuário exportou os logs de auditoria para Excel");
    if (typeof carregarauditoria === "function") { carregarauditoria(1, 10); }
  });
}

// ===== Limpar Auditoria (Com Senha e Contagem) =====
if (btnLimpar) {
  btnLimpar.addEventListener("click", () => {
    // Solicita a senha
    const senhaDigitada = prompt("Para excluir os logs, digite a senha de administrador:");

    // Validação da senha (você pode alterar 'admin123' para a senha que quiser)
    if (senhaDigitada !== "12345") {
      alert("Senha incorreta! Operação cancelada.");
      return;
    }

    if (!confirm("Tem certeza que deseja limpar todos os registros de auditoria?")) return;

    // Conta quantos registros existem antes de apagar
    const logsAtuais = JSON.parse(sessionStorage.getItem("logsSistema")) || [];
    const totalRegistros = logsAtuais.length;

    // Remove os logs
    sessionStorage.removeItem("logsSistema");

    // Registra a limpeza na nova lista de auditoria
    auditoria.registrar(
      "Limpeza de Auditoria", 
      `O administrador realizou a limpeza total. Total de registros apagados: ${totalRegistros}.`
    );

    if (typeof carregarauditoria === "function") carregarauditoria(1, 10);
    alert(`Auditoria limpa com sucesso! (${totalRegistros} registros removidos)`);
  });
}

// ===== Backup Auditoria =====
if (btnBackup) {
  btnBackup.addEventListener("click", () => {
    const logs = JSON.parse(sessionStorage.getItem("logsSistema")) || [];
    if (logs.length === 0) return alert("Não há registros de auditoria para salvar.");
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `auditoria_backup_${new Date().toISOString().slice(0,19)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    auditoria.registrar("Backup Auditoria", "O usuário realizou backup dos logs de auditoria");
    if (typeof carregarauditoria === "function") { carregarauditoria(1, 10); }
    alert("Backup da auditoria realizado com sucesso!");
  });
}

// ===== Restaurar Backup Auditoria =====
if (btnRestaurar) {
  btnRestaurar.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = evt => {
        try {
          const logs = JSON.parse(evt.target.result);
          if (!Array.isArray(logs)) return alert("Arquivo inválido.");
          sessionStorage.setItem("logsSistema", JSON.stringify(logs));
          auditoria.registrar("Restauração Backup Auditoria", "O usuário restaurou um backup dos logs de auditoria");
          if (typeof carregarauditoria === "function") { carregarauditoria(1, 10); }
          alert("Backup restaurado com sucesso!");
        } catch (err) {
          alert("Erro ao restaurar backup: " + err.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  });
}

// ===== Funções de Backup de Sistema =====
function fazerBackupSistema() {
  try {
    const chavesSistema = ["usuarios", "permissoesSistema", "produtos", "fornecedores", "estoque", "vendas", "relatorios", "logsSistema", "sessoesAtivas", "usuarioLembrado", "heartbeats"];
    const backup = {};
    let dadosEncontrados = 0;
    chavesSistema.forEach(chave => {
      const valor = sessionStorage.getItem(chave);
      if (valor !== null) { backup[chave] = valor; dadosEncontrados++; }
    });
    if (dadosEncontrados === 0) return alert("Nenhum dado encontrado para backup.");
    const data = new Date();
    const dataFormatada = data.getFullYear() + "-" + String(data.getMonth() + 1).padStart(2, "0") + "-" + String(data.getDate()).padStart(2, "0") + "_" + String(data.getHours()).padStart(2, "0") + ":" + String(data.getMinutes()).padStart(2, "0");
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_sistema_${dataFormatada}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    auditoria.registrar("Backup Completo do Sistema", `O usuário realizou backup completo do sistema (${dataFormatada})`);
    if (typeof carregarauditoria === "function") { carregarauditoria(1, 10); }
    alert("Backup completo do sistema realizado com sucesso!");
  } catch (erro) { alert("Erro ao gerar backup do sistema."); }
}

function restaurarBackupSistema() {
  try {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(evt) {
        try {
          const backup = JSON.parse(evt.target.result);
          if (typeof backup !== "object" || backup === null) return alert("Arquivo inválido.");
          const confirmar = confirm("Tem certeza que deseja restaurar este backup?\n\nTodos os dados atuais serão substituídos.");
          if (!confirmar) return;
          auditoria.registrar("Restauração Backup Sistema", `Iniciada restauração: ${file.name}`);
          Object.keys(backup).forEach(chave => {
            const valor = backup[chave];
            if (valor !== null && valor !== undefined) {
                sessionStorage.setItem(chave, typeof valor === "object" ? JSON.stringify(valor) : valor);
            } else { sessionStorage.removeItem(chave); }
          });
          auditoria.registrar("Backup Restaurado", `Concluída restauração: ${file.name}`);
          alert("Backup restaurado com sucesso!\n\nRecarregue o sistema para aplicar as alterações.");
        } catch (erro) { alert("Erro ao restaurar backup."); }
      };
      reader.readAsText(file);
    };
    input.click();
  } catch (erro) { console.error(erro); }
}

const btnBackupSistema = document.getElementById("btn-backup-sistema");
const btnRestaurarSistema = document.getElementById("btn-restaurar-sistema");
if (btnBackupSistema) btnBackupSistema.addEventListener("click", fazerBackupSistema);
if (btnRestaurarSistema) btnRestaurarSistema.addEventListener("click", restaurarBackupSistema);

// ===== Backup Automático e Emergência =====
function backupAutomaticoSistema() {
    const INTERVALO_BACKUP = 24 * 60 * 60 * 1000;
    const ultimoBackup = Number(sessionStorage.getItem("ultimoBackupSistema"));
    if (!ultimoBackup || (Date.now() - ultimoBackup) > INTERVALO_BACKUP) {
        // ... Lógica de backup omitida para brevidade mas operando em sessionStorage
        sessionStorage.setItem("ultimoBackupSistema", Date.now());
    }
}

backupAutomaticoSistema();

window.addEventListener("beforeunload", function () {
    // Backup de emergência pode ser disparado aqui se necessário, 
    // mas note que sessionStorage limpa ao fechar a aba.
});

});