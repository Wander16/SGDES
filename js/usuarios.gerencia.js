/* ===== Gerência de Usuários ===== */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-filtro-usuarios");
  const tabela = document.getElementById("lista-relatorio-usuarios");

  const filtroNome = document.getElementById("filtro-nome");
  const filtroEmail = document.getElementById("filtro-email");
  const filtroCargo = document.getElementById("filtro-cargo");
  const filtroStatus = document.getElementById("filtro-status");

  // ===== Permissões padrão por perfil =====
  const permissoesPadrao = {
    Administrador: {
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
      gerenciar_usuarios: { admin: false, user: false },
      gerenciar_produtos: { admin: false, user: false },
      gerenciar_fornecedores: { admin: false, user: false },
      gerenciar_vendas: { admin: false, user: false },
      gerenciar_estoque: { admin: false, user: false },
      acesso_aos_relatorios: { admin: false, user: false },
      acesso_as_configuracoes: { admin: false, user: false },
      acesso_ao_suporte_tecnico: { admin: false, user: false }
    }
  };

  // ✅ Carrega usuários do sessionStorage
  let usuarios = JSON.parse(sessionStorage.getItem("usuarios")) || [];

  // Mensagem de nenhum resultado
  const mensagem = document.createElement("tr");
  mensagem.innerHTML = `
    <td colspan="6" style="text-align:center; padding:12px; color:#000; font-weight:bold;">
      Nenhum resultado encontrado
    </td>
  `;
  mensagem.style.display = "none";
  tabela.appendChild(mensagem);

  function mostrarMensagem(texto, tipo) {
    const el = document.getElementById("mensagem");
    if (!el) return;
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

  let paginaAtual = 1;
  const registrosPorPagina = 10;

  function renderTabela() {
    tabela.innerHTML = `
      <tr>
        <th>Nome</th>
        <th>Email</th>
        <th>Perfil</th>
        <th>Cargo</th>
        <th>Status</th>
        <th>Ações</th>
      </tr>
    `;

    const inicio = (paginaAtual - 1) * registrosPorPagina;
    const fim = inicio + registrosPorPagina;
    const usuariosPagina = usuarios.slice(inicio, fim);

    if (usuariosPagina.length === 0) {
      const row = tabela.insertRow();
      row.innerHTML = `
        <td colspan="6" style="text-align:center; padding:12px; font-weight:bold;">
          Nenhum resultado encontrado
        </td>
      `;
    } else {
      usuariosPagina.forEach((u, index) => {
        const row = tabela.insertRow();
        row.innerHTML = `
          <td>${u.nome}</td>
          <td>${u.email}</td>
          <td>${u.perfil}</td>
          <td>${u.cargo}</td>
          <td>${u.status}</td>
          <td>
            <button class="btn-acao editar" data-index="${inicio + index}">Editar</button>
            <button class="btn-acao excluir" data-index="${inicio + index}">Excluir</button>
          </td>
        `;
      });
    }

    renderPaginacao();
  }

  function renderPaginacao() {
    const container = document.getElementById("paginacao");
    if (!container) return;

    container.innerHTML = "";
    const totalPaginas = Math.ceil(usuarios.length / registrosPorPagina);

    for (let i = 1; i <= totalPaginas; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      btn.className = i === paginaAtual ? "ativo" : "";
      btn.addEventListener("click", () => {
        paginaAtual = i;
        renderTabela();
        auditoria.registrar("Página alterada", `Usuário acessou página ${i} da listagem de usuários`);
      });
      container.appendChild(btn);
    }
  }

  renderTabela();

  /* ===== Filtro ===== */
function aplicarFiltro() {
  const nome = filtroNome.value.toLowerCase();
  const email = filtroEmail.value.toLowerCase();
  const cargo = filtroCargo.value.toLowerCase();
  const status = filtroStatus.value.toLowerCase();
  let encontrou = false;

  // Remove qualquer linha "Nenhum resultado encontrado" anterior
  const linhaMensagem = tabela.querySelector(".linha-mensagem");
  if (linhaMensagem) linhaMensagem.remove();

  Array.from(tabela.getElementsByTagName("tr")).forEach((linha, i) => {
    if (i === 0) return; // pula cabeçalho
    const colunas = linha.getElementsByTagName("td");
    if (!colunas.length) return;
    const nomeTabela = colunas[0].textContent.toLowerCase();
    const emailTabela = colunas[1].textContent.toLowerCase();
    const cargoTabela = colunas[3].textContent.toLowerCase();
    const statusTabela = colunas[4].textContent.toLowerCase();
    const match =
      nomeTabela.includes(nome) &&
      emailTabela.includes(email) &&
      cargoTabela.includes(cargo) &&
      (status === "" || statusTabela === status);
    linha.style.display = match ? "" : "none";
    if (match) encontrou = true;
  });

  // Se não encontrou nada, insere a linha de mensagem
  if (!encontrou) {
    const row = tabela.insertRow();
    row.classList.add("linha-mensagem");
    row.innerHTML = `
      <td colspan="6" style="text-align:center; padding:12px; font-weight:bold;">
        Nenhum resultado encontrado
      </td>
    `;
  }
}

  [filtroNome, filtroEmail, filtroCargo].forEach((campo) => {
    campo.addEventListener("input", aplicarFiltro);
  });
  filtroStatus.addEventListener("change", aplicarFiltro);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    aplicarFiltro();

    let detalhes = [];
    if (filtroNome.value) detalhes.push(`nome="${filtroNome.value}"`);
    if (filtroEmail.value) detalhes.push(`email="${filtroEmail.value}"`);
    if (filtroCargo.value) detalhes.push(`cargo="${filtroCargo.value}"`);
    if (filtroStatus.value) detalhes.push(`status="${filtroStatus.value}"`);

    if (detalhes.length > 0) {
      auditoria.registrar("Filtro aplicado", detalhes.join(", "));
    }
  });

  const btnLimpar = document.createElement("button");
  btnLimpar.type = "button";
  btnLimpar.textContent = "Limpar Filtros";
  btnLimpar.className = "btn btn-secondary";
  form.appendChild(btnLimpar);

  btnLimpar.addEventListener("click", () => {
    filtroNome.value = "";
    filtroEmail.value = "";
    filtroCargo.value = "";
    filtroStatus.value = "";
    aplicarFiltro();
    auditoria.registrar("Filtro limpo", "Todos os filtros foram resetados");
  });

  /* ===== Gerenciamento (Excluir/Editar) ===== */
  tabela.addEventListener("click", (e) => {
    const index = e.target.dataset.index;
    if (e.target.classList.contains("excluir")) {
      if (confirm("Deseja realmente excluir esse usuário?")) {
        const usuarioExcluido = usuarios[index];
        usuarios.splice(index, 1);
        sessionStorage.setItem("usuarios", JSON.stringify(usuarios));
        renderTabela();
        mostrarMensagem("Usuário excluído com sucesso!", "erro");
        auditoria.registrar("Exclusão de usuário", 
          `Usuário excluído: ${usuarioExcluido.nome} (${usuarioExcluido.email}), perfil: ${usuarioExcluido.perfil}, cargo: ${usuarioExcluido.cargo}, status: ${usuarioExcluido.status}`);
      }
    } else if (e.target.classList.contains("editar")) {
      const u = usuarios[index];
      document.getElementById("edit-index").value = index;
      document.getElementById("edit-nome").value = u.nome;
      document.getElementById("edit-email").value = u.email;
      document.getElementById("edit-perfil").value = u.perfil;
      document.getElementById("edit-cargo").value = u.cargo;
      document.getElementById("edit-status").value = u.status;
      document.getElementById("modal-edicao").style.display = "flex";
      mostrarMensagem("Editando usuário", "info");
    }
  });

  /* ===== Modal de edição ===== */
  const formEdicao = document.getElementById("form-edicao-usuario");
  const btnCancelar = document.getElementById("btn-cancelar");

  formEdicao.addEventListener("submit", (e) => {
    e.preventDefault();
    const index = document.getElementById("edit-index").value;
    const novoPerfil = document.getElementById("edit-perfil").value;
    const email = document.getElementById("edit-email").value;

    // Atualiza dados do usuário
    usuarios[index] = {
      ...usuarios[index],
      nome: document.getElementById("edit-nome").value,
      email,
      perfil: novoPerfil,
      cargo: document.getElementById("edit-cargo").value,
      status: document.getElementById("edit-status").value
    };

    // Salva lista atualizada
    sessionStorage.setItem("usuarios", JSON.stringify(usuarios));

    // Auditoria da edição
    auditoria.registrar(
      "Edição de usuário",
      `Usuário editado: ${usuarios[index].nome} (${usuarios[index].email}), novo perfil: ${usuarios[index].perfil}, cargo: ${usuarios[index].cargo}, status: ${usuarios[index].status}`
    );

    // Atualiza permissões conforme perfil
    let permissoesSistema = JSON.parse(sessionStorage.getItem("permissoesSistema")) || {};
    permissoesSistema[email] = permissoesPadrao[novoPerfil];
    sessionStorage.setItem("permissoesSistema", JSON.stringify(permissoesSistema));

    // Atualiza tabela e fecha modal
    renderTabela();
    document.getElementById("modal-edicao").style.display = "none";
    mostrarMensagem("Usuário atualizado com sucesso!", "sucesso");
  });

  btnCancelar.addEventListener("click", () => {
    document.getElementById("modal-edicao").style.display = "none";
  });
});
