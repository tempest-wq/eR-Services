# eR-Services: Ecossistema Completo (LAMP + Headless PWA) 🛠️📱

![Status](https://img.shields.io/badge/Status-Concluído-success)
![Infraestrutura](https://img.shields.io/badge/Infraestrutura-Ubuntu%20Server%20%7C%20LAMP-orange)
![Arquitetura](https://img.shields.io/badge/Arquitetura-Headless%20%7C%20PWA-blue)

O **eR-Services** é um marketplace híbrido (C2C e B2C) desenvolvido para centralizar, digitalizar e profissionalizar a contratação de serviços residenciais (eletricistas, encanadores, diaristas, etc.) na cidade de Itapajé-CE[cite: 1, 3]. 

Este repositório contém o **backup completo da infraestrutura e do código-fonte** do projeto, englobando desde as configurações do servidor web até a interface do usuário (PWA).

## 🎓 Contexto Acadêmico

Projeto desenvolvido do zero como avaliação final para a disciplina de **E-business**, no curso de **Análise e Desenvolvimento de Sistemas (ADS)** da **Universidade Federal do Ceará (UFC) - Campus Jardins de Anita, Itapajé**[cite: 1, 2, 3]. 

* **Engenheiros de Software:** Jônatas Caetano Magalhães e Vitor André Rocha Siqueira Barros[cite: 1, 2, 3].

## 🎯 A Proposta de Valor

No cenário local, a contratação de serviços manuais opera na informalidade (boca a boca)[cite: 1]. O eR-Services resolve isso nivelando o mercado através de dois pilares[cite: 1, 3]:
1. **Reputação:** Histórico e avaliações para profissionais consolidados[cite: 1].
2. **Capacitação:** Validação de certificados (ACF) para novos talentos (ex: diplomas SENAI/ENEL)[cite: 1, 3].

## ⚙️ Infraestrutura e DevOps (Full Stack)

Todo o ecossistema foi provisionado em uma Máquina Virtual, configurado estritamente via linha de comando (CLI) e acesso SSH[cite: 2].

* **Sistema Operacional:** Ubuntu Live Server 22.04.4[cite: 3].
* **Web Server Stack:** LAMP (Apache2, MySQL 8.0, PHP 8.1)[cite: 2].
* **Core Back-end:** WordPress atuando como um Headless CMS[cite: 7].
* **Motor de Vendas:** WooCommerce customizado para transacionar "Serviços Agendáveis" e "Produtos Virtuais"[cite: 3, 4].
* **Marketplace:** Plugin *Dokan Multivendor* para painéis descentralizados dos prestadores de Itapajé[cite: 3, 4].

## 📱 Front-end: A Revolução Headless & PWA

A interface de usuário abandona os processamentos pesados do PHP. Criamos um tema do zero no WordPress para atuar de forma independente[cite: 7]:

* **Single Page Application (SPA):** Rotas e renderização dinâmicas construídas em Vanilla JavaScript (`app.js`), consumindo a REST API do WooCommerce[cite: 7].
* **Progressive Web App (PWA):** Instalação nativa mobile com `manifest.json` e cache gerenciado via Service Worker (`sw.js`)[cite: 7].
* **Túnel Seguro:** Testes de requisitos HTTPS do PWA no ambiente de desenvolvimento viabilizados pelo **Ngrok**[cite: 7].

## 🛡️ Segurança e Monitoramento

A plataforma foi submetida a análises rigorosas durante o desenvolvimento:
* **Testes de Intrusão:** Simulação de ataques de Força Bruta (Brute Force) contra a autenticação do servidor utilizando a ferramenta **Hydra**, com análise de tráfego de rede e mitigação de vulnerabilidades via **Wireshark**[cite: 5].
* **Data Analytics:** Mapeamento de funis de conversão (desde a home até o checkout) e do comportamento dos usuários logados utilizando a integração com o **Google Analytics**[cite: 6].

## 📦 Integração B2B (Microsserviços)

* **Webhooks Logísticos:** Integração automatizada na finalização da compra. Quando uma ordem é gerada, os dados são disparados para a **API WooStock** (microsserviço externo desenvolvido para a gestão logística e envio de coordenadas ao prestador)[cite: 3, 4].

## 🛠️ Como Restaurar este Ambiente

Por conter o servidor completo, para rodar este projeto em seu ambiente:

1. Clone o repositório em sua máquina local ou servidor Linux (`/srv/www/wordpress` ou equivalente `htdocs`).
2. Recrie o banco de dados MySQL e importe o arquivo `.sql` (se disponibilizado).
3. Ajuste as credenciais no arquivo `wp-config.php` para apontarem para o seu banco de dados local.
4. Configure o `VirtualHost` do Apache para apontar o `DocumentRoot` para a pasta raiz deste repositório[cite: 2].
5. Ative os módulos do Apache necessários (`a2enmod rewrite`) e reinicie o serviço[cite: 2].
6. Acesse via `localhost` ou utilize o Ngrok para habilitar os recursos do aplicativo PWA no celular[cite: 7].
