/* cart.js — carrinho simples com localStorage
   - Atende aos requisitos: adicionar, editar, remover, listar
   - Funciona nas duas páginas sem mexer na estrutura HTML
*/

(function () {
  // ====== Catálogo (mapeia o data-item do index para nome e preço)
  const PRODUCTS = {
    "crepioca-carne-de-sol-catupiry": { name: "Crepioca Carne de Sol com Catupiry", price: 26 },
    "pizza-artesanal": { name: "Pizza Artesanal", price: 39 },
    "suco-natural-laranja": { name: "Suco Natural de Laranja", price: 10 },
  };

  // ====== Utils
  const CKEY = "origens_cart_v1";
  const fmtBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  const loadCart = () => {
    try { return JSON.parse(localStorage.getItem(CKEY)) || []; }
    catch { return []; }
  };

  const saveCart = (cart) => localStorage.setItem(CKEY, JSON.stringify(cart));

  const findIndex = (cart, id) => cart.findIndex(i => i.id === id);

  const updateTotal = () => {
    const el = document.getElementById("total-carrinho");
    if (!el) return;
    const cart = loadCart();
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    el.textContent = fmtBRL.format(total);
  };

  // ====== Requisitos: Adicionar / Editar / Remover / Listar
  function addItem(id, qty = 1) {
    const cart = loadCart();
    const meta = PRODUCTS[id] || { name: id, price: 0 };
    const idx = findIndex(cart, id);
    if (idx >= 0) cart[idx].qty += qty;
    else cart.push({ id, name: meta.name, price: meta.price, qty });
    saveCart(cart);
    console.log(`Adicionado: ${meta.name} (x${qty})`);
  }

  function editItem(id) {
    const cart = loadCart();
    const idx = findIndex(cart, id);
    if (idx < 0) return alert("Item não encontrado.");
    const atual = cart[idx];
    const novo = prompt(`Editar quantidade para "${atual.name}":`, String(atual.qty));
    if (novo === null) return; // cancelado
    const q = Number(novo);
    if (!Number.isFinite(q) || q < 1) return alert("Quantidade inválida.");
    cart[idx].qty = q;
    saveCart(cart);
    console.log(`Editado: ${atual.name} -> quantidade ${q}`);
    renderCartTable();
  }

  function removeItem(id) {
    const cart = loadCart();
    const idx = findIndex(cart, id);
    if (idx < 0) return;
    const ok = confirm(`Remover "${cart[idx].name}" do carrinho?`);
    if (!ok) return;
    cart.splice(idx, 1);
    saveCart(cart);
    console.log(`Removido do carrinho.`);
    renderCartTable();
  }

  function listItems() {
    const cart = loadCart();
    if (!cart.length) {
      console.log("Carrinho vazio.");
      alert("Carrinho vazio.");
      return;
    }

    console.log("Itens no carrinho:");
    const linhas = cart.map((i, n) =>
      `${n + 1}. ${i.name} — ${i.qty}x — ${fmtBRL.format(i.price)} (subtotal ${fmtBRL.format(i.qty * i.price)})`
    );
    linhas.forEach(l => console.log(l));

    // Também mostra em um alerta simples
    alert(linhas.join("\n"));
  }

  // ====== INDEX.HTML (captura cliques nos botões .btn-add)
  function wireIndex() {
    const addBtns = document.querySelectorAll(".btn-add[data-item]");
    if (!addBtns.length) return; // não é a index
    addBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.item;
        addItem(id, 1);
        alert("Item adicionado ao carrinho! Você pode ver em 'Carrinho'.");
      });
    });
  }

  // ====== CARRINHO.HTML (renderiza tabela e liga botões)
  function renderCartTable() {
    const tbody = document.getElementById("lista-itens");
    if (!tbody) return; // não é a página do carrinho
    const cart = loadCart();
    tbody.innerHTML = "";

    if (!cart.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.textContent = "Seu carrinho está vazio.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      updateTotal();
      return;
    }

    cart.forEach(item => {
      const tr = document.createElement("tr");

      const tdProd = document.createElement("td");
      tdProd.textContent = item.name;

      const tdQty = document.createElement("td");
      tdQty.textContent = item.qty;

      const tdPrice = document.createElement("td");
      tdPrice.textContent = fmtBRL.format(item.price * item.qty);

      const tdActions = document.createElement("td");
      const bEdit = document.createElement("button");
      bEdit.type = "button";
      bEdit.className = "btn-editar";
      bEdit.textContent = "Editar";
      bEdit.addEventListener("click", () => editItem(item.id));

      const bRem = document.createElement("button");
      bRem.type = "button";
      bRem.className = "btn-remover";
      bRem.textContent = "Remover";
      bRem.addEventListener("click", () => removeItem(item.id));

      tdActions.append(bEdit, bRem);

      tr.append(tdProd, tdQty, tdPrice, tdActions);
      tbody.appendChild(tr);
    });

    updateTotal();
  }

  function wireCartPageControls() {
    const listar = document.getElementById("btn-listar");
    if (listar) listar.addEventListener("click", listItems);

    const finalizar = document.getElementById("btn-finalizar");
    if (finalizar) finalizar.addEventListener("click", () => {
      const cart = loadCart();
      if (!cart.length) return alert("Seu carrinho está vazio.");

      // Redireciona para o Mercado Pago
      const checkoutUrl = "https://link.mercadopago.com.br/restauranteorigens";

      // (Opcional) se quiser limpar o carrinho antes de sair:

      saveCart([]);

      // Redireciona na mesma aba
      window.location.href = checkoutUrl;

    });
  }

  // ====== CADASTRO.HTML (intercepta o cadastro e mostra sucesso)
  function wireCadastro() {
    // detecta se estamos na página de cadastro procurando o formulário
    const form = document.querySelector(".container-formulario form");
    if (!form) return; // se não existe, não é a página de cadastro

    // tenta pegar o botão/anchor existente (sem mudar HTML)
    const btnCadastrar = form.querySelector(".link-botao");

    // função de validação + feedback
    const handleSuccess = (ev) => {
      if (ev) ev.preventDefault(); // impede navegação imediata

      const nome = (document.getElementById("nome")?.value || "").trim();
      const email = (document.getElementById("email")?.value || "").trim();
      const telefone = (document.getElementById("telefone")?.value || "").trim();

      if (!nome || !email || !telefone) {
        alert("Por favor, preencha todos os campos antes de cadastrar.");
        return;
      }

      // mensagem de sucesso
      alert(`Cadastro realizado com sucesso, ${nome}! 🎉\nE quando quiser, fale conosco pelo nosso WhatsApp!`);

      // limpa os campos
      form.reset();

      // se você quiser manter o comportamento do link (abrir WhatsApp) depois do sucesso:
      // - se o botão for <a class="link-botao" href="...">
      const whatsappUrl = "https://wa.me/qr/IRTQVF4QL3FJE1";
      window.open(whatsappUrl, "_blank");
    };

    // 1) se seu HTML continuar com <a class="link-botao">, tratamos o clique
    if (btnCadastrar) {
      btnCadastrar.addEventListener("click", handleSuccess);
    }

    // 2) se no futuro você trocar para <button type="submit">, isso cobre o submit
    form.addEventListener("submit", handleSuccess);
  }

  // ====== Boot
  document.addEventListener("DOMContentLoaded", () => {
    wireIndex();          // index.html
    renderCartTable();    // carrinho.html
    wireCartPageControls();// carrinho.html
    wireCadastro();       // cadastro.html
  });
})();