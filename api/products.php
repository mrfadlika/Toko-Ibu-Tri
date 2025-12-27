<?php
/**
 * Products API
 * Toko Ibu Tri - POS System
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/helpers.php';

$db = getDB();
$method = getMethod();

switch ($method) {
    case 'GET':
        getProducts();
        break;
    case 'POST':
        createProduct();
        break;
    case 'PUT':
        updateProduct();
        break;
    case 'DELETE':
        deleteProduct();
        break;
    default:
        errorResponse('Method tidak diizinkan', 405);
}

/**
 * Get Products
 */
function getProducts() {
    global $db;
    
    $id = $_GET['id'] ?? null;
    
    // Get single product
    if ($id) {
        $stmt = $db->prepare("
            SELECT p.*, c.name as category_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            WHERE p.id = ?
        ");
        $stmt->execute([$id]);
        $product = $stmt->fetch();
        
        if (!$product) {
            errorResponse('Produk tidak ditemukan', 404);
        }
        
        successResponse($product);
    }
    
    // Build query with filters
    $where = ['p.is_active = 1'];
    $params = [];
    
    // Filter by category
    if (!empty($_GET['category_id'])) {
        $where[] = 'p.category_id = ?';
        $params[] = $_GET['category_id'];
    }
    
    // Search by name or code
    if (!empty($_GET['search'])) {
        $search = '%' . $_GET['search'] . '%';
        $where[] = '(p.name LIKE ? OR p.code LIKE ? OR p.barcode LIKE ?)';
        $params[] = $search;
        $params[] = $search;
        $params[] = $search;
    }
    
    // Filter low stock
    if (!empty($_GET['low_stock'])) {
        $where[] = 'p.stock <= 5';
    }
    
    $whereClause = implode(' AND ', $where);
    
    // Pagination
    $pagination = getPagination();
    
    // Count total
    $countSql = "SELECT COUNT(*) FROM products p WHERE {$whereClause}";
    $stmt = $db->prepare($countSql);
    $stmt->execute($params);
    $total = $stmt->fetchColumn();
    
    // Get products
    $sql = "SELECT p.*, c.name as category_name, c.icon as category_icon, c.color as category_color
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            WHERE {$whereClause}
            ORDER BY p.name ASC
            LIMIT {$pagination['limit']} OFFSET {$pagination['offset']}";
    
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll();
    
    // Add stock status
    foreach ($products as &$product) {
        if ($product['stock'] <= 0) {
            $product['stock_status'] = 'habis';
        } elseif ($product['stock'] <= 5) {
            $product['stock_status'] = 'menipis';
        } else {
            $product['stock_status'] = 'tersedia';
        }
    }
    
    successResponse([
        'products' => $products,
        'pagination' => [
            'page' => $pagination['page'],
            'limit' => $pagination['limit'],
            'total' => $total,
            'total_pages' => ceil($total / $pagination['limit'])
        ]
    ]);
}

/**
 * Create Product
 */
function createProduct() {
    global $db;
    
    $data = getJsonInput();
    $missing = validateRequired($data, ['name', 'sell_price']);
    
    if (!empty($missing)) {
        errorResponse('Field wajib diisi: ' . implode(', ', $missing));
    }
    
    // Generate code if not provided
    $code = $data['code'] ?? null;
    if (!$code) {
        $prefix = 'PRD';
        $stmt = $db->query("SELECT MAX(id) as max_id FROM products");
        $maxId = $stmt->fetch()['max_id'] ?? 0;
        $code = $prefix . str_pad($maxId + 1, 3, '0', STR_PAD_LEFT);
    }
    
    $stmt = $db->prepare("
        INSERT INTO products (category_id, code, barcode, name, description, buy_price, sell_price, stock, unit) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $stmt->execute([
        $data['category_id'] ?? null,
        $code,
        $data['barcode'] ?? null,
        sanitize($data['name']),
        $data['description'] ?? null,
        $data['buy_price'] ?? 0,
        $data['sell_price'],
        $data['stock'] ?? 0,
        $data['unit'] ?? 'pcs'
    ]);
    
    $id = $db->lastInsertId();
    
    successResponse(['id' => $id, 'code' => $code], 'Produk berhasil ditambahkan');
}

/**
 * Update Product
 */
function updateProduct() {
    global $db;
    
    $data = getJsonInput();
    
    if (!isset($data['id'])) {
        errorResponse('ID produk wajib diisi');
    }
    
    // Check if product exists
    $stmt = $db->prepare("SELECT id FROM products WHERE id = ?");
    $stmt->execute([$data['id']]);
    if (!$stmt->fetch()) {
        errorResponse('Produk tidak ditemukan', 404);
    }
    
    // Build update query dynamically
    $updates = [];
    $params = [];
    
    $allowedFields = ['category_id', 'code', 'barcode', 'name', 'description', 'buy_price', 'sell_price', 'stock', 'unit'];
    
    foreach ($allowedFields as $field) {
        if (isset($data[$field])) {
            $updates[] = "{$field} = ?";
            $params[] = $field === 'name' ? sanitize($data[$field]) : $data[$field];
        }
    }
    
    if (empty($updates)) {
        errorResponse('Tidak ada data yang diperbarui');
    }
    
    $params[] = $data['id'];
    $sql = "UPDATE products SET " . implode(', ', $updates) . " WHERE id = ?";
    
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    successResponse(null, 'Produk berhasil diperbarui');
}

/**
 * Delete Product
 */
function deleteProduct() {
    global $db;
    
    $id = $_GET['id'] ?? null;
    
    if (!$id) {
        errorResponse('ID produk wajib diisi');
    }
    
    // Soft delete
    $stmt = $db->prepare("UPDATE products SET is_active = 0 WHERE id = ?");
    $stmt->execute([$id]);
    
    successResponse(null, 'Produk berhasil dihapus');
}
