document.addEventListener("DOMContentLoaded", () => {
  const sessao = auditoria.getSessao(); // pega usuário logado
  const usuarioSessao = sessao?.usuario || "Sistema/Anônimo";
  const emailSessao = sessao?.email || "N/A";

  const formContato = document.getElementById("form-contato");
if (formContato) {
  formContato.addEventListener("submit", (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const mensagem = document.getElementById("mensagem").value.trim();

    if (!nome || !email || !mensagem) {
      alert("Por favor, preencha todos os campos.");
      auditoria.registrar("Formulário inválido (Suporte)", "Tentativa de envio com campos vazios", usuarioSessao, emailSessao);
      return;
    }

    alert(`Mensagem enviada!\nNome: ${nome}\nE-mail: ${email}\nMensagem: ${mensagem}`);

    auditoria.registrar("Mensagem enviada (Suporte)", `Mensagem de ${nome} (${email}): ${mensagem}`, usuarioSessao, emailSessao);

    // 🔹 Guarda também no sessionStorage para integração
    const contatosRaw = sessionStorage.getItem("contatos") || "[]";
    const contatos = JSON.parse(contatosRaw);
    contatos.push({ nome, email, mensagem, usuarioSessao, emailSessao, data: new Date().toISOString() });
    sessionStorage.setItem("contatos", JSON.stringify(contatos));

    formContato.reset();
  });
}

  const emailBtn = document.querySelector('a[href^="mailto:"]');
  const telBtn = document.querySelector('a[href^="tel:"]');

  if (emailBtn) {
    emailBtn.addEventListener("click", () => {
      auditoria.registrar("Canal de Suporte", "Usuário clicou em Enviar E-mail", usuarioSessao, emailSessao);
    });
  }

  if (telBtn) {
    telBtn.addEventListener("click", () => {
      auditoria.registrar("Canal de Suporte", "Usuário clicou em Ligar para suporte", usuarioSessao, emailSessao);
    });
  }
});