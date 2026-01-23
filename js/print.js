const venda = JSON.parse(localStorage.getItem("vendaPDF"));
if (!venda) {
  document.body.innerHTML = "Venda não encontrada";
  throw new Error("Venda vazia");
}

const { jsPDF } = window.jspdf;
const doc = new jsPDF();

let y = 10;

doc.setFontSize(14);
doc.text("Simples Gestor", 105, y, { align: "center" });
y += 8;

doc.setFontSize(11);
doc.text(`Venda #${venda.numeroVenda}`, 10, y); y += 6;
doc.text(`Pagamento: ${venda.pagamento}`, 10, y); y += 6;

doc.text("Itens:", 10, y); y += 6;

venda.itens.forEach(i => {
  doc.text(`${i.nome} - ${i.quantidade}x R$ ${i.preco}`, 10, y);
  y += 6;
});

y += 4;
doc.text(`TOTAL: R$ ${venda.total.toFixed(2)}`, 10, y);

doc.save(`venda_${venda.numeroVenda}.pdf`);
