const $ = (id) => document.getElementById(id);
const STORAGE_KEYS = { inventory: 'boxcontrol_inventory', history: 'boxcontrol_history' };

let inventory = [
    { id: 'box-1', sku: 'CX-161106-E', name: 'Caixa E-commerce Mini (Correios)', length: 16, width: 11, height: 6, flute: 'Onda E', material: 'Kraft Pardo', style: 'Corte e Vinco', qty: 840, minQty: 200, bundleQty: 50, cost: 1.15, location: 'Rua A - P01', image: '' },
    { id: 'box-2', sku: 'CX-302015-B', name: 'Caixa Padrão Média E-commerce', length: 30, width: 20, height: 15, flute: 'Onda B', material: 'Kraft Pardo', style: 'Maleta Normal', qty: 145, minQty: 250, bundleQty: 25, cost: 2.40, location: 'Rua A - P03', image: '' },
    { id: 'box-3', sku: 'CX-403025-C', name: 'Caixa Transporte Geral Grande', length: 40, width: 30, height: 25, flute: 'Onda C', material: 'Reciclado', style: 'Maleta Normal', qty: 420, minQty: 150, bundleQty: 20, cost: 3.85, location: 'Rua B - P02', image: '' },
    { id: 'box-4', sku: 'CX-604040-BC', name: 'Caixa Pesada Reforçada (Mudança)', length: 60, width: 40, height: 40, flute: 'Onda BC', material: 'Kraft Pardo', style: 'Maleta Normal', qty: 0, minQty: 80, bundleQty: 10, cost: 8.90, location: 'Rua C - P01', image: '' },
    { id: 'box-5', sku: 'CX-252508-E', name: 'Caixa Presente / Kit Premium Branca', length: 25, width: 25, height: 8, flute: 'Onda E', material: 'Branco', style: 'Corte e Vinco', qty: 310, minQty: 100, bundleQty: 50, cost: 3.10, location: 'Rua A - P05', image: '' }
];

let historyLog = [
    { id: 'mov-1', timestamp: new Date(Date.now() - 8400000), type: 'in', sku: 'CX-161106-E', name: 'Caixa E-commerce Mini (Correios)', qty: 500, resultingBalance: 840, reason: 'Recebimento NF-e 10492' },
    { id: 'mov-2', timestamp: new Date(Date.now() - 3900000), type: 'out', sku: 'CX-302015-B', name: 'Caixa Padrão Média E-commerce', qty: 120, resultingBalance: 145, reason: 'Expedição Marketplace' },
    { id: 'mov-3', timestamp: new Date(Date.now() - 1500000), type: 'out', sku: 'CX-604040-BC', name: 'Caixa Pesada Reforçada (Mudança)', qty: 35, resultingBalance: 0, reason: 'Envio Lote #882' }
];

let pendingDeleteId = null;

// ==================== PERSISTÊNCIA ====================

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(historyLog));
    } catch {
        showToast('Limite de espaço atingido. Remova algumas fotos ou itens.', 'error');
    }
}

function loadData() {
    const inv = localStorage.getItem(STORAGE_KEYS.inventory);
    const hist = localStorage.getItem(STORAGE_KEYS.history);
    if (inv) inventory = JSON.parse(inv);
    if (hist) historyLog = JSON.parse(hist).map(e => ({ ...e, timestamp: new Date(e.timestamp) }));
}

// ==================== UTILITÁRIOS ====================

const fmtMoney = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
const fmtNum = (v) => new Intl.NumberFormat('pt-BR').format(v || 0);
const fmtDate = (d) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d);

function getStatus(item) {
    if ((item.qty || 0) === 0) return { code: 'out', label: 'Zerado', classes: 'bg-rose-100 text-rose-700 border-rose-200' };
    if (item.qty <= (item.minQty || 0)) return { code: 'low', label: 'Estoque Baixo', classes: 'bg-amber-100 text-amber-800 border-amber-200' };
    return { code: 'ok', label: 'Normal', classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
}

function toggleModal(id, show) {
    $(id).classList.toggle('hidden', !show);
    $(id).classList.toggle('flex', show);
}

function showToast(msg, type = 'success') {
    const styles = { success: 'bg-slate-900 border-slate-700', error: 'bg-rose-600 border-rose-700', info: 'bg-kraft-700 border-kraft-800' };
    const icons = { success: 'check-circle-2', error: 'alert-circle', info: 'info' };
    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-white text-sm font-medium transition-all duration-300 translate-y-2 opacity-0 ${styles[type]}`;
    toast.innerHTML = `<i data-lucide="${icons[type]}" class="w-4 h-4 shrink-0"></i><span class="flex-1">${msg}</span>`;
    $('toastContainer').appendChild(toast);
    lucide.createIcons({ root: toast });
    requestAnimationFrame(() => toast.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => { toast.classList.add('translate-y-2', 'opacity-0'); setTimeout(() => toast.remove(), 300); }, 3500);
}

// ==================== IMAGENS (COMPRESSÃO E ZOOM) ====================

function compressImage(file, maxWidth = 800, quality = 0.78) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = (e) => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                let { width, height } = img;
                if (width > maxWidth) { height = Math.round((height * maxWidth) / width); width = maxWidth; }
                const canvas = Object.assign(document.createElement('canvas'), { width, height });
                canvas.getContext('2d').drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function setImagePreview(base64) {
    const preview = $('boxImagePreview');
    $('boxImageData').value = base64 || '';
    base64 ? (preview.src = base64) : preview.removeAttribute('src');
    preview.classList.toggle('hidden', !base64);
    $('boxImagePlaceholder').classList.toggle('hidden', !!base64);
    $('btnRemoveImage').classList.toggle('hidden', !base64);
}

function openImageZoom(id) {
    const item = inventory.find(b => b.id === id);
    if (!item?.image) return;
    $('zoomImageSrc').src = item.image;
    $('zoomImageTitle').textContent = item.name || 'Modelo sem descrição';
    $('zoomImageSku').textContent = item.sku || 'Sem SKU';
    toggleModal('imageZoomModal', true);
    lucide.createIcons();
}

function closeImageZoom() {
    toggleModal('imageZoomModal', false);
    $('zoomImageSrc').removeAttribute('src');
}

// ==================== RENDERIZAÇÃO ====================

function updateKPIs() {
    $('kpiTotalUnits').textContent = fmtNum(inventory.reduce((a, i) => a + (i.qty || 0), 0));
    $('kpiTotalValue').textContent = fmtMoney(inventory.reduce((a, i) => a + (i.qty || 0) * (i.cost || 0), 0));
    $('kpiLowStock').textContent = fmtNum(inventory.filter(i => (i.qty || 0) <= (i.minQty || 0)).length);
    $('kpiTotalSkus').textContent = fmtNum(inventory.length);
    $('historyBadge').textContent = historyLog.length;
}

function getFiltered() {
    const q = $('searchInput').value.trim().toLowerCase();
    const st = $('filterStatus').value;
    const fl = $('filterFlute').value;
    const sort = $('sortBy').value;

    return inventory
        .filter(i => {
            const dims = `${i.length || ''}x${i.width || ''}x${i.height || ''}`;
            const matchQ = !q || [i.sku, i.name, i.location, i.material, dims].some(v => (v || '').toLowerCase().includes(q));
            return matchQ && (st === 'all' || getStatus(i).code === st) && (fl === 'all' || i.flute === fl);
        })
        .sort((a, b) => {
            if (sort === 'name') return (a.name || '').localeCompare(b.name || '');
            if (sort === 'qty-asc') return (a.qty || 0) - (b.qty || 0);
            if (sort === 'qty-desc') return (b.qty || 0) - (a.qty || 0);
            if (sort === 'cost-desc') return (b.cost || 0) - (a.cost || 0);
            return 0;
        });
}

function renderInventory() {
    const items = getFiltered();
    const tbody = $('inventoryTableBody');
    const mobile = $('inventoryMobileCards');
    tbody.innerHTML = '';
    mobile.innerHTML = '';
    $('emptyInventoryState').classList.toggle('hidden', items.length > 0);

    items.forEach(item => {
        const status = getStatus(item);
        const name = item.name || 'Modelo sem descrição';
        const sku = item.sku || 'Sem SKU';
        const bundleInfo = item.bundleQty > 0
            ? `<div class="text-[11px] font-medium text-kraft-700 mt-0.5">${fmtNum(Math.floor((item.qty || 0) / item.bundleQty))} fardo(s) de ${item.bundleQty}</div>`
            : '';
        const dims = (item.length || item.width || item.height) ? `${item.length ?? '-'} × ${item.width ?? '-'} × ${item.height ?? '-'} cm` : 'Dimensões não informadas';
        const tags = [
            item.flute && `<span class="px-2 py-0.5 rounded-md text-xs font-medium bg-kraft-100 text-kraft-800">${item.flute}</span>`,
            item.material && `<span class="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${item.material}</span>`,
            item.style && `<span class="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${item.style}</span>`
        ].filter(Boolean).join('') || '<span class="text-xs text-slate-400">Sem especificações</span>';

        const thumb = (size) => item.image
            ? `<button type="button" onclick="openImageZoom('${item.id}')" title="Clique para ampliar" class="shrink-0 rounded-xl overflow-hidden border border-slate-200 hover:ring-2 hover:ring-kraft-500 transition-all cursor-zoom-in"><img src="${item.image}" alt="${name}" class="${size} object-cover block"></button>`
            : `<div class="${size} rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0"><i data-lucide="package" class="w-5 h-5"></i></div>`;

        // Desktop
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50/80 transition-colors';
        tr.innerHTML = `
            <td class="py-3.5 px-4"><div class="flex items-center gap-3">${thumb('w-11 h-11')}<div><div class="font-semibold text-slate-900">${name}</div><div class="text-xs font-mono text-slate-500 mt-0.5">${sku}</div></div></div></td>
            <td class="py-3.5 px-4"><div class="font-medium text-slate-800">${dims}</div><div class="flex flex-wrap gap-1.5 mt-1">${tags}</div></td>
            <td class="py-3.5 px-4 text-slate-600"><span class="inline-flex items-center gap-1 text-xs font-medium bg-slate-100 px-2.5 py-1 rounded-lg"><i data-lucide="map-pin" class="w-3.5 h-3.5 text-slate-400"></i>${item.location || 'Não definida'}</span></td>
            <td class="py-3.5 px-4 text-right font-medium text-slate-700">${fmtMoney(item.cost)}</td>
            <td class="py-3.5 px-4 text-center"><div class="text-base font-bold ${item.qty <= item.minQty ? 'text-rose-600' : 'text-slate-900'}">${fmtNum(item.qty)}</div><div class="text-xs text-slate-400">mín: ${fmtNum(item.minQty)}</div>${bundleInfo}</td>
            <td class="py-3.5 px-4 text-center"><span class="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${status.classes}">${status.label}</span></td>
            <td class="py-3.5 px-4 text-right">
                <div class="inline-flex gap-1.5">
                    <button onclick="openMoveModal('${item.id}','in')" class="p-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg" title="Entrada"><i data-lucide="plus-circle" class="w-4 h-4"></i></button>
                    <button onclick="openMoveModal('${item.id}','out')" class="p-2 text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg" title="Saída"><i data-lucide="minus-circle" class="w-4 h-4"></i></button>
                    <button onclick="openBoxModal('${item.id}')" class="p-2 text-slate-600 hover:bg-slate-100 rounded-lg" title="Editar"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                    <button onclick="openDeleteModal('${item.id}')" class="p-2 text-rose-600 hover:bg-rose-50 rounded-lg" title="Excluir"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
            </td>`;
        tbody.appendChild(tr);

        // Mobile
        const card = document.createElement('div');
        card.className = 'p-4 space-y-3';
        card.innerHTML = `
            <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-3 min-w-0">${thumb('w-12 h-12')}<div class="min-w-0"><span class="text-xs font-mono text-slate-500">${sku}</span><h3 class="font-bold text-slate-900 text-sm truncate">${name}</h3></div></div>
                <span class="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${status.classes}">${status.label}</span>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div><span class="text-slate-400 block">Dimensões</span><span class="font-semibold text-slate-800">${dims}</span></div>
                <div><span class="text-slate-400 block">Especificação</span><span class="font-semibold text-slate-800">${[item.flute, item.material].filter(Boolean).join(' • ') || 'Não informada'}</span></div>
                <div><span class="text-slate-400 block">Localização</span><span class="font-medium text-slate-700">${item.location || 'Não definida'}</span></div>
                <div><span class="text-slate-400 block">Custo Unit.</span><span class="font-semibold text-slate-800">${fmtMoney(item.cost)}</span></div>
            </div>
            <div class="flex items-center justify-between pt-1">
                <div><span class="text-xs text-slate-500">Estoque:</span><span class="text-lg font-bold ml-1 ${item.qty <= item.minQty ? 'text-rose-600' : 'text-slate-900'}">${fmtNum(item.qty)}</span><span class="text-xs text-slate-400 ml-1">(mín. ${fmtNum(item.minQty)})</span>${bundleInfo}</div>
                <div class="flex gap-1.5">
                    <button onclick="openMoveModal('${item.id}','in')" class="px-2.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl flex items-center gap-1"><i data-lucide="plus" class="w-3.5 h-3.5"></i> Entrada</button>
                    <button onclick="openMoveModal('${item.id}','out')" class="px-2.5 py-2 text-xs font-semibold text-amber-700 bg-amber-50 rounded-xl flex items-center gap-1"><i data-lucide="minus" class="w-3.5 h-3.5"></i> Saída</button>
                    <button onclick="openBoxModal('${item.id}')" class="p-2 text-slate-600 bg-slate-100 rounded-xl"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                    <button onclick="openDeleteModal('${item.id}')" class="p-2 text-rose-600 bg-rose-50 rounded-xl"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
            </div>`;
        mobile.appendChild(card);
    });
    lucide.createIcons();
}

function renderHistory() {
    const type = $('filterHistoryType').value;
    const list = historyLog.filter(e => type === 'all' || e.type === type);
    const tbody = $('historyTableBody');
    tbody.innerHTML = '';
    $('emptyHistoryState').classList.toggle('hidden', list.length > 0);

    list.forEach(e => {
        const isIn = e.type === 'in';
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50/80';
        tr.innerHTML = `
            <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">${fmtDate(e.timestamp)}</td>
            <td class="py-3 px-4 whitespace-nowrap"><span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${isIn ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}"><i data-lucide="${isIn ? 'arrow-down-left' : 'arrow-up-right'}" class="w-3.5 h-3.5"></i>${isIn ? 'Entrada' : 'Saída'}</span></td>
            <td class="py-3 px-4"><div class="font-medium text-slate-900">${e.name}</div><div class="text-xs font-mono text-slate-500">${e.sku}</div></td>
            <td class="py-3 px-4 text-right font-bold whitespace-nowrap ${isIn ? 'text-emerald-600' : 'text-amber-700'}">${isIn ? '+' : '-'}${fmtNum(e.qty)}</td>
            <td class="py-3 px-4 text-right font-medium text-slate-700 whitespace-nowrap">${fmtNum(e.resultingBalance)} un.</td>
            <td class="py-3 px-4 text-slate-600 text-xs">${e.reason}</td>`;
        tbody.appendChild(tr);
    });
    lucide.createIcons();
}

// ==================== MODAIS ====================

function updateVolumePreview() {
    const l = parseFloat($('boxLength').value) || 0;
    const w = parseFloat($('boxWidth').value) || 0;
    const h = parseFloat($('boxHeight').value) || 0;
    $('volumePreview').textContent = `Volume: ${((l * w * h) / 1000).toFixed(1).replace('.', ',')} L`;
}

function openBoxModal(id = null) {
    $('boxForm').reset();
    $('boxImageInput').value = '';
    const item = id ? inventory.find(b => b.id === id) : null;
    $('boxModalTitle').textContent = item ? 'Editar Modelo de Caixa' : 'Cadastrar Nova Caixa';
    $('boxId').value = item?.id || '';

    const map = { boxSku: 'sku', boxName: 'name', boxLength: 'length', boxWidth: 'width', boxHeight: 'height', boxFlute: 'flute', boxMaterial: 'material', boxStyle: 'style', boxQty: 'qty', boxMinQty: 'minQty', boxBundleQty: 'bundleQty', boxCost: 'cost', boxLocation: 'location' };
    Object.entries(map).forEach(([elId, key]) => { $(elId).value = item?.[key] ?? ''; });

    setImagePreview(item?.image || '');
    updateVolumePreview();
    toggleModal('boxModal', true);
}

function openMoveModal(boxId, type) {
    const item = inventory.find(b => b.id === boxId);
    if (!item) return;
    const isIn = type === 'in';
    $('moveForm').reset();
    $('moveErrorMsg').classList.add('hidden');
    $('moveBoxId').value = boxId;
    $('moveType').value = type;
    $('moveModalTitle').textContent = isIn ? 'Registrar Entrada' : 'Registrar Saída';
    $('moveModalSubtitle').textContent = `${item.sku || 'Sem SKU'} • Saldo atual: ${fmtNum(item.qty)} un.`;
    $('moveModalIconWrap').className = `p-2 rounded-xl ${isIn ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`;
    $('moveModalIcon').setAttribute('data-lucide', isIn ? 'plus-circle' : 'minus-circle');
    $('moveSubmitBtn').className = `px-5 py-2.5 text-sm font-semibold text-white rounded-xl shadow-sm ${isIn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'}`;
    $('moveSubmitBtn').textContent = isIn ? 'Confirmar Entrada' : 'Confirmar Saída';
    $('moveReason').placeholder = isIn ? 'Ex: Compra NF 4582 ou Retorno' : 'Ex: Expedição Pedidos ou Perda';

    const bundleWrap = $('moveBundleQuick');
    if (item.bundleQty > 0) {
        bundleWrap.innerHTML = [1, 2, 5, 10].map(m => `<button type="button" onclick="addQuickMoveQty(${item.bundleQty * m})" class="py-1.5 px-2 text-xs font-semibold bg-kraft-100 hover:bg-kraft-200 text-kraft-800 rounded-lg">+${m} fardo${m > 1 ? 's' : ''} (${item.bundleQty * m})</button>`).join('');
        bundleWrap.classList.remove('hidden');
    } else {
        bundleWrap.classList.add('hidden');
        bundleWrap.innerHTML = '';
    }

    lucide.createIcons();
    toggleModal('moveModal', true);
    $('moveQty').focus();
}

const addQuickMoveQty = (n) => { $('moveQty').value = (parseInt($('moveQty').value, 10) || 0) + n; };

function openDeleteModal(id) {
    const item = inventory.find(b => b.id === id);
    if (!item) return;
    pendingDeleteId = id;
    $('deleteModalText').textContent = `Excluir "${item.name || 'Modelo sem descrição'}" (${item.sku || 'Sem SKU'}) do inventário?`;
    toggleModal('deleteModal', true);
}

// ==================== CSV E ABAS ====================

function exportToCSV() {
    if (!inventory.length) return showToast('Não há itens para exportar.', 'error');
    const headers = ['SKU', 'Descricao', 'C_cm', 'L_cm', 'A_cm', 'Onda', 'Material', 'Modelo', 'Localizacao', 'Qtd', 'Min', 'Un_por_Fardo', 'Custo_BRL', 'Total_BRL'];
    const rows = inventory.map(i => [
        i.sku || '', `"${(i.name || '').replace(/"/g, '""')}"`, i.length ?? '', i.width ?? '', i.height ?? '',
        i.flute || '', i.material || '', i.style || '', `"${(i.location || '').replace(/"/g, '""')}"`,
        i.qty || 0, i.minQty || 0, i.bundleQty ?? '', (i.cost || 0).toFixed(2), ((i.qty || 0) * (i.cost || 0)).toFixed(2)
    ]);
    const csv = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    Object.assign(document.createElement('a'), { href: url, download: `estoque_caixas_${new Date().toISOString().slice(0, 10)}.csv` }).click();
    URL.revokeObjectURL(url);
    showToast('Planilha CSV exportada!');
}

function switchTab(tab) {
    const isInv = tab === 'inventory';
    const active = 'flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-lg bg-white text-slate-900 shadow-sm flex items-center justify-center gap-2';
    const idle = 'flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-lg text-slate-600 hover:text-slate-900 flex items-center justify-center gap-2';
    $('tabInventory').className = isInv ? active : idle;
    $('tabHistory').className = isInv ? idle : active;
    $('viewInventory').classList.toggle('hidden', !isInv);
    $('viewHistory').classList.toggle('hidden', isInv);
    if (!isInv) renderHistory();
}

// ==================== EVENTOS E BOOT ====================

$('boxForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const num = (id, fn = parseFloat, fallback = 0) => $(id).value === '' ? fallback : fn($(id).value, 10);
    const id = $('boxId').value;
    const data = {
        sku: $('boxSku').value.trim().toUpperCase(),
        name: $('boxName').value.trim(),
        length: num('boxLength', parseFloat, null),
        width: num('boxWidth', parseFloat, null),
        height: num('boxHeight', parseFloat, null),
        flute: $('boxFlute').value,
        material: $('boxMaterial').value,
        style: $('boxStyle').value,
        qty: num('boxQty', parseInt, 0),
        minQty: num('boxMinQty', parseInt, 0),
        bundleQty: num('boxBundleQty', parseInt, null),
        cost: num('boxCost', parseFloat, 0),
        location: $('boxLocation').value.trim(),
        image: $('boxImageData').value || ''
    };
    const label = data.sku || data.name || 'Item';

    if (id) {
        const idx = inventory.findIndex(b => b.id === id);
        if (idx !== -1) inventory[idx] = { ...inventory[idx], ...data };
        showToast(`${label} atualizado.`);
    } else {
        inventory.unshift({ id: 'box-' + Date.now(), ...data });
        if (data.qty > 0) historyLog.unshift({ id: 'mov-' + Date.now(), timestamp: new Date(), type: 'in', sku: data.sku || 'Sem SKU', name: data.name || 'Sem descrição', qty: data.qty, resultingBalance: data.qty, reason: 'Saldo inicial de cadastro' });
        showToast(`${label} cadastrado.`);
    }
    saveData(); toggleModal('boxModal', false); updateKPIs(); renderInventory(); renderHistory();
});

$('moveForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const item = inventory.find(b => b.id === $('moveBoxId').value);
    const type = $('moveType').value;
    const qty = parseInt($('moveQty').value, 10);
    if (!item || isNaN(qty) || qty <= 0) return;

    if (type === 'out' && qty > item.qty) {
        $('moveErrorMsg').textContent = `Saldo insuficiente (${fmtNum(item.qty)} un. disponíveis).`;
        return $('moveErrorMsg').classList.remove('hidden');
    }

    item.qty = type === 'in' ? item.qty + qty : item.qty - qty;
    historyLog.unshift({ id: 'mov-' + Date.now(), timestamp: new Date(), type, sku: item.sku || 'Sem SKU', name: item.name || 'Sem descrição', qty, resultingBalance: item.qty, reason: $('moveReason').value.trim() });
    saveData(); toggleModal('moveModal', false); updateKPIs(); renderInventory(); renderHistory();
    showToast(`${type === 'in' ? 'Entrada' : 'Saída'}: ${fmtNum(qty)} un. de ${item.sku || 'Item'}.`);
});

$('confirmDeleteBtn').addEventListener('click', () => {
    if (!pendingDeleteId) return;
    const item = inventory.find(b => b.id === pendingDeleteId);
    inventory = inventory.filter(b => b.id !== pendingDeleteId);
    pendingDeleteId = null;
    saveData(); toggleModal('deleteModal', false); updateKPIs(); renderInventory();
    if (item) showToast(`${item.sku || 'Item'} removido.`, 'info');
});

$('boxImageInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return file && showToast('Selecione uma imagem válida.', 'error');
    try { setImagePreview(await compressImage(file)); }
    catch { showToast('Erro ao processar imagem.', 'error'); }
});

$('btnRemoveImage').addEventListener('click', () => { $('boxImageInput').value = ''; setImagePreview(''); });
$('btnNewBox').addEventListener('click', () => openBoxModal());
$('btnExportCsv').addEventListener('click', exportToCSV);
$('tabInventory').addEventListener('click', () => switchTab('inventory'));
$('tabHistory').addEventListener('click', () => switchTab('history'));
$('filterHistoryType').addEventListener('change', renderHistory);

['searchInput', 'filterStatus', 'filterFlute', 'sortBy'].forEach(id => $(id).addEventListener(id === 'searchInput' ? 'input' : 'change', renderInventory));
['boxLength', 'boxWidth', 'boxHeight'].forEach(id => $(id).addEventListener('input', updateVolumePreview));

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { ['boxModal', 'moveModal', 'deleteModal'].forEach(id => toggleModal(id, false)); closeImageZoom(); }
});

window.addEventListener('DOMContentLoaded', () => {
    loadData();
    updateKPIs();
    renderInventory();
    renderHistory();
    lucide.createIcons();
});