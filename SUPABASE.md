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
2. Crie uma conta no Resend e gere uma chave de API. Para produção, verifique um domínio de envio no Resend.
3. No Supabase, abra **Edge Functions → Secrets** e cadastre:

   - `RESEND_API_KEY`: chave criada no Resend.
   - `FEEDBACK_TO_EMAIL`: e-mail que receberá as respostas.
   - `FEEDBACK_FROM_EMAIL`: `Chiquinha Feedback <feedback@SEU_DOMINIO_VERIFICADO>`.

   Não coloque a chave no código nem a envie pelo chat. Para testes, o Resend permite o remetente `Chiquinha Feedback <onboarding@resend.dev>` conforme as restrições da conta.
4. Publique a função:

   ```powershell
   supabase functions deploy send-feedback
   ```

A função é pública para aceitar envios sem login; as respostas da tabela não têm leitura pública. Se a notificação por e-mail falhar depois que a resposta for salva, o site informa que ela foi armazenada, e o erro pode ser verificado nos logs da Edge Function.
