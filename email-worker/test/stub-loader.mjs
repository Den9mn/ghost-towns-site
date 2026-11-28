// Lets Node load the worker by replacing Cloudflare's built-in 'cloudflare:email' module with a stub.
export async function resolve(spec, ctx, next) {
  if (spec === 'cloudflare:email') return { url: 'data:text/javascript,export class EmailMessage{constructor(f,t,r){this.from=f;this.to=t;this.raw=r}}', shortCircuit: true };
  return next(spec, ctx);
}
