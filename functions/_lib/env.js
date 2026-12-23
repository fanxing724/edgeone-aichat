// 位置约束：本目录必须位于 functions/ 下（functions/_lib/）。
// 路由引用按目录深度写相对路径：functions/api/x.js → ../_lib/x.js；
// functions/api/<sub>/x.js → ../../_lib/x.js。打包器不解析 workspace 根的 tsconfig paths，
// 也不跟随一级目录之外的软链，路径写错会在部署构建时报 Could not resolve。

// 边缘函数共享库：环境变量统一读取（唯一定义，各路由不再各自克隆）
// 读取优先级：context.env → 以全局常量形式注入的变量（EdgeOne Pages 两种注入形态都兼容）。
// 涉及的配置：
// - MAKERS_MODELS_KEY     上游 EdgeOne 模型网关密钥（/api 内置模式与 /v1 代理共用）
// - PROXY_ACCESS_KEYS     /v1 对外访问令牌白名单（支持单数别名 PROXY_ACCESS_KEY）
// - PROXY_ALLOWED_ORIGINS /v1 浏览器跨域来源白名单（留空表示 *）
// - CF_ACCOUNT_ID         Cloudflare 账户 ID（32 位十六进制），Workers AI 内置后端
// - CF_API_TOKEN          Cloudflare API Token，Workers AI 内置后端
// - CF_MODELS             可选：逗号分隔的 Workers AI 模型清单，覆盖代码内置清单
// - GROQ_API_KEY          Groq 密钥（/api/groq 内置后端，角色卡工坊独立模型配置默认走这一路）

// 环境变量读取统一走这两个辅助：先取 context.env，再回落到全局常量；
// 空白字符串视为未配置，避免配置了空值却挡住兜底。
function firstNonEmpty(...values) {
  for (const value of values) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return '';
}

function pickList(...values) {
  const raw = firstNonEmpty(...values);
  return raw ? raw.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean) : [];
}

export function platformKey(env) {
  return firstNonEmpty(
    env && env.MAKERS_MODELS_KEY,
    typeof MAKERS_MODELS_KEY !== 'undefined' ? MAKERS_MODELS_KEY : ''
  );
}

export function accessKeys(env) {
  return pickList(
    env && env.PROXY_ACCESS_KEYS,
    env && env.PROXY_ACCESS_KEY,
    typeof PROXY_ACCESS_KEYS !== 'undefined' ? PROXY_ACCESS_KEYS : '',
    typeof PROXY_ACCESS_KEY !== 'undefined' ? PROXY_ACCESS_KEY : ''
  );
}

export function hasAccessKeys(env) {
  return accessKeys(env).length > 0;
}

// Cloudflare Workers AI 内置后端：账户 ID 与 API Token 必须同时配置才算就绪
// 本仓库不内嵌凭据：通过环境变量 CF_ACCOUNT_ID / CF_API_TOKEN（或 Pages 全局常量）提供

export function cfAccountId(env) {
  return firstNonEmpty(
    env && env.CF_ACCOUNT_ID,
    typeof CF_ACCOUNT_ID !== 'undefined' ? CF_ACCOUNT_ID : ''
  );
}

export function cfApiToken(env) {
  return firstNonEmpty(
    env && env.CF_API_TOKEN,
    typeof CF_API_TOKEN !== 'undefined' ? CF_API_TOKEN : ''
  );
}

export function cfReady(env) {
  return !!(cfAccountId(env) && cfApiToken(env));
}

// Workers AI 没有 OpenAI 风格的 /models 接口，清单由环境变量或代码内置维护
export function cfModelList(env) {
  const ids = pickList(env && env.CF_MODELS, typeof CF_MODELS !== 'undefined' ? CF_MODELS : '');
  return ids.length ? ids : null;
}

// Groq 内置后端（角色卡工坊独立模型）：无内嵌兜底密钥（Groq 免费注册即得，不宜明文入库）。
// 未配置环境变量时，前端可在工坊模型栏自带 BYOK 密钥，请求体携带、服务端剥离、不落日志。
export function groqApiKey(env) {
  return firstNonEmpty(
    env && env.GROQ_API_KEY,
    typeof GROQ_API_KEY !== 'undefined' ? GROQ_API_KEY : ''
  );
}

export function allowedOrigins(env) {
  return pickList(
    env && env.PROXY_ALLOWED_ORIGINS,
    typeof PROXY_ALLOWED_ORIGINS !== 'undefined' ? PROXY_ALLOWED_ORIGINS : ''
  );
}
