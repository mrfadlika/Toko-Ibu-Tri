<?php
/**
 * Dashboard API
 * Toko Ibu Tri - POS System
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/helpers.php';

$db = getDB();

// Only GET allowed
if (getMethod() !== 'GET') {
    errorResponse('Method tidak diizinkan', 405);
}

$today = date('Y-m-d');
$startOfWeek = date('Y-m-d', strtotime('monday this week'));
$startOfMonth = date('Y-m-01');

// Today's sales
$stmt = $db->prepare("
    SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total 
    FROM transactions 
    WHERE DATE(transaction_date) = ? AND status = 'completed'
");
$stmt->execute([$today]);
$todaySales = $stmt->fetch();

// This week's sales
$stmt = $db->prepare("
    SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total 
    FROM transactions 
    WHERE DATE(transaction_date) >= ? AND status = 'completed'
");
$stmt->execute([$startOfWeek]);
$weekSales = $stmt->fetch();

// This month's sales
$stmt = $db->prepare("
    SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total 
    FROM transactions 
    WHERE DATE(transaction_date) >= ? AND status = 'completed'
");
$stmt->execute([$startOfMonth]);
$monthSales = $stmt->fetch();

// Total products
$stmt = $db->query("SELECT COUNT(*) as total FROM products WHERE is_active = 1");
$totalProducts = $stmt->fetch()['total'];

// Low stock products (stock <= 5)
$stmt = $db->query("
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE p.is_active = 1 AND p.stock <= 5 
    ORDER BY p.stock ASC 
    LIMIT 10
");
$lowStockProducts = $stmt->fetchAll();

// Out of stock count
$stmt = $db->query("SELECT COUNT(*) as total FROM products WHERE is_active = 1 AND stock <= 0");
$outOfStock = $stmt->fetch()['total'];

// Recent transactions
$stmt = $db->query("
    SELECT t.*, u.name as cashier_name 
    FROM transactions t 
    LEFT JOIN users u ON t.user_id = u.id 
    WHERE t.status = 'completed'
    ORDER BY t.transaction_date DESC 
    LIMIT 5
");
$recentTransactions = $stmt->fetchAll();

foreach ($recentTransactions as &$trx) {
    $trx['total_formatted'] = formatRupiah($trx['total']);
    $trx['date_formatted'] = formatDateIndo($trx['transaction_date']);
}

// Top selling products (this month)
$stmt = $db->prepare("
    SELECT p.id, p.name, p.code, SUM(ti.quantity) as sold_qty, SUM(ti.subtotal) as sold_total
    FROM transaction_items ti
    JOIN products p ON ti.product_id = p.id
    JOIN transactions t ON ti.transaction_id = t.id
    WHERE DATE(t.transaction_date) >= ? AND t.status = 'completed'
    GROUP BY p.id
    ORDER BY sold_qty DESC
    LIMIT 5
");
$stmt->execute([$startOfMonth]);
$topProducts = $stmt->fetchAll();

foreach ($topProducts as &$product) {
    $product['sold_total_formatted'] = formatRupiah($product['sold_total']);
}

// Sales chart data (last 7 days)
$chartData = [];
for ($i = 6; $i >= 0; $i--) {
    $date = date('Y-m-d', strtotime("-{$i} days"));
    $stmt = $db->prepare("
        SELECT COALESCE(SUM(total), 0) as total 
        FROM transactions 
        WHERE DATE(transaction_date) = ? AND status = 'completed'
    ");
    $stmt->execute([$date]);
    $chartData[] = [
        'date' => date('d/m', strtotime($date)),
        'day' => getIndonesianDay(strtotime($date)),
        'total' => floatval($stmt->fetch()['total'])
    ];
}

function getIndonesianDay($timestamp) {
    $days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return $days[date('w', $timestamp)];
}

successResponse([
    'summary' => [
        'today' => [
            'count' => intval($todaySales['count']),
            'total' => floatval($todaySales['total']),
            'total_formatted' => formatRupiah($todaySales['total'])
        ],
        'week' => [
            'count' => intval($weekSales['count']),
            'total' => floatval($weekSales['total']),
            'total_formatted' => formatRupiah($weekSales['total'])
        ],
        'month' => [
            'count' => intval($monthSales['count']),
            'total' => floatval($monthSales['total']),
            'total_formatted' => formatRupiah($monthSales['total'])
        ]
    ],
    'products' => [
        'total' => intval($totalProducts),
        'low_stock' => count($lowStockProducts),
        'out_of_stock' => intval($outOfStock)
    ],
    'low_stock_products' => $lowStockProducts,
    'recent_transactions' => $recentTransactions,
    'top_products' => $topProducts,
    'chart_data' => $chartData
]);
