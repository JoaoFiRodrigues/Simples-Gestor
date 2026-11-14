let carrinho = [];
let vendaEmProcesso = false;


function loadVendas() {
  document.getElementById("content").innerHTML = `
    <h3 class="mb-3">🛒 Nova Venda</h3>

    <div class="card mb-3">
      <div class="card-body">
        <h5 class="card-title">Adicionar Produto</h5>

        <select class="form-control mb-2" id="produtoSelect"></select>
        <input class="form-control mb-2" id="qtdVenda" placeholder="Quantidade">

        <select class="form-select mb-2" id="clienteVenda">
          <option value="">Cliente (opcional)</option>
        </select>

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
  const select = document.getElementById("produtoSelect");
  const userId = getUserId();

  if (!userId) return;

  select.innerHTML = "";

  db.collection("produtos")
    .where("userId", "==", userId)
    .get()
    .then(snapshot => {
      snapshot.forEach(doc => {
        const p = doc.data();

        if (p.quantidade > 0) {
          select.innerHTML += `
            <option value="${doc.id}"
              data-nome="${p.nome}"
              data-preco="${p.preco}"
              data-estoque="${p.quantidade}">
              ${p.nome} (Estoque: ${p.quantidade})
            </option>
          `;
        }
      });
    });
}


function adicionarCarrinho() {
  const select = document.getElementById("produtoSelect");
  const qtdVenda = document.getElementById("qtdVenda");

  if (!select.value) {
    toast("info", "Simples Gestor", "Selecione um produto");
    return;
  }

  const option = select.options[select.selectedIndex];

  const produtoId = option.value;
  const nome = option.dataset.nome;
  const preco = Number(option.dataset.preco);
  const estoque = Number(option.dataset.estoque);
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

  const selectCliente = document.getElementById("clienteVenda");

  // Preenche modal
  document.getElementById("confTotal").innerText = total.toFixed(2);
  document.getElementById("confItens").innerText = carrinho.length;
  document.getElementById("confPagamento").innerText = pagamento;
  document.getElementById("confCliente").innerText =
    selectCliente.value
      ? selectCliente.options[selectCliente.selectedIndex].text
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
    const selectCliente = document.getElementById("clienteVenda");

    const clienteId = selectCliente.value || null;
    const clienteNome = clienteId
      ? selectCliente.options[selectCliente.selectedIndex].text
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
  const select = document.getElementById("clienteVenda");
  const userId = getUserId();

  if (!select || !userId) return;

  select.innerHTML = `<option value="">Cliente (opcional)</option>`;

  db.collection("clientes")
    .where("userId", "==", userId)
    .orderBy("nome")
    .get()
    .then(snapshot => {
      snapshot.forEach(doc => {
        const c = doc.data();

        select.innerHTML += `
          <option value="${doc.id}">
            ${c.nome}
          </option>
        `;
      });
    })
    .catch(err => {
      console.error(err);
      toast("error", "Erro", "Erro ao carregar clientes");
    });
}


