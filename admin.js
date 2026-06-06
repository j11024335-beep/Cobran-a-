let chartInstancia = null;

// Autenticação Admin
document.getElementById('admin-login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    if(document.getElementById('adm-user').value === 'admin' && document.getElementById('adm-pass').value === 'admin') {
        document.getElementById('login-wrapper').classList.add('hidden');
        document.getElementById('app-wrapper').classList.remove('hidden');
        renderizarAdmin();
    } else {
        alert('Acesso negado.');
    }
});

document.getElementById('logout-btn').addEventListener('click', () => location.reload());

// Controle de Abas
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
        this.classList.add('active');
        document.getElementById(this.dataset.tab).classList.remove('hidden');
        renderizarAdmin();
    });
});

// Inicialização e atualização de telas
function renderizarAdmin() {
    calcularCards();
    renderHomeUrgentes();
    renderClientesTable();
    renderCobrancasTable();
    construirGrafico();
}

function calcularCards() {
    let rec = 0, pen = 0, atr = 0;
    getCobrancas().forEach(c => {
        if(c.status === 'Pago') rec += c.valor;
        else if(c.status === 'Pendente') pen += c.valor;
        else if(c.status === 'Atrasado') atr += c.valor;
    });
    document.getElementById('m-rec').innerText = formatarMoeda(rec);
    document.getElementById('m-pen').innerText = formatarMoeda(pen);
    document.getElementById('m-atr').innerText = formatarMoeda(atr);
}

function construirGrafico() {
    const ctx = document.getElementById('statusChart');
    if(!ctx) return;
    
    let pago = 0, pend = 0, atras = 0;
    getCobrancas().forEach(c => {
        if(c.status === 'Pago') pago++;
        else if(c.status === 'Pendente') pend++;
        else if(c.status === 'Atrasado') atras++;
    });

    if(chartInstancia) chartInstancia.destroy();

    chartInstancia = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pagas', 'Pendentes', 'Em Atraso'],
            datasets: [{
                data: [pago, pend, atras],
                backgroundColor: ['#128C7E', '#f39c12', '#e74c3c'],
                borderWidth: 0
            }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
}

// Renderizar Cobranças Críticas na Home
function renderHomeUrgentes() {
    const tbody = document.querySelector('#table-urgentes tbody');
    if(!tbody) return;
    tbody.innerHTML = '';
    
    const atrasadas = getCobrancas().filter(c => c.status === 'Atrasado');
    atrasadas.forEach(cob => {
        const cli = getClientes().find(x => x.id === cob.clienteId) || {nome:'Desconhecido'};
        tbody.innerHTML += `
            <tr>
                <td><b>${cli.nome}</b></td>
                <td class="text-danger">${formatarMoeda(cob.valor)}</td>
                <td>${formatarData(cob.vencimento)}</td>
                <td><button class="btn-icon text-whatsapp" onclick="dispararCobranca('${cob.id}')"><i class="fab fa-whatsapp"></i></button></td>
            </tr>
        `;
    });
}

// Renderizar Clientes
function renderClientesTable(filtro = '') {
    const tbody = document.querySelector('#table-cli tbody');
    if(!tbody) return;
    tbody.innerHTML = '';

    getClientes().filter(c => c.nome.toLowerCase().includes(filtro.toLowerCase())).forEach(c => {
        tbody.innerHTML += `
            <tr>
                <td>${c.nome}</td>
                <td>${c.telefone}</td>
                <td>${c.email}</td>
                <td>
                    <button class="btn-icon" onclick="editarCliente('${c.id}')"><i class="fas fa-edit"></i></button>
                    <button class="btn-icon text-danger" onclick="excluirCliente('${c.id}')"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

document.getElementById('search-cli').addEventListener('input', (e) => renderClientesTable(e.target.value));

// Operações de Cliente
function abrirModalCliente() { document.getElementById('modal-cli').classList.add('active'); }
function fecharModais() { 
    document.querySelectorAll('.modal-layer').forEach(m => m.classList.remove('active')); 
    document.getElementById('form-cli').reset(); document.getElementById('form-cob').reset();
    document.getElementById('cli-id').value = ''; document.getElementById('cob-id').value = '';
}

document.getElementById('form-cli').addEventListener('submit', function(e){
    e.preventDefault();
    const id = document.getElementById('cli-id').value;
    const lista = getClientes();
    
    const obj = {
        id: id || Date.now().toString(),
        nome: document.getElementById('cli-nome').value,
        telefone: document.getElementById('cli-tel').value.replace(/\D/g, ''),
        email: document.getElementById('cli-email').value
    };

    if(id) {
        const idx = lista.findIndex(c => c.id === id);
        lista[idx] = obj;
    } else { lista.push(obj); }

    salvarDados('zapcob_clientes', lista);
    fecharModais();
    renderizarAdmin();
});

function editarCliente(id) {
    const c = getClientes().find(x => x.id === id);
    document.getElementById('cli-id').value = c.id;
    document.getElementById('cli-nome').value = c.nome;
    document.getElementById('cli-tel').value = c.telefone;
    document.getElementById('cli-email').value = c.email;
    abrirModalCliente();
}

function excluirCliente(id) {
    if(confirm('A exclusão removerá o cliente e todas as suas contas. Prosseguir?')) {
        salvarDados('zapcob_clientes', getClientes().filter(c => c.id !== id));
        salvarDados('zapcob_cobrancas', getCobrancas().filter(cb => cb.clienteId !== id));
        renderizarAdmin();
    }
}

// Renderizar Cobranças Gerais
let filtroStatus = 'Todos';
function renderCobrancasTable() {
    const tbody = document.querySelector('#table-cob tbody');
    if(!tbody) return;
    tbody.innerHTML = '';

    getCobrancas().filter(c => filtroStatus === 'Todos' || c.status === filtroStatus).forEach(cob => {
        const cli = getClientes().find(x => x.id === cob.clienteId) || {nome:'Removido'};
        tbody.innerHTML += `
            <tr>
                <td><b>${cli.nome}</b></td>
                <td>${formatarMoeda(cob.valor)}</td>
                <td>${formatarData(cob.vencimento)}</td>
                <td><span class="status-badge st-${cob.status.toLowerCase()}">${cob.status}</span></td>
                <td><small>${cob.obs || '-'}</small></td>
                <td>
                    ${cob.status !== 'Pago' ? `<button class="btn-icon text-success" title="Dar Baixa" onclick="liquidarCob('${cob.id}')"><i class="fas fa-check-circle"></i></button>` : ''}
                    <button class="btn-icon text-whatsapp" title="Notificar WhatsApp" onclick="dispararCobranca('${cob.id}')"><i class="fab fa-whatsapp"></i></button>
                    <button class="btn-icon" title="Editar" onclick="editarCobranca('${cob.id}')"><i class="fas fa-pen"></i></button>
                    <button class="btn-icon text-danger" title="Estornar/Deletar" onclick="excluirCob('${cob.id}')"><i class="fas fa-times"></i></button>
                </td>
            </tr>
        `;
    });
}

document.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', function() {
        document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
        this.classList.add('active');
        filtroStatus = this.dataset.status;
        renderCobrancasTable();
    });
});

function abrirModalCobranca() {
    const sel = document.getElementById('cob-cli');
    sel.innerHTML = '<option value="">Escolha o Devedor...</option>';
    getClientes().forEach(c => sel.innerHTML += `<option value="${c.id}">${c.nome}</option>`);
    document.getElementById('modal-cob').classList.add('active');
}

document.getElementById('form-cob').addEventListener('submit', function(e){
    e.preventDefault();
    const id = document.getElementById('cob-id').value;
    const lista = getCobrancas();
    const val = parseFloat(document.getElementById('cob-val').value);
    const ven = document.getElementById('cob-ven').value;
    
    let status = 'Pendente';
    if (ven < new Date().toISOString().split('T')[0]) status = 'Atrasado';

    if(id) {
        const idx = lista.findIndex(x => x.id === id);
        status = lista[idx].status === 'Pago' ? 'Pago' : status; 
        lista[idx] = { id, clienteId: document.getElementById('cob-cli').value, valor: val, vencimento: ven, obs: document.getElementById('cob-obs').value, status };
    } else {
        lista.push({ id: Date.now().toString(), clienteId: document.getElementById('cob-cli').value, valor: val, vencimento: ven, obs: document.getElementById('cob-obs').value, status });
    }

    salvarDados('zapcob_cobrancas', lista);
    fecharModais();
    renderizarAdmin();
});

function editarCobranca(id) {
    const c = getCobrancas().find(x => x.id === id);
    abrirModalCobranca();
    document.getElementById('cob-id').value = c.id;
    document.getElementById('cob-cli').value = c.clienteId;
    document.getElementById('cob-val').value = c.valor;
    document.getElementById('cob-ven').value = c.vencimento;
    document.getElementById('cob-obs').value = c.obs;
}

function liquidarCob(id) {
    const list = getCobrancas();
    const idx = list.findIndex(x => x.id === id);
    list[idx].status = 'Pago';
    salvarDados('zapcob_cobrancas', list);
    renderizarAdmin();
}

function excluirCob(id) {
    if(confirm('Deseja excluir permanentemente este faturamento?')) {
        salvarDados('zapcob_cobrancas', getCobrancas().filter(x => x.id !== id));
        renderizarAdmin();
    }
}

// Disparador de Link Inteligente
function dispararCobranca(id) {
    const cob = getCobrancas().find(x => x.id === id);
    const cli = getClientes().find(x => x.id === cob.clienteId);
    
    // Alvo aponta dinamicamente para o portal do cliente enviando o ID dele codificado na URL
    const urlPortalCliente = `${window.location.origin}/cliente.html?id=${cli.id}`;

    const txt = `Olá, ${cli.nome}.\nIdentificamos uma pendência no valor de R$ ${cob.valor.toLocaleString('pt-BR', {minimumFractionDigits:2})}.\nVencimento: ${formatarData(cob.vencimento)}.\n\nPara visualizar seus débitos e simular uma proposta de negociação facilitada, acesse seu portal exclusivo:\n${urlPortalCliente}\n\nCaso já tenha efetuado o pagamento, desconsidere esta mensagem.\nObrigado.`;
    
    window.open(`https://wa.me/55${cli.telefone}?text=${encodeURIComponent(txt)}`, '_blank');
}
