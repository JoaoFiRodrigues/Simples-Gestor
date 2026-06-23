let carrinho = [];
let vendaEmProcesso = false;
let produtosVenda = [];
let produtoSelecionado = null;
let clientesVenda = [];
let clienteSelecionado = null;

function loadVendas() {
  document.getElementById("content").innerHTML = `
    <h3 class="mb-3">🛒 Nova Venda</h3>

    <div class="card mb-3">
      <div class="card-body">
        <h5 class="card-title">Adicionar Produto</h5>

        <input
            type="text"
            class="form-control mb-2"
            id="buscaProduto"
            placeholder="Digite o nome do produto..."
          >

        <div id="resultadoProdutos" class="list-group mb-2"></div>
        <input class="form-control mb-2" id="qtdVenda" placeholder="Quantidade">

        <input
          type="text"
          class="form-control mb-2"
          id="buscaCliente"
          placeholder="Pesquisar cliente..."
        >

        <div id="resultadoClientes" class="list-group mb-2"></div>

        <button class="btn btn-success" onclick="adicionarCarrinho()">Adicionar</button>  
      </div>
    </div>

    <h5 class="card-title">Carrinho</h5>

        <!-- Tabela desktop -->
        <div class="table-responsive d-none d-md-block">
        <table class="table table-hover align-middle">
            <thead>
            <tr>
                <th>Produto</th>
                <th>Qtd</th>
                <th>Preço</th>
                <th>Subtotal</th>
                <th></th>
            </tr>
            </thead>
            <tbody id="listaCarrinho"></tbody>
        </table>
        </div>

        <!-- Cards mobile -->
        <div class="d-block d-md-none" id="listaCarrinhoMobile"></div>

        <h5 class="text-end mt-3">
        Total: R$ <span id="totalVenda">0.00</span>
        </h5>
        
        <select class="form-select mb-2" id="formaPagamento">
          <option value="">Forma de pagamento</option>
          <option value="Dinheiro">Dinheiro</option>
          <option value="Cartão">Cartão</option>
          <option value="Pix">Pix</option>
          <option value="Crediário">Crediário</option>
        </select>
        <button class="btn btn-primary btn-finalizar w-100" onclick="finalizarVenda()"> Finalizar Venda </button>
      </div>
    </div>
  `;

  carrinho = [];
  carregarProdutosVenda();
  carregarClientesVenda();
}

function carregarProdutosVenda() {

  const userId = getUserId();

  if (!userId) return;

  produtosVenda = [];

  db.collection("produtos")
    .where("userId", "==", userId)
    .get()
    .then(snapshot => {

      snapshot.forEach(doc => {

        const p = doc.data();

        if (p.quantidade > 0) {

          produtosVenda.push({
            id: doc.id,
            nome: p.nome,
            preco: Number(p.preco),
            estoque: Number(p.quantidade)
          });

        }

      });

      iniciarBuscaProdutos();

    });

}

function iniciarBuscaProdutos() {

  const busca = document.getElementById("buscaProduto");
  const resultado = document.getElementById("resultadoProdutos");

  busca.addEventListener("input", () => {

    const termo = busca.value.toLowerCase();

    resultado.innerHTML = "";

    if (termo.length < 2) return;

    const encontrados = produtosVenda.filter(p =>
      p.nome.toLowerCase().includes(termo)
    );

    encontrados.slice(0, 10).forEach(produto => {

      resultado.innerHTML += `
        <button
          type="button"
          class="list-group-item list-group-item-action"
          onclick="selecionarProduto('${produto.id}')"
        >
          ${produto.nome}
          <small class="text-muted">
            (Estoque: ${produto.estoque})
          </small>
        </button>
      `;

    });

  });

}

function selecionarProduto(id) {

  produtoSelecionado = produtosVenda.find(
    p => p.id === id
  );

  document.getElementById("buscaProduto").value =
    produtoSelecionado.nome;

  document.getElementById("resultadoProdutos").innerHTML = "";

}

function adicionarCarrinho() {

  if (!produtoSelecionado) {
    toast(
      "info",
      "Simples Gestor",
      "Selecione um produto"
    );
    return;
  }

  const qtdVenda = document.getElementById("qtdVenda");

  const produtoId = produtoSelecionado.id;
  const nome = produtoSelecionado.nome;
  const preco = produtoSelecionado.preco;
  const estoque = produtoSelecionado.estoque;

  const quantidade = Number(qtdVenda.value);

  if (quantidade <= 0) {
    toast("warning", "Simples Gestor", "Quantidade inválida");
    return;
  }

  const existente = carrinho.find(i => i.id === produtoId);
  const qtdNoCarrinho = existente ? existente.quantidade : 0;

  if (quantidade + qtdNoCarrinho > estoque) {
    toast("warning", "Simples Gestor", "Estoque insuficiente");
    return;
  }

  if (existente) {
    existente.quantidade += quantidade;
    existente.subtotal = existente.quantidade * preco;
  } else {
    carrinho.push({
      id: produtoId,
      nome,
      preco,
      quantidade,
      subtotal: quantidade * preco
    });
  }

  atualizarCarrinho();

  qtdVenda.value = "";

  produtoSelecionado = null;

  document.getElementById("buscaProduto").value = "";
  document.getElementById("resultadoProdutos").innerHTML = "";
}


function atualizarCarrinho() {
  const lista = document.getElementById("listaCarrinho");
  const listaMobile = document.getElementById("listaCarrinhoMobile");
  const totalEl = document.getElementById("totalVenda");

  lista.innerHTML = "";
  listaMobile.innerHTML = "";

  let total = 0;

  carrinho.forEach((item, index) => {
    total += item.subtotal;

    // 🖥️ Desktop (tabela)
    lista.innerHTML += `
      <tr>
        <td>${item.nome}</td>
        <td>${item.quantidade}</td>
        <td>R$ ${item.preco.toFixed(2)}</td>
        <td>R$ ${item.subtotal.toFixed(2)}</td>
        <td>
          <button class="btn btn-sm btn-danger" onclick="removerItem(${index})">
            ✕
          </button>
        </td>
      </tr>
    `;

    // 📱 Mobile (card)
    listaMobile.innerHTML += `
      <div class="card mb-2 shadow-sm">
        <div class="card-body p-3">
          <div class="d-flex justify-content-between align-items-center">
            <strong>${item.nome}</strong>
            <button class="btn btn-sm btn-danger" onclick="removerItem(${index})">
              ✕
            </button>
          </div>

          <div class="mt-2 text-muted small">
            Qtd: <strong>${item.quantidade}</strong>
          </div>

          <div class="d-flex justify-content-between mt-1">
            <span>Preço:</span>
            <span>R$ ${item.preco.toFixed(2)}</span>
          </div>

          <div class="d-flex justify-content-between">
            <span>Subtotal:</span>
            <strong>R$ ${item.subtotal.toFixed(2)}</strong>
          </div>
        </div>
      </div>
    `;
  });

  totalEl.textContent = total.toFixed(2);
}


function removerItem(index) {
  carrinho.splice(index, 1);
  atualizarCarrinho();
}


async function finalizarVenda() {

  if (vendaEmProcesso) return;

  if (carrinho.length === 0) {
    toast("warning", "Simples Gestor", "Carrinho vazio");
    return;
  }

  const pagamento = document.getElementById("formaPagamento").value;
  if (!pagamento) {
    toast("info", "Simples Gestor", "Selecione a forma de pagamento");
    return;
  }

  const total = carrinho.reduce(
    (soma, item) => soma + item.subtotal,
    0
  );

 if (
  pagamento === "Crediário" &&
  !clienteSelecionado
  ){
  toast(
    "warning",
    "Simples Gestor",
    "Selecione um cliente para venda no crediário"
  );
  return;
}

  // Preenche modal
  document.getElementById("confTotal").innerText = total.toFixed(2);
  document.getElementById("confItens").innerText = carrinho.length;
  document.getElementById("confPagamento").innerText = pagamento;
  document.getElementById("confCliente").innerText =
    clienteSelecionado
      ? clienteSelecionado.nome
      : "—";
  const modal = new bootstrap.Modal(
    document.getElementById("modalConfirmarVenda")
  );
  modal.show();

  document.getElementById("btnConfirmarVenda").onclick = async () => {
    modal.hide();
    await executarVenda(total);
  };
}


async function executarVenda(total) {

  if (vendaEmProcesso) return;
  vendaEmProcesso = true;

  try {
    const userId = getUserId();
    if (!userId) return;

    const pagamento = document.getElementById("formaPagamento").value;

      const clienteId = clienteSelecionado
        ? clienteSelecionado.id
        : null;

      const clienteNome = clienteSelecionado
        ? clienteSelecionado.nome
        : null;

    const numeroVenda = await gerarNumeroVenda(userId);

    // 1️⃣ Salva venda
    await db.collection("vendas").add({
      numeroVenda,
      data: firebase.firestore.FieldValue.serverTimestamp(),
      total,
      itens: carrinho,
      pagamento,
      clienteId,
      clienteNome,
      userId
    });

    // 2️⃣ Baixa estoque
    for (const item of carrinho) {
      const ref = db.collection("produtos").doc(item.id);

      await db.runTransaction(async transaction => {
        const snap = await transaction.get(ref);
        const novoEstoque = snap.data().quantidade - item.quantidade;

        if (novoEstoque < 0) {
          throw new Error(`Estoque insuficiente: ${item.nome}`);
        }

        transaction.update(ref, { quantidade: novoEstoque });
      });
    }

    // 3️⃣ Limpa tela
    carrinho = [];
    atualizarCarrinho();
    carregarProdutosVenda();
    clienteSelecionado = null;

document.getElementById("buscaCliente").value = "";
document.getElementById("resultadoClientes").innerHTML = "";

    toast("success", "Simples Gestor", "Venda finalizada com sucesso");

  } catch (err) {
    console.error(err);
    toast("error", "Erro", err.message || "Erro ao finalizar venda");
  } finally {
    vendaEmProcesso = false;
  }
}



async function gerarNumeroVenda(userId) {
  const ref = db.collection("contadores").doc(userId);

  return db.runTransaction(async transaction => {
    const doc = await transaction.get(ref);

    let numero = 1;

    if (doc.exists) {
      numero = doc.data().ultimo + 1;
      transaction.update(ref, { ultimo: numero });
    } else {
      transaction.set(ref, { ultimo: 1 });
    }

    return numero;
  });
}

function carregarClientesVenda() {

  const userId = getUserId();

  if (!userId) return;

  clientesVenda = [];

  db.collection("clientes")
    .where("userId", "==", userId)
    .orderBy("nome")
    .get()
    .then(snapshot => {

      snapshot.forEach(doc => {

        const c = doc.data();

        clientesVenda.push({
          id: doc.id,
          nome: c.nome
        });

      });

      iniciarBuscaClientes();

    })
    .catch(err => {
      console.error(err);
      toast("error", "Erro", "Erro ao carregar clientes");
    });

}

function iniciarBuscaClientes() {

  const busca = document.getElementById("buscaCliente");
  const resultado = document.getElementById("resultadoClientes");

  busca.addEventListener("input", () => {

    const termo = busca.value.toLowerCase();

    resultado.innerHTML = "";

    if (termo.length < 2) return;

    const encontrados = clientesVenda.filter(cliente =>
      cliente.nome.toLowerCase().includes(termo)
    );

    encontrados.slice(0, 10).forEach(cliente => {

      resultado.innerHTML += `
        <button
          type="button"
          class="list-group-item list-group-item-action"
          onclick="selecionarCliente('${cliente.id}')"
        >
          ${cliente.nome}
        </button>
      `;

    });

  });

}

function selecionarCliente(id) {

  clienteSelecionado = clientesVenda.find(
    c => c.id === id
  );

  document.getElementById("buscaCliente").value =
    clienteSelecionado.nome;

  document.getElementById("resultadoClientes").innerHTML = "";

}