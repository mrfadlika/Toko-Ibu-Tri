<?php
/**
 * Categories API
 * Toko Ibu Tri - POS System
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/helpers.php';

$db = getDB();
$method = getMethod();

switch ($method) {
    case 'GET':
        getCategories();
        break;
    case 'POST':
        createCategory();
        break;
    case 'PUT':
        updateCategory();
        break;
    case 'DELETE':
        deleteCategory();
        break;
    default:
        errorResponse('Method tidak diizinkan', 405);
}

/**
 * Get All Categories
 */
function getCategories() {
    global $db;
    
    $id = $_GET['id'] ?? null;
    
    if ($id) {
        // Get single category
        $stmt = $db->prepare("SELECT * FROM categories WHERE id = ?");
        $stmt->execute([$id]);
        $category = $stmt->fetch();
        
        if (!$category) {
            errorResponse('Kategori tidak ditemukan', 404);
        }
        
        successResponse($category);
    }
    
    // Get all categories with product count
    $sql = "SELECT c.*, COUNT(p.id) as product_count 
            FROM categories c 
            LEFT JOIN products p ON c.id = p.category_id AND p.is_active = 1
            WHERE c.is_active = 1 
            GROUP BY c.id 
            ORDER BY c.sort_order ASC, c.name ASC";
    
    $stmt = $db->query($sql);
    $categories = $stmt->fetchAll();
    
    successResponse($categories);
}

/**
 * Create Category
 */
function createCategory() {
    global $db;
    
    $data = getJsonInput();
    $missing = validateRequired($data, ['name']);
    
    if (!empty($missing)) {
        errorResponse('Field wajib diisi: ' . implode(', ', $missing));
    }
    
    $stmt = $db->prepare("
        INSERT INTO categories (name, icon, color, sort_order) 
        VALUES (?, ?, ?, ?)
    ");
    
    $stmt->execute([
        sanitize($data['name']),
        $data['icon'] ?? 'box',
        $data['color'] ?? '#0D9488',
        $data['sort_order'] ?? 0
    ]);
    
    $id = $db->lastInsertId();
    
    successResponse(['id' => $id], 'Kategori berhasil ditambahkan');
}

/**
 * Update Category
 */
function updateCategory() {
    global $db;
    
    $data = getJsonInput();
    
    if (!isset($data['id'])) {
        errorResponse('ID kategori wajib diisi');
    }
    
    $stmt = $db->prepare("
        UPDATE categories SET 
            name = COALESCE(?, name),
            icon = COALESCE(?, icon),
            color = COALESCE(?, color),
            sort_order = COALESCE(?, sort_order)
        WHERE id = ?
    ");
    
    $stmt->execute([
        isset($data['name']) ? sanitize($data['name']) : null,
        $data['icon'] ?? null,
        $data['color'] ?? null,
        $data['sort_order'] ?? null,
        $data['id']
    ]);
    
    successResponse(null, 'Kategori berhasil diperbarui');
}

/**
 * Delete Category
 */
function deleteCategory() {
    global $db;
    
    $id = $_GET['id'] ?? null;
    
    if (!$id) {
        errorResponse('ID kategori wajib diisi');
    }
    
    // Soft delete
    $stmt = $db->prepare("UPDATE categories SET is_active = 0 WHERE id = ?");
    $stmt->execute([$id]);
    
    successResponse(null, 'Kategori berhasil dihapus');
}
