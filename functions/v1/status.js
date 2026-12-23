// EdgeOne Pages 边缘函数：开放代理健康探针
// GET /v1/status -> { proxy: true|false, gateway: true|false }
//
// 不校验访问令牌，也不返回任何密钥内容，仅报告两个开关是否就绪，方便部署后自查：
// - proxy   PROXY_ACCESS_KEYS 是否已配置（否则 /v1/* 一律 503）
// - gateway MAKERS_MODELS_KEY 是否已配置（否则无法调用上游）
// CORS 头统一由 _lib/cors.js 生成，配置 PROXY_ALLOWED_ORIGINS 后本路由同样遵守白名单。

import { corsHeaders, corsJson } from '../_lib/cors.js';
import { platformKey, hasAccessKeys } from '../_lib/env.js';

const METHODS = 'GET, OPTIONS';

export function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(request, env, METHODS) });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return corsJson(request, env, { error: { message: 'Method Not Allowed' } }, 405, METHODS);
  }
  const body = JSON.stringify({ proxy: hasAccessKeys(env), gateway: !!platformKey(env) });
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: Object.assign(corsHeaders(request, env, METHODS), {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    }),
  });
}

export default onRequest;
