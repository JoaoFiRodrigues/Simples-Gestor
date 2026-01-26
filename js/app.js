let currentUser = null;

function getUserId() {
  if (!currentUser) return null;
  return currentUser.uid;
}

function loadHome() {
  document.getElementById("content").innerHTML = `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-8 col-lg-6">
          <div class="card shadow-sm border-0 welcome-card">
            <div class="card-body text-center p-4">

              <div class="mb-3">
                <i class="bi bi-speedometer2 welcome-icon"></i>
              </div>

              <h4 class="fw-bold mb-2">Bem-vindo ao Simples Gestor</h4>
              <p class="text-muted mb-4">
                Gerencie seus produtos, registre vendas e acompanhe seu negócio
                de forma simples e organizada.
              </p>

              <div class="row g-3">
                <div class="col-6">
                  <div class="shortcut-card" onclick="loadClientes()">
                    <i class="bi bi-people"></i>
                    <span>Clientes</span>
                  </div>
                </div>

                <div class="col-6">
                  <div class="shortcut-card" onclick="loadProdutos()">
                    <i class="bi bi-box-seam"></i>
                    <span>Produtos</span>
                  </div>
                </div>

                <div class="col-6">
                  <div class="shortcut-card" onclick="loadVendas()">
                    <i class="bi bi-cart-check"></i>
                    <span>Vendas</span>
                  </div>
                </div>

                <div class="col-6">
                  <div class="shortcut-card" onclick="loadHistorico()">
                    <i class="bi bi-receipt"></i>
                    <span>Histórico</span>
                  </div>
                </div>

                <div class="col-12">
                  <div class="shortcut-card" onclick="loadDashboard()">
                    <i class="bi bi-graph-up"></i>
                    <span>Dashboard</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

 document.addEventListener("DOMContentLoaded", () => {
  loadHome();
});



