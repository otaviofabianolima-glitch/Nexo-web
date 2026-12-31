# NEXO para Android

O diretório `android/` contém um aplicativo Android nativo que abre a versão HTTPS publicada do NEXO. O build também empacota os arquivos web atuais dentro do APK e os usa como alternativa local quando o site ainda não está disponível ou quando o aparelho está sem rede.

## Gerar o APK de teste

1. Abra a aba **Actions** no GitHub.
2. Selecione **Build NEXO Android APK**.
3. Aguarde o build terminar com sucesso.
4. Abra a execução e baixe o artefato **nexo-android-debug**.
5. Extraia o ZIP e instale `app-debug.apk` no Android. O sistema pode pedir autorização para instalar apps dessa origem.

O APK debug é para teste, não é uma versão pronta para a Play Store. A aplicação tenta abrir o site online; se ele não estiver publicado, usa a cópia local incluída no APK. Nesse modo local, as publicações são apenas demonstrações guardadas no aparelho. Contas e mensagens compartilhadas exigem que o site e o Supabase estejam configurados.

## Publicação

O workflow do Android compila automaticamente quando arquivos em `android/` mudam. Para publicar na Play Store, ainda será necessária uma versão release assinada com uma chave protegida, testes em dispositivos, política de privacidade, ícones e capturas finais, além de cumprir as regras da loja.
