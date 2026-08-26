<?php
add_action('wp_head', function() {
    echo '<link rel="manifest" href="' . get_template_directory_uri() . '/manifest.json">';
    echo '<meta name="theme-color" content="#2a2a2a">';
});
add_action('wp_footer', function() {
    echo "<script>if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js'));}</script>";
});

add_action('rest_api_init', function () {
    register_rest_route('loja/v1', '/login', ['methods'=>'POST', 'callback'=>'api_custom_login', 'permission_callback'=>'__return_true']);
    register_rest_route('loja/v1', '/cadastro', ['methods'=>'POST', 'callback'=>'api_custom_cadastro', 'permission_callback'=>'__return_true']);
    register_rest_route('loja/v1', '/me', ['methods'=>'GET', 'callback'=>function(){return ['logged_in'=>is_user_logged_in()];}, 'permission_callback'=>'__return_true']);
    register_rest_route('loja/v1', '/logout', ['methods'=>'POST', 'callback'=>function(){wp_logout();return ['status'=>'ok'];}, 'permission_callback'=>'__return_true']);
    register_rest_route('loja/v1', '/pedidos', [
        'methods' => 'GET',
        'callback' => 'api_custom_pedidos',
        'permission_callback' => '__return_true'
    ]);
});

function api_custom_login($request) {
    $creds = ['user_login' => $request->get_param('email'), 'user_password' => $request->get_param('password'), 'remember' => true];
    $user = wp_signon($creds, false);
    if (is_wp_error($user)) return new WP_Error('erro', 'Credenciais inválidas.', ['status'=>401]);
    return ['status'=>'ok', 'user_id'=>$user->ID];
}

function api_custom_cadastro($request) {
    $email = $request->get_param('email');
    $password = $request->get_param('password');
    if (empty($email) || empty($password)) return new WP_Error('erro', 'Campos vazios.', ['status'=>400]);
    if (email_exists($email)) return new WP_Error('erro', 'E-mail já existe.', ['status'=>400]);
    $user_id = wp_create_user($email, $password, $email);
    wp_set_auth_cookie($user_id, true);
    return ['status'=>'ok'];
}

function api_custom_pedidos() {
    if (!is_user_logged_in()) {
        return new WP_Error('nao_logado', 'Sessão inválida', ['status' => 401]);
    }
    
    $pedidos = wc_get_orders(['customer' => get_current_user_id()]);
    $dados = [];
    
    foreach ($pedidos as $p) {
        $dados[] = [
            'id' => $p->get_id(),
            'date_created' => $p->get_date_created()->date('d/m/Y'),
            'status' => wc_get_order_status_name($p->get_status()),
            'total' => $p->get_total()
        ];
    }
    return $dados;
}
add_filter('woocommerce_prevent_admin_access', '__return_false');
add_action('admin_init', function() {
    if (is_admin() && current_user_can('manage_options')) {
        remove_action('admin_init', 'wc_prevent_admin_access');
    }
});
add_action('rest_api_init', function () {
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
});

add_filter('woocommerce_store_api_disable_nonce_check', '__return_true');
