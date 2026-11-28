# ghostpueblos.com email worker

A Cloudflare Email Worker that handles every message sent to any address `@ghostpueblos.com`
(Email Routing catch-all). The public address on the site is **info@ghostpueblos.com**.

What it does with each message:

| Step | Behaviour |
|---|---|
| Own-domain mail | Mail from `@ghostpueblos.com` itself is dropped (stops loops). |
| Spam | Scored on SPF/DKIM/DMARC results, spam keywords (SEO, crypto, casino, phishing…), link count, empty body. Score ≥ 5 is dropped silently. Score 3–4 is forwarded with `[Posible spam · …]` and gets no reply. |
| Forward | Sent to Den's mailbox with a tag in the subject: `[info@ · Retirada de nombre]`, `[info@ · Corrección]`, `[info@ · Info]` or `[<address>@ · Correo]`. Reply-To is the original sender, so hitting Reply in Gmail answers them. Attachments are kept byte-for-byte. |
| Acknowledgement | One automatic reply in the sender's language: Spanish, English, French, German, Italian, Portuguese or Catalan. Very short or unclear messages get a Spanish + English reply. |
| Loop protection | No reply to `no-reply`/`mailer-daemon`/newsletter senders, mail with `Auto-Submitted`, `Precedence: bulk`, `List-*` headers, out-of-office or bounce subjects. Our reply carries `Auto-Submitted: auto-replied` so other robots won't answer it. Optional KV store limits replies to one per sender per day. |

If the tagged forward ever fails, the worker falls back to a plain Cloudflare forward (original
subject, tag in the `X-Ghostpueblos-Tag` header), so no mail is lost.

## One-time setup in the Cloudflare dashboard (Den)

1. **Turn on Email Routing.** dash.cloudflare.com → ghostpueblos.com → **Email** → **Email Routing** →
   **Get started / Enable**. Accept the DNS records it offers to add (MX + SPF) → **Add records and enable**.
2. **Add your Gmail as a destination.** Email Routing → **Destination addresses** → **Add destination address**
   → your personal Gmail. Open the verification email Cloudflare sends and click **Verify email address**.
3. **Deploy the worker** (either way):
   - *Claude deploys it*: create a token at **My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"
     template**, add the permission **Zone → Email Routing Rules → Edit** for ghostpueblos.com, create it and
     share it with Claude together with the Account ID (shown on the domain's Overview page, right column).
     Revoke the token afterwards if you like.
   - *Yourself*: in this folder, put your Gmail in `wrangler.toml` (two places), then run `npx wrangler login`
     and `npx wrangler deploy`.
4. **Point the catch-all at the worker.** Email Routing → **Routing rules** → **Catch-all address** → **Edit**
   → Action **Send to a Worker** → Destination **ghostpueblos-email** → **Save**, and make sure it is **Enabled**.
5. **Test.** From any mailbox, send "Hola, quisiera que retiren el nombre de mi abuelo de la página de Vea"
   to info@ghostpueblos.com. You should get a Spanish acknowledgement, and Gmail should receive
   `[info@ · Retirada de nombre] …`. Logs: Workers & Pages → ghostpueblos-email → **Logs**.

Suggested Gmail filter: `subject:("[info@")` → label **Ghost Pueblos**, never send to spam.

## Development

```
npm test            # 11 offline tests with sample emails (no Cloudflare account needed)
npx wrangler deploy --dry-run
```

Note: replying from Gmail answers from your Gmail address. Replying *as* info@ghostpueblos.com
would need an outbound mail service (Cloudflare Email Routing only receives); that can be added later.
