import serverless from 'serverless-http';
import { createApp } from '../../server/app.js';
import * as store from '../db-store.js';

const handleExpress = serverless(createApp(store, { hosted: true }));

export default async function api(request) {
  const url = new URL(request.url);
  const result = await handleExpress(
    {
      version: '2.0',
      rawPath: url.pathname.replace(/^\/\.netlify\/functions\/api(?=\/|$)/, '/api'),
      rawQueryString: url.search.slice(1),
      requestContext: { http: { method: request.method } },
      headers: { ...Object.fromEntries(request.headers), host: url.host },
      body: request.body ? await request.text() : '',
    },
    {},
  );

  const headers = new Headers(result.headers);
  for (const cookie of result.cookies ?? []) headers.append('set-cookie', cookie);
  const body = result.isBase64Encoded ? Buffer.from(result.body, 'base64') : result.body || null;
  return new Response(body, { status: result.statusCode, headers });
}
