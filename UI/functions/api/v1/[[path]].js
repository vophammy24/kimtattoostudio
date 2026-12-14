export async function onRequest({ request, env }) {
  const incoming = new URL(request.url);
  const upstream = new URL(env.BACKEND_ORIGIN);
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;

  const forwarded = new Request(upstream, request);
  forwarded.headers.delete('Host');

  return fetch(forwarded, { redirect: 'manual' });
}