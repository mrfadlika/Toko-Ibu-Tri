<?php
/**
 * Transactions API
 * Toko Ibu Tri - POS System
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/helpers.php';

$db = getDB();
$method = getMethod();

switch ($method) {
    case 'GET':
        getTransactions();
        break;
    case 'POST':
        createTransaction();
        break;
    case 'PUT':
        refundTransaction();
        break;
    default:
        errorResponse('Method tidak diizinkan', 405);
}

/**
 * Get Transactions
 */
function getTransactions() {
    global $db;
    
    $id = $_GET['id'] ?? null;
    
    // Get single transaction with items
    if ($id) {
        $stmt = $db->prepare("
            SELECT t.*, u.name as cashier_name 
            FROM transactions t 
            LEFT JOIN users u ON t.user_id = u.id 
            WHERE t.id = ?
        ");
        $stmt->execute([$id]);
        $transaction = $stmt->fetch();
        
        if (!$transaction) {
            errorResponse('Transaksi tidak ditemukan', 404);
        }
        
        // Get items
        $stmt = $db->prepare("
            SELECT ti.*, p.image as product_image 
            FROM transaction_items ti 
            LEFT JOIN products p ON ti.product_id = p.id 
            WHERE ti.transaction_id = ?
        ");
        $stmt->execute([$id]);
        $transaction['items'] = $stmt->fetchAll();
        
        // Format
        $transaction['total_formatted'] = formatRupiah($transaction['total']);
        $transaction['date_formatted'] = formatDateIndo($transaction['transaction_date']);
        
        successResponse($transaction);
    }
    
    // Build query with filters
    $where = ['1=1'];
    $params = [];
    
    // Filter by date range
    if (!empty($_GET['date_from'])) {
        $where[] = 'DATE(t.transaction_date) >= ?';
        $params[] = $_GET['date_from'];
    }
    
    if (!empty($_GET['date_to'])) {
        $where[] = 'DATE(t.transaction_date) <= ?';
        $params[] = $_GET['date_to'];
    }
    
    // Filter by status
    if (!empty($_GET['status'])) {
        $where[] = 't.status = ?';
        $params[] = $_GET['status'];
    }
    
    // Search by invoice number
    if (!empty($_GET['search'])) {
        $where[] = 't.invoice_number LIKE ?';
        $params[] = '%' . $_GET['search'] . '%';
    }
    
    $whereClause = implode(' AND ', $where);
    
    // Pagination
    $pagination = getPagination();
    
    // Count total
    $countSql = "SELECT COUNT(*) FROM transactions t WHERE {$whereClause}";
    $stmt = $db->prepare($countSql);
    $stmt->execute($params);
    $total = $stmt->fetchColumn();
    
    // Get transactions
    $sql = "SELECT t.*, u.name as cashier_name 
            FROM transactions t 
            LEFT JOIN users u ON t.user_id = u.id 
            WHERE {$whereClause}
            ORDER BY t.transaction_date DESC
            LIMIT {$pagination['limit']} OFFSET {$pagination['offset']}";
    
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $transactions = $stmt->fetchAll();
    
    // Format
    foreach ($transactions as &$trx) {
        $trx['total_formatted'] = formatRupiah($trx['total']);
        $trx['date_formatted'] = formatDateIndo($trx['transaction_date']);
    }
    
    successResponse([
        'transactions' => $transactions,
        'pagination' => [
            'page' => $pagination['page'],
            'limit' => $pagination['limit'],
            'total' => $total,
            'total_pages' => ceil($total / $pagination['limit'])
        ]
    ]);
}

/**
 * Create Transaction
 */
function createTransaction() {
    global $db;
    
    $data = getJsonInput();
    
    // Validate
    if (empty($data['items']) || !is_array($data['items'])) {
        errorResponse('Keranjang tidak boleh kosong');
    }
    
    if (!isset($data['payment_amount']) || $data['payment_amount'] <= 0) {
        errorResponse('Jumlah pembayaran tidak valid');
    }
    
    try {
        $db->beginTransaction();
        
        // Calculate totals
        $subtotal = 0;
        $itemsData = [];
        
        foreach ($data['items'] as $item) {
            // Get product info
            $stmt = $db->prepare("SELECT id, code, name, sell_price, stock FROM products WHERE id = ? AND is_active = 1");
            $stmt->execute([$item['product_id']]);
            $product = $stmt->fetch();
            
            if (!$product) {
                throw new Exception("Produk dengan ID {$item['product_id']} tidak ditemukan");
            }
            
            $quantity = intval($item['quantity']);
            
            if ($quantity <= 0) {
                throw new Exception("Jumlah produk {$product['name']} tidak valid");
            }
            
            if ($product['stock'] < $quantity) {
                throw new Exception("Stok {$product['name']} tidak mencukupi (tersisa: {$product['stock']})");
            }
            
            $itemSubtotal = $product['sell_price'] * $quantity;
            $subtotal += $itemSubtotal;
            
            $itemsData[] = [
                'product_id' => $product['id'],
                'product_name' => $product['name'],
                'product_code' => $product['code'],
                'quantity' => $quantity,
                'unit_price' => $product['sell_price'],
                'subtotal' => $itemSubtotal
            ];
        }
        
        $discount = floatval($data['discount'] ?? 0);
        $total = $subtotal - $discount;
        $paymentAmount = floatval($data['payment_amount']);
        
        if ($paymentAmount < $total) {
            throw new Exception('Jumlah pembayaran kurang dari total belanja');
        }
        
        $changeAmount = $paymentAmount - $total;
        $invoiceNumber = generateInvoiceNumber();
        
        // Create transaction
        $stmt = $db->prepare("
            INSERT INTO transactions 
            (invoice_number, user_id, customer_name, customer_phone, subtotal, discount, total, payment_amount, change_amount, payment_method, notes) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $invoiceNumber,
            $data['user_id'] ?? 1,
            $data['customer_name'] ?? null,
            $data['customer_phone'] ?? null,
            $subtotal,
            $discount,
            $total,
            $paymentAmount,
            $changeAmount,
            $data['payment_method'] ?? 'cash',
            $data['notes'] ?? null
        ]);
        
        $transactionId = $db->lastInsertId();
        
        // Create transaction items and update stock
        $itemStmt = $db->prepare("
            INSERT INTO transaction_items 
            (transaction_id, product_id, product_name, product_code, quantity, unit_price, subtotal) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stockStmt = $db->prepare("UPDATE products SET stock = stock - ? WHERE id = ?");
        
        foreach ($itemsData as $item) {
            $itemStmt->execute([
                $transactionId,
                $item['product_id'],
                $item['product_name'],
                $item['product_code'],
                $item['quantity'],
                $item['unit_price'],
                $item['subtotal']
            ]);
            
            // Reduce stock
            $stockStmt->execute([$item['quantity'], $item['product_id']]);
        }
        
        $db->commit();
        
        successResponse([
            'id' => $transactionId,
            'invoice_number' => $invoiceNumber,
            'total' => $total,
            'total_formatted' => formatRupiah($total),
            'payment_amount' => $paymentAmount,
            'change_amount' => $changeAmount,
            'change_formatted' => formatRupiah($changeAmount)
        ], 'Transaksi berhasil disimpan');
        
    } catch (Exception $e) {
        $db->rollBack();
        errorResponse($e->getMessage());
    }
}

/**
 * Refund/Cancel Transaction
 */
function refundTransaction() {
    global $db;
    
    $data = getJsonInput();
    
    if (empty($data['id'])) {
        errorResponse('ID transaksi diperlukan');
    }
    
    $transactionId = intval($data['id']);
    
    try {
        $db->beginTransaction();
        
        // Check if transaction exists and is not already cancelled
        $stmt = $db->prepare("SELECT * FROM transactions WHERE id = ?");
        $stmt->execute([$transactionId]);
        $transaction = $stmt->fetch();
        
        if (!$transaction) {
            throw new Exception('Transaksi tidak ditemukan');
        }
        
        if ($transaction['status'] === 'cancelled') {
            throw new Exception('Transaksi sudah dibatalkan sebelumnya');
        }
        
        // Get all items in this transaction
        $stmt = $db->prepare("SELECT product_id, quantity FROM transaction_items WHERE transaction_id = ?");
        $stmt->execute([$transactionId]);
        $items = $stmt->fetchAll();
        
        // Restore stock for each item
        $stockStmt = $db->prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
        
        foreach ($items as $item) {
            $stockStmt->execute([$item['quantity'], $item['product_id']]);
        }
        
        // Update transaction status to cancelled
        $stmt = $db->prepare("UPDATE transactions SET status = 'cancelled', notes = CONCAT(IFNULL(notes, ''), ' [REFUND: ', NOW(), ']') WHERE id = ?");
        $stmt->execute([$transactionId]);
        
        $db->commit();
        
        successResponse([
            'id' => $transactionId,
            'invoice_number' => $transaction['invoice_number'],
            'status' => 'cancelled'
        ], 'Transaksi berhasil dibatalkan dan stok dikembalikan');
        
    } catch (Exception $e) {
        $db->rollBack();
        errorResponse($e->getMessage());
    }
}
