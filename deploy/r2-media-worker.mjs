const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range, If-None-Match, If-Modified-Since, If-Range',
  'Access-Control-Expose-Headers': 'ETag, Content-Length, Content-Range, Accept-Ranges',
  'X-Content-Type-Options': 'nosniff',
};
const types = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',svg:'image/svg+xml',mp4:'video/mp4',mov:'video/quicktime',pdf:'application/pdf',ico:'image/x-icon'};
const response = (body, status, extra = {}) => new Response(body, {status, headers:{...cors,...extra}});

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return response(null,204);
    if (!['GET','HEAD'].includes(request.method)) return response('Method not allowed',405,{'Allow':'GET, HEAD, OPTIONS'});
    let key;
    try { key = decodeURIComponent(new URL(request.url).pathname.slice(1)); } catch { return response('Invalid path',400); }
    if (!key || key.endsWith('/') || key.split('/').some(part=>part==='.'||part==='..')) return response('Not found',404);
    try {
      const metadata = await env.MEDIA.head(key);
      if (!metadata) return response('Not found',404);
      const headers = new Headers(cors);
      metadata.writeHttpMetadata(headers);
      headers.set('ETag',metadata.httpEtag);
      headers.set('Accept-Ranges','bytes');
      if (!headers.has('Cache-Control')) headers.set('Cache-Control','public, max-age=3600');
      const extension = key.split('.').pop().toLowerCase();
      if (!headers.has('Content-Type') || headers.get('Content-Type') === 'application/octet-stream') headers.set('Content-Type',types[extension]||'application/octet-stream');
      const etags = request.headers.get('If-None-Match');
      if (etags && (etags.trim()==='*' || etags.split(',').some(tag=>tag.trim().replace(/^W\//,'')===metadata.httpEtag))) return new Response(null,{status:304,headers});
      if (!etags && request.headers.has('If-Modified-Since')) {
        const since=Date.parse(request.headers.get('If-Modified-Since'));
        if (Number.isFinite(since) && Math.floor(metadata.uploaded.getTime()/1000)<=Math.floor(since/1000)) return new Response(null,{status:304,headers});
      }
      if (request.method==='HEAD') { headers.set('Content-Length',String(metadata.size)); return new Response(null,{status:200,headers}); }
      let rangeHeader=request.headers.get('Range');
      const ifRange=request.headers.get('If-Range');
      if (rangeHeader && ifRange && ifRange!==metadata.httpEtag && !(Number.isFinite(Date.parse(ifRange)) && metadata.uploaded.getTime()<=Date.parse(ifRange))) rangeHeader=null;
      let range;
      if (rangeHeader) {
        const match=/^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
        let start,end;
        if (match && (match[1]||match[2])) {
          start=match[1]?Number(match[1]):Math.max(0,metadata.size-Number(match[2]));
          end=match[1]?(match[2]?Math.min(Number(match[2]),metadata.size-1):metadata.size-1):metadata.size-1;
        }
        if (!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||start>=metadata.size) return response(null,416,{'Content-Range':`bytes */${metadata.size}`});
        range={offset:start,length:end-start+1};
      }
      const object=await env.MEDIA.get(key,range?{range}:undefined);
      if (!object) return response('Not found',404);
      object.writeHttpMetadata(headers);
      if (!headers.has('Content-Type') || headers.get('Content-Type') === 'application/octet-stream') headers.set('Content-Type',types[extension]||'application/octet-stream');
      headers.set('ETag',object.httpEtag);
      if (range) {
        const actual=object.range||range;
        headers.set('Content-Range',`bytes ${actual.offset}-${actual.offset+actual.length-1}/${object.size}`);
        headers.set('Content-Length',String(actual.length));
      } else headers.set('Content-Length',String(object.size));
      return new Response(object.body,{status:range?206:200,headers});
    } catch { return response('Media temporarily unavailable',503,{'Retry-After':'10'}); }
  }
};
