// --- INICIALIZAÇÃO DE DADOS BANCO LOCAL ---
if (!localStorage.getItem('zapcob_clientes')) {
    localStorage.setItem('zapcob_clientes', JSON.stringify([
        { id: '101', nome: 'Carlos Alberto Silva', telefone: '11999998888', email: 'carlos@email.com' },
        { id: '102', nome: 'Mariana Costa Ramos', telefone: '21988887777', email: 'mariana@email.com' },
        { id: '103', nome: 'Roberto Alves Souza', telefone: '31977776666', email: 'roberto@email.com' }
    ]));
}

if (!localStorage.getItem('zapcob_cobrancas')) {
    localStorage.setItem('zapcob_cobrancas', JSON.stringify([
        { id: '201', clienteId: '101', valor: 1250.00, vencimento: '2026-06-15', status: 'Pendente', obs: 'Contrato Serviços Advocatícios' },
        { id: '202', clienteId: '102', valor: 450.90, vencimento: '2026-05-10', status: 'Atrasado', obs: 'Mensalidade Licença de Software' },
        { id: '203', clienteId: '103', valor: 3200.00, vencimento: '2026-06-01', status: 'Pago', obs: 'Consultoria de TI' },
        { id: '204', clienteId: '101', valor: 600.00, vencimento: '2026-04-20', status: 'Atrasado', obs: 'Manutenção Mensal' }
    ]));
}

// Global Getters
const getClientes = () => JSON.parse(localStorage.getItem('zapcob_clientes'));
const getCobrancas = () => JSON.parse(localStorage.getItem('zapcob_cobrancas'));
const salvarDados = (chave, dados) => localStorage.setItem(chave, JSON.stringify(dados));

// Formatações Utilitárias
const formatarMoeda = (v) => parseFloat(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const formatarData = (d) => {
    const [ano, mes, dia] = d.split('-');
    return `${dia}/${mes}/${ano}`;
};

// Regra de Negócio: Atualizar cobranças vencidas para 'Atrasado'
function recalcularStatusCobrancas() {
    const cobrancas = getCobrancas();
    const hoje = new Date().toISOString().split('T')[0];
    let alterado = false;

    cobrancas.forEach(cob => {
        if (cob.status === 'Pendente' && cob.vencimento < hoje) {
            cob.status = 'Atrasado';
            alterado = true;
        }
    });
    if (alterado) salvarDados('zapcob_cobrancas', cobrancas);
}
recalcularStatusCobrancas();
