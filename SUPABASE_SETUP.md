# Configuração do backend NEXO (Supabase)

O NEXO usa Supabase para autenticação, mural compartilhado, mensagens privadas, bloqueios e denúncias.

## 1. Criar o projeto e aplicar o banco

1. Crie um projeto em https://supabase.com/dashboard.
2. Abra **SQL Editor → New query**.
3. Cole todo o conteúdo de `database/schema.sql` e execute.
4. Confirme que as tabelas `profiles`, `posts`, `reports`, `blocks` e `messages` foram criadas e que RLS está ativado em todas.

O script foi preparado para um projeto novo e também acrescenta as tabelas novas quando o esquema anterior do NEXO já tiver sido aplicado. Leia o SQL antes de executar em um banco que já contenha dados importantes.

## 2. Conectar o site

1. Em **Project Settings → API** (ou **Data API**), copie a URL do projeto e a chave **publishable** (ou a antiga **anon**).
2. Abra `supabase-config.js` no repositório.
3. Preencha apenas os campos `url` e `anonKey` com esses dois valores públicos.
4. Salve. O GitHub Pages publicará a atualização automaticamente quando o workflow estiver ativo.

**Nunca** coloque a chave `service_role`, senha do banco ou qualquer segredo administrativo em `supabase-config.js`, no HTML, no APK ou no GitHub.

## 3. Autenticação por e-mail

Em **Authentication → Providers → Email**, habilite o provedor de e-mail. Em **Authentication → URL Configuration**, adicione o endereço HTTPS publicado do NEXO à lista de URLs permitidas. Decida se a confirmação por e-mail ficará ativa; se estiver ativa, a pessoa precisa confirmar o endereço antes de entrar.

O cadastro cria automaticamente um perfil público com o nome informado. E-mails e telefones não são exibidos no perfil público.

## 4. Administrador de moderação

O painel de moderação só aparece para contas com `app_metadata.role = "admin"`. Esse atributo precisa ser atribuído por um administrador do projeto usando ferramenta confiável de servidor ou o painel administrativo do Supabase. **Não** use `user_metadata` e não permita que o próprio usuário altere esse papel pelo navegador.

Exemplo conceitual para o administrador usar em ambiente confiável: atribuir `{"role":"admin"}` ao `app_metadata` do usuário pela API Admin do Supabase. Nunca exponha a chave de serviço para executar essa operação no cliente.

## 5. Recursos disponíveis após a configuração

- Cadastro, login e logout por e-mail.
- Publicações compartilhadas e filtro/busca no mural.
- Mensagens privadas vinculadas a uma publicação.
- Bloqueio de outro participante; o banco impede novas mensagens em qualquer direção.
- Denúncias privadas para a equipe.
- Painel administrativo para analisar denúncias e ocultar publicações, disponível apenas ao papel admin.
- PWA instalável pelo navegador Android em **Adicionar à tela inicial**.

## 6. Limites e checklist antes de abrir ao público

- Não existe verificação de identidade, garantia de ofertas, pagamento ou mediação de conflitos.
- O bloqueio impede novas mensagens, mas não apaga mensagens antigas.
- O painel de moderação não tem fila de notificações, SLA, auditoria avançada nem sistema de recurso.
- Configure CAPTCHA / proteção contra abuso no Supabase Auth e limites de taxa no backend antes de divulgar amplamente.
- Defina política de privacidade, termos de uso, canal de suporte e processo de resposta a denúncias.
- Teste cadastro, confirmação de e-mail, login, publicação, conversa entre duas contas, bloqueio em ambos os sentidos, denúncia e ocultação com contas de teste.
- Revise as configurações de backup, região e retenção do projeto.

Sem a URL e a chave pública reais do Supabase, o site permanece em modo demonstração local. Não é possível ativar contas ou conversas compartilhadas apenas pelo código do repositório.
