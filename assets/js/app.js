/**
 * Toko Ibu Tri - Main Application JavaScript
 * POS System with Modern UI
 */

// =====================================================
// Configuration & State
// =====================================================
const API_BASE = 'api';
const state = {
    currentPage: 'dashboard',
    cart: [],
    products: [],
    categories: [],
    settings: {}
};

// =====================================================
// Utility Functions
// =====================================================
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function formatRupiah(amount) {
    return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

function showToast(message, type = 'success') {
    const container = $('#toastContainer');
    const icons = {
        success: 'check-circle',
        error: 'x-circle',
        warning: 'alert-triangle'
    };
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i data-lucide="${icons[type]}" class="toast-icon"></i>
        <span class="toast-message">${message}</span>
        <button class="toast-close"><i data-lucide="x"></i></button>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    toast.querySelector('.toast-close').onclick = () => toast.remove();
    setTimeout(() => toast.remove(), 4000);
}

async function api(endpoint, options = {}) {
    try {
        const url = `${API_BASE}/${endpoint}`;
        const response = await fetch(url, {
            headers: { 'Content-Type': 'application/json' },
            ...options
        });
        const data = await response.json();
        if (!data.success && response.status >= 400) {
            throw new Error(data.message || 'Terjadi kesalahan');
        }
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

// =====================================================
// Navigation & Routing
// =====================================================
function navigateTo(page) {
    // Hide all pages
    $$('.page').forEach(p => p.style.display = 'none');
    
    // Show target page
    const targetPage = $(`#page-${page}`);
    if (targetPage) {
        targetPage.style.display = 'block';
        state.currentPage = page;
        
        // Update nav links
        $$('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.page === page);
        });
        
        // Update page title
        const titles = {
            dashboard: 'Dashboard',
            pos: 'Kasir',
            products: 'Manajemen Produk',
            transactions: 'Riwayat Transaksi'
        };
        $('#pageTitle').textContent = titles[page] || 'Dashboard';
        
        // Load page data
        loadPageData(page);
    }
    
    // Close mobile sidebar
    $('#sidebar').classList.remove('active');
    $('#sidebarOverlay').classList.remove('active');
}

function loadPageData(page) {
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'pos':
            loadPOSProducts();
            break;
        case 'products':
            loadProducts();
            break;
        case 'transactions':
            loadTransactions();
            break;
    }
}

// =====================================================
// Dashboard
// =====================================================
async function loadDashboard() {
    try {
        const { data } = await api('dashboard.php');
        
        // Update stats
        $('#todaySales').textContent = data.summary.today.total_formatted;
        $('#todayCount').textContent = `${data.summary.today.count} transaksi`;
        $('#weekSales').textContent = data.summary.week.total_formatted;
        $('#weekCount').textContent = `${data.summary.week.count} transaksi`;
        $('#totalProducts').textContent = data.products.total;
        $('#lowStockCount').textContent = `${data.products.low_stock} stok menipis`;
        $('#outOfStock').textContent = data.products.out_of_stock;
        
        // Render chart
        renderChart(data.chart_data);
        
        // Render low stock list
        renderLowStockList(data.low_stock_products);
        
        // Render recent transactions
        renderRecentTransactions(data.recent_transactions);
        
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat dashboard: ' + error.message, 'error');
    }
}

function renderChart(chartData) {
    const container = $('#salesChart');
    const maxValue = Math.max(...chartData.map(d => d.total), 1);
    
    container.innerHTML = chartData.map(d => {
        const height = (d.total / maxValue) * 200;
        return `
            <div class="chart-bar">
                <div class="chart-bar-fill" style="height: ${height}px" title="${formatRupiah(d.total)}"></div>
                <span class="chart-bar-label">${d.day.substring(0, 3)}</span>
            </div>
        `;
    }).join('');
}

function renderLowStockList(products) {
    const container = $('#lowStockList');
    
    if (products.length === 0) {
        container.innerHTML = `
            <div class="empty-state small">
                <i data-lucide="check-circle"></i>
                <p>Semua stok aman</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = products.map(p => `
        <div class="alert-item">
            <div class="alert-item-info">
                <span class="alert-item-name">${p.name}</span>
                <span class="alert-item-sub">${p.category_name || 'Tanpa Kategori'}</span>
            </div>
            <span class="alert-item-stock">Sisa: ${p.stock}</span>
        </div>
    `).join('');
}

function renderRecentTransactions(transactions) {
    const tbody = $('#recentTransactionsTable tbody');
    
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Belum ada transaksi</td></tr>';
        return;
    }
    
    tbody.innerHTML = transactions.map(t => `
        <tr>
            <td><strong>${t.invoice_number}</strong></td>
            <td>${t.date_formatted}</td>
            <td>${t.total_formatted}</td>
            <td><span class="badge badge-success">${t.payment_method.toUpperCase()}</span></td>
            <td><span class="badge badge-success">Selesai</span></td>
        </tr>
    `).join('');
}

// =====================================================
// POS (Point of Sale)
// =====================================================
async function loadPOSProducts() {
    try {
        // Load categories
        if (state.categories.length === 0) {
            const catResponse = await api('categories.php');
            state.categories = catResponse.data;
            renderCategoryFilter();
        }
        
        // Load products
        const { data } = await api('products.php?limit=100');
        state.products = data.products;
        renderPOSProducts(state.products);
        
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat produk: ' + error.message, 'error');
    }
}

function renderCategoryFilter() {
    const container = $('#categoryFilter');
    container.innerHTML = `
        <button class="category-btn active" data-category="all">
            <i data-lucide="grid-3x3"></i>
            <span>Semua</span>
        </button>
        ${state.categories.map(c => `
            <button class="category-btn" data-category="${c.id}">
                <i data-lucide="${c.icon || 'box'}"></i>
                <span>${c.name}</span>
            </button>
        `).join('')}
    `;
    
    lucide.createIcons();
    
    // Bind click events
    container.querySelectorAll('.category-btn').forEach(btn => {
        btn.onclick = () => {
            container.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterPOSProducts();
        };
    });
}

function renderPOSProducts(products) {
    const container = $('#posProductsGrid');
    
    if (products.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <i data-lucide="package-x"></i>
                <p>Produk tidak ditemukan</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    const categoryIcons = {
        'Sembako': '🌾',
        'Minuman': '🥤',
        'Makanan Ringan': '🍪',
        'Pulsa & Data': '📱',
        'Token Listrik': '⚡',
        'Gas & LPG': '🔥',
        'Galon & Air': '💧',
        'Skincare & Kosmetik': '✨',
        'Obat & Kesehatan': '💊',
        'Peralatan Rumah': '🏠',
        'Lainnya': '📦'
    };
    
    container.innerHTML = products.map(p => {
        const icon = categoryIcons[p.category_name] || '📦';
        const isOutOfStock = p.stock <= 0;
        return `
            <div class="product-card ${isOutOfStock ? 'out-of-stock' : ''}" 
                 data-id="${p.id}" 
                 ${isOutOfStock ? '' : 'onclick="addToCart(' + p.id + ')"'}>
                <div class="product-card-icon">${icon}</div>
                <div class="product-card-name">${p.name}</div>
                <div class="product-card-price">${formatRupiah(p.sell_price)}</div>
                <div class="product-card-stock">${isOutOfStock ? 'Habis' : 'Stok: ' + p.stock}</div>
            </div>
        `;
    }).join('');
}

function filterPOSProducts() {
    const search = $('#posSearch').value.toLowerCase();
    const categoryBtn = $('.category-btn.active');
    const categoryId = categoryBtn ? categoryBtn.dataset.category : 'all';
    
    let filtered = state.products;
    
    if (categoryId !== 'all') {
        filtered = filtered.filter(p => p.category_id == categoryId);
    }
    
    if (search) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(search) || 
            (p.code && p.code.toLowerCase().includes(search)) ||
            (p.barcode && p.barcode.includes(search))
        );
    }
    
    renderPOSProducts(filtered);
    lucide.createIcons();
}

// =====================================================
// Cart Management
// =====================================================
function addToCart(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) return;
    
    const existingItem = state.cart.find(item => item.product_id === productId);
    
    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            showToast('Stok tidak mencukupi', 'warning');
            return;
        }
        existingItem.quantity++;
    } else {
        state.cart.push({
            product_id: productId,
            name: product.name,
            price: parseFloat(product.sell_price),
            quantity: 1,
            max_stock: product.stock
        });
    }
    
    renderCart();
    showToast(`${product.name} ditambahkan`, 'success');
}

function updateCartQuantity(productId, delta) {
    const item = state.cart.find(i => i.product_id === productId);
    if (!item) return;
    
    item.quantity += delta;
    
    if (item.quantity <= 0) {
        removeFromCart(productId);
        return;
    }
    
    if (item.quantity > item.max_stock) {
        item.quantity = item.max_stock;
        showToast('Stok tidak mencukupi', 'warning');
    }
    
    renderCart();
}

function removeFromCart(productId) {
    state.cart = state.cart.filter(i => i.product_id !== productId);
    renderCart();
}

function clearCart() {
    if (state.cart.length === 0) return;
    state.cart = [];
    renderCart();
    showToast('Keranjang dikosongkan', 'success');
}

function renderCart() {
    const container = $('#cartItems');
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Update cart badge
    const badge = $('#cartBadge');
    const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'block' : 'none';
    
    // Update checkout button
    $('#checkoutBtn').disabled = state.cart.length === 0;
    
    if (state.cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <i data-lucide="shopping-bag"></i>
                <p>Keranjang kosong</p>
                <span>Pilih produk untuk memulai</span>
            </div>
        `;
        lucide.createIcons();
        $('#cartSubtotal').textContent = 'Rp 0';
        $('#cartTotal').textContent = 'Rp 0';
        return;
    }
    
    container.innerHTML = state.cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${formatRupiah(item.price)} × ${item.quantity}</div>
            </div>
            <div class="cart-item-qty">
                <button class="qty-btn remove" onclick="updateCartQuantity(${item.product_id}, -1)">−</button>
                <span class="qty-value">${item.quantity}</span>
                <button class="qty-btn" onclick="updateCartQuantity(${item.product_id}, 1)">+</button>
            </div>
            <div class="cart-item-subtotal">${formatRupiah(item.price * item.quantity)}</div>
        </div>
    `).join('');
    
    $('#cartSubtotal').textContent = formatRupiah(subtotal);
    $('#cartTotal').textContent = formatRupiah(subtotal);
}

// =====================================================
// Checkout
// =====================================================
function openCheckout() {
    if (state.cart.length === 0) return;
    
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Render checkout items
    $('#checkoutItems').innerHTML = state.cart.map(item => `
        <div class="checkout-item">
            <span>${item.name} × ${item.quantity}</span>
            <span>${formatRupiah(item.price * item.quantity)}</span>
        </div>
    `).join('');
    
    $('#checkoutSubtotal').textContent = formatRupiah(subtotal);
    $('#checkoutTotal').textContent = formatRupiah(subtotal);
    
    // Generate quick amounts
    const quickAmounts = generateQuickAmounts(subtotal);
    $('#quickAmounts').innerHTML = quickAmounts.map(amt => 
        `<button class="quick-btn" data-amount="${amt}">${formatRupiah(amt)}</button>`
    ).join('') + '<button class="quick-btn" data-amount="exact">Uang Pas</button>';
    
    // Bind quick amount clicks
    $$('#quickAmounts .quick-btn').forEach(btn => {
        btn.onclick = () => {
            const amt = btn.dataset.amount;
            $('#paymentAmount').value = amt === 'exact' ? subtotal : amt;
            updateChange();
        };
    });
    
    // Reset form
    $('#paymentAmount').value = '';
    $('#customerName').value = '';
    $('#customerPhone').value = '';
    updateChange();
    
    openModal('checkoutModal');
    lucide.createIcons();
}

function generateQuickAmounts(total) {
    const amounts = [];
    const roundTo = [1000, 5000, 10000, 20000, 50000, 100000];
    
    for (const r of roundTo) {
        const rounded = Math.ceil(total / r) * r;
        if (rounded > total && !amounts.includes(rounded) && amounts.length < 4) {
            amounts.push(rounded);
        }
    }
    
    return amounts.sort((a, b) => a - b);
}

function updateChange() {
    const payment = parseFloat($('#paymentAmount').value) || 0;
    const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const change = payment - total;
    
    $('#changeAmount').textContent = formatRupiah(Math.max(0, change));
    $('#changeDisplay').style.background = change >= 0 
        ? 'linear-gradient(135deg, var(--primary-500), var(--primary-600))'
        : 'linear-gradient(135deg, var(--danger-500), var(--danger-600))';
}

async function processPayment() {
    const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    
    // QRIS payment is always exact amount
    const payment = paymentMethod === 'qris' ? total : (parseFloat($('#paymentAmount').value) || 0);
    
    if (payment < total) {
        showToast('Jumlah pembayaran kurang', 'error');
        return;
    }
    
    try {
        const response = await api('transactions.php', {
            method: 'POST',
            body: JSON.stringify({
                items: state.cart.map(item => ({
                    product_id: item.product_id,
                    quantity: item.quantity
                })),
                payment_amount: payment,
                payment_method: paymentMethod,
                customer_name: $('#customerName').value,
                customer_phone: $('#customerPhone').value
            })
        });
        
        closeModal('checkoutModal');
        showReceipt(response.data);
        
        // Clear cart and reload products
        state.cart = [];
        renderCart();
        loadPOSProducts();
        
        showToast('Transaksi berhasil!', 'success');
    } catch (error) {
        showToast('Gagal memproses transaksi: ' + error.message, 'error');
    }
}

// =====================================================
// Receipt
// =====================================================
async function showReceipt(transactionData) {
    try {
        // Get full transaction details
        const { data: transaction } = await api(`transactions.php?id=${transactionData.id}`);
        
        // Update receipt
        $('#receiptInvoice').textContent = transaction.invoice_number;
        $('#receiptDate').textContent = transaction.date_formatted;
        $('#receiptCustomer').textContent = transaction.customer_name || 'Umum';
        
        // Render items
        $('#receiptItems').innerHTML = transaction.items.map(item => `
            <div class="receipt-item">
                <div class="receipt-item-name">${item.product_name}</div>
                <div class="receipt-item-detail">
                    <span>${item.quantity} x ${formatRupiah(item.unit_price)}</span>
                    <span>${formatRupiah(item.subtotal)}</span>
                </div>
            </div>
        `).join('');
        
        // Update totals
        $('#receiptSubtotal').textContent = formatRupiah(transaction.subtotal);
        $('#receiptTotal').textContent = formatRupiah(transaction.total);
        $('#receiptPayment').textContent = formatRupiah(transaction.payment_amount);
        $('#receiptChange').textContent = formatRupiah(transaction.change_amount);
        
        // Store transaction for actions
        state.currentReceipt = transaction;
        
        openModal('receiptModal');
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat struk: ' + error.message, 'error');
    }
}

async function downloadReceipt() {
    const receipt = $('#receipt');
    
    try {
        const canvas = await html2canvas(receipt, {
            scale: 2,
            backgroundColor: '#ffffff'
        });
        
        const link = document.createElement('a');
        link.download = `struk-${state.currentReceipt.invoice_number}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        showToast('Struk berhasil diunduh', 'success');
    } catch (error) {
        showToast('Gagal mengunduh struk', 'error');
    }
}

async function sendWhatsApp() {
    const phone = state.currentReceipt.customer_phone || prompt('Masukkan nomor WhatsApp:');
    
    if (!phone) {
        showToast('Nomor WhatsApp diperlukan', 'warning');
        return;
    }
    
    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('0')) {
        formattedPhone = '62' + formattedPhone.substring(1);
    }
    
    // Create message
    const items = state.currentReceipt.items.map(i => 
        `• ${i.product_name} (${i.quantity}x) = ${formatRupiah(i.subtotal)}`
    ).join('\n');
    
    const message = `*STRUK PEMBELIAN*
*${state.currentReceipt.invoice_number}*

${items}

━━━━━━━━━━━━━━━━
*Total: ${formatRupiah(state.currentReceipt.total)}*
Bayar: ${formatRupiah(state.currentReceipt.payment_amount)}
Kembali: ${formatRupiah(state.currentReceipt.change_amount)}

_Terima kasih telah berbelanja di Toko Ibu Tri!_`;
    
    const url = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    
    showToast('Membuka WhatsApp...', 'success');
}

function printReceipt() {
    window.print();
}

// =====================================================
// Products Management
// =====================================================
async function loadProducts() {
    try {
        const search = $('#productSearch').value;
        const category = $('#productCategoryFilter').value;
        const stockFilter = $('#productStockFilter').value;
        
        let url = 'products.php?';
        if (search) url += `search=${encodeURIComponent(search)}&`;
        if (category) url += `category_id=${category}&`;
        if (stockFilter === 'low') url += 'low_stock=1&';
        
        const { data } = await api(url);
        
        renderProductsTable(data.products);
        
        // Load categories for filter if not loaded
        if ($('#productCategoryFilter').options.length <= 1) {
            const catResponse = await api('categories.php');
            state.categories = catResponse.data;
            renderCategoryOptions();
        }
        
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat produk: ' + error.message, 'error');
    }
}

function renderProductsTable(products) {
    const tbody = $('#productsTableBody');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Tidak ada produk</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(p => {
        let stockBadge = '';
        if (p.stock <= 0) {
            stockBadge = '<span class="badge badge-danger">Habis</span>';
        } else if (p.stock <= 5) {
            stockBadge = '<span class="badge badge-warning">Menipis</span>';
        } else {
            stockBadge = '<span class="badge badge-success">Tersedia</span>';
        }
        
        return `
            <tr>
                <td data-label="Kode"><strong>${p.code || '-'}</strong></td>
                <td data-label="Nama">${p.name}</td>
                <td data-label="Kategori">${p.category_name || '-'}</td>
                <td data-label="Harga Beli">${formatRupiah(p.buy_price)}</td>
                <td data-label="Harga Jual">${formatRupiah(p.sell_price)}</td>
                <td data-label="Stok">${p.stock} ${p.unit} ${stockBadge}</td>
                <td data-label="Aksi">
                    <div class="action-btns">
                        <button class="action-btn action-btn-edit" onclick="editProduct(${p.id})" title="Edit">
                            <i data-lucide="pencil"></i>
                        </button>
                        <button class="action-btn action-btn-delete" onclick="confirmDeleteProduct(${p.id}, '${p.name}')" title="Hapus">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderCategoryOptions() {
    const options = state.categories.map(c => 
        `<option value="${c.id}">${c.name}</option>`
    ).join('');
    
    $('#productCategoryFilter').innerHTML = '<option value="">Semua Kategori</option>' + options;
    $('#productCategory').innerHTML = '<option value="">Pilih Kategori</option>' + options;
}

function openAddProductModal() {
    $('#productModalTitle').textContent = 'Tambah Produk';
    $('#productForm').reset();
    $('#productId').value = '';
    openModal('productModal');
    lucide.createIcons();
}

async function editProduct(id) {
    try {
        const { data: product } = await api(`products.php?id=${id}`);
        
        $('#productModalTitle').textContent = 'Edit Produk';
        $('#productId').value = product.id;
        $('#productCode').value = product.code || '';
        $('#productBarcode').value = product.barcode || '';
        $('#productName').value = product.name;
        $('#productCategory').value = product.category_id || '';
        $('#productBuyPrice').value = product.buy_price;
        $('#productSellPrice').value = product.sell_price;
        $('#productStock').value = product.stock;
        $('#productUnit').value = product.unit;
        
        openModal('productModal');
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat produk: ' + error.message, 'error');
    }
}

async function saveProduct(e) {
    e.preventDefault();
    
    const id = $('#productId').value;
    const data = {
        code: $('#productCode').value,
        barcode: $('#productBarcode').value,
        name: $('#productName').value,
        category_id: $('#productCategory').value || null,
        buy_price: parseFloat($('#productBuyPrice').value) || 0,
        sell_price: parseFloat($('#productSellPrice').value),
        stock: parseInt($('#productStock').value) || 0,
        unit: $('#productUnit').value
    };
    
    if (!data.name || !data.sell_price) {
        showToast('Nama dan harga jual wajib diisi', 'error');
        return;
    }
    
    try {
        if (id) {
            data.id = id;
            await api('products.php', {
                method: 'PUT',
                body: JSON.stringify(data)
            });
            showToast('Produk berhasil diperbarui', 'success');
        } else {
            await api('products.php', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            showToast('Produk berhasil ditambahkan', 'success');
        }
        
        closeModal('productModal');
        loadProducts();
    } catch (error) {
        showToast('Gagal menyimpan produk: ' + error.message, 'error');
    }
}

function confirmDeleteProduct(id, name) {
    state.deleteTarget = { type: 'product', id };
    $('#deleteMessage').textContent = `Apakah Anda yakin ingin menghapus "${name}"?`;
    openModal('deleteModal');
    lucide.createIcons();
}

async function executeDelete() {
    if (!state.deleteTarget) return;
    
    try {
        const { type, id } = state.deleteTarget;
        await api(`${type}s.php?id=${id}`, { method: 'DELETE' });
        
        closeModal('deleteModal');
        showToast('Berhasil dihapus', 'success');
        
        if (type === 'product') loadProducts();
        
        state.deleteTarget = null;
    } catch (error) {
        showToast('Gagal menghapus: ' + error.message, 'error');
    }
}

// =====================================================
// Transactions
// =====================================================
async function loadTransactions() {
    try {
        const search = $('#transactionSearch').value;
        const dateFrom = $('#dateFrom').value;
        const dateTo = $('#dateTo').value;
        
        let url = 'transactions.php?';
        if (search) url += `search=${encodeURIComponent(search)}&`;
        if (dateFrom) url += `date_from=${dateFrom}&`;
        if (dateTo) url += `date_to=${dateTo}&`;
        
        const { data } = await api(url);
        
        renderTransactionsTable(data.transactions);
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat transaksi: ' + error.message, 'error');
    }
}

function renderTransactionsTable(transactions) {
    const tbody = $('#transactionsTableBody');
    
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Tidak ada transaksi</td></tr>';
        return;
    }
    
    tbody.innerHTML = transactions.map(t => `
        <tr>
            <td data-label="Invoice"><strong>${t.invoice_number}</strong></td>
            <td data-label="Tanggal">${t.date_formatted}</td>
            <td data-label="Total">${t.total_formatted}</td>
            <td data-label="Bayar">${formatRupiah(t.payment_amount)}</td>
            <td data-label="Kembali">${formatRupiah(t.change_amount)}</td>
            <td data-label="Aksi">
                <div class="action-btns">
                    <button class="action-btn action-btn-view" onclick="viewTransaction(${t.id})" title="Detail">
                        <i data-lucide="eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function viewTransaction(id) {
    try {
        const { data: transaction } = await api(`transactions.php?id=${id}`);
        
        const itemsHtml = transaction.items.map(i => `
            <tr>
                <td>${i.product_name}</td>
                <td class="text-center">${i.quantity}</td>
                <td class="text-right">${formatRupiah(i.unit_price)}</td>
                <td class="text-right">${formatRupiah(i.subtotal)}</td>
            </tr>
        `).join('');
        
        $('#transactionDetailContent').innerHTML = `
            <div class="transaction-detail">
                <div class="detail-header">
                    <p><strong>No. Invoice:</strong> ${transaction.invoice_number}</p>
                    <p><strong>Tanggal:</strong> ${transaction.date_formatted}</p>
                    <p><strong>Pembeli:</strong> ${transaction.customer_name || 'Umum'}</p>
                    <p><strong>Metode:</strong> ${transaction.payment_method.toUpperCase()}</p>
                    <p><strong>Status:</strong> 
                        <span class="badge ${transaction.status === 'cancelled' ? 'badge-danger' : 'badge-success'}">
                            ${transaction.status === 'cancelled' ? 'Dibatalkan' : 'Selesai'}
                        </span>
                    </p>
                </div>
                <table class="table">
                    <thead>
                        <tr>
                            <th>Produk</th>
                            <th class="text-center">Qty</th>
                            <th class="text-right">Harga</th>
                            <th class="text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>${itemsHtml}</tbody>
                    <tfoot>
                        <tr>
                            <td colspan="3" class="text-right"><strong>Total</strong></td>
                            <td class="text-right"><strong>${transaction.total_formatted}</strong></td>
                        </tr>
                        <tr>
                            <td colspan="3" class="text-right">Bayar</td>
                            <td class="text-right">${formatRupiah(transaction.payment_amount)}</td>
                        </tr>
                        <tr>
                            <td colspan="3" class="text-right">Kembali</td>
                            <td class="text-right">${formatRupiah(transaction.change_amount)}</td>
                        </tr>
                    </tfoot>
                </table>
                ${transaction.status !== 'cancelled' ? `
                    <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
                        <button class="btn btn-danger btn-block" onclick="confirmRefund(${transaction.id}, '${transaction.invoice_number}')">
                            <i data-lucide="rotate-ccw"></i>
                            Batalkan & Refund Transaksi
                        </button>
                    </div>
                ` : `
                    <div style="margin-top: 16px; padding: 12px; background: #fef2f2; border-radius: 8px; text-align: center;">
                        <span style="color: #dc2626;">⚠️ Transaksi ini sudah dibatalkan</span>
                    </div>
                `}
            </div>
        `;
        
        state.currentReceipt = transaction;
        openModal('transactionDetailModal');
        lucide.createIcons();
    } catch (error) {
        showToast('Gagal memuat detail: ' + error.message, 'error');
    }
}

function confirmRefund(transactionId, invoiceNumber) {
    if (confirm(`Yakin ingin membatalkan transaksi ${invoiceNumber}?\n\nStok produk akan dikembalikan.`)) {
        refundTransaction(transactionId);
    }
}

async function refundTransaction(transactionId) {
    try {
        await api('transactions.php', {
            method: 'PUT',
            body: JSON.stringify({ id: transactionId })
        });
        
        showToast('Transaksi berhasil dibatalkan, stok dikembalikan', 'success');
        closeModal('transactionDetailModal');
        loadTransactions();
    } catch (error) {
        showToast('Gagal membatalkan transaksi: ' + error.message, 'error');
    }
}

async function reprintReceipt() {
    if (!state.currentReceipt) return;
    closeModal('transactionDetailModal');
    showReceipt({ id: state.currentReceipt.id });
}

// =====================================================
// Modal Management
// =====================================================
function openModal(modalId) {
    $(`#${modalId}`).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    $(`#${modalId}`).classList.remove('active');
    document.body.style.overflow = '';
}



// =====================================================
// Event Listeners
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize icons
    lucide.createIcons();
    
    // Navigation
    $$('.nav-link').forEach(link => {
        link.onclick = (e) => {
            e.preventDefault();
            navigateTo(link.dataset.page);
        };
    });
    
    // Mobile menu
    $('#menuToggle').onclick = () => {
        $('#sidebar').classList.add('active');
        $('#sidebarOverlay').classList.add('active');
    };
    
    $('#sidebarClose').onclick = () => {
        $('#sidebar').classList.remove('active');
        $('#sidebarOverlay').classList.remove('active');
    };
    
    $('#sidebarOverlay').onclick = () => {
        $('#sidebar').classList.remove('active');
        $('#sidebarOverlay').classList.remove('active');
    };
    
    // POS search
    $('#posSearch').oninput = debounce(filterPOSProducts, 300);
    
    // Cart actions
    $('#clearCart').onclick = clearCart;
    $('#checkoutBtn').onclick = openCheckout;
    
    // Checkout
    $('#paymentAmount').oninput = updateChange;
    $$('.payment-method').forEach(method => {
        method.onclick = () => {
            $$('.payment-method').forEach(m => m.classList.remove('active'));
            method.classList.add('active');
            
            // Toggle QRIS display
            const selectedMethod = method.querySelector('input').value;
            const qrisDisplay = $('#qrisDisplay');
            const changeDisplay = $('#changeDisplay');
            const quickAmounts = $('#quickAmounts');
            const paymentAmountGroup = $('#paymentAmount').closest('.form-group');
            
            if (selectedMethod === 'qris') {
                qrisDisplay.style.display = 'block';
                changeDisplay.style.display = 'none';
                quickAmounts.style.display = 'none';
                paymentAmountGroup.style.display = 'none';
            } else {
                qrisDisplay.style.display = 'none';
                changeDisplay.style.display = 'block';
                quickAmounts.style.display = 'flex';
                paymentAmountGroup.style.display = 'block';
            }
        };
    });
    $('#processPayment').onclick = processPayment;
    
    // Receipt actions
    $('#downloadReceipt').onclick = downloadReceipt;
    $('#sendWhatsApp').onclick = sendWhatsApp;
    $('#printReceipt').onclick = printReceipt;
    
    // Products
    $('#addProductBtn').onclick = openAddProductModal;
    $('#productForm').onsubmit = saveProduct;
    $('#productSearch').oninput = debounce(loadProducts, 300);
    $('#productCategoryFilter').onchange = loadProducts;
    $('#productStockFilter').onchange = loadProducts;
    
    // Transactions
    $('#transactionSearch').oninput = debounce(loadTransactions, 300);
    $('#filterTransactions').onclick = loadTransactions;
    $('#reprintReceipt').onclick = reprintReceipt;
    
    // Delete confirmation
    $('#confirmDelete').onclick = executeDelete;
    
    // Modal close buttons
    $$('[data-dismiss="modal"]').forEach(btn => {
        btn.onclick = () => {
            const modal = btn.closest('.modal');
            if (modal) modal.classList.remove('active');
            document.body.style.overflow = '';
        };
    });
    
    // Close modal on backdrop click
    $$('.modal-backdrop').forEach(backdrop => {
        backdrop.onclick = () => {
            const modal = backdrop.closest('.modal');
            if (modal) modal.classList.remove('active');
            document.body.style.overflow = '';
        };
    });
    
    // Clock
    function updateClock() {
        const now = new Date();
        const options = { 
            weekday: 'short', 
            day: 'numeric', 
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        };
        $('#currentTime').textContent = now.toLocaleDateString('id-ID', options);
    }
    updateClock();
    setInterval(updateClock, 1000);
    
    // Load initial page
    navigateTo('dashboard');
});
