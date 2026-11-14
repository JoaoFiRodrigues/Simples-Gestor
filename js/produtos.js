function loadProdutos() {

  const userId = getUserId();
    if (!userId) {
      toast("info", "Simples Gestor", "Aguardando autenticação...");
      return;
    }


  document.getElementById("content").innerHTML = `
    <h3 class="mb-3">📦 Produtos</h3>

    <div class="card mb-3">
      <div class="card-body">
        <h5>Cadastrar Produto</h5>

        <input class="form-control mb-2" id="nomeProduto" placeholder="Nome">
        <input class="form-control mb-2" id="precoProduto" type="number" placeholder="Preço">
        <input class="form-control mb-2" id="qtdProduto" type="number" placeholder="Quantidade">

        <button class="btn btn-primary btn-finalizar w-100" onclick="salvarProduto()">Salvar</button>
      </div>
    </div>

    <div class="card">
      <div class="card-body">
        <h5>Lista de Produtos</h5>

        <input
          type="search"
          class="form-control mb-3"
          id="buscaProduto"
          placeholder="Buscar produto pelo nome..."
          autocomplete="off"
        >

        <table class="table d-none d-md-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Preço</th>
              <th>Estoque</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody id="listaProdutos"></tbody>
        </table>

        <div id="cardsProdutos" class="d-md-none"></div>
      </div>
    </div>
  `;

  const campoBusca = document.getElementById("buscaProduto");
  campoBusca.addEventListener("input", () => {
    if (window.snapshotProdutos) {
      renderProdutos(window.snapshotProdutos);
    }
  });

  carregarProdutos();
}


function excluirProduto(id) {
  if (!id) return;

  if (confirm("Deseja excluir este produto?")) {
    db.collection("produtos").doc(id).delete()
      .catch(err => alert("Erro ao excluir: " + err.message));
  }
}

async function salvarProduto() {
  const nome = document.getElementById("nomeProduto").value.trim();
  const preco = Number(document.getElementById("precoProduto").value);
  const quantidade = Number(document.getElementById("qtdProduto").value);
  const userId = getUserId();

  if (!userId) {
    toast("error", "Erro", "Usuário não autenticado");
    return;
  }

  if (!nome || preco <= 0 || quantidade < 0) {
    toast("warning", "Simples Gestor", "Preencha todos os campos corretamente");
    return;
  }

  // ✅ normalização correta
  const nomeLower = nome.toLowerCase();

  try {
    // 🔍 verifica duplicado
    const snapshot = await db
      .collection("produtos")
      .where("userId", "==", userId)
      .where("nomeLower", "==", nomeLower)
      .get();

    if (!snapshot.empty) {
      toast("warning", "Simples Gestor", "Já existe um produto com esse nome");
      return;
    }

    // 💾 salva produto
    await db.collection("produtos").add({
      nome,
      nomeLower,
      preco,
      quantidade,
      userId,
      criadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    document.getElementById("nomeProduto").value = "";
    document.getElementById("precoProduto").value = "";
    document.getElementById("qtdProduto").value = "";

    toast("success", "Simples Gestor", "Produto cadastrado com sucesso");

  } catch (err) {
    toast("error", "Erro", err.message);
  }
}



function carregarProdutos() {
  const userId = getUserId();
  if (!userId) return;

  if (window.unsubscribeProdutos) {
    window.unsubscribeProdutos();
  }

  window.unsubscribeProdutos = db
    .collection("produtos")
    .where("userId", "==", userId)
    .onSnapshot(snapshot => {
      window.snapshotProdutos = snapshot;
      renderProdutos(snapshot);
    });
}


function renderProdutos(snapshot) {
  const tabela = document.getElementById("listaProdutos");
  const cards = document.getElementById("cardsProdutos");

  if (!tabela || !cards) return;

  tabela.innerHTML = "";
  cards.innerHTML = "";

  const termoBusca = (document.getElementById("buscaProduto")?.value || "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "");

  const produtosFiltrados = [];
  snapshot.forEach(doc => {
    const nomeProduto = (doc.data().nome || "")
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\\u0300-\\u036f]/g, "");

    if (nomeProduto.includes(termoBusca)) {
      produtosFiltrados.push(doc);
    }
  });

  if (produtosFiltrados.length === 0) {
    const mensagem = snapshot.empty
      ? "Nenhum produto cadastrado"
      : "Nenhum produto encontrado";

    tabela.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted">
          ${mensagem}
        </td>
      </tr>
    `;
    cards.innerHTML = `<p class="text-center text-muted">${mensagem}</p>`;
    return;
  }

  produtosFiltrados.forEach(doc => {
    const p = doc.data();
    const id = doc.id;

    // DESKTOP
    tabela.innerHTML += `
      <tr>
        <td>${p.nome}</td>
        <td>R$ ${Number(p.preco).toFixed(2)}</td>
        <td>${p.quantidade}</td>
        <td>
          <button class="btn btn-warning btn-sm w-100 btn-finalizar mb-1"
            onclick="abrirModalEditar('${id}','${p.nome}',${p.preco},${p.quantidade})">
            Editar
          </button>
          <button class="btn btn-danger btn-sm w-100 btn-finalizar mt-1"
            onclick="excluirProduto('${id}')">
            Excluir
          </button>
        </td>
      </tr>
    `;

    // MOBILE
    cards.innerHTML += `
      <div class="card mb-3">
        <div class="card-body">
          <strong>${p.nome}</strong>

          <div class="d-flex justify-content-between">
            <span>Preço</span>
            <span>R$ ${Number(p.preco).toFixed(2)}</span>
          </div>

          <div class="d-flex justify-content-between mb-2">
            <span>Estoque</span>
            <span>${p.quantidade}</span>
          </div>

          <div class="d-flex gap-2">
            <button class="btn btn-warning btn-sm w-100"
              onclick="abrirModalEditar('${id}','${p.nome}',${p.preco},${p.quantidade})">
              ✏️ Editar
            </button>
            <button class="btn btn-danger btn-sm w-100"
              onclick="excluirProduto('${id}')">
              🗑️ Excluir
            </button>
          </div>
        </div>
      </div>
    `;
  });
}



let modalEditar;

function abrirModalEditar(id, nome, preco, quantidade) {
  document.getElementById("editId").value = id;
  document.getElementById("editNome").value = nome;
  document.getElementById("editPreco").value = preco;
  document.getElementById("editQtd").value = quantidade;

  modalEditar = new bootstrap.Modal(
    document.getElementById("modalEditarProduto")
  );
  modalEditar.show();
}

function salvarEdicaoProduto() {
  const id = document.getElementById("editId").value;
  const nome = document.getElementById("editNome").value;
  const preco = Number(document.getElementById("editPreco").value);
  const quantidade = Number(document.getElementById("editQtd").value);

  if (!nome || preco <= 0 || quantidade < 0) {
    alert("Dados inválidos");
    return;
  }

  db.collection("produtos").doc(id).update({
    nome,
    preco,
    quantidade
  }).then(() => {
    modalEditar.hide();
  }).catch(err => {
    alert("Erro ao salvar: " + err.message);
  });
}

