/**
 * ============================================================================
 * 1. ESTADO INICIAL DA APLICAÇÃO (EM MEMÓRIA)
 * ============================================================================
 * Contém dados iniciais simulando um estoque real de embalagens e um histórico
 * pré-populado para demonstração imediata.
 */

let inventory = [
    {
        id: 'box-1',
        sku: 'CX-161106-E',
        name: 'Caixa E-commerce Mini (Correios)',
        length: 16,
        width: 11,
        height: 6,
        flute: 'Onda E',
        material: 'Kraft Pardo',
        style: 'Corte e Vinco',
        qty: 840,
        minQty: 200,
        cost: 1.15,
        location: 'Rua A - P01'
    },
    {
        id: 'box-2',
        sku: 'CX-302015-B',
        name: 'Caixa Padrão Média E-commerce',
        length: 30,
        width: 20,
        height: 15,
        flute: 'Onda B',
        material: 'Kraft Pardo',
        style: 'Maleta Normal',
        qty: 145,
        minQty: 250,
        cost: 2.40,
        location: 'Rua A - P03'
    },
    {
        id: 'box-3',
        sku: 'CX-403025-C',
        name: 'Caixa Transporte Geral Grande',
        length: 40,
        width: 30,
        height: 25,
        flute: 'Onda C',
        material: 'Reciclado',
        style: 'Maleta Normal',
        qty: 420,
        minQty: 150,
        cost: 3.85,
        location: 'Rua B - P02'
    },
    {
        id: 'box-4',
        sku: 'CX-604040-BC',
        name: 'Caixa Pesada Reforçada (Mudança/Exportação)',
        length: 60,
        width: 40,
        height: 40,
        flute: 'Onda BC',
        material: 'Kraft Pardo',
        style: 'Maleta Normal',
        qty: 0,
        minQty: 80,
        cost: 8.90,
        location: 'Rua C - P01'
    },
    {
        id: 'box-5',
        sku: 'CX-252508-E',
        name: 'Caixa Presente / Kit Premium Branca',
        length: 25,
        width: 25,
        height: 8,
        flute: 'Onda E',
        material: 'Branco',
        style: 'Corte e Vinco',
        qty: 310,
        minQty: 100,
        cost: 3.10,
        location: 'Rua A - P05'
    }
];

let historyLog = [
    {
        id: 'mov-1',
        timestamp: new Date(Date.now() - 1000 * 60 * 140),
        type: 'in',
        sku: 'CX-161106-E',
        name: 'Caixa E-commerce Mini (Correios)',
        qty: 500,
        resultingBalance: 840,
        reason: 'Recebimento NF-e 10492 - Papelão Sul'
    },
    {
        id: 'mov-2',
        timestamp: new Date(Date.now() - 1000 * 60 * 65),
        type: 'out',
        sku: 'CX-302015-B',
        name: 'Caixa Padrão Média E-commerce',
        qty: 120,
        resultingBalance: 145,
        reason: 'Expedição Pedidos Marketplace (Turno Manhã)'
    },
    {
        id: 'mov-3',
        timestamp: new Date(Date.now() - 1000 * 60 * 25),
        type: 'out',
        sku: 'CX-604040-BC',
        name: 'Caixa Pesada Reforçada (Mudança/Exportação)',
        qty: 35,
        resultingBalance: 0,
        reason: 'Envio Lote Industrial #882'
    }
];

// Armazena temporariamente o ID do item selecionado para exclusão
let pendingDeleteId = null;

// Chaves usadas para identificar os dados no navegador
const STORAGE_KEYS = {
    inventory: 'boxcontrol_inventory',
    history: 'boxcontrol_history'
};

// Salva o inventário e o histórico no localStorage (convertendo para texto JSON)
function saveData() {
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(historyLog));
}

// Carrega os dados salvos ao abrir a página (se existirem)
function loadData() {
    const savedInventory = localStorage.getItem(STORAGE_KEYS.inventory);
    const savedHistory = localStorage.getItem(STORAGE_KEYS.history);

    if (savedInventory) {
        inventory = JSON.parse(savedInventory);
    }

    if (savedHistory) {
        // Reconverte o campo timestamp de texto (ISO) de volta para objeto Date
        historyLog = JSON.parse(savedHistory).map(entry => ({
            ...entry,
            timestamp: new Date(entry.timestamp)
        }));
    }
}


/**
 * ============================================================================
 * 2. UTILITÁRIOS DE FORMATAÇÃO E STATUS
 * ============================================================================
 */

// Formata valores numéricos para moeda brasileira (ex: R$ 1.250,50)
const formatCurrency = (val) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

// Formata números inteiros com separador de milhar (ex: 1.500)
const formatNumber = (val) => {
    return new Intl.NumberFormat('pt-BR').format(val);
};

// Formata objetos Date para o padrão dd/mm/aa hh:mm
const formatDateTime = (dateObj) => {
    return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    }).format(dateObj);
};

// Define o status visual de um item com base na quantidade atual vs. estoque mínimo
const getStockStatus = (item) => {
    if (item.qty === 0) {
        return { code: 'out', label: 'Zerado', classes: 'bg-rose-100 text-rose-700 border-rose-200' };
    }
    if (item.qty <= item.minQty) {
        return { code: 'low', label: 'Estoque Baixo', classes: 'bg-amber-100 text-amber-800 border-amber-200' };
    }
    return { code: 'ok', label: 'Normal', classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
};


/**
 * ============================================================================
 * 3. NOTIFICAÇÕES FLUTUANTES (TOAST)
 * ============================================================================
 */

// Exibe uma mensagem temporária no canto inferior direito da tela
function showToast(message, type = 'success') {
    try {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');

        const styles = {
            success: 'bg-slate-900 text-white border-slate-700',
            error: 'bg-rose-600 text-white border-rose-700',
            info: 'bg-kraft-700 text-white border-kraft-800'
        };

        const icons = {
            success: 'check-circle-2',
            error: 'alert-circle',
            info: 'info'
        };

        toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all duration-300 transform translate-y-2 opacity-0 ${styles[type] || styles.success}`;
        toast.innerHTML = `
            <i data-lucide="${icons[type] || icons.success}" class="w-4 h-4 shrink-0"></i>
            <span class="flex-1">${message}</span>
        `;

        container.appendChild(toast);
        lucide.createIcons({ root: toast });

        // Aciona a transição de entrada no próximo frame de renderização
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-2', 'opacity-0');
        });

        // Remove o toast após 3,5 segundos com animação de saída
        setTimeout(() => {
            toast.classList.add('translate-y-2', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    } catch (err) {
        console.error('Erro ao exibir notificação:', err);
    }
}


/**
 * ============================================================================
 * 4. RENDERIZAÇÃO DOS INDICADORES (KPIs) E LISTAGENS
 * ============================================================================
 */

// Recalcula e atualiza os 4 cards de indicadores e o contador da aba de histórico
function updateKPIs() {
    const totalUnits = inventory.reduce((acc, item) => acc + item.qty, 0);
    const totalValue = inventory.reduce((acc, item) => acc + (item.qty * item.cost), 0);
    const lowStockCount = inventory.filter(item => item.qty <= item.minQty).length;
    const totalSkus = inventory.length;

    document.getElementById('kpiTotalUnits').textContent = formatNumber(totalUnits);
    document.getElementById('kpiTotalValue').textContent = formatCurrency(totalValue);
    document.getElementById('kpiLowStock').textContent = formatNumber(lowStockCount);
    document.getElementById('kpiTotalSkus').textContent = formatNumber(totalSkus);
    document.getElementById('historyBadge').textContent = historyLog.length;
}

// Aplica busca textual, filtros de status/onda e ordenação sobre o array inventory
function getFilteredInventory() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    const statusFilter = document.getElementById('filterStatus').value;
    const fluteFilter = document.getElementById('filterFlute').value;
    const sortBy = document.getElementById('sortBy').value;

    let filtered = inventory.filter(item => {
        const dimString = `${item.length || ''}x${item.width || ''}x${item.height || ''}`;
        const matchesSearch = !query ||
            (item.sku || '').toLowerCase().includes(query) ||
            (item.name || '').toLowerCase().includes(query) ||
            (item.location || '').toLowerCase().includes(query) ||
            (item.material || '').toLowerCase().includes(query) ||
            dimString.includes(query);

        const status = getStockStatus(item).code;
        const matchesStatus = statusFilter === 'all' || status === statusFilter;
        const matchesFlute = fluteFilter === 'all' || item.flute === fluteFilter;

        return matchesSearch && matchesStatus && matchesFlute;
    });

    // Ordena os resultados conforme critério selecionado
    filtered.sort((a, b) => {
        if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
        if (sortBy === 'qty-asc') return (a.qty || 0) - (b.qty || 0);
        if (sortBy === 'qty-desc') return (b.qty || 0) - (a.qty || 0);
        if (sortBy === 'cost-desc') return (b.cost || 0) - (a.cost || 0);
        return 0;
    });

    return filtered;
}

// Renderiza os itens filtrados tanto na tabela desktop quanto nos cards mobile
function renderInventory() {
    try {
        const items = getFilteredInventory();
        const tbody = document.getElementById('inventoryTableBody');
        const mobileContainer = document.getElementById('inventoryMobileCards');
        const emptyState = document.getElementById('emptyInventoryState');

        tbody.innerHTML = '';
        mobileContainer.innerHTML = '';

        if (items.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        items.forEach(item => {
            const hasDims = item.length || item.width || item.height;
            const dims = hasDims
                ? `${item.length ?? '-'} × ${item.width ?? '-'} × ${item.height ?? '-'} cm`
                : 'Dimensões não informadas';

            const displayName = item.name || 'Modelo sem descrição';
            const displaySku = item.sku || 'Sem SKU';

            // Monta apenas as tags preenchidas (Onda, Material, Corte)
            const specsTags = [
                item.flute ? `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-kraft-100 text-kraft-800">${item.flute}</span>` : '',
                item.material ? `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${item.material}</span>` : '',
                item.style ? `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${item.style}</span>` : ''
            ].filter(Boolean).join('');

            // 1. Criação da linha da tabela (Desktop)
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-50/80 transition-colors';
            tr.innerHTML = `
                <td class="py-3.5 px-4">
                    <div class="font-semibold text-slate-900">${item.name}</div>
                    <div class="text-xs font-mono text-slate-500 mt-0.5">${item.sku}</div>
                </td>
                <td class="py-3.5 px-4">
                    <div class="font-medium text-slate-800">${dims}</div>
                    <div class="flex flex-wrap gap-1.5 mt-1">
                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-kraft-100 text-kraft-800">${item.flute}</span>
                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${item.material}</span>
                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${item.style}</span>
                    </div>
                </td>
                <td class="py-3.5 px-4 text-slate-600">
                    <span class="inline-flex items-center gap-1 text-xs font-medium bg-slate-100 px-2.5 py-1 rounded-lg">
                        <i data-lucide="map-pin" class="w-3.5 h-3.5 text-slate-400"></i>
                        ${item.location || 'Não definida'}
                    </span>
                </td>
                <td class="py-3.5 px-4 text-right font-medium text-slate-700">
                    ${formatCurrency(item.cost)}
                </td>
                <td class="py-3.5 px-4 text-center">
                    <div class="text-base font-bold ${item.qty <= item.minQty ? 'text-rose-600' : 'text-slate-900'}">${formatNumber(item.qty)}</div>
                    <div class="text-xs text-slate-400">mín: ${formatNumber(item.minQty)}</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                    <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${status.classes}">
                        ${status.label}
                    </span>
                </td>
                <td class="py-3.5 px-4 text-right">
                    <div class="inline-flex items-center gap-1.5">
                        <button type="button" onclick="openMoveModal('${item.id}', 'in')" class="p-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors" title="Registrar Entrada">
                            <i data-lucide="plus-circle" class="w-4 h-4"></i>
                        </button>
                        <button type="button" onclick="openMoveModal('${item.id}', 'out')" class="p-2 text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors" title="Registrar Saída">
                            <i data-lucide="minus-circle" class="w-4 h-4"></i>
                        </button>
                        <button type="button" onclick="openBoxModal('${item.id}')" class="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Editar Modelo">
                            <i data-lucide="pencil" class="w-4 h-4"></i>
                        </button>
                        <button type="button" onclick="openDeleteModal('${item.id}')" class="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Excluir Modelo">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);

            // 2. Criação do card responsivo (Mobile)
            const card = document.createElement('div');
            card.className = 'p-4 space-y-3';
            card.innerHTML = `
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <span class="text-xs font-mono text-slate-500">${item.sku}</span>
                        <h3 class="font-bold text-slate-900 text-sm">${item.name}</h3>
                    </div>
                    <span class="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${status.classes}">
                        ${status.label}
                    </span>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div>
                        <span class="text-slate-400 block">Dimensões</span>
                        <span class="font-semibold text-slate-800">${dims}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 block">Especificação</span>
                        <span class="font-semibold text-slate-800">${item.flute} • ${item.material}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 block">Localização</span>
                        <span class="font-medium text-slate-700">${item.location || 'Não definida'}</span>
                    </div>
                    <div>
                        <span class="text-slate-400 block">Custo Unitário</span>
                        <span class="font-semibold text-slate-800">${formatCurrency(item.cost)}</span>
                    </div>
                </div>

                <div class="flex items-center justify-between pt-1">
                    <div>
                        <span class="text-xs text-slate-500">Em estoque:</span>
                        <span class="text-lg font-bold ml-1 ${item.qty <= item.minQty ? 'text-rose-600' : 'text-slate-900'}">${formatNumber(item.qty)}</span>
                        <span class="text-xs text-slate-400 ml-1">(mín. ${formatNumber(item.minQty)})</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="openMoveModal('${item.id}', 'in')" class="px-2.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 active:bg-emerald-100 rounded-xl flex items-center gap-1">
                            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Entrada
                        </button>
                        <button type="button" onclick="openMoveModal('${item.id}', 'out')" class="px-2.5 py-2 text-xs font-semibold text-amber-700 bg-amber-50 active:bg-amber-100 rounded-xl flex items-center gap-1">
                            <i data-lucide="minus" class="w-3.5 h-3.5"></i> Saída
                        </button>
                        <button type="button" onclick="openBoxModal('${item.id}')" class="p-2 text-slate-600 bg-slate-100 rounded-xl">
                            <i data-lucide="pencil" class="w-4 h-4"></i>
                        </button>
                        <button type="button" onclick="openDeleteModal('${item.id}')" class="p-2 text-rose-600 bg-rose-50 rounded-xl">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
            `;
            mobileContainer.appendChild(card);
        });

        // Reprocessa os ícones Lucide inseridos dinamicamente
        lucide.createIcons();
    } catch (err) {
        console.error('Erro ao renderizar inventário:', err);
        showToast('Erro ao carregar a lista de estoque.', 'error');
    }
}

// Renderiza a tabela de histórico de movimentações aplicando o filtro de tipo
function renderHistory() {
    const filterType = document.getElementById('filterHistoryType').value;
    const tbody = document.getElementById('historyTableBody');
    const emptyState = document.getElementById('emptyHistoryState');

    const filtered = historyLog.filter(entry => filterType === 'all' || entry.type === filterType);

    tbody.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');

    filtered.forEach(entry => {
        const isIn = entry.type === 'in';
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50/80 transition-colors';
        tr.innerHTML = `
            <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">${formatDateTime(entry.timestamp)}</td>
            <td class="py-3 px-4 whitespace-nowrap">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${isIn ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
                    <i data-lucide="${isIn ? 'arrow-down-left' : 'arrow-up-right'}" class="w-3.5 h-3.5"></i>
                    ${isIn ? 'Entrada' : 'Saída'}
                </span>
            </td>
            <td class="py-3 px-4">
                <div class="font-medium text-slate-900">${entry.name}</div>
                <div class="text-xs font-mono text-slate-500">${entry.sku}</div>
            </td>
            <td class="py-3 px-4 text-right font-bold whitespace-nowrap ${isIn ? 'text-emerald-600' : 'text-amber-700'}">
                ${isIn ? '+' : '-'}${formatNumber(entry.qty)}
            </td>
            <td class="py-3 px-4 text-right font-medium text-slate-700 whitespace-nowrap">
                ${formatNumber(entry.resultingBalance)} un.
            </td>
            <td class="py-3 px-4 text-slate-600 text-xs">${entry.reason}</td>
        `;
        tbody.appendChild(tr);
    });

    lucide.createIcons();
}


/**
 * ============================================================================
 * 5. MODAL DE CADASTRO E EDIÇÃO DE CAIXAS
 * ============================================================================
 */

// Calcula em tempo real o volume interno em litros: (C * L * A) / 1000
function updateVolumePreview() {
    const l = parseFloat(document.getElementById('boxLength').value) || 0;
    const w = parseFloat(document.getElementById('boxWidth').value) || 0;
    const h = parseFloat(document.getElementById('boxHeight').value) || 0;
    const liters = (l * w * h) / 1000;
    document.getElementById('volumePreview').textContent = `Volume: ${liters.toFixed(1).replace('.', ',')} L`;
}

// Abre o modal vazio (novo cadastro) ou preenchido (edição se receber um ID)
function openBoxModal(id = null) {
    const modal = document.getElementById('boxModal');
    const form = document.getElementById('boxForm');
    form.reset();

    if (id) {
        const item = inventory.find(b => b.id === id);
        if (!item) return;

        document.getElementById('boxModalTitle').textContent = 'Editar Modelo de Caixa';
        document.getElementById('boxId').value = item.id;
        document.getElementById('boxSku').value = item.sku ?? '';
        document.getElementById('boxName').value = item.name ?? '';
        document.getElementById('boxLength').value = item.length ?? '';
        document.getElementById('boxWidth').value = item.width ?? '';
        document.getElementById('boxHeight').value = item.height ?? '';
        document.getElementById('boxFlute').value = item.flute ?? '';
        document.getElementById('boxMaterial').value = item.material ?? '';
        document.getElementById('boxStyle').value = item.style ?? '';
        document.getElementById('boxQty').value = item.qty ?? '';
        document.getElementById('boxMinQty').value = item.minQty ?? '';
        document.getElementById('boxCost').value = item.cost ?? '';
        document.getElementById('boxLocation').value = item.location ?? '';
    } else {
        document.getElementById('boxModalTitle').textContent = 'Cadastrar Nova Caixa';
        document.getElementById('boxId').value = '';
    }

    updateVolumePreview();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeBoxModal() {
    const modal = document.getElementById('boxModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Processa o envio do formulário de cadastro/edição
document.getElementById('boxForm').addEventListener('submit', function(e) {
    e.preventDefault();
    try {
        const id = document.getElementById('boxId').value;

        // Funções auxiliares para evitar NaN em campos numéricos vazios
        const parseOptionalFloat = (elId) => {
            const val = document.getElementById(elId).value;
            return val === '' ? null : parseFloat(val);
        };
        const parseNumberOrZero = (elId, isInt = false) => {
            const val = document.getElementById(elId).value;
            if (val === '') return 0;
            return isInt ? parseInt(val, 10) : parseFloat(val);
        };

        const newItemData = {
            sku: document.getElementById('boxSku').value.trim().toUpperCase(),
            name: document.getElementById('boxName').value.trim(),
            length: parseOptionalFloat('boxLength'),
            width: parseOptionalFloat('boxWidth'),
            height: parseOptionalFloat('boxHeight'),
            flute: document.getElementById('boxFlute').value,
            material: document.getElementById('boxMaterial').value,
            style: document.getElementById('boxStyle').value,
            qty: parseNumberOrZero('boxQty', true),
            minQty: parseNumberOrZero('boxMinQty', true),
            cost: parseNumberOrZero('boxCost', false),
            location: document.getElementById('boxLocation').value.trim()
        };

        const label = newItemData.sku || newItemData.name || 'Item';

        if (id) {
            const idx = inventory.findIndex(b => b.id === id);
            if (idx !== -1) {
                inventory[idx] = { ...inventory[idx], ...newItemData };
                showToast(`${label} atualizado com sucesso.`);
            }
        } else {
            const newBox = {
                id: 'box-' + Date.now(),
                ...newItemData
            };
            inventory.unshift(newBox);

            if (newBox.qty > 0) {
                historyLog.unshift({
                    id: 'mov-' + Date.now(),
                    timestamp: new Date(),
                    type: 'in',
                    sku: newBox.sku || 'Sem SKU',
                    name: newBox.name || 'Sem descrição',
                    qty: newBox.qty,
                    resultingBalance: newBox.qty,
                    reason: 'Saldo inicial de cadastro'
                });
            }
            showToast(`${label} cadastrado no estoque.`);
        }

        // Se estiver usando localStorage, mantenha o saveData() aqui:
        if (typeof saveData === 'function') saveData();

        closeBoxModal();
        updateKPIs();
        renderInventory();
        renderHistory();
    } catch (err) {
        console.error('Erro ao salvar caixa:', err);
        showToast('Verifique os dados informados e tente novamente.', 'error');
    }
});


/**
 * ============================================================================
 * 6. MODAL DE MOVIMENTAÇÃO (ENTRADAS E SAÍDAS)
 * ============================================================================
 */

// Abre o modal configurando cores, ícones e textos conforme o tipo ('in' ou 'out')
function openMoveModal(boxId, type) {
    const item = inventory.find(b => b.id === boxId);
    if (!item) return;

    const isIn = type === 'in';
    const modal = document.getElementById('moveModal');
    const errorBox = document.getElementById('moveErrorMsg');
    errorBox.classList.add('hidden');

    document.getElementById('moveForm').reset();
    document.getElementById('moveBoxId').value = boxId;
    document.getElementById('moveType').value = type;
    document.getElementById('moveModalTitle').textContent = isIn ? 'Registrar Entrada' : 'Registrar Saída';
    document.getElementById('moveModalSubtitle').textContent = `${item.sku} • Saldo atual: ${formatNumber(item.qty)} un.`;

    const iconWrap = document.getElementById('moveModalIconWrap');
    const icon = document.getElementById('moveModalIcon');
    const submitBtn = document.getElementById('moveSubmitBtn');

    if (isIn) {
        iconWrap.className = 'p-2 rounded-xl bg-emerald-100 text-emerald-700';
        icon.setAttribute('data-lucide', 'plus-circle');
        submitBtn.className = 'px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-sm';
        submitBtn.textContent = 'Confirmar Entrada';
        document.getElementById('moveReason').placeholder = 'Ex: Compra NF 4582 ou Retorno';
    } else {
        iconWrap.className = 'p-2 rounded-xl bg-amber-100 text-amber-700';
        icon.setAttribute('data-lucide', 'minus-circle');
        submitBtn.className = 'px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-sm';
        submitBtn.textContent = 'Confirmar Saída';
        document.getElementById('moveReason').placeholder = 'Ex: Expedição Pedidos ou Perda/Avaria';
    }

    lucide.createIcons();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('moveQty').focus();
}

function closeMoveModal() {
    const modal = document.getElementById('moveModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Soma incrementos rápidos (+10, +50, +100, +500) ao campo de quantidade
function addQuickMoveQty(amount) {
    const input = document.getElementById('moveQty');
    const current = parseInt(input.value, 10) || 0;
    input.value = current + amount;
}

// Valida e registra a entrada ou saída no estoque e no log de auditoria
document.getElementById('moveForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const boxId = document.getElementById('moveBoxId').value;
    const type = document.getElementById('moveType').value;
    const qty = parseInt(document.getElementById('moveQty').value, 10);
    const reason = document.getElementById('moveReason').value.trim();
    const errorBox = document.getElementById('moveErrorMsg');

    const item = inventory.find(b => b.id === boxId);
    if (!item || isNaN(qty) || qty <= 0) return;

    // Impede que o saldo fique negativo em caso de saída
    if (type === 'out' && qty > item.qty) {
        errorBox.textContent = `Saldo insuficiente. Você possui apenas ${formatNumber(item.qty)} unidades em estoque.`;
        errorBox.classList.remove('hidden');
        return;
    }

    // Atualiza o saldo do item
    item.qty = type === 'in' ? item.qty + qty : item.qty - qty;

    // Registra a operação no topo do histórico
    historyLog.unshift({
        id: 'mov-' + Date.now(),
        timestamp: new Date(),
        type,
        sku: item.sku,
        name: item.name,
        qty,
        resultingBalance: item.qty,
        reason
    });

    saveData();
    closeMoveModal();
    updateKPIs();
    renderInventory();
    renderHistory();

    const actionLabel = type === 'in' ? 'Entrada registrada' : 'Saída registrada';
    showToast(`${actionLabel}: ${formatNumber(qty)} un. de ${item.sku}.`);
});


/**
 * ============================================================================
 * 7. MODAL DE EXCLUSÃO DE ITEM
 * ============================================================================
 */

function openDeleteModal(id) {
    const item = inventory.find(b => b.id === id);
    if (!item) return;

    pendingDeleteId = id;
    document.getElementById('deleteModalText').textContent = `Tem certeza que deseja excluir "${item.name}" (${item.sku}) do inventário?`;
    const modal = document.getElementById('deleteModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeDeleteModal() {
    pendingDeleteId = null;
    const modal = document.getElementById('deleteModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// Confirma a remoção do item do array inventory
document.getElementById('confirmDeleteBtn').addEventListener('click', function() {
    if (!pendingDeleteId) return;
    const item = inventory.find(b => b.id === pendingDeleteId);
    inventory = inventory.filter(b => b.id !== pendingDeleteId);
    saveData();
    closeDeleteModal();
    updateKPIs();
    renderInventory();
    if (item) showToast(`Modelo ${item.sku} removido do estoque.`, 'info');
});


/**
 * ============================================================================
 * 8. EXPORTAÇÃO PARA CSV
 * ============================================================================
 */

// Gera e faz o download de uma planilha CSV compatível com Excel (UTF-8 com BOM e ';')
function exportToCSV() {
    try {
        if (inventory.length === 0) {
            showToast('Não há itens no estoque para exportar.', 'error');
            return;
        }

        const headers = [
            'SKU', 'Descricao', 'Comprimento_cm', 'Largura_cm', 'Altura_cm',
            'Onda', 'Material', 'Modelo', 'Localizacao', 'Quantidade',
            'Estoque_Minimo', 'Custo_Unitario_BRL', 'Valor_Total_BRL'
        ];

        const rows = inventory.map(item => [
            item.sku || '',
            `"${(item.name || '').replace(/"/g, '""')}"`,
            item.length ?? '',
            item.width ?? '',
            item.height ?? '',
            item.flute || '',
            item.material || '',
            item.style || '',
            `"${(item.location || '').replace(/"/g, '""')}"`,
            item.qty || 0,
            item.minQty || 0,
            (item.cost || 0).toFixed(2),
            ((item.qty || 0) * (item.cost || 0)).toFixed(2)
        ]);

        // '\uFEFF' garante que o Excel reconheça acentos corretamente
        const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const dateStr = new Date().toISOString().slice(0, 10);

        link.setAttribute('href', url);
        link.setAttribute('download', `estoque_caixas_${dateStr}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Planilha CSV exportada com sucesso!');
    } catch (err) {
        console.error('Erro na exportação CSV:', err);
        showToast('Falha ao exportar arquivo CSV.', 'error');
    }
}


/**
 * ============================================================================
 * 9. CONTROLE DE ABAS E INICIALIZAÇÃO DE EVENTOS
 * ============================================================================
 */

// Alterna a visibilidade entre a aba "Inventário" e a aba "Movimentações"
function switchTab(tab) {
    const btnInv = document.getElementById('tabInventory');
    const btnHist = document.getElementById('tabHistory');
    const viewInv = document.getElementById('viewInventory');
    const viewHist = document.getElementById('viewHistory');

    if (tab === 'inventory') {
        btnInv.className = 'flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-lg bg-white text-slate-900 shadow-sm transition-all flex items-center justify-center gap-2';
        btnHist.className = 'flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center justify-center gap-2';
        viewInv.classList.remove('hidden');
        viewHist.classList.add('hidden');
    } else {
        btnHist.className = 'flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-lg bg-white text-slate-900 shadow-sm transition-all flex items-center justify-center gap-2';
        btnInv.className = 'flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center justify-center gap-2';
        viewHist.classList.remove('hidden');
        viewInv.classList.add('hidden');
        renderHistory();
    }
}

// Vincula os botões principais do cabeçalho e das abas
document.getElementById('btnNewBox').addEventListener('click', () => openBoxModal());
document.getElementById('btnExportCsv').addEventListener('click', exportToCSV);
document.getElementById('tabInventory').addEventListener('click', () => switchTab('inventory'));
document.getElementById('tabHistory').addEventListener('click', () => switchTab('history'));

// Vincula os campos de busca, filtro e ordenação para atualização instantânea
document.getElementById('searchInput').addEventListener('input', renderInventory);
document.getElementById('filterStatus').addEventListener('change', renderInventory);
document.getElementById('filterFlute').addEventListener('change', renderInventory);
document.getElementById('sortBy').addEventListener('change', renderInventory);
document.getElementById('filterHistoryType').addEventListener('change', renderHistory);

// Atualiza a prévia de volume sempre que qualquer dimensão for alterada
['boxLength', 'boxWidth', 'boxHeight'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateVolumePreview);
});

// Permite fechar qualquer modal aberto pressionando a tecla ESC
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeBoxModal();
        closeMoveModal();
        closeDeleteModal();
    }
});

// Inicialização da aplicação após o carregamento completo do DOM
window.addEventListener('DOMContentLoaded', () => {
    saveData()
    updateKPIs();
    renderInventory();
    renderHistory();
    lucide.createIcons();
});