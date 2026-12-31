# NEXO para Android

O diretório `android/` contém um aplicativo Android nativo simples que abre a versão HTTPS publicada do NEXO em um WebView. O conteúdo e as contas continuam sendo servidos pelo site e pelo Supabase configurado.

## Gerar o APK de teste

1. Abra a aba **Actions** no GitHub.
2. Selecione **Build NEXO Android APK**.
3. Use **Run workflow** ou aguarde o build automático após alterações em `android/`.
4. Quando o workflow terminar com sucesso, abra a execução e baixe o artefato **nexo-android-debug**.
5. Extraia o ZIP e instale `app-debug.apk` no Android. O sistema pode pedir autorização para instalar apps dessa origem.

O APK debug é para teste, não é uma versão pronta para a Play Store. Publicação exige assinatura de release protegida, testes, política de privacidade, ícones e capturas finais, além de cumprir as regras da loja.

## Dependência

O aplicativo abre `https://otaviofabianolima-glitch.github.io/Nexo-web/`. O GitHub Pages precisa estar publicado e o backend Supabase configurado para que cadastro, mural compartilhado e mensagens funcionem de forma real.
