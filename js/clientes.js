let clienteEditando = null;

function loadClientes() {
  document.getElementById("content").innerHTML = `
    <h3 class="mb-3">👤 Clientes</h3>

    <div class="card mb-3">
      <div class="card-body">
        <input class="form-control mb-2" id="nomeCliente" placeholder="Nome do cliente">
        <input class="form-control mb-2" id="telefoneCliente" placeholder="Telefone">
        <button class="btn btn-primary w-100" id="btnSalvarCliente" onclick="salvarCliente()">
          Salvar
        </button>
      </div>
    </div>

    <ul class="list-group" id="listaClientes"></ul>
  `;

  carregarClientes();
}

async function salvarCliente() {
  const nome = document.getElementById("nomeCliente").value.trim();
  const telefone = document.getElementById("telefoneCliente").value.trim();
  const userId = getUserId();

  if (!nome) {
    toast("info", "Simples Gestor", "Informe o nome");
    return;
  }

  if (clienteEditando) {
    await db.collection("clientes").doc(clienteEditando).update({ nome, telefone });
    toast("info", "successo", "Cliente atualizado");
  } else {
    await db.collection("clientes").add({
      nome,
      telefone,
      userId,
      criadoEm: new Date()
    });
    toast("info", "successo", "Cliente cadastrado");
  }

  clienteEditando = null;
  document.getElementById("btnSalvarCliente").innerText = "Salvar";
  document.getElementById("nomeCliente").value = "";
  document.getElementById("telefoneCliente").value = "";
}

function carregarClientes() {
  const userId = getUserId();

  db.collection("clientes")
    .where("userId", "==", userId)
    .orderBy("nome")
    .onSnapshot(snapshot => {
      const lista = document.getElementById("listaClientes");
      lista.innerHTML = "";

      snapshot.forEach(doc => {
        const c = doc.data();

        lista.innerHTML += `
          <li class="list-group-item d-flex justify-content-between">
            <div>
              <strong>${c.nome}</strong><br>
              <small>${c.telefone || ""}</small>
            </div>
            <div class="btn-cliente">
              <button class="btn btn-sm btn-outline-primary"
                onclick="editarCliente('${doc.id}','${c.nome}','${c.telefone || ""}')">
                Editar
              </button>
              <button class="btn btn-sm btn-outline-danger"
                onclick="excluirCliente('${doc.id}')">
                Excluir
              </button>
            </div>
          </li>
        `;
      });
    });
}

function editarCliente(id, nome, telefone) {
  clienteEditando = id;
  document.getElementById("nomeCliente").value = nome;
  document.getElementById("telefoneCliente").value = telefone;
  document.getElementById("btnSalvarCliente").innerText = "Atualizar";
}

async function excluirCliente(id) {
  const vendas = await db.collection("vendas")
    .where("clienteId", "==", id)
    .get();

  if (!vendas.empty) {
    toast("warning", "Não é possível excluir cliente com vendas");
    return;
  }

  if (!confirm("Deseja excluir este cliente?")) return;

  await db.collection("clientes").doc(id).delete();
  toast("success", "Cliente excluído");
}
