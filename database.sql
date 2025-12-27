-- =====================================================
-- TOKO IBU TRI - Database Schema
-- Website POS Kelontong
-- =====================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET AUTOCOMMIT = 0;
START TRANSACTION;
SET time_zone = "+07:00";

-- Buat database
CREATE DATABASE IF NOT EXISTS `toko_ibu_tri` 
DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `toko_ibu_tri`;

-- =====================================================
-- Tabel: settings (Pengaturan Toko)
-- =====================================================
CREATE TABLE `settings` (
    `id` INT(11) NOT NULL AUTO_INCREMENT,
    `setting_key` VARCHAR(100) NOT NULL,
    `setting_value` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `setting_key` (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data awal settings
INSERT INTO `settings` (`setting_key`, `setting_value`) VALUES
('store_name', 'Toko Ibu Tri'),
('store_address', 'Jl. Contoh No. 123, Kota'),
('store_phone', '08123456789'),
('store_tagline', 'Belanja Hemat, Hati Senang'),
('low_stock_threshold', '5');

-- =====================================================
-- Tabel: users (Admin Login)
-- =====================================================
CREATE TABLE `users` (
    `id` INT(11) NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(50) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `role` ENUM('admin', 'kasir') DEFAULT 'kasir',
    `is_active` TINYINT(1) DEFAULT 1,
    `last_login` DATETIME,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default admin (password: admin123)
INSERT INTO `users` (`username`, `password`, `name`, `role`) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrator', 'admin');

-- =====================================================
-- Tabel: categories (Kategori Produk)
-- =====================================================
CREATE TABLE `categories` (
    `id` INT(11) NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `icon` VARCHAR(50) DEFAULT 'box',
    `color` VARCHAR(20) DEFAULT '#0D9488',
    `sort_order` INT(11) DEFAULT 0,
    `is_active` TINYINT(1) DEFAULT 1,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Kategori default
INSERT INTO `categories` (`name`, `icon`, `color`, `sort_order`) VALUES
('Sembako', 'wheat', '#D97706', 1),
('Minuman', 'cup-soda', '#0891B2', 2),
('Makanan Ringan', 'cookie', '#DB2777', 3),
('Pulsa & Data', 'smartphone', '#7C3AED', 4),
('Token Listrik', 'zap', '#EA580C', 5),
('Gas & LPG', 'flame', '#DC2626', 6),
('Galon & Air', 'droplets', '#0284C7', 7),
('Skincare & Kosmetik', 'sparkles', '#EC4899', 8),
('Obat & Kesehatan', 'heart-pulse', '#16A34A', 9),
('Peralatan Rumah', 'home', '#6366F1', 10),
('Lainnya', 'package', '#64748B', 99);

-- =====================================================
-- Tabel: products (Produk)
-- =====================================================
CREATE TABLE `products` (
    `id` INT(11) NOT NULL AUTO_INCREMENT,
    `category_id` INT(11),
    `code` VARCHAR(50),
    `barcode` VARCHAR(50),
    `name` VARCHAR(200) NOT NULL,
    `description` TEXT,
    `buy_price` DECIMAL(15,2) DEFAULT 0,
    `sell_price` DECIMAL(15,2) NOT NULL,
    `stock` INT(11) DEFAULT 0,
    `unit` VARCHAR(20) DEFAULT 'pcs',
    `image` VARCHAR(255),
    `is_active` TINYINT(1) DEFAULT 1,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `category_id` (`category_id`),
    KEY `barcode` (`barcode`),
    CONSTRAINT `products_category_fk` FOREIGN KEY (`category_id`) 
        REFERENCES `categories` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Produk contoh
INSERT INTO `products` (`category_id`, `code`, `name`, `buy_price`, `sell_price`, `stock`, `unit`) VALUES
(1, 'SMB001', 'Beras Premium 5kg', 55000, 65000, 20, 'karung'),
(1, 'SMB002', 'Minyak Goreng 2L', 28000, 32000, 30, 'botol'),
(1, 'SMB003', 'Gula Pasir 1kg', 12000, 15000, 25, 'kg'),
(1, 'SMB004', 'Telur Ayam 1kg', 24000, 28000, 15, 'kg'),
(1, 'SMB005', 'Tepung Terigu 1kg', 10000, 13000, 20, 'kg'),
(2, 'MNM001', 'Aqua 600ml', 2500, 3500, 48, 'botol'),
(2, 'MNM002', 'Teh Botol Sosro', 4000, 5000, 24, 'botol'),
(2, 'MNM003', 'Kopi Kapal Api Sachet', 1000, 1500, 100, 'sachet'),
(3, 'MKN001', 'Indomie Goreng', 2500, 3500, 50, 'bungkus'),
(3, 'MKN002', 'Chitato 68g', 8000, 10000, 20, 'bungkus'),
(6, 'GAS001', 'LPG 3kg', 18000, 22000, 10, 'tabung'),
(6, 'GAS002', 'LPG 12kg', 140000, 155000, 5, 'tabung'),
(7, 'GLN001', 'Galon Aqua 19L', 18000, 22000, 8, 'galon'),
(7, 'GLN002', 'Galon Isi Ulang', 5000, 7000, 15, 'galon');

-- =====================================================
-- Tabel: transactions (Header Transaksi)
-- =====================================================
CREATE TABLE `transactions` (
    `id` INT(11) NOT NULL AUTO_INCREMENT,
    `invoice_number` VARCHAR(50) NOT NULL,
    `user_id` INT(11),
    `customer_name` VARCHAR(100),
    `customer_phone` VARCHAR(20),
    `subtotal` DECIMAL(15,2) DEFAULT 0,
    `discount` DECIMAL(15,2) DEFAULT 0,
    `total` DECIMAL(15,2) DEFAULT 0,
    `payment_amount` DECIMAL(15,2) DEFAULT 0,
    `change_amount` DECIMAL(15,2) DEFAULT 0,
    `payment_method` ENUM('cash', 'transfer', 'qris') DEFAULT 'cash',
    `notes` TEXT,
    `status` ENUM('pending', 'completed', 'cancelled') DEFAULT 'completed',
    `transaction_date` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `invoice_number` (`invoice_number`),
    KEY `user_id` (`user_id`),
    KEY `transaction_date` (`transaction_date`),
    CONSTRAINT `transactions_user_fk` FOREIGN KEY (`user_id`) 
        REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabel: transaction_items (Detail Item Transaksi)
-- =====================================================
CREATE TABLE `transaction_items` (
    `id` INT(11) NOT NULL AUTO_INCREMENT,
    `transaction_id` INT(11) NOT NULL,
    `product_id` INT(11),
    `product_name` VARCHAR(200) NOT NULL,
    `product_code` VARCHAR(50),
    `quantity` INT(11) NOT NULL DEFAULT 1,
    `unit_price` DECIMAL(15,2) NOT NULL,
    `subtotal` DECIMAL(15,2) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `transaction_id` (`transaction_id`),
    KEY `product_id` (`product_id`),
    CONSTRAINT `items_transaction_fk` FOREIGN KEY (`transaction_id`) 
        REFERENCES `transactions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `items_product_fk` FOREIGN KEY (`product_id`) 
        REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;
