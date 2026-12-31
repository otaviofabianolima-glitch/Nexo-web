# NEXO — Conexões que ajudam

O NEXO é uma comunidade brasileira pensada para aproximar pessoas por meio de pedidos de ajuda, ofertas, oportunidades de trabalho, serviços e aprendizado.

## Primeira versão (MVP)

Esta versão é uma aplicação web responsiva com estrutura de PWA:

- Mural de publicações com filtros por categoria e busca.
- Formulário para criar pedidos e ofertas.
- Categorias: Ajuda, Oportunidade, Aprendizado e Serviço.
- Modo demonstração com armazenamento local no navegador (localStorage), limitado a este dispositivo.
- Integração opcional preparada para autenticação por e-mail, mural compartilhado e envio de denúncias via Supabase; só funciona depois de configurar o projeto e executar o SQL.
- Layout adaptado para celular e computador.
- Manifesto de instalação e cache básico para uso offline.
- Orientações de segurança para os participantes.

## Executar

Abra `index.html` em um navegador ou publique o repositório com GitHub Pages.

Para testar a instalação como aplicativo, acesse a versão publicada por HTTPS e use a opção “Adicionar à tela inicial” do navegador.

## Importante: limites desta demonstração

Sem a configuração do Supabase, as publicações ficam salvas somente no dispositivo e navegador em que foram criadas, e o mural usa exemplos demonstrativos. Com Supabase configurado, cadastro/login, publicações compartilhadas e envio de denúncias ficam disponíveis, sujeitos a testes no projeto real. Ainda não há mensagens privadas, verificação de identidade nem painel operacional de moderação. Não use esta versão para publicar dados pessoais sensíveis.

## Próximas etapas

1. Publicar a aplicação com GitHub Pages.
2. Criar backend e banco de dados para compartilhar publicações entre usuários.
3. Implementar cadastro, perfis, mensagens e denúncia/bloqueio.
4. Implementar moderação e controles de privacidade antes de abrir a comunidade ao público.
5. Preparar empacotamento Android depois que a versão web estiver estável.

## Identidade

**NEXO — Conexões que ajudam.** Uma comunidade construída por pessoas.


## Publicação automática

O workflow `.github/workflows/deploy.yml` valida os arquivos e publica o site no GitHub Pages a cada envio para `main`.

Para ativar a primeira publicação:
1. Abra **Settings → Pages** neste repositório.
2. Em **Build and deployment**, selecione **GitHub Actions** como fonte.
3. Abra **Actions** e acompanhe o workflow **Deploy NEXO to GitHub Pages**.
4. Quando concluir, o endereço público aparecerá no ambiente **github-pages** do workflow.

## Conectar o Supabase

A integração de autenticação, mural compartilhado e envio de denúncias está preparada. Para ativá-la, siga o passo a passo em [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md). O projeto ainda precisa receber a URL e a chave pública do seu projeto Supabase em `supabase-config.js` e executar `database/schema.sql` no SQL Editor. Sem esses passos, o site permanece em modo de demonstração local.

**Não coloque a chave `service_role` no navegador nem no repositório.** A integração inicial não inclui mensagens privadas nem painel operacional de moderação; não abra a plataforma ao público antes de implementar e testar esses recursos.