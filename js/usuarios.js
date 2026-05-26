/* ===== Cadastro de Usuário ===== */
document.addEventListener("DOMContentLoaded", () => {
  const formUsuario = document.getElementById("form-usuario");

  // Permissões padrão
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

  function gerarDataCadastro() {
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, "0");
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const ano = hoje.getFullYear();
    return `${dia}/${mes}/${ano}`;
  }

  if (formUsuario) {
    formUsuario.addEventListener("submit", (e) => {
      e.preventDefault();

      const nome = document.getElementById("nome").value.trim();
      const email = document.getElementById("email").value.trim();
      const senha = document.getElementById("senha").value.trim();
      const confirmar = document.getElementById("confirmar").value.trim();
      const perfil = document.getElementById("perfil").value;
      const cargo = document.getElementById("cargo").value.trim();
      const status = "Ativo";
      const dataCadastro = gerarDataCadastro();

      if (!nome || !email || !senha || !confirmar || !cargo) {
        mostrarMensagem("Por favor, preencha todos os campos.", "erro");
        return;
      }
      if (senha !== confirmar) {
        mostrarMensagem("As senhas não conferem!", "erro");
        return;
      }

      // ✅ Agora usando sessionStorage
      let usuarios = JSON.parse(sessionStorage.getItem("usuarios")) || [];
      usuarios.push({ nome, email, senha, perfil, cargo, status, dataCadastro });
      sessionStorage.setItem("usuarios", JSON.stringify(usuarios));

      // ✅ Salva permissões padrão conforme perfil
      let permissoesSistema = JSON.parse(sessionStorage.getItem("permissoesSistema")) || {};
      permissoesSistema[email] = permissoesPadrao[perfil];
      sessionStorage.setItem("permissoesSistema", JSON.stringify(permissoesSistema));

      // ✅ Registrar auditoria
      auditoria.registrar(
        "Cadastro de Usuário",
        `Usuário: "${nome}" (${email}) cadastrado com perfil: "${perfil}", cargo: "${cargo}" e status: "${status}".`
      );

      mostrarMensagem("Usuário cadastrado com sucesso!", "sucesso");
      formUsuario.reset();
    });
  }
});
