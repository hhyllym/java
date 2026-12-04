/**
 * 宠物 API：查看、领养、喂食、玩耍、改名
 */

async function get(path) {
  try {
    const res = await fetch('/api/pet' + path)
    return await res.json()
  } catch (e) {
    return { code: -1, msg: '无法连接后端服务', data: null }
  }
}

async function post(path, body) {
  try {
    const res = await fetch('/api/pet' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
    return await res.json()
  } catch (e) {
    return { code: -1, msg: '无法连接后端服务', data: null }
  }
}

/** 我的「当前」宠物（没有则 data 为 null）— 兼容老页面 */
export function apiPetMine(userId) {
  return get('/mine?userId=' + userId)
}

/** 我的全部宠物（多宠物页面用），data 为数组 */
export function apiPetList(userId) {
  return get('/list?userId=' + userId)
}

/** 领养 */
export function apiPetAdopt(userId, kind, name) {
  return post('/adopt', { userId, kind, name })
}

/** 喂食（petId 可选，指定则喂那只） */
export function apiPetFeed(userId, petId) {
  return post('/feed', { userId, petId })
}

/** 玩耍（petId 可选） */
export function apiPetPlay(userId, petId) {
  return post('/play', { userId, petId })
}

/** 改名（petId 可选） */
export function apiPetRename(userId, name, petId) {
  return post('/rename', { userId, name, petId })
}

/** 放归某只宠物 */
export function apiPetRelease(userId, petId) {
  return post('/release', { userId, petId })
}

/** 我的衣橱：拥有的装扮，data: [{ id, name, icon, count, equipped }] */
export function apiPetCosmetics(userId) {
  return get('/cosmetics?userId=' + userId)
}

/** 装备装扮（会卸下其它，只能戴一件） */
export function apiPetCosmeticEquip(userId, cosmeticId) {
  return post('/cosmetic/equip', { userId, cosmeticId })
}

/** 卸下当前装扮 */
export function apiPetCosmeticUnequip(userId) {
  return post('/cosmetic/unequip', { userId })
}
