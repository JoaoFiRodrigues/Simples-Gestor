let mapaClientes = {};


async function loadHistorico() {
  document.getElementById("content").innerHTML = `
    <h3 class="mb-3">🧾 Histórico de Vendas</h3>

    <div class="row mb-3">
      <div class="col-md-4">
        <select class="form-select" id="filtroCliente">
          <option value="">Todos os clientes</option>
        </select>
      </div>
    </div>

    <!-- Tabela desktop -->
    <div class="table-responsive d-none d-md-block">
      <table class="table table-hover align-middle">
        <thead>
          <tr>
            <th>#</th>
            <th>Data</th>
            <th>Cliente</th>
            <th>Total</th>
            <th>Pagamento</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody id="listaVendas"></tbody>
      </table>
    </div>

    <!-- Cards mobile -->
    <div class="d-block d-md-none" id="listaVendasMobile"></div>

  `;

  await carregarFiltroClientes();
  carregarVendas();
}


async function carregarFiltroClientes() {
  const select = document.getElementById("filtroCliente");
  const userId = getUserId();
  if (!userId) return;

  select.innerHTML = `<option value="">Todos os clientes</option>`;

  const snapshot = await db.collection("clientes")
    .where("userId", "==", userId)
    .orderBy("nome")
    .get();

  snapshot.forEach(doc => {
    select.innerHTML += `
      <option value="${doc.id}">
        ${doc.data().nome}
      </option>
    `;
  });

  select.onchange = carregarVendas;
}



let unsubscribeVendas = null;

function carregarVendas() {
  const lista = document.getElementById("listaVendas");
  const userId = getUserId();
  if (!userId) return;

  const filtroCliente = document.getElementById("filtroCliente")?.value || "";

  if (unsubscribeVendas) unsubscribeVendas();

  let query = db.collection("vendas")
    .where("userId", "==", userId);

  if (filtroCliente) {
    query = query.where("clienteId", "==", filtroCliente);
  }

  query = query.orderBy("data", "desc");

  unsubscribeVendas = query.onSnapshot(snapshot => {
    const lista = document.getElementById("listaVendas");
    const listaMobile = document.getElementById("listaVendasMobile");

    lista.innerHTML = "";
    listaMobile.innerHTML = "";


    if (snapshot.empty) {
      lista.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted">
            Nenhuma venda encontrada
          </td>
        </tr>
      `;
      return;
    }

    snapshot.forEach(doc => {
  const venda = doc.data();

  const data = venda.data?.toDate
    ? venda.data.toDate().toLocaleString("pt-BR")
    : "-";

  // ===== DESKTOP =====
  lista.innerHTML += `
    <tr>
      <td>${venda.numeroVenda}</td>
      <td>${data}</td>
      <td>${venda.clienteNome || "—"}</td>
      <td>R$ ${venda.total.toFixed(2)}</td>
      <td>${venda.pagamento}</td>
      <td class="d-flex gap-1">
        <button class="btn btn-sm btn-outline-primary"
          onclick="verDetalhesVenda('${doc.id}')">
          Ver
        </button>

        <button class="btn btn-sm btn-outline-secondary"
          onclick='baixarComprovante(${JSON.stringify(venda)})'>
          PDF
        </button>
      </td>
    </tr>
  `;

  // ===== MOBILE =====
  listaMobile.innerHTML += `
    <div class="card mb-3 shadow-sm">
      <div class="card-body p-3">

        <div class="d-flex justify-content-between align-items-center mb-1">
          <strong>${venda.clienteNome || "Cliente não informado"}</strong>
          <span class="badge bg-success">
            R$ ${venda.total.toFixed(2)}
          </span>
        </div>

        <div class="text-muted small mb-2">
          ${data} • ${venda.pagamento}
        </div>

        <div class="d-flex gap-2">
          <button class="btn btn-outline-primary btn-sm w-100"
            onclick="verDetalhesVenda('${doc.id}')">
            Ver
          </button>

          <button class="btn btn-outline-secondary btn-sm w-100"
            onclick='baixarComprovante(${JSON.stringify(venda)})'>
            PDF
          </button>
        </div>

      </div>
    </div>
  `;
});

  });
}


let modalVenda;

function verDetalhesVenda(id) {
  const tbody = document.getElementById("detalhesVenda");
  tbody.innerHTML = "";

  const userId = getUserId();
  if (!userId) return;

  db.collection("vendas").doc(id).get().then(doc => {
    if (!doc.exists) return;

    const venda = doc.data();

    if (venda.userId !== userId) {
      toast("error", "Simples Gestor", "Acesso não autorizado");
      return;
    }

    document.getElementById("numeroVendaDetalhe").innerText =
      `Venda #${venda.numeroVenda}`;

    venda.itens.forEach(item => {
      tbody.innerHTML += `
        <tr>
          <td>${item.nome}</td>
          <td>R$ ${item.preco.toFixed(2)}</td>
          <td>${item.quantidade}</td>
          <td>R$ ${(item.preco * item.quantidade).toFixed(2)}</td>
        </tr>
      `;
    });

    new bootstrap.Modal(
      document.getElementById("modalVenda")
    ).show();
  });
}


async function carregarMapaClientes() {
  const userId = getUserId();
  if (!userId) return;

  mapaClientes = {};

  const snapshot = await db.collection("clientes")
    .where("userId", "==", userId)
    .get();

  snapshot.forEach(doc => {
    mapaClientes[doc.id] = doc.data().nome;
  });
}

async function imprimirVenda(id) {
  const userId = getUserId();
  if (!userId) return;

  const docSnap = await db.collection("vendas").doc(id).get();
  if (!docSnap.exists) {
    alert("Venda não encontrada");
    return;
  }

  const venda = docSnap.data();

  // 🔑 INJETAR NOME DO CLIENTE
  venda.nomeCliente =
    mapaClientes[venda.clienteId] || "Cliente não identificado";

  // 🔑 GARANTIR NUMERO
  venda.numeroVenda = venda.numeroVenda || id.slice(0, 6);

  localStorage.setItem("vendaPDF", JSON.stringify(venda));

  setTimeout(() => {
    window.open("print.html", "_blank");
  }, 200);
}


function baixarComprovante(venda) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  let y = 20;

  doc.setFontSize(16);
  doc.text("Comprovante de Venda", 20, y);
  y += 10;

  doc.setFontSize(11);
  doc.text(`Venda Nº: ${venda.numeroVenda}`, 20, y); y += 7;
  doc.text(`Data: ${new Date(venda.data.seconds * 1000).toLocaleString()}`, 20, y); y += 7;
  doc.text(`Pagamento: ${venda.pagamento}`, 20, y); y += 7;

  if (venda.clienteNome) {
    doc.text(`Cliente: ${venda.clienteNome}`, 20, y);
    y += 7;
  }

  doc.line(20, y, 190, y);
  y += 8;

  venda.itens.forEach(item => {
    doc.text(
      `${item.nome} | Qtd: ${item.quantidade} | R$ ${item.subtotal.toFixed(2)}`,
      20,
      y
    );
    y += 6;
  });

  y += 5;
  doc.line(20, y, 190, y);
  y += 10;

  doc.setFontSize(14);
  doc.text(`Total: R$ ${venda.total.toFixed(2)}`, 20, y);

  doc.save(`venda_${venda.numeroVenda}.pdf`);
}
