/**
 * 有真实 AI 生成 GLB 模型的物种（图鉴 pet-3d-zoo 的 7 只）。
 * key = 宠物 kind，value = public/models 下的文件名。
 * 其余 8 个物种没有真实模型，继续走程序化 scene.js。
 */
export const GLB_MODELS = {
  cat: 'cat.glb',        // 狸花猫
  ragdoll: 'ragdoll.glb',// 布偶猫
  dog: 'dog.glb',        // 萨摩耶（QQ狗狗位，真实模型是萨摩耶）
  fox: 'fox.glb',        // 赤狐
  corgi: 'corgi.glb',    // 柯基
  shiba: 'shiba.glb',    // 柴犬
  bird: 'bird.glb'       // 玄凤鹦鹉
}

export function glbUrl(kind) {
  const f = GLB_MODELS[String(kind || '').toLowerCase()]
  return f ? '/models/' + f : null
}
