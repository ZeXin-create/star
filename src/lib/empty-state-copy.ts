/** Romantic empty-state title pools — one line picked at random per mount. */

export const DASHBOARD_EMPTY_TITLES = [
  "还没有星星落下",
  "星河尚在沉睡，等你来唤醒",
  "两颗星还未相遇",
  "银河留白，等你们来书写",
  "此处尚空，恰是故事起点",
  "星图等待第一笔光痕",
];

export const DASHBOARD_EMPTY_DESCRIPTIONS = [
  "创建第一本相册，把你们的回忆写进银河",
  "每一本相册，都是一段专属星轨",
  "从第一颗星开始，写下属于你们的故事",
];

export const ALBUM_PHOTOS_EMPTY_TITLES = [
  "还没有照片",
  "这一页尚待星光点缀",
  "相册在等第一颗落下的星",
  "空白页里，藏着即将闪耀的瞬间",
  "星河静候，等你们按下快门",
];

export const ALBUM_PHOTOS_EMPTY_DESCRIPTIONS = [
  "上传第一张照片，开始书写你们的星缘",
  "每一张照片，都是银河里的一粒尘",
  "让回忆化作星尘，落进这本书里",
];

export const DIARY_EMPTY_TITLES = [
  "日记还是空白",
  "时间线尚待里程碑",
  "重要的日子，还没有被记录",
  "故事的开头，等你落笔",
];

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
