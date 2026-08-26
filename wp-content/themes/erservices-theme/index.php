<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>eR-Services - Itapajé</title>
    <link rel="stylesheet" href="<?php echo get_stylesheet_uri(); ?>">
    <?php wp_head(); ?>
    <script>const wpNonce = "<?php echo wp_create_nonce('wp_rest'); ?>";</script>
</head>
</head>
<body>
    <header class="topbar">
        <div class="logo" onclick="navegarPara('home')">eR-Services</div>
        <nav>
            <button onclick="navegarPara('home')">Início</button>
            <button onclick="navegarPara('servicos')">Serviços</button>
            <button onclick="navegarPara('carrinho')">Carrinho</button>
            <button id="btn-auth-menu" onclick="navegarPara('login')">Entrar / Cadastrar</button>
        </nav>
    </header>
    <main id="app">
        <div style="text-align: center; padding: 100px;">Carregando plataforma...</div>
    </main>
    <script src="<?php echo get_template_directory_uri(); ?>/app.js"></script>
    <?php wp_footer(); ?>
</body>
</html>
