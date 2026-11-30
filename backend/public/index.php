<?php
declare(strict_types=1);

$configPath = dirname(__DIR__) . '/config.php';
if (!is_file($configPath)) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
    echo json_encode(['error' => 'Server configuration is missing. Copy config.example.php to config.php.']);
    exit;
}

$config = require $configPath;
$db = $config['db'] ?? [];
if (empty($db['host']) || empty($db['database']) || empty($db['username'])) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
    echo json_encode(['error' => 'Database configuration is incomplete.']);
    exit;
}

session_name('hello_world_session');
$isHttps = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== '' && strtolower((string) $_SERVER['HTTPS']) !== 'off';
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

try {
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=%s',
        $db['host'],
        (int) ($db['port'] ?? 3306),
        $db['database'],
        $db['charset'] ?? 'utf8mb4'
    );
    $pdo = new PDO($dsn, $db['username'], $db['password'] ?? '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    error_log('Database connection error: ' . $e->getMessage());
    respond(500, ['error' => 'Database is temporarily unavailable.']);
}

function respond(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function requestData(): array
{
    $raw = file_get_contents('php://input');
    if (strlen($raw) > 65536) respond(413, ['error' => 'Request body is too large.']);
    $data = json_decode($raw ?: '{}', true);
    if (!is_array($data)) respond(400, ['error' => 'Invalid JSON body.']);
    return $data;
}

function getCsrfToken(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function requireCsrf(): void
{
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($provided) || empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], $provided)) {
        respond(403, ['error' => 'CSRF token is invalid or expired. Refresh the page and try again.']);
    }
}

function findCurrentUser(PDO $pdo): ?array
{
    if (empty($_SESSION['user_id'])) return null;
    $stmt = $pdo->prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?');
    $stmt->execute([(int) $_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user) {
        unset($_SESSION['user_id']);
        return null;
    }
    return $user;
}

function requireAuth(PDO $pdo): array
{
    $user = findCurrentUser($pdo);
    if (!$user) respond(401, ['error' => 'Please sign in first.']);
    return $user;
}

function requireAdmin(PDO $pdo): array
{
    $user = requireAuth($pdo);
    if ($user['role'] !== 'admin') respond(403, ['error' => 'Admin access required.']);
    return $user;
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $apiPosition = strpos($path, '/api/');
    if ($apiPosition !== false) {
        $path = substr($path, $apiPosition + 4);
    }
    $path = '/' . trim($path, '/');

    if ($method === 'GET' && $path === '/health') {
        respond(200, ['status' => 'ok']);
    }

    if ($method === 'GET' && $path === '/auth/csrf') {
        respond(200, ['csrfToken' => getCsrfToken()]);
    }

    if ($method === 'POST' && $path === '/auth/register') {
        requireCsrf();
        $data = requestData();
        $name = trim((string) ($data['name'] ?? ''));
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');

        if (mb_strlen($name, 'UTF-8') < 2 || mb_strlen($name, 'UTF-8') > 100) {
            respond(422, ['error' => 'Name must be between 2 and 100 characters.']);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
            respond(422, ['error' => 'Enter a valid email address.']);
        }
        if (strlen($password) < 8 || strlen($password) > 72) {
            respond(422, ['error' => 'Password must be between 8 and 72 bytes.']);
        }

        try {
            $stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
            $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') respond(409, ['error' => 'An account with this email already exists.']);
            throw $e;
        }

        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $pdo->lastInsertId();
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(201, ['user' => findCurrentUser($pdo), 'csrfToken' => getCsrfToken()]);
    }

    if ($method === 'POST' && $path === '/auth/login') {
        requireCsrf();
        $data = requestData();
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');
        $stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $record = $stmt->fetch();
        if (!$record || !password_verify($password, $record['password_hash'])) {
            respond(401, ['error' => 'Email or password is incorrect.']);
        }
        if (password_needs_rehash($record['password_hash'], PASSWORD_DEFAULT)) {
            $update = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
            $update->execute([password_hash($password, PASSWORD_DEFAULT), $record['id']]);
        }

        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $record['id'];
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(200, ['user' => findCurrentUser($pdo), 'csrfToken' => getCsrfToken()]);
    }

    if ($method === 'GET' && $path === '/auth/me') {
        respond(200, ['user' => findCurrentUser($pdo)]);
    }

    if ($method === 'POST' && $path === '/auth/logout') {
        requireAuth($pdo);
        requireCsrf();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => 'Strict',
            ]);
        }
        session_destroy();
        respond(200, ['message' => 'Signed out.']);
    }

    if ($method === 'GET' && $path === '/admin/users') {
        requireAdmin($pdo);
        $stmt = $pdo->query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 200');
        respond(200, ['users' => $stmt->fetchAll()]);
    }

    if ($method === 'DELETE' && preg_match('#^/admin/users/(\\d+)$#', $path, $matches)) {
        $admin = requireAdmin($pdo);
        requireCsrf();
        $id = (int) $matches[1];
        if ($id === (int) $admin['id']) respond(422, ['error' => 'You cannot delete your own account.']);
        $stmt = $pdo->prepare("DELETE FROM users WHERE id = ? AND role = 'user'");
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) respond(404, ['error' => 'User not found or account is an admin.']);
        respond(200, ['message' => 'User deleted.']);
    }

    respond(404, ['error' => 'Endpoint not found.']);
} catch (Throwable $e) {
    error_log((string) $e);
    respond(500, ['error' => 'An unexpected server error occurred.']);
}
