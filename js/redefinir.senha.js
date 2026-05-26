document.addEventListener("DOMContentLoaded", () => {
  const formResetar = document.getElementById("form-resetar");

  // Pega token da URL (se você estiver usando token)
  const params = new URLSearchParams(window.location.search);
  const tokenRecebido = params.get("token");

  // Recupera dados do token salvo no recuperar.js
  const dados = JSON.parse(localStorage.getItem("resetToken"));

  // Valida token
  if (!dados || dados.token !== tokenRecebido || Date.now() > dados.expira) {
    alert("Link inválido ou expirado.");
    window.location.href = "recuperar.html";
    return;
  }

  if (formResetar) {
    formResetar.addEventListener("submit", (e) => {
      e.preventDefault();

      const senha = document.getElementById("senha").value.trim();
      const confirmar = document.getElementById("confirmar").value.trim();

      if (senha !== confirmar) {
        alert("As senhas não coincidem!");
        return;
      }

      // Recupera lista de usuários
      let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

      // Atualiza senha do usuário correspondente ao e-mail do token
      usuarios = usuarios.map(u => {
        if (u.email.toLowerCase() === dados.email.toLowerCase()) {
          return { ...u, senha };
        }
        return u;
      });

      // Salva lista atualizada
      localStorage.setItem("usuarios", JSON.stringify(usuarios));

// Invalida token
localStorage.removeItem("resetToken");

// Auditoria - registra quem executou a ação e em quem foi feita
const sessao = auditoria.getSessao();
auditoria.registrar(
  "Redefinição de Senha",
  `Usuário logado: (${sessao?.email || "Anônimo"}) redefiniu a senha de: ${dados.email}`
);

alert("Senha redefinida com sucesso!");
window.location.href = "index.html"; // volta para login

    });
  }
});
