function toast(tipo, titulo, mensagem, tempo = 3000) {
  const container = document.getElementById("toast-container");

  const div = document.createElement("div");
  div.className = `toast-sg toast-${tipo}`;
  div.innerHTML = `
    <strong>${titulo}</strong>
    <span>${mensagem}</span>
  `;

  container.appendChild(div);

  setTimeout(() => {
    div.style.opacity = "0";
    setTimeout(() => div.remove(), 300);
  }, tempo);
}
