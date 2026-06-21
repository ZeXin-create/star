/** Preset star sentences for planet personality. */
export const STAR_SENTENCES = [
  "我在星云边缘，等一颗迟到的流星。",
  "每一张照片，都是一次小小的超光速旅行。",
  "若你听见光在呼吸，那大概是我刚上传了回忆。",
  "我把昨天折成纸船，放进时间的河。",
  "愿你的相册，永远比黑夜更亮一点。",
  "在这里，思念有重量，也有轨道。",
  "我收藏的不是像素，是温度。",
  "若迷路了，就顺着星链回家。",
  "有些故事，只适合在宇宙里轻声讲。",
  "我的轨道很偏，但心向着你。",
  "把日常过成星座，把平凡写成史诗。",
  "你点击我的那一刻，整片银河都亮了一下。",
  "我在等一个共同相册里，尚未命名的夏天。",
  "记忆会褪色，但星尘不会。",
  "若爱有形状，大概是双星系统的椭圆。",
] as const;

export function pickStarSentence(planetId: number): string {
  return STAR_SENTENCES[planetId % STAR_SENTENCES.length];
}
