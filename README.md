# NEXO — Conexões que ajudam

O NEXO é uma comunidade brasileira para aproximar pessoas por meio de pedidos de ajuda, ofertas, oportunidades de trabalho, serviços e aprendizado.

## Recursos da versão atual

- Interface responsiva em português.
- Mural de publicações com categorias e busca.
- Cadastro, login e logout por e-mail (quando Supabase estiver configurado).
- Mural compartilhado com autor e data.
- Mensagens privadas vinculadas às publicações.
- Bloqueio de participantes; a política do banco impede novas mensagens entre contas que se bloquearam.
- Denúncias privadas e painel de moderação para contas com papel administrativo.
- PWA instalável pelo navegador Android.
- APK Android de teste com cópia local do site para abertura mesmo antes da publicação web ou sem conexão.
- Modo demonstração local, claramente identificado, quando o backend não foi configurado.

## Executar e testar

Abra o site publicado em HTTPS ou execute `index.html` em um servidor local. O modo local permite experimentar a interface e guardar publicações somente no navegador atual. Os exemplos do mural são ilustrativos, não são ofertas reais.

## Backend

Siga [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) e aplique [database/schema.sql](./database/schema.sql). O cliente usa somente a URL e a chave pública (publishable/anon) do Supabase, armazenadas em `supabase-config.js`. Nunca publique a chave `service_role`.

Até que a configuração real do Supabase seja preenchida, não há contas reais, mural sincronizado, mensagens privadas ou denúncias enviadas ao servidor.

## Android

O projeto Android fica em `android/`. O workflow **Build NEXO Android APK** gera um APK de depuração para testes e publica um artefato baixável na execução do GitHub Actions. Consulte [ANDROID.md](./ANDROID.md).

O APK Android abre o site HTTPS quando disponível e inclui uma cópia local de demonstração como alternativa offline. A instalação do APK de depuração não equivale a publicação na Play Store; para isso será necessária uma versão release assinada, testes em dispositivos e cumprimento das políticas da loja.

## Segurança e lançamento

O banco usa Row Level Security para separar contas, mensagens, bloqueios e denúncias. O painel de moderação exige `app_metadata.role = "admin"`, definido por um administrador em ambiente confiável. Não existe verificação de identidade, garantia de trabalho/pagamento, suporte operacional ou sistema avançado contra abuso. Antes de um lançamento público, configure CAPTCHA e limites de taxa, publique termos e política de privacidade e teste os fluxos com contas de teste.

## Publicação

O workflow `.github/workflows/deploy.yml` valida arquivos e publica o site no GitHub Pages. Em **Settings → Pages**, selecione **GitHub Actions** como fonte caso ainda não esteja habilitado.

**Identidade:** NEXO — Conexões que ajudam. Uma comunidade construída por pessoas.
