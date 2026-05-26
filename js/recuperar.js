document.addEventListener("DOMContentLoaded", () => {
  const formRecuperar = document.getElementById("form-recuperar");

  // Log de acesso à página de recuperação
  auditoria.registrar("Recuperação de Senha", "Usuário acessou a página de recuperação de senha.");

  if (formRecuperar) {
    formRecuperar.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("email").value.trim().toLowerCase();

      if (!email) {
        alert("Por favor, digite seu e-mail.");
        auditoria.registrar("Recuperação de Senha", "Tentativa com campo vazio.");
        return;
      }

      const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];
      const usuario = usuarios.find(u => u.email.toLowerCase() === email);

      if (!usuario) {
        alert("E-mail não encontrado no cadastro.");
        auditoria.registrar("Recuperação de Senha", `Tentativa com e-mail não encontrado: ${email}`);
        return;
      }

      // Gera token e salva no localStorage com expiração
      const token = Math.random().toString(36).substr(2, 10);
      localStorage.setItem("resetToken", JSON.stringify({
        email,
        token,
        expira: Date.now() + (15 * 60 * 1000) // 15 minutos
      }));

      auditoria.registrar("Recuperação de Senha", `Token gerado para e-mail: ${email}`);

      alert("Link de redefinição gerado (simulação).");
      window.location.href = `redefinir.senha.html?token=${token}`;
    });
  }
});
