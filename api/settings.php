<?php
/**
 * Settings API
 * Toko Ibu Tri - POS System
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/helpers.php';

$db = getDB();
$method = getMethod();

switch ($method) {
    case 'GET':
        getSettings();
        break;
    case 'PUT':
        updateSettings();
        break;
    default:
        errorResponse('Method tidak diizinkan', 405);
}

/**
 * Get All Settings
 */
function getSettings() {
    global $db;
    
    $stmt = $db->query("SELECT setting_key, setting_value FROM settings");
    $rows = $stmt->fetchAll();
    
    $settings = [];
    foreach ($rows as $row) {
        $settings[$row['setting_key']] = $row['setting_value'];
    }
    
    successResponse($settings);
}

/**
 * Update Settings
 */
function updateSettings() {
    global $db;
    
    $data = getJsonInput();
    
    if (empty($data)) {
        errorResponse('Tidak ada data yang diperbarui');
    }
    
    $stmt = $db->prepare("
        INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
    ");
    
    foreach ($data as $key => $value) {
        $stmt->execute([sanitize($key), sanitize($value)]);
    }
    
    successResponse(null, 'Pengaturan berhasil disimpan');
}
