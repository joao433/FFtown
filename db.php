<?php
// Arquivo de Conexão MySQL para InfinityFree
require_once __DIR__ . '/config.php';

$conn = getDatabaseConnection();

// Teste opcional de verificação de conexão
if (basename(__FILE__) == basename($_SERVER['SCRIPT_FILENAME'])) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        "status" => "sucesso",
        "mensagem" => "Conexão com o banco de dados MySQL realizada com sucesso!",
        "host" => DB_HOST,
        "banco" => DB_NAME,
        "usuario" => DB_USER
    ]);
}
?>
