// ghostpueblos.com Email Worker
//
// Receives every message sent to any address @ghostpueblos.com (Email Routing catch-all) and:
//   1. drops obvious spam (no forward, no reply);
//   2. forwards everything else to the owner's mailbox with a tag in the subject,
//      e.g. "[info@ · Retirada de nombre] Original subject";
//   3. sends one acknowledgement in the sender's language (es, en, fr, de, it, pt, ca),
//      except to automated / bulk / no-reply senders, so auto-reply loops cannot start.
//
// Bindings (see wrangler.toml):
//   FORWARD  send_email binding whose destination is the owner's verified address (required)
//   FORWARD_TO  plain-text var with the same address (required)
//   REPLIED  KV namespace, optional: limits acknowledgements to one per sender per day

import { EmailMessage } from 'cloudflare:email';

const DOMAIN = 'ghostpueblos.com';
const SITE = 'https://ghostpueblos.com';
const FORWARDER = `buzon@${DOMAIN}`; // From: of forwarded copies (only the owner sees it)

export default {
  async email(message, env, ctx) {
    const raw = new Uint8Array(await new Response(message.raw).arrayBuffer());
    const mail = parseMail(raw);
    const to = (message.to || '').toLowerCase();
    const from = (message.from || '').toLowerCase();
    const local = to.split('@')[0];

    // Mail coming from our own domain (our acknowledgements bouncing back, forwarder loops): drop.
    if (from.endsWith('@' + DOMAIN)) return;

    const spam = spamScore(mail, message);
    if (spam.score >= 5) {
      console.log(`dropped spam from ${from} to ${to} (score ${spam.score}: ${spam.reasons.join(', ')})`);
      return;
    }

    const lang = detectLanguage(`${mail.subject}\n${mail.text}`);
    const kind = classify(local, mail);
    const tag = buildTag(local, kind, spam.score >= 3);

    // 1. Forward to the owner with a tagged subject.
    try {
      const fwd = buildForward(raw, mail, { tag, lang, to, from, owner: env.FORWARD_TO });
      await env.FORWARD.send(new EmailMessage(FORWARDER, env.FORWARD_TO, fwd));
    } catch (err) {
      // Fallback: plain forward (subject can't be changed, but nothing is lost).
      console.log('rewrite-forward failed, using plain forward:', err && err.message);
      await message.forward(env.FORWARD_TO, new Headers({ 'X-Ghostpueblos-Tag': asciiOnly(tag) }));
    }

    // 2. Acknowledge, unless the sender is automated or already acknowledged today.
    if (spam.score >= 3 || isAutomated(mail, from)) return;
    if (env.REPLIED) {
      const seen = await env.REPLIED.get(from);
      if (seen) return;
      ctx.waitUntil(env.REPLIED.put(from, '1', { expirationTtl: 86400 }));
    }
    try {
      const reply = buildReply({ mail, lang, kind, to: message.to, sender: message.from });
      await message.reply(new EmailMessage(message.to, message.from, reply));
    } catch (err) {
      // Cloudflare refuses replies to senders that fail DMARC, etc. The forward already went out.
      console.log('auto-reply not sent:', err && err.message);
    }
  },
};

// ---------------------------------------------------------------- classification

export function classify(local, mail) {
  const t = norm(`${mail.subject} ${mail.text}`).slice(0, 4000);
  if (/\b(retir|elimin|borr|quit|suprim|remove|delete|take down|erase|supprim|retirer|entfern|loschen|rimuov|cancell|remov|esborr)/.test(t)
      && /\b(nombre|nom|name|apellido|surname|nome|cognom|nachname|foto|photo|imagen|image|famil|abuel|padre|madre|relative|grandfather|grandmother)/.test(t)) {
    return 'removal';
  }
  if (/\b(error|errat|correc|corrig|equivoc|incorrect|wrong|mistake|inexact|fehler|falsch|sbagli|errad|incorret)/.test(t)) return 'correction';
  if (local === 'info' || local === 'correcciones' || local === 'corrections') return 'info';
  return 'other';
}

function buildTag(local, kind, suspicious) {
  const label = { removal: 'Retirada de nombre', correction: 'Corrección', info: 'Info', other: 'Correo' }[kind];
  return `[${suspicious ? 'Posible spam · ' : ''}${local}@ · ${label}]`;
}

// ---------------------------------------------------------------- spam & automation

export function spamScore(mail, message) {
  const h = mail.headers;
  const reasons = [];
  let score = 0;
  const add = (n, why) => { score += n; reasons.push(why); };

  const auth = (h['authentication-results'] || '') + ' ' + (h['arc-authentication-results'] || '');
  if (/\bspf=fail\b/i.test(auth)) add(2, 'spf fail');
  if (/\bdkim=fail\b/i.test(auth)) add(1, 'dkim fail');
  if (/\bdmarc=fail\b/i.test(auth)) add(3, 'dmarc fail');

  const subj = norm(mail.subject);
  const body = norm(mail.text).slice(0, 20000);
  const all = `${subj} ${body}`;
  const hard = [
    /\b(viagra|cialis|casino|porn|xxx|escort|sex ?dating|hot singles)\b/,
    /\b(bitcoin|crypto|forex|binary option|investment opportunity|guaranteed (profit|returns?))\b/,
    /\b(seo (services|agency|expert|package)|backlinks?|guest post(ing)?|rank (your|on) (site|google)|first page of google|domain authority)\b/,
    /\b(web ?design (services|agency)|redesign your website|mobile app development)\b/,
    /\b(lottery|you have won|claim your prize|inheritance|beneficiary|next of kin|wire transfer|western union)\b/,
    /\b(verify your account|account (suspended|locked)|password (expire|reset required)|unusual sign.?in)\b/,
    /\b(posicionamiento web|enlaces patrocinados|mejorar su seo|diseno web profesional|prestamo rapido)\b/,
  ];
  for (const re of hard) if (re.test(all)) add(3, `keyword ${re.source.slice(3, 30)}`);

  const links = (mail.text.match(/https?:\/\//gi) || []).length + (mail.html.match(/href=/gi) || []).length;
  if (links > 15) add(2, `${links} links`);
  if (/[Ѐ-ӿ一-鿿]{20,}/.test(mail.subject + mail.text.slice(0, 2000))) add(2, 'cyrillic/cjk text');
  if (!mail.subject.trim()) add(1, 'empty subject');
  if (!mail.text.trim() && !mail.html.trim()) add(2, 'empty body');
  if (mail.subject.length > 8 && mail.subject === mail.subject.toUpperCase() && /[A-Z]{6,}/.test(mail.subject)) add(1, 'all caps subject');
  if (h['x-spam-flag'] && /yes/i.test(h['x-spam-flag'])) add(3, 'x-spam-flag');
  if (message && message.rawSize > 15 * 1024 * 1024) add(1, 'very large');
  return { score, reasons };
}

export function isAutomated(mail, from) {
  const h = mail.headers;
  const auto = (h['auto-submitted'] || '').toLowerCase();
  if (auto && auto !== 'no') return true;
  if (/^(bulk|list|junk|auto_reply)$/i.test((h['precedence'] || '').trim())) return true;
  if (h['list-id'] || h['list-unsubscribe'] || h['list-post']) return true;
  if (h['x-autoreply'] || h['x-autorespond'] || h['x-auto-response-suppress'] || h['x-autogenerated']) return true;
  if (h['feedback-id'] || h['x-campaign'] || h['x-mailchimp-id']) return true;
  if ((h['return-path'] || '').trim() === '<>') return true;
  const user = from.split('@')[0];
  if (/^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|bounces?|notifications?|notify|alerts?|newsletter|news|marketing|info-noreply|automated|daemon|root|admin|support-noreply)([+._-].*)?$/i.test(user)) return true;
  if (/\b(out of office|fuera de la oficina|automatic reply|respuesta autom[aá]tica|r[ée]ponse automatique|abwesenheit|risposta automatica|resposta autom[aá]tica|autoreply|auto-reply|vacation|vacaciones|undeliverable|delivery status notification|mail delivery failed)\b/i.test(mail.subject)) return true;
  return false;
}

// ---------------------------------------------------------------- language

const WORDS = {
  es: 'el la los las de del que y en un una por para con no es se lo al como mas pero sus le ya o este si porque esta entre cuando muy sin sobre tambien me hasta hay donde quien desde todo nos durante uno ni contra ese eso mi que hola gracias buenos dias saludos pueblo abuelo nombre pagina usted ustedes quisiera muchas',
  en: 'the of and to in is you that it he was for on are as with his they at be this have from or one had by but not what all were we when your can said there use an each which she do how their if will up about out many then them so some her would make like him into has look more write go see no way could people my than been who its now find long down day did get come made may part hello thanks thank please regards village name page grandfather would',
  fr: 'le la les de des du et en un une est que qui pour pas dans ce il au sur se ne plus par je avec tout faire son mais nous vous comme ou si leur bonjour merci cordialement village nom grand pere votre',
  de: 'der die das und ist nicht ich zu den von mit sich des auf fur im dem ein eine als auch es an werden aus er hat dass sie nach wird bei einer um am sind noch wie einem uber so zum war haben nur oder aber vor zur bis mehr durch man hallo danke bitte gruss dorf name seite',
  it: 'il di che e la per un in non sono del della una mi gli le si con da lo ma ha al cosa questo come ci io anche se buongiorno grazie saluti paese nome pagina nonno',
  pt: 'o a os as de do da que e em um uma para com nao no na por mais se como mas foi ao ele das tem seu sua ou ser quando muito nos ja esta eu tambem so pelo pela ate isso ola obrigado obrigada cumprimentos aldeia nome pagina avo voce',
  ca: 'el la els les de del que i en un una per amb no es se ho al com mes pero seus li ja o aquest si perque aquesta entre quan molt sense sobre tambe em fins hi ha on qui des tot ens durant bon dia hola gracies salutacions poble avi nom pagina vostre',
};
const WORDSETS = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, new Set(v.split(' '))]));
const MARKERS = { es: /[ñ¿¡]/g, ca: /l·l|[àò]/g, pt: /[ãõ]|ção/g, fr: /[êèàù]|ç(?!ão)|\bqu'|\bl'/g, de: /[äöüß]/g, it: /\b(gli|della|perché)\b/g };

export function detectLanguage(text) {
  const t = stripQuoted(text).toLowerCase().slice(0, 5000);
  const tokens = norm(t).split(/[^a-z]+/).filter(Boolean);
  const scores = Object.fromEntries(Object.keys(WORDS).map((k) => [k, 0]));
  for (const w of tokens) for (const k in WORDSETS) if (WORDSETS[k].has(w)) scores[k]++;
  for (const k in MARKERS) scores[k] += ((t.match(MARKERS[k]) || []).length) * 1.5;
  // Distinctive words that tip close calls.
  if (/\b(hola|gracias|usted|quisiera|pueblo)\b/.test(t)) scores.es += 3;
  if (/\b(the|thanks|please|hello)\b/.test(t)) scores.en += 3;
  if (/\b(gràcies|poble|bon dia|vostè|amb)\b/.test(t)) scores.ca += 3;
  if (/\b(obrigad[oa]|você|não)\b/.test(t)) scores.pt += 3;
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (best[0][1] < 2) return 'es-en'; // too little text: bilingual reply
  return best[0][0];
}

function stripQuoted(text) {
  // Drop quoted previous messages so a reply in English to a Spanish thread is read as English.
  return text.split(/\n(?:>|On .+wrote:|El .+escribió:|-{2,}\s*Original Message|-{2,}\s*Mensaje original)/)[0];
}

// ---------------------------------------------------------------- reply text

const REPLIES = {
  es: {
    subject: 'Recibido: ',
    hello: 'Hola,',
    thanks: 'Gracias por escribir a Pueblos Abandonados · Archivo 2000 (ghostpueblos.com). Hemos recibido su mensaje.',
    removal: 'Hemos anotado su solicitud de retirada. Revisaremos la página indicada, le confirmaremos por correo cuando el cambio esté hecho y actualizaremos la web.',
    correction: 'Gracias por la corrección. La comprobaremos, le confirmaremos lo que cambiemos y actualizaremos la página.',
    info: 'Lo leeremos con atención y le responderemos personalmente. Si su mensaje trata de un dato que corregir o de un nombre que retirar, le confirmaremos el cambio cuando la página esté actualizada.',
    other: 'Lo leeremos con atención y le responderemos personalmente lo antes posible.',
    sign: 'Un saludo,\nDennis D. Neiman\nPueblos Abandonados · Archivo 2000',
    auto: 'Este es un acuse de recibo automático; no hace falta responder.',
  },
  en: {
    subject: 'Received: ',
    hello: 'Hello,',
    thanks: "Thank you for writing to Spain's Ghost Towns · 2000 Archive (ghostpueblos.com). We have received your message.",
    removal: 'We have logged your removal request. We will review the page, email you to confirm once the change is made, and update the website.',
    correction: 'Thank you for the correction. We will check it, confirm with you what we change, and update the page.',
    info: 'We will read it carefully and reply personally. If your message is about a correction or a name to remove, we will confirm the change once the page has been updated.',
    other: 'We will read it carefully and reply personally as soon as we can.',
    sign: "Best regards,\nDennis D. Neiman\nSpain's Ghost Towns · 2000 Archive",
    auto: 'This is an automatic acknowledgement; there is no need to reply.',
  },
  fr: {
    subject: 'Reçu : ',
    hello: 'Bonjour,',
    thanks: "Merci d'avoir écrit à Pueblos Abandonados · Archives 2000 (ghostpueblos.com). Nous avons bien reçu votre message.",
    removal: 'Nous avons enregistré votre demande de retrait. Nous vérifierons la page, vous confirmerons par e-mail une fois la modification faite et mettrons le site à jour.',
    correction: 'Merci pour la correction. Nous allons la vérifier, vous confirmer ce que nous modifions et mettre la page à jour.',
    info: 'Nous le lirons attentivement et vous répondrons personnellement. S’il s’agit d’une correction ou d’un nom à retirer, nous vous confirmerons la modification une fois la page mise à jour.',
    other: 'Nous le lirons attentivement et vous répondrons personnellement dès que possible.',
    sign: 'Cordialement,\nDennis D. Neiman\nPueblos Abandonados · Archives 2000',
    auto: 'Ceci est un accusé de réception automatique ; inutile de répondre.',
  },
  de: {
    subject: 'Erhalten: ',
    hello: 'Guten Tag,',
    thanks: 'Vielen Dank für Ihre Nachricht an Pueblos Abandonados · Archiv 2000 (ghostpueblos.com). Wir haben sie erhalten.',
    removal: 'Wir haben Ihren Löschwunsch notiert. Wir prüfen die Seite, bestätigen Ihnen per E-Mail, sobald die Änderung erfolgt ist, und aktualisieren die Website.',
    correction: 'Danke für die Korrektur. Wir prüfen sie, bestätigen Ihnen die Änderung und aktualisieren die Seite.',
    info: 'Wir lesen sie aufmerksam und antworten Ihnen persönlich. Geht es um eine Korrektur oder einen zu entfernenden Namen, bestätigen wir die Änderung, sobald die Seite aktualisiert ist.',
    other: 'Wir lesen sie aufmerksam und antworten Ihnen so bald wie möglich persönlich.',
    sign: 'Mit freundlichen Grüßen\nDennis D. Neiman\nPueblos Abandonados · Archiv 2000',
    auto: 'Dies ist eine automatische Eingangsbestätigung; eine Antwort ist nicht nötig.',
  },
  it: {
    subject: 'Ricevuto: ',
    hello: 'Buongiorno,',
    thanks: 'Grazie per aver scritto a Pueblos Abandonados · Archivio 2000 (ghostpueblos.com). Abbiamo ricevuto il suo messaggio.',
    removal: 'Abbiamo registrato la sua richiesta di rimozione. Controlleremo la pagina, le confermeremo via e-mail quando la modifica sarà fatta e aggiorneremo il sito.',
    correction: 'Grazie per la correzione. La verificheremo, le confermeremo cosa cambiamo e aggiorneremo la pagina.',
    info: 'Lo leggeremo con attenzione e le risponderemo personalmente. Se riguarda una correzione o un nome da rimuovere, le confermeremo la modifica quando la pagina sarà aggiornata.',
    other: 'Lo leggeremo con attenzione e le risponderemo personalmente al più presto.',
    sign: 'Cordiali saluti,\nDennis D. Neiman\nPueblos Abandonados · Archivio 2000',
    auto: 'Questa è una conferma di ricezione automatica; non serve rispondere.',
  },
  pt: {
    subject: 'Recebido: ',
    hello: 'Olá,',
    thanks: 'Obrigado por escrever para Pueblos Abandonados · Arquivo 2000 (ghostpueblos.com). Recebemos a sua mensagem.',
    removal: 'Registámos o seu pedido de remoção. Vamos rever a página, confirmar-lhe por e-mail quando a alteração estiver feita e atualizar o site.',
    correction: 'Obrigado pela correção. Vamos verificá-la, confirmar-lhe o que alterarmos e atualizar a página.',
    info: 'Vamos lê-la com atenção e responder-lhe pessoalmente. Se se tratar de uma correção ou de um nome a retirar, confirmaremos a alteração quando a página estiver atualizada.',
    other: 'Vamos lê-la com atenção e responder-lhe pessoalmente o mais depressa possível.',
    sign: 'Cumprimentos,\nDennis D. Neiman\nPueblos Abandonados · Arquivo 2000',
    auto: 'Esta é uma confirmação de receção automática; não é preciso responder.',
  },
  ca: {
    subject: 'Rebut: ',
    hello: 'Hola,',
    thanks: 'Gràcies per escriure a Pueblos Abandonados · Arxiu 2000 (ghostpueblos.com). Hem rebut el vostre missatge.',
    removal: 'Hem anotat la vostra sol·licitud de retirada. Revisarem la pàgina, us confirmarem per correu quan el canvi estigui fet i actualitzarem el web.',
    correction: 'Gràcies per la correcció. La comprovarem, us confirmarem què canviem i actualitzarem la pàgina.',
    info: 'El llegirem amb atenció i us respondrem personalment. Si tracta d’una correcció o d’un nom per retirar, us confirmarem el canvi quan la pàgina estigui actualitzada.',
    other: 'El llegirem amb atenció i us respondrem personalment tan aviat com puguem.',
    sign: 'Salutacions,\nDennis D. Neiman\nPueblos Abandonados · Arxiu 2000',
    auto: 'Aquest és un justificant de recepció automàtic; no cal respondre.',
  },
};

export function replyText(lang, kind) {
  const one = (l) => { const r = REPLIES[l]; return [r.hello, '', r.thanks, r[kind], '', r.sign, '', SITE, '', `— ${r.auto}`].join('\n'); };
  if (lang === 'es-en') return `${one('es')}\n\n———————————————\n\n${one('en')}`;
  return one(lang);
}

export function buildReply({ mail, lang, kind, to, sender }) {
  const L = REPLIES[lang === 'es-en' ? 'es' : lang];
  const orig = mail.subject.trim() || (lang === 'es-en' ? 'su mensaje / your message' : '');
  const subject = (lang === 'es-en' ? 'Recibido / Received: ' : L.subject) + orig.replace(/^(re|fw|fwd|rv)\s*:\s*/i, '');
  const msgId = mail.headers['message-id'] || '';
  const refs = [mail.headers['references'], msgId].filter(Boolean).join(' ');
  const fromName = lang === 'en' ? "Spain's Ghost Towns" : 'Pueblos Abandonados';
  const lines = [
    `From: ${encodeWord(fromName)} <${to}>`,
    `To: ${sender}`,
    `Subject: ${encodeWord(subject)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${crypto.randomUUID()}@${DOMAIN}>`,
    msgId && `In-Reply-To: ${msgId}`,
    refs && `References: ${refs}`,
    'Auto-Submitted: auto-replied',
    'X-Auto-Response-Suppress: All',
    'Precedence: auto_reply',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
  ].filter(Boolean);
  return lines.join('\r\n') + '\r\n\r\n' + wrap76(b64(replyText(lang, kind))) + '\r\n';
}

// ---------------------------------------------------------------- forward

const DROP_ON_FORWARD = new Set([
  'from', 'sender', 'reply-to', 'subject', 'message-id', 'return-path', 'dkim-signature', 'domainkey-signature',
  'arc-seal', 'arc-message-signature', 'arc-authentication-results', 'authentication-results', 'received-spf',
  'x-google-dkim-signature', 'x-gm-message-state', 'delivered-to', 'to', 'cc', 'bcc',
]);

export function forwardHeaders(mail, { tag, lang, to, from, owner }) {
  const kept = mail.headerLines.filter((l) => !DROP_ON_FORWARD.has(l.name)).map((l) => l.raw);
  const origFrom = mail.headers['from'] || from;
  const name = (origFrom.match(/^\s*"?([^"<]*?)"?\s*</) || [])[1] || from;
  const replyTo = mail.headers['reply-to'] || origFrom;
  const head = [
    `From: ${encodeWord(`${decodeWords(name)} vía ghostpueblos`)} <${FORWARDER}>`,
    `Reply-To: ${replyTo}`,
    `To: ${owner}`,
    `Subject: ${encodeWord(`${tag} ${mail.subject}`.trim())}`,
    `Message-ID: <${crypto.randomUUID()}@${DOMAIN}>`,
    `X-Original-From: ${origFrom}`,
    `X-Original-To: ${to}`,
    mail.headers['message-id'] && `X-Original-Message-ID: ${mail.headers['message-id']}`,
    `X-Ghostpueblos-Tag: ${asciiOnly(tag)}`,
    `X-Ghostpueblos-Lang: ${lang}`,
    ...kept,
  ].filter(Boolean);
  return head;
}

export function buildForward(raw, mail, opts) {
  return assemble(forwardHeaders(mail, opts), raw.subarray(mail.bodyOffset));
}

// EmailMessage needs a string or stream; assemble bytes so binary attachments survive untouched.
function assemble(head, body) {
  const headers = head.join('\r\n') + '\r\n\r\n';
  const hb = new TextEncoder().encode(headers);
  const out = new Uint8Array(hb.length + body.length);
  out.set(hb, 0); out.set(body, hb.length);
  return new ReadableStream({ start(c) { c.enqueue(out); c.close(); } });
}

// ---------------------------------------------------------------- minimal MIME parsing

export function parseMail(raw) {
  // Find the end of the header block (first blank line).
  let bodyOffset = raw.length;
  for (let i = 0; i < raw.length - 1; i++) {
    if (raw[i] === 10 && raw[i + 1] === 10) { bodyOffset = i + 2; break; }
    if (raw[i] === 13 && raw[i + 1] === 10 && raw[i + 2] === 13 && raw[i + 3] === 10) { bodyOffset = i + 4; break; }
  }
  const headText = latin1(raw.subarray(0, bodyOffset)).replace(/\r?\n\r?\n$/, '');
  const headerLines = [];
  for (const line of headText.split(/\r?\n/)) {
    if (/^[ \t]/.test(line) && headerLines.length) headerLines[headerLines.length - 1].raw += '\r\n' + line;
    else if (line.includes(':')) headerLines.push({ name: line.slice(0, line.indexOf(':')).trim().toLowerCase(), raw: line });
  }
  const headers = {};
  for (const l of headerLines) {
    const v = l.raw.slice(l.raw.indexOf(':') + 1).replace(/\r\n[ \t]+/g, ' ').trim();
    if (!(l.name in headers)) headers[l.name] = v;
  }
  const subject = decodeWords(headers['subject'] || '');
  const { text, html } = extractText(headers['content-type'] || 'text/plain', headers['content-transfer-encoding'] || '', raw.subarray(bodyOffset), 0);
  return { headers, headerLines, subject, text, html, bodyOffset };
}

function extractText(ctype, cte, bytes, depth) {
  const out = { text: '', html: '' };
  if (depth > 5) return out;
  const type = ctype.split(';')[0].trim().toLowerCase();
  const charset = (ctype.match(/charset="?([^";\s]+)/i) || [])[1] || 'utf-8';
  if (type.startsWith('multipart/')) {
    const boundary = (ctype.match(/boundary="?([^";]+)"?/i) || [])[1];
    if (!boundary) return out;
    const s = latin1(bytes);
    const parts = s.split('--' + boundary).slice(1);
    for (const p of parts) {
      if (p.startsWith('--')) break;
      const sep = p.search(/\r?\n\r?\n/);
      if (sep < 0) continue;
      const ph = p.slice(0, sep).replace(/\r?\n[ \t]+/g, ' ');
      const pct = (ph.match(/content-type:\s*([^\r\n]+)/i) || [])[1] || 'text/plain';
      const pcte = (ph.match(/content-transfer-encoding:\s*([^\r\n;]+)/i) || [])[1] || '';
      if (/content-disposition:\s*attachment/i.test(ph)) continue;
      const body = p.slice(sep).replace(/^\r?\n\r?\n/, '');
      const sub = extractText(pct, pcte, latin1Bytes(body), depth + 1);
      if (!out.text && sub.text) out.text = sub.text;
      if (!out.html && sub.html) out.html = sub.html;
    }
    if (!out.text && out.html) out.text = htmlToText(out.html);
    return out;
  }
  if (type !== 'text/plain' && type !== 'text/html') return out;
  let data = bytes;
  const enc = cte.trim().toLowerCase();
  if (enc === 'base64') data = fromB64(latin1(bytes));
  else if (enc === 'quoted-printable') data = fromQP(latin1(bytes));
  let str;
  try { str = new TextDecoder(charset, { fatal: false }).decode(data); } catch { str = new TextDecoder('utf-8').decode(data); }
  if (type === 'text/html') { out.html = str; out.text = htmlToText(str); } else out.text = str;
  return out;
}

function htmlToText(h) {
  return h.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

export function decodeWords(s) {
  return s.replace(/\?=\s+=\?/g, '?==?').replace(/=\?([^?]+)\?([bqBQ])\?([^?]*)\?=/g, (_, cs, enc, txt) => {
    const bytes = enc.toUpperCase() === 'B' ? fromB64(txt) : fromQP(txt.replace(/_/g, ' '));
    try { return new TextDecoder(cs).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
  });
}

// ---------------------------------------------------------------- small helpers

function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function asciiOnly(s) { return norm(s).replace(/[^\x20-\x7e]/g, '').replace(/·/g, '-'); }
function latin1(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return s; }
function latin1Bytes(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
function fromB64(s) { const bin = atob(s.replace(/[^A-Za-z0-9+/=]/g, '')); return latin1Bytes(bin); }
function fromQP(s) {
  const t = s.replace(/=\r?\n/g, '');
  const out = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(t.slice(i + 1, i + 3))) { out.push(parseInt(t.slice(i + 1, i + 3), 16)); i += 2; } else out.push(t.charCodeAt(i) & 255);
  }
  return new Uint8Array(out);
}
function b64(str) { return btoa(latin1(new TextEncoder().encode(str))); }
function wrap76(s) { return s.replace(/.{1,76}/g, '$&\r\n').trim(); }
function encodeWord(s) { return /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`; }
