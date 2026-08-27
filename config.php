<?php
/**
 * Arquivo de Conexão com o Banco de Dados MySQL (Hostinger / InfinityFree / phpMyAdmin)
 * Family Fun Town - Configurações do Servidor
 */

// Auto-load .env file if present (keeps secrets out of git)
$envPaths = [__DIR__ . '/.env', dirname(__DIR__) . '/.env'];
foreach ($envPaths as $envPath) {
    if (file_exists($envPath)) {
        $lines = @file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines) {
            foreach ($lines as $line) {
                $line = trim($line);
                if (empty($line) || $line[0] === '#') continue;
                if (strpos($line, '=') !== false) {
                    list($name, $val) = explode('=', $line, 2);
                    $name = trim($name);
                    $val = trim($val, " \t\n\r\0\x0B\"'");
                    if (!empty($name) && getenv($name) === false) {
                        putenv("{$name}={$val}");
                        $_ENV[$name] = $val;
                        $_SERVER[$name] = $val;
                    }
                }
            }
        }
        break;
    }
}

// Load local configuration if exists (unversioned for production security)
if (file_exists(__DIR__ . '/config.local.php')) {
    include_once __DIR__ . '/config.local.php';
}

if (!defined('DB_HOST')) define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
if (!defined('DB_USER')) define('DB_USER', getenv('DB_USER') ?: 'root');
if (!defined('DB_PASS')) define('DB_PASS', getenv('DB_PASS') ?: '');
if (!defined('DB_NAME')) define('DB_NAME', getenv('DB_NAME') ?: 'familyfuntown');
if (!defined('DB_PORT')) define('DB_PORT', (int)(getenv('DB_PORT') ?: 3306));

// Stripe & App URL Configuration (Loaded from .env or environment)
if (!defined('STRIPE_SECRET_KEY')) {
    define('STRIPE_SECRET_KEY', getenv('STRIPE_SECRET_KEY') ?: '');
}
if (!defined('STRIPE_PUBLISHABLE_KEY')) {
    define('STRIPE_PUBLISHABLE_KEY', getenv('VITE_STRIPE_PUBLISHABLE_KEY') ?: '');
}
if (!defined('APP_URL')) {
    $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    define('APP_URL', getenv('APP_URL') ?: ($host !== 'localhost' ? "{$protocol}://{$host}" : ''));
}

// Auto-criação de tabelas caso o banco seja novo (Ex: Nova instalação na Hostinger)
function ensureDatabaseSchema($pdo) {
    static $schemaChecked = false;
    if ($schemaChecked) return;

    $queries = [
        "CREATE TABLE IF NOT EXISTS products (
            id VARCHAR(100) PRIMARY KEY,
            name_en VARCHAR(255) DEFAULT '',
            desc_en TEXT,
            name_es VARCHAR(255) DEFAULT '',
            desc_es TEXT,
            name_pt VARCHAR(255) DEFAULT '',
            desc_pt TEXT,
            price DECIMAL(10, 2) DEFAULT 0.00,
            category VARCHAR(100) DEFAULT 'burgers',
            image TEXT,
            tags TEXT,
            is_deal TINYINT(1) DEFAULT 0,
            deal_badge VARCHAR(100) NULL,
            variations TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;",

        "CREATE TABLE IF NOT EXISTS orders (
            id VARCHAR(100) PRIMARY KEY,
            ticket_code VARCHAR(100) NOT NULL,
            customer_name VARCHAR(255) DEFAULT 'Guest',
            customer_email VARCHAR(255) DEFAULT '',
            customer_phone VARCHAR(100) DEFAULT '',
            items TEXT,
            subtotal DECIMAL(10, 2) DEFAULT 0.00,
            tax DECIMAL(10, 2) DEFAULT 0.00,
            total_price DECIMAL(10, 2) DEFAULT 0.00,
            status VARCHAR(50) DEFAULT 'RECEBIDO',
            payment_method VARCHAR(50) DEFAULT 'STRIPE',
            pickup_time VARCHAR(100) DEFAULT 'Immediate',
            visit_date VARCHAR(50) NULL,
            time_slot VARCHAR(100) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;",

        "CREATE TABLE IF NOT EXISTS tickets (
            id VARCHAR(100) PRIMARY KEY,
            order_id VARCHAR(100) NULL,
            ticket_code VARCHAR(100) NOT NULL,
            guest_name VARCHAR(255) DEFAULT 'Guest',
            guest_email VARCHAR(255) DEFAULT '',
            guest_phone VARCHAR(100) DEFAULT '',
            package_name VARCHAR(255) DEFAULT 'Park Pass',
            quantity INT DEFAULT 1,
            total_amount DECIMAL(10, 2) DEFAULT 0.00,
            status VARCHAR(50) DEFAULT 'VALID',
            qr_code_data TEXT,
            valid_date VARCHAR(50) NULL,
            time_slot VARCHAR(100) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;",

        "CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(100) PRIMARY KEY,
            username VARCHAR(100) UNIQUE NOT NULL,
            email VARCHAR(255) DEFAULT '',
            password VARCHAR(255) NOT NULL,
            name VARCHAR(255) DEFAULT '',
            role VARCHAR(50) DEFAULT 'OPERATOR',
            can_sell_tickets TINYINT(1) DEFAULT 1,
            can_manage_products TINYINT(1) DEFAULT 0,
            can_cancel_sales TINYINT(1) DEFAULT 0,
            can_verify_tickets TINYINT(1) DEFAULT 1,
            can_download_database TINYINT(1) DEFAULT 0,
            can_manage_users TINYINT(1) DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;",

        "CREATE TABLE IF NOT EXISTS party_bookings (
            id VARCHAR(100) PRIMARY KEY,
            order_id VARCHAR(100) NULL,
            contact_name VARCHAR(255) NOT NULL,
            contact_email VARCHAR(255) DEFAULT '',
            contact_phone VARCHAR(100) DEFAULT '',
            package_name VARCHAR(255) DEFAULT 'Birthday Party',
            booking_date VARCHAR(50) NULL,
            time_slot VARCHAR(100) NULL,
            guest_count INT DEFAULT 10,
            celebrant_name VARCHAR(255) DEFAULT '',
            celebrant_age VARCHAR(50) DEFAULT '',
            total_cost DECIMAL(10, 2) DEFAULT 0.00,
            deposit_paid DECIMAL(10, 2) DEFAULT 0.00,
            balance_due DECIMAL(10, 2) DEFAULT 0.00,
            status VARCHAR(50) DEFAULT 'CONFIRMED',
            special_requests TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;"
    ];

    foreach ($queries as $sql) {
        try {
            $pdo->exec($sql);
        } catch (Exception $e) {
            // Non-blocking
        }
    }

    // Auto-migrate columns for existing databases
    $migrations = [
        "ALTER TABLE users ADD COLUMN phone VARCHAR(100) DEFAULT ''",
        "ALTER TABLE users ADD COLUMN can_sell_tickets TINYINT(1) DEFAULT 1",
        "ALTER TABLE users ADD COLUMN can_manage_products TINYINT(1) DEFAULT 0",
        "ALTER TABLE users ADD COLUMN can_cancel_sales TINYINT(1) DEFAULT 0",
        "ALTER TABLE users ADD COLUMN can_verify_tickets TINYINT(1) DEFAULT 1",
        "ALTER TABLE users ADD COLUMN can_download_database TINYINT(1) DEFAULT 0",
        "ALTER TABLE users ADD COLUMN can_manage_users TINYINT(1) DEFAULT 0",
        "ALTER TABLE orders ADD COLUMN visit_date VARCHAR(50) NULL",
        "ALTER TABLE orders ADD COLUMN time_slot VARCHAR(100) NULL",
        "ALTER TABLE tickets ADD COLUMN valid_date VARCHAR(50) NULL",
        "ALTER TABLE tickets ADD COLUMN time_slot VARCHAR(100) NULL",
        "ALTER TABLE products ADD COLUMN name_es VARCHAR(255) DEFAULT ''",
        "ALTER TABLE products ADD COLUMN desc_es LONGTEXT NULL",
        "ALTER TABLE products ADD COLUMN name_pt VARCHAR(255) DEFAULT ''",
        "ALTER TABLE products ADD COLUMN desc_pt LONGTEXT NULL",
        "ALTER TABLE products ADD COLUMN tags LONGTEXT NULL",
        "ALTER TABLE products ADD COLUMN is_deal TINYINT(1) DEFAULT 0",
        "ALTER TABLE products ADD COLUMN deal_badge VARCHAR(100) NULL",
        "ALTER TABLE products ADD COLUMN variations LONGTEXT NULL",
        "ALTER TABLE products MODIFY COLUMN image LONGTEXT NULL",
        "ALTER TABLE products MODIFY COLUMN desc_en LONGTEXT NULL",
        "ALTER TABLE products MODIFY COLUMN tags LONGTEXT NULL",
        "ALTER TABLE products MODIFY COLUMN variations LONGTEXT NULL",
    ];
    foreach ($migrations as $mSql) {
        try {
            $pdo->exec($mSql);
        } catch (Exception $e) {}
    }

    // Default admin user if empty
    try {
        $uCheck = $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
        if ($uCheck == 0) {
            $defPass = password_hash('AdminPass2025!', PASSWORD_DEFAULT);
            $pdo->exec("INSERT INTO users (id, username, email, password, name, role, can_sell_tickets, can_manage_products, can_cancel_sales, can_verify_tickets, can_download_database, can_manage_users)
                        VALUES ('usr_admin_default', 'admin', 'admin@familyfuntown.com', '{$defPass}', 'Master Administrator', 'ADMIN', 1, 1, 1, 1, 1, 1)");
        }
    } catch (Exception $e) {}

    $schemaChecked = true;
}

// Função para estabelecer a conexão PDO
function getDatabaseConnection() {
    try {
        $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";port=" . DB_PORT . ";charset=utf8mb4";
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => true,
        ]);
        ensureDatabaseSchema($pdo);
        return $pdo;
    } catch (PDOException $e) {
        die(json_encode([
            "error" => true,
            "message" => "Erro na conexão com o banco MySQL: " . $e->getMessage()
        ]));
    }
}
?>
