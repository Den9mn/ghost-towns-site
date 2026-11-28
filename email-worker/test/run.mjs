// Run: node --import ./test/register.mjs test/run.mjs   (from email-worker/)
import assert from 'node:assert/strict';
import worker, { detectLanguage } from '../src/worker.js';

const enc = (s) => new TextEncoder().encode(s);
function mk({ from = 'maria.lopez@example.es', to = 'info@ghostpueblos.com', subject = 'Hola', body = '', headers = '', auth = 'spf=pass dkim=pass dmarc=pass' } = {}) {
  const raw = `Return-Path: <${from}>\r\nAuthentication-Results: mx.cloudflare.net; ${auth}\r\nFrom: "Sender" <${from}>\r\nTo: ${to}\r\nSubject: ${subject}\r\nMessage-ID: <abc123@example.es>\r\nDKIM-Signature: v=1; a=rsa-sha256; d=example.es;\r\n b=xyz\r\n${headers}MIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${body}\r\n`;
  const sent = { forwards: [], replies: [], plainForwards: [] };
  const message = {
    from, to, rawSize: raw.length, raw: new Blob([enc(raw)]).stream(),
    forward: async (t, h) => sent.plainForwards.push({ t, h }),
    reply: async (m) => sent.replies.push(m),
  };
  const env = { FORWARD_TO: 'owner@gmail.com', FORWARD: { send: async (m) => sent.forwards.push(m) } };
  return { message, env, sent };
}
const text = async (stream) => new Response(stream).text();
const decodeBody = (s) => Buffer.from(s.split('\r\n\r\n').slice(1).join('').replace(/\s/g, ''), 'base64').toString('utf8');
const subj = (s) => { const m = s.match(/^Subject: (.*)$/m)[1]; const b = m.match(/=\?UTF-8\?B\?(.*)\?=/); return b ? Buffer.from(b[1], 'base64').toString('utf8') : m; };
async function run(opts) { const t = mk(opts); await worker.email(t.message, t.env, { waitUntil() {} }); return t.sent; }

let n = 0; const ok = (name) => console.log(`ok ${++n} - ${name}`);

// 1. Spanish removal request
let s = await run({ subject: 'Retirar nombre de mi abuelo', body: 'Hola, buenos días. En la página de Vea aparece el nombre de mi abuelo y quisiera que lo retiren, por favor. Muchas gracias.' });
assert.equal(s.forwards.length, 1); assert.equal(s.replies.length, 1);
let f = await text(s.forwards[0].raw);
assert.match(subj(f), /^\[info@ · Retirada de nombre\] Retirar nombre/);
assert.match(f, /^Reply-To: "Sender" <maria.lopez@example.es>/m);
assert.doesNotMatch(f, /DKIM-Signature/); assert.match(f, /^To: owner@gmail.com/m);
let r = s.replies[0].raw; assert.equal(s.replies[0].from, 'info@ghostpueblos.com');
assert.match(r, /^In-Reply-To: <abc123@example.es>/m); assert.match(r, /^Auto-Submitted: auto-replied/m);
assert.match(decodeBody(r), /Hemos anotado su solicitud de retirada/); assert.match(subj(r), /^Recibido: Retirar/);
ok('Spanish removal: tagged forward + Spanish reply');

// 2. English correction
s = await run({ from: 'john@example.co.uk', subject: 'Mistake on the Vea page', body: 'Hello, I think the date of abandonment on the page is wrong. My family left in 1968, not 1972. Thanks!' });
f = await text(s.forwards[0].raw); assert.match(subj(f), /^\[info@ · Corrección\]/);
assert.match(decodeBody(s.replies[0].raw), /Thank you for the correction/); ok('English correction');

// 3. French, Catalan, Portuguese, German, Italian detection
assert.equal(detectLanguage('Bonjour, je voudrais vous dire que mon grand-père est né dans ce village. Merci beaucoup'), 'fr');
assert.equal(detectLanguage('Bon dia, el meu avi va néixer en aquest poble i voldria saber més coses. Gràcies'), 'ca');
assert.equal(detectLanguage('Olá, o meu avô nasceu nesta aldeia e eu gostaria de saber mais. Obrigado'), 'pt');
assert.equal(detectLanguage('Hallo, mein Großvater ist in diesem Dorf geboren und ich würde gern mehr wissen. Danke'), 'de');
assert.equal(detectLanguage('Buongiorno, mio nonno è nato in questo paese e vorrei sapere di più. Grazie'), 'it');
assert.equal(detectLanguage('ok'), 'es-en');
ok('language detection fr/ca/pt/de/it + bilingual fallback');

// 4. English reply quoting Spanish thread is still English
assert.equal(detectLanguage('Thanks for the quick answer, that sounds great.\n\nOn Mon, 1 Dec, Pueblos wrote:\n> Hola, gracias por escribir a nuestro archivo de pueblos'), 'en'); ok('quoted text ignored');

// 5. Obvious spam dropped
s = await run({ from: 'seo@spammy.biz', to: 'hello@ghostpueblos.com', subject: 'Rank your site on first page of Google', body: 'We offer SEO services and backlinks for your website. Guaranteed profit!' });
assert.equal(s.forwards.length + s.replies.length + s.plainForwards.length, 0); ok('spam dropped');

// 6. DMARC failure + keyword -> dropped; DMARC failure alone -> forwarded as possible spam, no reply
s = await run({ auth: 'spf=fail dmarc=fail', subject: 'Pregunta', body: 'Hola, una pregunta sobre el pueblo de Vea. Gracias.' });
assert.equal(s.forwards.length, 0); ok('spf+dmarc fail dropped');
s = await run({ auth: 'dmarc=fail', subject: 'Pregunta', body: 'Hola, una pregunta sobre el pueblo de Vea. Gracias.' });
assert.equal(s.forwards.length, 1); assert.equal(s.replies.length, 0);
assert.match(subj(await text(s.forwards[0].raw)), /^\[Posible spam · info@/); ok('dmarc fail alone: forwarded as possible spam, no reply');

// 7. No auto-reply to automated senders (loop protection), but still forwarded
for (const o of [
  { from: 'no-reply@shop.com' },
  { headers: 'Auto-Submitted: auto-replied\r\n' },
  { headers: 'Precedence: bulk\r\n' },
  { headers: 'List-Unsubscribe: <mailto:x@y>\r\n' },
  { subject: 'Respuesta automática: fuera de la oficina' },
  { from: 'mailer-daemon@gmail.com', subject: 'Delivery Status Notification' },
]) {
  s = await run({ body: 'Hola, gracias por todo. Un saludo desde el pueblo.', subject: 'Hola', ...o });
  assert.equal(s.replies.length, 0, JSON.stringify(o)); assert.equal(s.forwards.length, 1);
}
ok('no auto-reply to automated/bulk/no-reply senders');

// 8. Mail from our own domain is dropped (no loops)
s = await run({ from: 'info@ghostpueblos.com' }); assert.equal(s.forwards.length, 0); ok('own-domain mail dropped');

// 9. Other address gets generic tag; bilingual reply for tiny message
s = await run({ to: 'dennis@ghostpueblos.com', subject: '', body: 'ok' });
f = await text(s.forwards[0].raw); assert.match(subj(f), /\[dennis@ · Correo\]/);
const rb = decodeBody(s.replies[0].raw); assert.match(rb, /Hola,/); assert.match(rb, /Hello,/); ok('catch-all other address + bilingual fallback');

// 10. Multipart + base64 + attachment preserved byte-for-byte
const att = Buffer.from([0, 1, 2, 255, 254, 13, 10, 0]).toString('base64');
const mp = `--B\r\nContent-Type: text/plain; charset=iso-8859-1\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\nHola, en la p=E1gina de Vea hay un error en la fecha. Gracias.\r\n--B\r\nContent-Type: image/jpeg\r\nContent-Disposition: attachment; filename=a.jpg\r\nContent-Transfer-Encoding: base64\r\n\r\n${att}\r\n--B--\r\n`;
const t10 = mk({ subject: '=?UTF-8?B?' + Buffer.from('Corrección en Vea').toString('base64') + '?=', body: '' });
const raw10 = `From: "Ana" <ana@example.es>\r\nTo: info@ghostpueblos.com\r\nSubject: =?UTF-8?B?${Buffer.from('Fecha equivocada en Vea').toString('base64')}?=\r\nMessage-ID: <m10@example.es>\r\nAuthentication-Results: x; dmarc=pass\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary="B"\r\n\r\n${mp}`;
t10.message.from = 'ana@example.es'; t10.message.raw = new Blob([enc(raw10)]).stream();
await worker.email(t10.message, t10.env, { waitUntil() {} });
f = await text(t10.sent.forwards[0].raw);
assert.match(subj(f), /^\[info@ · Corrección\] Fecha equivocada en Vea/);
assert.ok(f.includes(mp.trimEnd())); assert.match(decodeBody(t10.sent.replies[0].raw), /Gracias por la corrección/);
ok('multipart/QP/base64 subject parsed, body and attachment kept intact');

console.log(`\nall ${n} tests passed`);
