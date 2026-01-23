function loadDashboard() {
  document.getElementById("content").innerHTML = `
    <h3 class="mb-3">📊 Dashboard / Caixa</h3>
    <div class="card mb-4">
    <div class="card-body d-flex gap-2 align-items-end">
        
        <div>
        <label>Mês</label>
        <input type="month" class="form-control" id="mesExportacao">
        </div>

        <button class="btn btn-success"
        onclick="exportarVendasExcel()">
        📥 Exportar Excel
        </button>

    </div>
    </div>


        <div class="row mb-4">
    <div class="col-md-3">
        <div class="card shadow-sm border-0 card-responsivo">
        <div class="card-body d-flex justify-content-between align-items-center">
            <div>
            <small class="text-muted">Hoje</small>
            <h4 id="totalHoje">R$ 0,00</h4>
            </div>
            <i class="bi bi-cash-stack fs-1 text-primary"></i>
        </div>
        </div>
    </div>

    <div class="col-md-3">
        <div class="card shadow-sm border-0 card-responsivo">
        <div class="card-body d-flex justify-content-between align-items-center">
            <div>
            <small class="text-muted">Mês</small>
            <h4 id="totalMes">R$ 0,00</h4>
            </div>
            <i class="bi bi-graph-up-arrow fs-1 text-success"></i>
        </div>
        </div>
    </div>

    <div class="col-md-3">
        <div class="card shadow-sm border-0 card-responsivo">
        <div class="card-body d-flex justify-content-between align-items-center">
            <div>
            <small class="text-muted">Vendas</small>
            <h4 id="qtdVendas">0</h4>
            </div>
            <i class="bi bi-receipt fs-1 text-dark"></i>
        </div>
        </div>
    </div>

    <div class="col-md-3">
        <div class="card shadow-sm border-0 card-responsivo">
        <div class="card-body d-flex justify-content-between align-items-center">
            <div>
            <small class="text-muted">Estoque baixo</small>
            <h4 id="estoqueBaixo">0</h4>
            </div>
            <i class="bi bi-exclamation-triangle fs-1 text-warning"></i>
        </div>
        </div>
    </div>
    </div>
  `;

  carregarDashboard();
}


function carregarDashboard() {
  const userId = getUserId();
  if (!userId) return;

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const inicioMes = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    1
  );

  db.collection("vendas")
    .where("userId", "==", userId)
    .onSnapshot(snapshot => {

      let totalHoje = 0;
      let totalMes = 0;
      let qtdVendas = 0;
      let pagamentos = {};

      snapshot.forEach(doc => {
        const venda = doc.data();
        const data = venda.data.toDate();

        qtdVendas++;

        if (data >= hoje) {
          totalHoje += venda.total;
        }

        if (data >= inicioMes) {
          totalMes += venda.total;
        }

        pagamentos[venda.pagamento] =
          (pagamentos[venda.pagamento] || 0) + venda.total;
      });

      document.getElementById("totalHoje").innerText =
        `R$ ${totalHoje.toFixed(2)}`;

      document.getElementById("totalMes").innerText =
        `R$ ${totalMes.toFixed(2)}`;

      document.getElementById("qtdVendas").innerText = qtdVendas;
    });

  // Estoque baixo (por usuário)
  db.collection("produtos")
    .where("userId", "==", userId)
    .where("quantidade", "<=", 5)
    .onSnapshot(snapshot => {
      document.getElementById("estoqueBaixo").innerText =
        snapshot.size;
    });
}


function exportarVendasExcel() {
  const mesInput = document.getElementById("mesExportacao").value;
  const userId = getUserId();

  if (!mesInput) {
    toast("info", "Simples Gestor", "Selecione um mês");
    return;
  }

  const [ano, mes] = mesInput.split("-");
  const inicio = new Date(ano, mes - 1, 1);
  const fim = new Date(ano, mes, 0, 23, 59, 59);

  db.collection("vendas")
    .where("userId", "==", userId)
    .where("data", ">=", inicio)
    .where("data", "<=", fim)
    .get()
    .then(snapshot => {
      if (snapshot.empty) {
        toast("warning", "Simples Gestor", "Nenhuma venda neste mês");
        return;
      }

      let dados = [];

      snapshot.forEach(doc => {
        const venda = doc.data();
        const dataVenda = venda.data?.toDate
          ? venda.data.toDate()
          : new Date();

        venda.itens.forEach(item => {
          dados.push({
            Data: dataVenda.toLocaleDateString("pt-BR"),
            Produto: item.nome,
            Quantidade: item.quantidade,
            Preço: item.preco,
            Total: item.preco * item.quantidade,
            Pagamento: venda.pagamento
          });
        });
      });

      const planilha = XLSX.utils.json_to_sheet(dados);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, planilha, "Vendas");

      XLSX.writeFile(wb, `vendas_${mes}_${ano}.xlsx`);

      toast("success", "Simples Gestor", "Planilha exportada com sucesso");
    })
    .catch(err => {
      toast("error", "Erro", err.message);
    });
}
