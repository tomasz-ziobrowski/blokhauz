// ============================================================
// CORS PROXY dla Cloudflare Workers
// ============================================================
// 
// Jak użyć:
// 1. Idź na https://workers.cloudflare.com
// 2. Zarejestruj się (FREE - 100,000 req/dzień)
// 3. Create a Worker
// 4. Wklej ten kod
// 5. Deploy
// 6. Użyj URL: https://twoj-worker.workers.dev/?url=STREAM_URL
//
// ============================================================

export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Max-Age': '86400',
        }
      });
    }

    const url = new URL(request.url);
    const targetUrl = url.searchParams.get('url');
    
    // Validation
    if (!targetUrl) {
      return new Response('Missing "url" parameter. Usage: ?url=YOUR_STREAM_URL', {
        status: 400,
        headers: {
          'Content-Type': 'text/plain',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // Validate URL
    let target;
    try {
      target = new URL(targetUrl);
    } catch (err) {
      return new Response('Invalid URL: ' + targetUrl, {
        status: 400,
        headers: {
          'Content-Type': 'text/plain',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // Security: Only allow HTTP(S)
    if (!['http:', 'https:'].includes(target.protocol)) {
      return new Response('Protocol not allowed: ' + target.protocol, {
        status: 403,
        headers: {
          'Content-Type': 'text/plain',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    try {
      // Fetch target with original headers
      const response = await fetch(targetUrl, {
        method: request.method,
        headers: request.headers,
      });

      // Clone response and add CORS headers
      const newHeaders = new Headers(response.headers);
      newHeaders.set('Access-Control-Allow-Origin', '*');
      newHeaders.set('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
      newHeaders.set('Access-Control-Allow-Headers', '*');
      
      // Remove headers that might cause issues
      newHeaders.delete('X-Frame-Options');
      newHeaders.delete('Content-Security-Policy');

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders
      });

    } catch (err) {
      return new Response('Proxy error: ' + err.message, {
        status: 500,
        headers: {
          'Content-Type': 'text/plain',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  },
};

// ============================================================
// PRZYKŁAD UŻYCIA w tvp.html:
// ============================================================
// 
// const PROXY = 'https://pchli-targ-proxy.workers.dev/?url=';
// const streamUrl = 'https://stream.4fun.tv:8888/hls/4f_high/index.m3u8';
// const proxiedUrl = PROXY + encodeURIComponent(streamUrl);
// 
// hls.loadSource(proxiedUrl);
//
// ============================================================
