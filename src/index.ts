export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/ping') {
      return Response.json({ ok: true });
    }
    return new Response('not found', { status: 404 });
  },
};
