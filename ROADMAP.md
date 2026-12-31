# NEXO — roteiro de desenvolvimento

## Etapa 1 — MVP web
- [x] Identidade e página responsiva.
- [x] Mural com filtros e busca.
- [x] Criar publicação no armazenamento local.
- [x] Manifesto PWA e cache offline inicial.
- [x] Orientações básicas de segurança.
- [x] Workflow de publicação automática via GitHub Pages.
- [x] Esquema inicial de banco de dados com RLS para revisão.

## Etapa 2 — Serviço compartilhado
- [ ] Criar projeto Supabase e configurar variáveis públicas de URL e anon key.
- [ ] Implementar cadastro, login, recuperação e exclusão de conta.
- [ ] Migrar mural para banco compartilhado com paginação e validação.
- [ ] Criar perfil público mínimo e configurações de privacidade.
- [ ] Implementar contato privado sem expor dados no mural.

## Etapa 3 — Confiança e comunidade
- [ ] Denunciar publicação e usuário.
- [ ] Bloquear usuário.
- [ ] Painel de moderação com acesso restrito.
- [ ] Regras anti-spam, limites de publicação e trilha de auditoria.
- [ ] Termos, política de privacidade, canal de suporte e processo de remoção.

## Etapa 4 — Lançamento Android
- [ ] Testes em aparelhos Android e navegadores.
- [ ] Revisão de acessibilidade, desempenho e segurança.
- [ ] Instalação PWA validada; avaliar empacotamento Android somente após estabilização.

## Critérios de lançamento público
Não abrir cadastro público enquanto autenticação, persistência compartilhada, denúncias, moderação, privacidade e suporte não estiverem operacionais.
