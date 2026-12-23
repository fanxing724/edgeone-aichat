// 位置约束：本目录必须位于 functions/ 下（functions/_lib/）。
// 路由引用按目录深度写相对路径：functions/api/x.js → ../_lib/x.js；
// functions/api/<sub>/x.js → ../../_lib/x.js。打包器不解析 workspace 根的 tsconfig paths，
// 也不跟随一级目录之外的软链，路径写错会在部署构建时报 Could not resolve。

// 边缘函数共享库：模型名归一化与兜底清单
// - applyModelPrefix：不带 "/" 的裸模型名自动补 @makers/ 前缀（如 deepseek-v4-flash → @makers/deepseek-v4-flash）；
//   带 "/" 的按 provider/model 原样透传（如 openai/gpt-5）。/api 与 /v1 两条聊天代理共用此实现。
// - KNOWN_MODELS：上游网关不提供 /models 接口时对外回落的已知清单（需与前端 BUILTIN_MODELS 保持同步）。

export function applyModelPrefix(payload) {
  if (!payload || typeof payload.model !== 'string' || !payload.model.trim() || payload.model.includes('/')) return payload;
  const bare = payload.model.trim().replace(/^@?makers-?/, '');
  payload.model = '@makers/' + (bare || payload.model.trim());
  return payload;
}

export function hasModel(payload) {
  return !!(payload && typeof payload.model === 'string' && payload.model.trim());
}

// Makers 网关地址集中维护：/api 与 /v1 路由共用，避免各写一份字符串导致漂移
export const MAKERS_GATEWAY_BASE = 'https://ai-gateway.edgeone.link/v1';
export const MAKERS_CHAT_URL = MAKERS_GATEWAY_BASE + '/chat/completions';
export const MAKERS_MODELS_URL = MAKERS_GATEWAY_BASE + '/models';

export const KNOWN_MODELS = [
  '@makers/hy3',
  '@makers/hy3-preview',
  '@makers/deepseek-v4-pro',
  '@makers/deepseek-v4-flash',
  '@makers/deepseek-v4.1-flash',
  '@makers/minimax-m3',
  '@makers/minimax-m2.7',
  '@makers/kimi-k2.6',
  '@makers/zhuque-text',
  '@makers/jev',
];

// 第二路内置后端：Cloudflare Workers AI（/api/cf/run，原生协议）
// Workers AI 不提供 OpenAI 风格的 /models 接口，清单在此维护（可用环境变量 CF_MODELS 覆盖）。
// 均为同账号（Workers Free 套餐）实测可用；gpt-oss-120b 推理能力最强，作为默认模型。
// 若套餐变更导致不可用（403），改这里或配环境变量 CF_MODELS 换掉即可。
export const CF_MODELS = [
  '@cf/openai/gpt-oss-120b',
  '@cf/meta/llama-4-scout-17b-16e-instruct',
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/mistralai/mistral-small-3.1-24b-instruct',
];

export const DEFAULT_CF_MODEL = '@cf/openai/gpt-oss-120b';

// @cf/ 走 Cloudflare Workers AI 分支（原生协议），其余走 Makers 网关（OpenAI 兼容协议）
// 注意：只认 @cf/。Workers AI 的模型 ID 可能带多级子路径（@cf/meta/llama-…），用单段前缀判断，别再拼 @hf/——
// 旧版把 @hf/ 也并进来，但该前缀从未产出过合法 Worker AI 模型名，只会让「前后端模型清单一致」这条约定失效。
export function isCfModel(id) {
  return typeof id === 'string' && /^@cf\//i.test(id.trim());
}
