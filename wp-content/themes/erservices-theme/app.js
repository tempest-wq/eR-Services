const appContainer = document.getElementById('app');

let usuarioLogado = false; 
let pedidosGlobais = [];   

const getHeaders = () => ({
    'Content-Type': 'application/json',
    'X-WP-Nonce': typeof wpNonce !== 'undefined' ? wpNonce : ''
});

const fetchOptions = (method = 'GET', body = null) => {
    const options = {
        method: method,
        headers: getHeaders(),
        credentials: 'include' 
    };
    if (body) {
        options.body = JSON.stringify(body);
    }
    return options;
};

async function fetchSafe(url, options = {}) {
    try {
        const response = await fetch(url, options);
        const contentType = response.headers.get('content-type');
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Erro na API (${response.status}):`, errorText);
            throw new Error(`O servidor respondeu com código de erro ${response.status}`);
        }

        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        }
        
        const rawText = await response.text();
        if (rawText.trim().startsWith('<')) {
            throw new Error('O servidor retornou HTML. Verifique os Permalinks.');
        }
        return JSON.parse(rawText);
    } catch (err) {
        console.error('Falha crítica na comunicação com a REST API:', err);
        throw err;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    verificarSessao().then(() => {
        const rotaPendente = localStorage.getItem('rota_pendente');
        if (rotaPendente) {
            localStorage.removeItem('rota_pendente');
            navegarPara(rotaPendente);
        } else {
            navegarPara('home');
        }
    });
});

function navegarPara(tela, parametro = null) {
    appContainer.innerHTML = '<div style="text-align:center; padding: 100px; font-size:18px; color:#666;">A processar requisição...</div>';
    
    switch(tela) {
        case 'home': renderizarHome(); break;
        case 'servicos': renderizarServicos(parametro); break;
        case 'carrinho': renderizarCarrinho(); break;
        case 'checkout': renderizarCheckout(); break;
        case 'login': renderizarLogin(); break;
        case 'cadastro': renderizarCadastro(); break;
        case 'minha-conta': renderizarMinhaConta(parametro || 'pedidos'); break;
        default: renderizarHome();
    }
}

async function verificarSessao() {
    try {
        const data = await fetchSafe('/wp-json/loja/v1/me', fetchOptions('GET'));
        const btn = document.getElementById('btn-auth-menu');
        if (data && data.logged_in) {
            usuarioLogado = true;
            if (btn) {
                btn.innerText = 'Minha conta';
                btn.onclick = () => navegarPara('minha-conta', 'pedidos');
            }
        } else {
            usuarioLogado = false;
            if (btn) {
                btn.innerText = 'Entrar / Cadastrar';
                btn.onclick = () => navegarPara('login');
            }
        }
    } catch (e) { 
        usuarioLogado = false;
        console.error('Não foi possível sincronizar o estado da sessão.'); 
    }
}

async function fazerLogin(e) {
    e.preventDefault();
    const email = document.getElementById('log-e').value;
    const password = document.getElementById('log-s').value;
    try {
        await fetchSafe('/wp-json/loja/v1/login', fetchOptions('POST', { email, password }));
        if (!localStorage.getItem('rota_pendente')) {
            localStorage.setItem('rota_pendente', 'minha-conta');
        }
        window.location.reload();
    } catch (err) { alert('Credenciais de acesso incorretas. Tente novamente.'); }
}

async function fazerCadastro(e) {
    e.preventDefault();
    const email = document.getElementById('cad-e').value;
    const password = document.getElementById('cad-s').value;
    try {
        await fetchSafe('/wp-json/loja/v1/cadastro', fetchOptions('POST', { email, password }));
        if (!localStorage.getItem('rota_pendente')) {
            localStorage.setItem('rota_pendente', 'minha-conta');
        }
        window.location.reload();
    } catch (err) { alert('Erro ao efetuar o registo. Certifique-se de que o e-mail não está cadastrado.'); }
}

async function fazerLogout() {
    try {
        await fetchSafe('/wp-json/loja/v1/logout', fetchOptions('POST'));
        localStorage.setItem('rota_pendente', 'home');
        window.location.reload();
    } catch (e) { alert('Erro ao encerrar a sessão.'); }
}

async function renderizarHome() {
    appContainer.innerHTML = `
        <section class="hero">
            <h1>Serviços Residenciais em Itapajé</h1>
            <p>Sua solução rápida para reparos, instalações e manutenções gerais.</p>
            <button class="btn-yellow" style="margin-top:25px;" onclick="navegarPara('servicos')">VER TODOS OS SERVIÇOS</button>
        </section>
        <section style="background:#2a2a2a; color:white; padding:60px 20px; text-align:center;">
            <h2 style="margin-bottom: 35px; font-weight:normal;">Selecione uma Categoria</h2>
            <div class="grid" id="grid-categorias"><p>A sincronizar categorias e imagens...</p></div>
        </section>
    `;

    try {
        const categorias = await fetchSafe('/wp-json/wc/store/products/categories', fetchOptions('GET'));
        let gridHtml = '';

        categorias.forEach(cat => {
            if (cat.name === 'Sem categoria' || cat.count === 0) return;
            const imgUrl = (cat.image && cat.image.src) ? cat.image.src : 'https://via.placeholder.com/130x130?text=Serviço';

            gridHtml += `
                <div class="card" style="background:transparent; border:1px solid #444; color:white; box-shadow:none;">
                    <img src="${imgUrl}" alt="${cat.name}" style="border-radius:8px; object-fit:cover;">
                    <h3 style="margin: 15px 0 5px 0; font-weight:normal;">${cat.name}</h3>
                    <p style="font-size:14px; color:#aaa; margin-bottom:15px;">${cat.count} serviço(s)</p>
                    <button class="btn-yellow" onclick="navegarPara('servicos', ${cat.id})">Explorar</button>
                </div>`;
        });
        document.getElementById('grid-categorias').innerHTML = gridHtml || '<p>Nenhuma categoria configurada com serviços ativos.</p>';
    } catch (err) {
        document.getElementById('grid-categorias').innerHTML = '<p style="color:red;">Falha ao carregar matriz de dados de categorias.</p>';
    }
}

async function renderizarServicos(categoriaId = null) {
    let url = '/wp-json/wc/store/products';
    if (categoriaId) url += `?category=${categoriaId}`;

    try {
        const produtos = await fetchSafe(url, fetchOptions('GET'));
        let html = `<h2 style="text-align:center; margin-top:40px; font-weight:normal; color:#2a2a2a;">Serviços Profissionais</h2><div class="grid">`;

        if (produtos.length === 0) {
            html += '<p style="grid-column:1/-1; text-align:center; padding:40px; color:#666;">Nenhum prestador ativo encontrado nesta categoria.</p>';
        } else {
            produtos.forEach(p => {
                const img = p.images.length > 0 ? p.images[0].src : 'https://via.placeholder.com/150';
                html += `
                    <div class="card">
                        <img src="${img}" alt="${p.name}">
                        <h3 style="margin-top:10px; font-weight:normal;">${p.name}</h3>
                        <p class="price">${(p.prices.price / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                        <button class="btn-yellow" style="width:100%;" onclick="adcCarrinho(${p.id})">Agendar</button>
                    </div>`;
            });
        }
        appContainer.innerHTML = html + '</div>';
    } catch (err) { appContainer.innerHTML = '<p style="text-align:center; padding:50px; color:red;">Falha ao processar a vitrine de serviços.</p>'; }
}

async function adcCarrinho(id) {
    try {
        await fetchSafe('/wp-json/wc/store/cart/add-item', fetchOptions('POST', { id: id, quantity: 1 }));
        alert('Serviço adicionado com sucesso ao seu carrinho!');
    } catch (e) { alert('Erro ao incluir item.'); }
}

async function removerDoCarrinho(key) {
    appContainer.innerHTML = '<div style="text-align:center; padding: 100px; font-size:18px; color:#666;">A atualizar carrinho...</div>';
    try {
        await fetchSafe('/wp-json/wc/store/cart/remove-item', fetchOptions('POST', { key: key }));
        renderizarCarrinho(); 
    } catch (e) { 
        alert('Erro ao remover serviço do carrinho.'); 
        renderizarCarrinho();
    }
}

function prosseguirParaCheckout() {
    if (usuarioLogado) {
        navegarPara('checkout');
    } else {
        alert('Você precisa acessar sua conta para prosseguir com o agendamento.');
        localStorage.setItem('rota_pendente', 'checkout');
        navegarPara('login');
    }
}

async function renderizarCarrinho() {
    try {
        const cart = await fetchSafe('/wp-json/wc/store/cart', fetchOptions('GET'));
        
        let html = `
            <div style="max-width:1100px; margin:40px auto; padding:0 20px;">
            <h2 style="font-weight:normal; margin-bottom:30px; color:#2a2a2a; text-align:center;">Carrinho</h2>`;
        
        if (cart.items.length === 0) {
            html += '<div style="background:white; padding:40px; border-radius:8px; text-align:center; box-shadow:0 4px 6px rgba(0,0,0,0.05);"><p style="color:#666;">Seu carrinho de solicitações está vazio.</p></div>';
        } else {
            html += `
            <div style="background:white; padding:20px; border-radius:8px; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
                <div class="table-responsive">
                    <table class="cart-table" style="width: 100%; white-space: nowrap;">
                        <thead>
                            <tr style="border-bottom:2px solid #eee;">
                                <th style="padding:15px 10px; width:40px;"></th>
                                <th style="padding:15px 10px;">Serviço</th>
                                <th style="padding:15px 10px;">Preço</th>
                                <th style="padding:15px 10px;">Qtd</th>
                                <th style="padding:15px 10px;">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>`;
            
            cart.items.forEach(i => {
                html += `
                    <tr style="border-bottom:1px solid #eee;">
                        <td style="padding:15px 10px; text-align:center;">
                            <button onclick="removerDoCarrinho('${i.key}')" style="background:transparent; border:none; color:#cc0000; font-size:24px; cursor:pointer;" title="Remover este serviço">&times;</button>
                        </td>
                        <td style="padding:15px 10px;">
                            <strong style="color:#2a2a2a; font-weight:normal; font-size:16px;">${i.name}</strong><br>
                            <span style="font-size:12px; color:#999; display:block; margin-top:4px;">Vendor: eR-Services</span>
                        </td>
                        <td style="padding:15px 10px; color:#555;">${(i.prices.price/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</td>
                        <td style="padding:15px 10px; color:#555;">${i.quantity}</td>
                        <td style="padding:15px 10px; color:var(--yellow); font-weight:bold;">${(i.totals.line_total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</td>
                    </tr>`;
            });
            
            html += `
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div style="margin-top:40px; display:flex; justify-content:flex-end;">
                <div style="background:white; padding:30px; border-radius:8px; box-shadow:0 4px 6px rgba(0,0,0,0.05); width:100%; max-width:400px;">
                    <h3 style="font-weight:normal; margin-bottom:20px; border-bottom:1px solid #eee; padding-bottom:10px; color:#2a2a2a;">Total no carrinho</h3>
                    <div style="display:flex; justify-content:space-between; margin-bottom:12px; color:#555;"><span>Subtotal</span><span>${(cart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</span></div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:25px; font-size:18px; font-weight:bold; color:#2a2a2a;"><span>Total</span><span>${(cart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</span></div>
                    <button class="btn-yellow" style="width:100%; padding:14px; font-size:16px;" onclick="prosseguirParaCheckout()">Continuar para Finalização</button>
                </div>
            </div>`;
        }
        appContainer.innerHTML = html + '</div>';
    } catch (e) { appContainer.innerHTML = '<p style="text-align:center; padding:40px; color:red;">Erro ao ler informações do carrinho.</p>'; }
}

async function renderizarCheckout() {
    if (!usuarioLogado) {
        localStorage.setItem('rota_pendente', 'checkout');
        navegarPara('login');
        return;
    }

    try {
        const cart = await fetchSafe('/wp-json/wc/store/cart', fetchOptions('GET'));
        
        if (cart.items.length === 0) {
            appContainer.innerHTML = '<div style="text-align:center; padding:50px;"><h3>Carrinho vazio. Adicione um serviço antes do pagamento.</h3></div>';
            return;
        }

        let resumoHtml = '';
        cart.items.forEach(i => {
            resumoHtml += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid #f5f5f5; font-size:14px;">
                    <span style="color:#555; max-width:70%;">${i.name} <strong>× ${i.quantity}</strong><br><small style="color:#999;">Vendor: eR-Services</small></span>
                    <span style="font-weight:bold; color:#2a2a2a;">${(i.totals.line_total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</span>
                </div>`;
        });

        appContainer.innerHTML = `
            <div class="checkout-grid">
                <div style="background:white; padding:30px; border-radius:8px; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
                    <form onsubmit="finalizarPedido(event)" style="display:flex; flex-direction:column; gap:20px;">
                        
                        <h3 style="font-weight:normal; border-bottom:1px solid #eee; padding-bottom:8px; color:#2a2a2a; margin-bottom:10px;">Informações de contato</h3>
                        <div class="form-group">
                            <label>Endereço de e-mail *</label>
                            <input type="email" id="c-email" required placeholder="exemplo@email.com">
                        </div>
                        
                        <h3 style="font-weight:normal; border-bottom:1px solid #eee; padding-bottom:8px; color:#2a2a2a; margin-top:15px; margin-bottom:10px;">Endereço de cobrança</h3>
                        <div style="display:flex; gap:15px; flex-wrap: wrap;">
                            <div class="form-group" style="flex:1; min-width:150px;"><label>Nome *</label><input type="text" id="c-nome" required></div>
                            <div class="form-group" style="flex:1; min-width:150px;"><label>Sobrenome *</label><input type="text" id="c-sobrenome" required></div>
                        </div>
                        <div class="form-group">
                            <label>País / Região *</label>
                            <input type="text" value="Brasil" disabled style="background:#f9f9f9; color:#666;">
                        </div>
                        <div class="form-group">
                            <label>Endereço *</label>
                            <input type="text" id="c-end" placeholder="Nome da rua, número e bairro" required>
                        </div>
                        <div style="display:flex; gap:15px; flex-wrap: wrap;">
                            <div class="form-group" style="flex:1; min-width:150px;"><label>Cidade *</label><input type="text" id="c-cid" value="Itapajé" disabled style="background:#f9f9f9;"></div>
                            <div class="form-group" style="flex:1; min-width:150px;"><label>Estado *</label><input type="text" id="c-est" value="Ceará" disabled style="background:#f9f9f9;"></div>
                        </div>
                        <div style="display:flex; gap:15px; flex-wrap: wrap;">
                            <div class="form-group" style="flex:1; min-width:150px;"><label>CEP *</label><input type="text" id="c-cep" value="62600-000" required></div>
                            <div class="form-group" style="flex:1; min-width:150px;"><label>Telefone / WhatsApp</label><input type="text" id="c-tel" placeholder="(88) 9..."></div>
                        </div>
                        
                        <h3 style="font-weight:normal; border-bottom:1px solid #eee; padding-bottom:8px; color:#2a2a2a; margin-top:15px; margin-bottom:10px;">Opções de pagamento</h3>
                        <div style="border:1px solid #ccc; padding:20px; border-radius:4px; background:#fcfcfc;">
                            <label style="font-weight:bold; display:flex; align-items:center; gap:8px; color:#2a2a2a; cursor:pointer;">
                                <input type="radio" checked style="width:auto; cursor:pointer;"> Pagamento no local do serviço
                            </label>
                            <p style="font-size:14px; color:#666; margin-top:8px; line-height:1.4;">Pagar em dinheiro na entrega ou outras formas de pagamento suportadas pelo ofertante diretamente ao prestador de serviços.</p>
                        </div>
                        
                        <p style="font-size:13px; color:#777; line-height:1.4;">Ao prosseguir com a sua compra, você concorda com os nossos Termos e condições.</p>
                        <button type="submit" class="btn-yellow" id="btn-chk" style="padding:15px; font-size:16px; margin-top:10px;">Finalizar pedido</button>
                    </form>
                </div>
                
                <div class="summary-box">
                    <h3 style="font-weight:normal; border-bottom:1px solid #eee; padding-bottom:10px; color:#2a2a2a; margin-bottom:15px;">Resumo do pedido</h3>
                    ${resumoHtml}
                    <div style="display:flex; justify-content:space-between; margin-top:20px; padding-top:15px; border-top:1px solid #ddd; color:#555;">
                        <span>Subtotal</span><span>${(cart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-top:12px; font-size:20px; font-weight:bold; color:#2a2a2a;">
                        <span>Total</span><span>${(cart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</span>
                    </div>
                </div>
            </div>`;
    } catch (e) { appContainer.innerHTML = '<p style="text-align:center; padding:40px;">Erro ao montar interface de Checkout.</p>'; }
}

async function finalizarPedido(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-chk');
    btn.innerText = 'A processar ordem...'; btn.disabled = true;

    const cliente = {
        first_name: document.getElementById('c-nome').value,
        last_name: document.getElementById('c-sobrenome').value,
        address_1: document.getElementById('c-end').value,
        city: 'Itapajé', state: 'CE', postcode: document.getElementById('c-cep').value, country: 'BR',
        email: document.getElementById('c-email').value,
        phone: document.getElementById('c-tel').value
    };

    try {
        const oldCart = await fetchSafe('/wp-json/wc/store/cart', fetchOptions('GET'));
        if (!oldCart || oldCart.items.length === 0) throw new Error("Carrinho vazio.");

        const res = await fetchSafe('/wp-json/wc/store/checkout', fetchOptions('POST', { billing_address: cliente, shipping_address: cliente, payment_method: 'cod' }));
        
        let trs = '';
        oldCart.items.forEach(i => {
            trs += `
                <tr style="border-bottom:1px solid #eee;">
                    <td style="padding:12px 10px; color:var(--yellow); font-weight:normal;">${i.name} × ${i.quantity}</td>
                    <td style="padding:12px 10px; text-align:right; color:#2a2a2a; font-weight:bold;">${(i.totals.line_total/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</td>
                </tr>`;
        });

        appContainer.innerHTML = `
            <div style="max-width:850px; margin:40px auto; background:white; padding:40px; border-radius:8px; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
                <h2 style="color:#2a2a2a; font-weight:normal; margin-bottom:15px; font-size:24px;">Obrigado. Seu pedido foi recebido.</h2>
                
                <ul style="list-style:none; padding:15px 0; display:flex; gap:30px; flex-wrap:wrap; border-top:1px dashed #ccc; border-bottom:1px dashed #ccc; margin-bottom:25px;">
                    <li style="font-size:12px; color:#777; line-height:1.6;">NÚMERO DO PEDIDO:<br><strong style="font-size:14px; color:#2a2a2a;">${res.order_id}</strong></li>
                    <li style="font-size:12px; color:#777; line-height:1.6;">DATA:<br><strong style="font-size:14px; color:#2a2a2a;">${new Date().toLocaleDateString('pt-BR')}</strong></li>
                    <li style="font-size:12px; color:#777; line-height:1.6;">E-MAIL:<br><strong style="font-size:14px; color:#2a2a2a;">${cliente.email}</strong></li>
                    <li style="font-size:12px; color:#777; line-height:1.6;">TOTAL:<br><strong style="font-size:14px; color:#2a2a2a;">${(oldCart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong></li>
                    <li style="font-size:12px; color:#777; line-height:1.6;">MÉTODO DE PAGAMENTO:<br><strong style="font-size:14px; color:#2a2a2a;">Pagamento no local do serviço</strong></li>
                </ul>
                
                <p style="font-size:14px; color:#555; margin-bottom:35px;">Pagar em dinheiro na entrega ou outras formas de pagamento suportadas pelo ofertante.</p>
                
                <h3 style="font-weight:normal; color:#2a2a2a; margin-bottom:15px; font-size:20px;">Detalhes do pedido</h3>
                <div class="table-responsive">
                    <table class="cart-table" style="text-align:left; width: 100%; white-space: nowrap;">
                        <thead>
                            <tr style="border-bottom:2px solid #eee; font-size:14px; color:#555;">
                                <th style="padding:10px;">Produto</th><th style="padding:10px; text-align:right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${trs}
                            <tr style="border-bottom:1px solid #eee;"><td style="padding:12px 10px; color:#555;">Subtotal:</td><td style="padding:12px 10px; text-align:right; font-weight:bold;">${(oldCart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</td></tr>
                            <tr style="border-bottom:1px solid #eee;"><td style="padding:12px 10px; color:#555;">Método de pagamento:</td><td style="padding:12px 10px; text-align:right;">Pagamento no local do serviço</td></tr>
                            <tr style="border-bottom:2px solid #eee; font-size:18px;"><td style="padding:12px 10px; color:#2a2a2a;">Total:</td><td style="padding:12px 10px; text-align:right; color:#2a2a2a; font-weight:bold;">${(oldCart.totals.total_items/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</td></tr>
                        </tbody>
                    </table>
                </div>
                
                <h3 style="font-weight:normal; color:#2a2a2a; margin-bottom:10px; font-size:20px;">Endereço de cobrança</h3>
                <div style="border:1px solid #eee; padding:20px; border-radius:4px; font-size:14px; color:#555; line-height:1.6; background:#fafafa;">
                    <strong>${cliente.first_name} ${cliente.last_name}</strong><br>
                    ${cliente.address_1}<br>
                    ${cliente.city}<br>
                    ${cliente.state}<br>
                    ${cliente.postcode}<br>
                    <span style="display:block; margin-top:10px; color:#888;">✉ ${cliente.email}</span>
                </div>
                <div style="text-align:center; margin-top:30px;"><button class="btn-yellow" onclick="navegarPara('home')">Voltar ao Início</button></div>
            </div>`;
    } catch (err) { alert('Erro no fechamento do pedido: ' + err.message); btn.innerText = 'Finalizar pedido'; btn.disabled = false; }
}

function renderizarLogin() {
    appContainer.innerHTML = `
        <div style="max-width: 400px; margin: 60px auto; background: #fff; padding: 40px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
            <h2 style="text-align:center; font-weight:normal; margin-bottom:25px; color:#2a2a2a;">Acessar Portal</h2>
            <form onsubmit="fazerLogin(event)">
                <div class="form-group"><label>E-mail *</label><input type="email" id="log-e" required></div>
                <div class="form-group"><label>Senha *</label><input type="password" id="log-s" required></div>
                <button type="submit" class="btn-yellow" style="width:100%; margin-top:10px; padding:12px;">Entrar</button>
            </form>
            <p style="text-align:center; margin-top:20px; font-size:14px; color:#666;">Não possui conta? <a href="#" onclick="event.preventDefault(); navegarPara('cadastro');" style="color:var(--yellow); font-weight:bold; text-decoration:none;">Cadastre-se</a></p>
        </div>`;
}

function renderizarCadastro() {
    appContainer.innerHTML = `
        <div style="max-width: 400px; margin: 60px auto; background: #fff; padding: 40px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
            <h2 style="text-align:center; font-weight:normal; margin-bottom:25px; color:#2a2a2a;">Criar Conta</h2>
            <form onsubmit="fazerCadastro(event)">
                <div class="form-group"><label>E-mail *</label><input type="email" id="cad-e" required></div>
                <div class="form-group"><label>Senha *</label><input type="password" id="cad-s" required></div>
                <button type="submit" class="btn-yellow" style="width:100%; margin-top:10px; padding:12px;">Registrar</button>
            </form>
            <p style="text-align:center; margin-top:20px; font-size:14px; color:#666;">Já tem uma conta? <a href="#" onclick="event.preventDefault(); navegarPara('login');" style="color:var(--yellow); font-weight:bold; text-decoration:none;">Faça Login</a></p>
        </div>`;
}

function renderizarMinhaConta(aba) {
    appContainer.innerHTML = `
        <h2 style="text-align:center; margin-top:40px; font-weight:normal; color:#2a2a2a;">Minha Conta</h2>
        <div class="account-wrapper">
            <aside class="account-sidebar">
                <ul>
                    <li><button class="${aba==='pedidos'?'active':''}" onclick="navegarPara('minha-conta', 'pedidos')">Meus Pedidos</button></li>
                    <li><button class="${aba==='endereco'?'active':''}" onclick="navegarPara('minha-conta', 'endereco')">Endereços</button></li>
                    <li><button class="${aba==='detalhes'?'active':''}" onclick="navegarPara('minha-conta', 'detalhes')">Detalhes da Conta</button></li>
                    <li><button onclick="fazerLogout()" style="color: #cc0000;">Sair</button></li>
                </ul>
            </aside>
            <section class="account-content" id="aba-content">Carregando painel...</section>
        </div>`;
    
    const box = document.getElementById('aba-content');
    
    if (aba === 'pedidos') {
        box.innerHTML = `<h3>Suas Ordens de Serviço</h3><p>A carregar histórico...</p>`;
        
        fetchSafe('/wp-json/loja/v1/pedidos', fetchOptions('GET'))
            .then(data => {
                if(!data || data.length === 0) { box.innerHTML = '<p>Nenhum serviço agendado até o momento.</p>'; return; }
                
                const pedidosValidos = data.filter(p => !p.status.toLowerCase().includes('draft') && !p.status.toLowerCase().includes('rascunho'));
                if(pedidosValidos.length === 0) { box.innerHTML = '<p>Nenhum serviço agendado até o momento.</p>'; return; }

                pedidosGlobais = pedidosValidos; 

                let trs = '';
                pedidosValidos.forEach(p => {
                    trs += `
                        <tr>
                            <td>#${p.id}</td>
                            <td>${p.date_created || p.date || 'N/A'}</td>
                            <td style="color:var(--yellow); font-weight:bold;">${p.status}</td>
                            <td>${parseFloat(p.total).toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</td>
                            <td>
                                <button class="btn-yellow" onclick="renderizarDetalhesPedido(${p.id})">Ver</button>
                            </td>
                        </tr>`;
                });
                
                box.innerHTML = `
                    <h3>Suas Ordens de Serviço</h3>
                    <div class="table-responsive">
                        <table class="cart-table" style="width: 100%; white-space: nowrap;">
                            <thead>
                                <tr>
                                    <th>Ordem</th>
                                    <th>Data</th>
                                    <th>Status</th>
                                    <th>Total</th>
                                    <th>Ação</th>
                                </tr>
                            </thead>
                            <tbody>${trs}</tbody>
                        </table>
                    </div>`;
            }).catch(() => box.innerHTML = '<p style="color:red;">Sessão expirada. Realize o login novamente.</p>');
    } 
    else if (aba === 'endereco') {
        box.innerHTML = `
            <h3>Endereço de Atendimento</h3>
            <form onsubmit="event.preventDefault(); alert('Dados salvos no cache operacional.');" style="display:flex; flex-direction:column; gap:15px; max-width:500px;">
                <div class="form-group"><label>Rua, Número e Complemento</label><input type="text" id="end-rua" required placeholder="Ex: Rua Felipe Sampaio, 123"></div>
                <div class="form-group"><label>Bairro</label><input type="text" id="end-bairro" required></div>
                <div style="display:flex; gap:15px;">
                    <div class="form-group" style="flex:1;"><label>Cidade</label><input type="text" value="Itapajé" disabled style="background:#eee;"></div>
                    <div class="form-group" style="width: 150px;"><label>Estado</label><input type="text" value="Ceará" disabled style="background:#eee;"></div>
                </div>
                <button type="submit" class="btn-yellow" style="margin-top:10px;">Salvar Endereço</button>
            </form>`;
    } 
    else if (aba === 'detalhes') {
        box.innerHTML = `
            <h3>Informações Pessoais</h3>
            <form onsubmit="event.preventDefault(); alert('Perfil atualizado com sucesso.');" style="display:flex; flex-direction:column; gap:15px; max-width:500px;">
                <div style="display:flex; gap:15px;">
                    <div class="form-group" style="flex:1;"><label>Nome</label><input type="text" id="det-nome" placeholder="Vitor"></div>
                    <div class="form-group" style="flex:1;"><label>Sobrenome</label><input type="text" id="det-sobrenome" placeholder="André"></div>
                </div>
                <div class="form-group"><label>Telefone / WhatsApp</label><input type="text" id="det-tel" placeholder="(88) 9..."></div>
                <h4 style="margin:20px 0 5px 0; font-weight:normal; border-bottom:1px solid #eee; padding-bottom:5px;">Alteração de Senha</h4>
                <div class="form-group"><label>Nova Senha (deixe vazio para não alterar)</label><input type="password"></div>
                <button type="submit" class="btn-yellow" style="margin-top:10px;">Salvar Alterações</button>
            </form>`;
    }
}

function renderizarDetalhesPedido(id) {
    const pedido = pedidosGlobais.find(p => p.id === id);
    const box = document.getElementById('aba-content');
    
    if (!pedido) {
        box.innerHTML = '<p>Erro ao carregar detalhes do pedido.</p><button class="btn-yellow" onclick="renderizarMinhaConta(\'pedidos\')">Voltar</button>';
        return;
    }

    box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <h3>Detalhes do Pedido #${pedido.id}</h3>
            <button onclick="renderizarMinhaConta('pedidos')" class="btn-yellow">Voltar</button>
        </div>
        
        <div class="summary-box">
            <p><strong>Status:</strong> <span style="color:var(--yellow); text-transform:uppercase;">${pedido.status}</span></p>
            <p><strong>Data:</strong> ${pedido.date_created || pedido.date || 'N/A'}</p>
            <p><strong>Total:</strong> ${parseFloat(pedido.total).toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}</p>
            <p><strong>Pagamento:</strong> No Local</p>
        </div>
        
        <div class="summary-box" style="margin-top: 20px;">
            <p style="text-align: center; margin:0;">
                Acompanhamento logístico ativado via <strong>WooStock</strong>.<br>
                O prestador de serviço receberá as coordenadas e irá até o local informado no agendamento.
            </p>
        </div>
    `;
}	
