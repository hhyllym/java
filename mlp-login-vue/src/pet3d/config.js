/**
 * 小马乐园 · 真 3D 宠物模型参数表（15 个真实品种）
 *
 * 这些参数驱动 pet3d/scene.js 里的程序化建模：同一套骨架，
 * 靠毛色 / 耳型 / 尾型 / 翅膀 / 喙 / 冠羽 / 腮帮 / 花纹 / 手持物
 * 组合出 15 只长得完全不同的小家伙。全部原创，无外部模型素材。
 *
 * qq: true 的品种走 QQ 宠物同款风格 —— 大眼白 + 放大豆豆瞳孔、圆润身形、
 *     更明显的腮红和微笑；保留各自原本的眼睛颜色 / 耳朵 / 尾巴特征。
 *
 * ear   triangle 尖耳 | round 圆耳 | flop 垂耳 | long 长竖耳 | tuft 簇毛尖耳
 * tail  curl 卷尾 | bushy 大蓬尾 | ball 球尾 | thin 细长尾 | feather 尾羽 | none 无
 */
export const PET3D_KINDS = [
  'cat', 'dog', 'bird', 'rabbit', 'fox', 'bear', 'hamster', 'penguin',
  'mouse', 'squirrel', 'ragdoll', 'corgi', 'shiba', 'budgie', 'goose'
]

export const PET3D_CONFIG = {
  cat: {
    // QQ 宠物同款圆耳猫：大眼白豆豆眼，虎斑卷尾
    name: '狸花猫', group: '猫', desc: 'QQ 同款圆耳豆豆眼，虎斑卷尾最机灵',
    fur: 0xc2a07c, furLight: 0xf2e1c6, belly: 0xfff4e4, earInner: 0xf2a8bb,
    eye: 0x86ae67, nose: 0xe08fa6, blush: 0xf09bb0, accent: 0x8b6c4d,
    ear: 'round', tail: 'curl', stripe: true,
    qq: true, eyeBig: true, smile: true, fluff: .7,
    head: [1.1, 1.05, .96], body: [1, .95, .92], tailSpeed: 1.7
  },
  dog: {
    // 截图同款小白云：超大蓬松包子脸、粉内尖毛耳、黑豆豆眼、吐小舌头、
    // 天使云卷小翅膀、粉肉垫爪子。头大身小，Q 到极限。
    name: 'QQ狗狗', group: '狗', desc: '一团白云，黑豆眼永远在笑',
    fur: 0xfffdfb, furLight: 0xffffff, belly: 0xffffff, earInner: 0xffc9d4,
    eye: 0x241d28, nose: 0x3a3038, blush: 0xf6b3c2, accent: 0xece4d8,
    ear: 'triangle', earBig: true, earHuge: true, tail: 'bushy', tailTip: 0xffffff,
    smile: true, fluff: 1.25, beanEye: true,
    head: [1.18, 1.1, .98], body: [.92, .84, .88], tailSpeed: 3.2
  },
  bird: {
    // QQ 宠物同款玄凤：黄冠羽 + 橙腮红，豆豆眼会歪头看你
    name: '玄凤鹦鹉', group: '鸟', desc: 'QQ 同款黄冠羽橙腮红，豆豆眼会歪头看你',
    fur: 0xf7e3a8, furLight: 0xfff3cf, belly: 0xfff9e8, earInner: 0xf6a94e,
    eye: 0x3b3630, nose: 0xd9a552, blush: 0xf79a4e, accent: 0xc9cdd2,
    ear: 'none', tail: 'feather', wing: true, beak: true, crest: true,
    qq: true, eyeBig: true, fluff: .6,
    head: [1.04, 1.06, .96], body: [1, 1.05, .92], tailSpeed: 1.5
  },
  rabbit: {
    // QQ 宠物同款垂耳兔：长垂耳一前一后，豆豆眼胆子小小
    name: '垂耳兔', group: '兔', desc: 'QQ 同款豆豆眼，长垂耳一前一后胆子小小',
    fur: 0xfaf0ec, furLight: 0xfffaf7, belly: 0xffffff, earInner: 0xf7b9c9,
    eye: 0x8a5c72, nose: 0xeba0b4, blush: 0xf5a9bc, accent: 0xe6cfc8,
    ear: 'flop', tail: 'ball',
    qq: true, eyeBig: true, smile: true, fluff: .8,
    head: [1.08, 1.02, .96], body: [1, .98, .92], tailSpeed: 1.4
  },
  fox: {
    // QQ 宠物同款赤狐：大尾巴扫来扫去，豆豆眼鬼点子最多
    name: '赤狐', group: '狐', desc: 'QQ 同款豆豆眼，大尾巴扫来扫去鬼点子最多',
    fur: 0xe98b47, furLight: 0xffc28a, belly: 0xfff3e5, earInner: 0x8a4a2c,
    eye: 0x9c6a2c, nose: 0x4a3122, blush: 0xf0a07a, accent: 0xb9602f,
    ear: 'triangle', tail: 'bushy', tailTip: 0xfff6e8,
    qq: true, eyeBig: true, smile: true, fluff: .8,
    head: [1.08, 1, .96], body: [1, .94, .92], tailSpeed: 1.25
  },
  bear: {
    // QQ 宠物同款棕熊：圆滚滚豆豆眼，走路慢悠悠
    name: '棕熊', group: '熊', desc: 'QQ 同款圆滚滚豆豆眼，走路慢悠悠',
    fur: 0xc79a6e, furLight: 0xe6c39c, belly: 0xf7e5cd, earInner: 0xa9784f,
    eye: 0x4a3122, nose: 0x4a3122, blush: 0xe0a98a, accent: 0xa87c55,
    ear: 'round', tail: 'ball',
    qq: true, eyeBig: true, smile: true, fluff: .85,
    head: [1.1, 1.06, .98], body: [1.08, 1.02, .98], tailSpeed: 1.0
  },
  hamster: {
    // QQ 宠物同款金丝熊：腮帮塞满瓜子，一鼓一鼓
    name: '金丝熊', group: '鼠', desc: 'QQ 同款豆豆眼，腮帮塞满瓜子一鼓一鼓',
    fur: 0xeab566, furLight: 0xffe0a8, belly: 0xfff4de, earInner: 0xf3a8ad,
    eye: 0x3d2a1c, nose: 0xe38f9c, blush: 0xf2a6a6, accent: 0xc98c48,
    ear: 'round', tail: 'ball', cheek: .95, hold: 'seed',
    qq: true, eyeBig: true, smile: true, fluff: .7,
    head: [1.12, 1.02, .98], body: [1.05, .98, .96], tailSpeed: 1.6
  },
  goose: {
    // QQ 宠物同款蒜头鹅：灰白蓬松毛、橙扁嘴橙脚、头顶小揪、圆胖身体
    name: '蒜头鹅', group: '鸟', desc: '一团灰云，头顶呆毛一翘一翘',
    fur: 0xd6d3d8, furLight: 0xf2eff2, belly: 0xfaf7f8, earInner: 0xd6d3d8,
    eye: 0x2a2630, nose: 0xf59b3c, blush: 0xf0aeb8, accent: 0xc9c4cc,
    tuft: true, footColor: 0xf0902e, beakColor: 0xf59b3c, beakDark: 0xdd7f28,
    ear: 'none', tail: 'none', wing: true, beak: true, feet: true,
    fluff: 1, head: [1.06, 1.04, .96], body: [1.02, 1.06, .96], tailSpeed: 1.6
  },
  penguin: {
    // QQ 宠物 Q 哥哥：黑身白肚、黄嘴黄脚、红围巾、大眼白
    name: 'Q企鹅', group: '鸟', desc: 'QQ 同款，红围巾一戴就能卖萌',
    fur: 0x2b2a30, furLight: 0x4a4852, belly: 0xfffaf5, earInner: 0x2b2a30,
    eye: 0x231a24, nose: 0xffbe3d, blush: 0xf6a0b0, accent: 0x2b2a30,
    scarf: 0xe0392f, scarfTail: true, footColor: 0xffb02e, beakColor: 0xffbe3d, eyeBig: true,
    ear: 'none', tail: 'none', wing: true, beak: true, feet: true,
    fluff: .3, head: [1.05, 1.02, .95], body: [1, 1.04, .94], tailSpeed: 1.8
  },
  mouse: {
    // QQ 宠物同款花枝鼠：大圆耳豆豆眼，细长尾跑得飞快
    name: '花枝鼠', group: '鼠', desc: 'QQ 同款大圆耳豆豆眼，细长尾跑得飞快',
    fur: 0xf2f4fa, furLight: 0xffffff, belly: 0xffffff, earInner: 0xf7b9c9,
    eye: 0x383851, nose: 0xef9db4, blush: 0xf3aec1, accent: 0xc3cadd,
    ear: 'round', earBig: true, tail: 'thin', whisker: true,
    qq: true, eyeBig: true, smile: true, fluff: .6,
    head: [1.06, .98, .96], body: [.96, .94, .9], tailSpeed: 2.6
  },
  squirrel: {
    // QQ 宠物同款红松鼠：蓬松大尾，松果永远抱着
    name: '红松鼠', group: '鼠', desc: 'QQ 同款豆豆眼，蓬松大尾抱着松果',
    fur: 0xd9874a, furLight: 0xf6bd85, belly: 0xffeed6, earInner: 0xc06a34,
    eye: 0x50301c, nose: 0xa9683e, blush: 0xeea07a, accent: 0xb26c36,
    ear: 'tuft', tail: 'bushy', tailTip: 0xffd9a8, hold: 'cone',
    qq: true, eyeBig: true, smile: true, fluff: .9,
    head: [1.06, 1.02, .96], body: [.98, .96, .92], tailSpeed: 1.5
  },
  ragdoll: {
    // QQ 宠物同款布偶猫：圆脸豆豆眼，蓝眼睛重点色小仙女
    name: '布偶猫', group: '猫', desc: 'QQ 同款圆脸豆豆眼，蓝眼睛重点色小仙女',
    fur: 0xf3e7d8, furLight: 0xfffaf3, belly: 0xfffaf3, earInner: 0xe0b6b0,
    eye: 0x4a86c8, nose: 0xe59bb0, blush: 0xf2aec0, accent: 0x9b7a67,
    ear: 'round', tail: 'bushy', patch: 0x9b7a67,
    qq: true, eyeBig: true, smile: true, fluff: .9,
    head: [1.08, 1.04, .98], body: [1.02, .98, .96], tailSpeed: 1.3
  },
  corgi: {
    // QQ 宠物同款柯基犬：大立耳豆豆眼，小短腿屁股最圆
    name: '柯基犬', group: '狗', desc: 'QQ 同款大立耳豆豆眼，小短腿屁股最圆',
    fur: 0xe9a45c, furLight: 0xffd9a8, belly: 0xfff6e8, earInner: 0xf5b9ae,
    eye: 0x503020, nose: 0x4a3226, blush: 0xf2a89a, accent: 0xc97f42,
    ear: 'triangle', earBig: true, tail: 'ball', shortLegs: true, smile: true,
    qq: true, eyeBig: true, fluff: .7,
    head: [1.1, 1, .96], body: [1.12, .82, 1], tailSpeed: 3.2
  },
  shiba: {
    // QQ 宠物同款柴犬：豆豆眼，赤芝麻色卷尾摇成小风扇
    name: '柴犬', group: '狗', desc: 'QQ 同款豆豆眼，赤芝麻色卷尾摇成小风扇',
    fur: 0xdb9048, furLight: 0xf7c68e, belly: 0xfff2df, earInner: 0xc97636,
    eye: 0x4a3122, nose: 0x3d2a20, blush: 0xf0a888, accent: 0xb96e32,
    ear: 'triangle', tail: 'curl', smile: true,
    qq: true, eyeBig: true, fluff: .7,
    head: [1.08, 1.02, .98], body: [1.02, .96, .94], tailSpeed: 3.0
  },
  budgie: {
    // QQ 宠物同款虎皮鹦鹉：天蓝小胖球，豆豆眼脸上小斑点
    name: '虎皮鹦鹉', group: '鸟', desc: 'QQ 同款天蓝小胖球，豆豆眼脸上小斑点',
    fur: 0x8fcbe8, furLight: 0xc9ecfb, belly: 0xf4fbff, earInner: 0xffe79a,
    eye: 0x2f465c, nose: 0xd9b96a, blush: 0xf2b0c0, accent: 0x5fa8d2,
    ear: 'none', tail: 'feather', wing: true, beak: true, facePatch: 0xffe79a,
    qq: true, eyeBig: true, fluff: .6,
    head: [1.04, 1.04, .96], body: [1, 1.05, .94], tailSpeed: 1.9
  }
}

/** 六种状态，页面按钮与组件共用 */
export const PET3D_STATES = [
  { key: 'idle', label: '发呆', icon: '🫧' },
  { key: 'happy', label: '开心', icon: '💗' },
  { key: 'play', label: '玩耍', icon: '🎾' },
  { key: 'eat', label: '吃饭', icon: '🍖' },
  { key: 'walk', label: '散步', icon: '🐾' },
  { key: 'hungry', label: '饿了', icon: '💤' }
]

export function pet3dConfig(kind) {
  return PET3D_CONFIG[String(kind || '').toLowerCase()] || PET3D_CONFIG.cat
}
