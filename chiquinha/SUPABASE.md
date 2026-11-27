# Conectar ao Supabase

O projeto já está configurado com a URL pública do Supabase em `supabase-config.js`.

## 1. Aplicar o banco

1. Abra o Supabase Dashboard.
2. Entre em **SQL Editor**.
3. Abra o arquivo `supabase/migrations/20261119000000_create_chiquinho_store.sql`.
4. Cole o conteúdo no editor e execute **Run**.

A migração cria os produtos, cupons, clientes, pedidos, itens e uma função segura para finalizar pedidos. A chave configurada é pública e pode ser usada pelo navegador. Não adicione `service_role`, senhas ou tokens secretos ao projeto.

## 2. Validar

Depois da migração, abra esta URL no navegador substituindo os valores da configuração:

```text
https://kfdopzktconxshhjtlct.supabase.co/rest/v1/products?select=id&limit=1
```

O endereço deve responder com uma lista JSON contendo produtos.

## 3. Segurança

Os produtos e cupons têm leitura pública. O checkout usa uma função RPC no servidor do Supabase, que recalcula preços e descontos com base no banco.

## Receber feedbacks do site

O formulário da seção **Feedbacks** é enviado para uma Edge Function. Cada resposta é armazenada em `public.feedbacks`; depois, a função envia uma notificação para `FEEDBACK_TO_EMAIL` usando o Resend. O formulário não solicita nome nem e-mail de quem responde.

Antes de publicar:

1. Aplique `supabase/migrations/20261125000000_create_feedback_submissions.sql` pelo SQL Editor do Supabase.
2. Crie uma conta no Resend, verifique um domínio para envio e gere uma chave de API.
3. Vincule o projeto pelo Supabase CLI e cadastre os segredos no projeto:

   ```powershell
   supabase link --project-ref SEU_PROJECT_REF
   supabase secrets set RESEND_API_KEY=SUA_CHAVE_RESEND FEEDBACK_TO_EMAIL=SEU_EMAIL FEEDBACK_FROM_EMAIL="Chiquinha Feedback <feedback@SEU_DOMINIO_VERIFICADO>"
   ```

   Use o e-mail de destino desejado no lugar de `SEU_EMAIL`. Não coloque essas chaves no código nem as envie pelo chat.
4. Publique a função:

   ```powershell
   supabase functions deploy send-feedback
   ```

A função é pública para aceitar envios sem login; as respostas da tabela não têm leitura pública. Se a notificação por e-mail falhar depois que a resposta for salva, o site informa que ela foi armazenada, e o erro pode ser verificado nos logs da Edge Function.
