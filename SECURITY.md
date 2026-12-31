# Segurança e privacidade do NEXO

O NEXO está em fase inicial. A versão estática atual é uma demonstração: publicações ficam no navegador local e não existe autenticação nem moderação operacional.

## Regras antes de abrir ao público

- Não solicitar nem armazenar senhas, documentos, dados bancários ou dados sensíveis em publicações.
- Nunca colocar chaves privadas, service-role keys ou segredos no JavaScript enviado ao navegador.
- Usar HTTPS, autenticação gerenciada e políticas de acesso no banco.
- Validar e limitar todo conteúdo no servidor; escapar conteúdo ao exibir.
- Criar fluxo funcional de denúncia, bloqueio, revisão e remoção antes de permitir uso público.
- Definir canal de suporte, política de privacidade, termos e processo de resposta a incidentes.
- Fazer backups e testar recuperação.
- Não apresentar usuários, oportunidades ou anúncios como verificados sem verificação real.
- Evitar expor telefone/e-mail em páginas públicas; preferir mensagens internas após implementar controles contra abuso.

## Banco de dados

O arquivo `database/schema.sql` propõe tabelas iniciais e Row Level Security para Supabase/PostgreSQL. É uma base de desenvolvimento, não uma auditoria de segurança. Revise e teste todas as políticas em ambiente de staging antes de produção.

## Reportar vulnerabilidade

Não publique detalhes de falhas exploráveis em issues públicas. Entre em contato pelo canal privado do mantenedor do repositório.
