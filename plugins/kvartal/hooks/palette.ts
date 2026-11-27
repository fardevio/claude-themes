// Every color in the scene, by day and by night.
//
// Day is a flat overcast afternoon in late November: concrete, tired brick and dirty snow.
// Night is the same yard under a low sodium-lit sky, with a few warm windows still on.

import { Palette, type Paint } from './pixel'

const LIT_DAY = '#9aa6ac'

const PAINTS: Record<string, Paint> = {
  // sky, top to horizon
  sky0: ['#8f979b', '#0b0e15'],
  sky1: ['#a0a7ab', '#10141c'],
  sky2: ['#b1b7b9', '#181b25'],
  sky3: ['#c0c4c3', '#1c1b25'],
  sky4: ['#cdd0cc', '#26232c'],
  streak: ['#aab0b3', '#141822'],
  streak2: ['#bfc3c3', '#201e28'],

  // the town beyond the yard
  far: ['#a9aeb0', '#16181f'],
  'far-win': ['#9ea4a7', '#1a1c24'],
  'far-lit': ['#9ba1a4', '#b98b4f'],
  mid: ['#979ea2', '#0f1117'],
  'mid-win': ['#8a9195', '#13151c'],
  'mid-lit': ['#868d91', '#d9a45a'],
  'tree-far': ['#8a9195', '#12151c'],
  fog: ['#c3c7c670', '#2a272f60'],
  fog2: ['#cdd0cc55', '#26232c50'],
  'chim-r': ['#8d4e47', '#2a1f25'],
  'chim-w': ['#c2c3bd', '#2e313b'],
  avia: ['#b8473d', '#ff5a40'],
  steam: ['#d3d6d5', '#33323e'],

  // sky things
  wire: ['#3f4245', '#06080c'],
  crow: ['#232427', '#0b0c0f'],
  'crow-l': ['#45474b', '#191b20'],
  'snow-f': ['#ffffffd0', '#e6e9eea0'],
  'snow-n': ['#ffffff', '#f2f4f8e0'],

  // the ground
  snow: ['#f3f5f4', '#40475a'],
  'snow-s': ['#d5dadc', '#2f3544'],
  'snow-d': ['#a7a8a1', '#292b33'],
  asph: ['#55585a', '#13151a'],
  'asph-l': ['#646769', '#1a1c22'],
  puddle: ['#a1aaae', '#5a3f2a'],
  'puddle-l': ['#c0c7ca', '#8f6235'],
  curb: ['#8b8d8a', '#22242b'],
  plinth: ['#727470', '#1c1e25'],
  shrub: ['#6d6a63', '#1b1d22'],

  // the panel block: concrete
  pa: ['#a7aaa3', '#2a2f38'],
  pb: ['#b5b8b1', '#31363f'],
  pd: ['#959891', '#232730'],
  ps: ['#74776f', '#1a1d23'],
  pm: ['#45473f', '#101216'],
  pe: ['#878a83', '#1f232a'],
  pes: ['#6c6f68', '#171a20'],
  stain: ['#6f705f40', '#00000030'],
  scrawl: ['#4f5f80', '#262e42'],
  chalk: ['#c2c4bd', '#3a3e4a'],

  // window frames and glass
  frame: ['#d8d7cd', '#4c515d'],
  'frame-s': ['#a7a69c', '#383c47'],
  brown: ['#6a4a35', '#2e2522'],
  'brown-s': ['#4f3626', '#231c19'],
  handle: ['#8a8c88', '#2c2f36'],
  gl0: ['#c6cfd2', '#1d2333'],
  gl1: [LIT_DAY, '#151a27'],
  gl2: ['#6c787f', '#10141e'],
  sill: ['#bfc1bc', '#3c414c'],
  'sill-s': ['#6a6d67', '#1a1d24'],
  bars: ['#3d4043', '#0f1117'],

  // lit windows: the same glass by day
  'lit-w': [LIT_DAY, '#eeb15e'],
  'lit-y': [LIT_DAY, '#e6cf7c'],
  'lit-c': [LIT_DAY, '#c4d9c9'],
  'lit-tv': [LIT_DAY, '#7d9dd6'],
  'carpet-in': [LIT_DAY, '#a9413a'],
  'rug-p': [LIT_DAY, '#dd9e57'],
  cord: [LIT_DAY, '#3b2a20'],
  shade: [LIT_DAY, '#ff9c4a'],

  // curtains: by day, unlit at night, lit at night
  'cur-r': ['#8d3e37', '#29191c'],
  'cur-rl': ['#8d3e37', '#c2634a'],
  'cur-g': ['#5f6f4e', '#1a2019'],
  'cur-gl': ['#5f6f4e', '#a7ac68'],
  'cur-b': ['#b8a07e', '#2a2622'],
  'cur-bl': ['#b8a07e', '#efcd90'],
  tul: ['#c4ccce', '#1f2430'],
  'tul-l': ['#c4ccce', '#f6d8a0'],

  // balconies and loggias
  bc: ['#b0b1aa', '#2f343d'],
  bcr: ['#8f918a', '#252930'],
  slab: ['#9a9c95', '#272b33'],
  'slab-s': ['#5f615c', '#15171c'],
  recess: ['#4c5053', '#0f1218'],
  'recess-d': ['#3a3d40', '#0a0c11'],
  cor: ['#6e4c39', '#2a211e'],
  'cor-l': ['#86604a', '#352a25'],
  'cor-g': ['#5c6c57', '#1e251f'],
  'cor-gl': ['#70826a', '#273029'],
  board: ['#b7ab8e', '#3a3530'],
  'board-d': ['#968a70', '#2b2724'],

  // stairwell glass blocks
  gb: ['#b6c0bd', '#1b2130'],
  gbg: ['#8d9795', '#141923'],
  gbl: ['#b6c0bd', '#d3e3cd'],
  gblg: ['#8d9795', '#a3b39f'],

  // the entrance and the gas pipe
  gas: ['#c6a03b', '#5a4d2d'],
  'gas-s': ['#927629', '#3d3421'],
  door: ['#4b3a30', '#1b1614'],
  'door-l': ['#5e493d', '#251e1b'],
  canopy: ['#9ea099', '#2b2f37'],
  bulb: ['#d6d3c2', '#ffd07a'],
  notice: ['#dedbd0', '#3a3d46'],

  // the tower: white silicate brick, the loggias faced in blue mosaic
  mosaic: ['#4f7f9e', '#1c2836'],
  'mosaic-d': ['#3f6a87', '#16202c'],
  br: ['#d3d0c5', '#363943'],
  'br-d': ['#c5c2b6', '#30333c'],
  'br-l': ['#dbd9cf', '#3c3f49'],
  'br-m': ['#aeaba0', '#2a2d35'],
  'br-e': ['#a9a69b', '#272a31'],
  'br-em': ['#97948a', '#22242b'],
  lintel: ['#bbb6aa', '#3c3f4a'],
  'lintel-s': ['#898479', '#2b2e37'],
  pipe: ['#7c8184', '#292d35'],
  'pipe-l': ['#999ea1', '#343943'],

  // the shop
  sign: ['#394859', '#192029'],
  'sign-t': ['#c4443a', '#ff6b4a'],
  'sign-glow': ['#00000000', '#ff6b4a2a'],
  shopwin: ['#8c979c', '#d6b169'],
  shelf: ['#6a5e4f', '#7a5833'],

  // things people keep outside
  ln1: ['#b0453b', '#381f22'],
  ln2: ['#d8d5c8', '#3b404b'],
  ln3: ['#4e6e92', '#1d2737'],
  ln4: ['#c6b06a', '#393425'],
  line: ['#5b5e61', '#15171d'],
  leaf: ['#4e693d', '#172019'],
  pot: ['#985939', '#2d201f'],
  jar: ['#8e9f95', '#29312f'],
  lid: ['#b7a44c', '#3a3524'],
  skis: ['#a2463a', '#2d1c1e'],
  coat: ['#3b3939', '#111113'],
  face: ['#c6a387', '#3a302e'],
  scarf: ['#87688b', '#29212b'],
  ember: ['#6a6a6a', '#ff7a2e'],
  cat: ['#77716a', '#2a2827'],
  'cat-d': ['#59544d', '#1d1c1b'],
  'cat-e': ['#a9a35a', '#d8d06a'],

  // weathering
  'p-dark': ['#00000014', '#00000022'],
  'p-light': ['#ffffff22', '#ffffff08'],
  'b-dark': ['#4a473a1e', '#00000026'],
  'b-light': ['#ffffff16', '#ffffff06'],
  efflo: ['#5f5b4c38', '#00000030'],
  ply: ['#a0845a', '#3a3024'],
  'cur-rd': ['#6e2e29', '#1e1214'],
  geranium: ['#c2453b', '#3a1d1f'],
  box: ['#a8875c', '#3a3024'],
  'box-d': ['#8a6c47', '#2e271f'],

  // the cars: beige, rust orange, black, and their shades
  'k1': ['#c8b48b', '#38342c'],
  'k1s': ['#a8946d', '#2c2923'],
  'k4': ['#b0563a', '#33221f'],
  'k4s': ['#8e432c', '#291b19'],
  k5: ['#2f3236', '#111215'],
  k5s: ['#232528', '#0c0d10'],
  hub: ['#a4a7a5', '#2c2f35'],
  chrome: ['#babdbb', '#3b3f47'],
  hl: ['#dcd9c8', '#4a4a44'],
  tl: ['#9b3a30', '#3a1e1e'],

  // the newspaper kiosk
  'kiosk-b': ['#3d6c96', '#15212d'],
  'kiosk-bs': ['#2f5679', '#101923'],
  'kiosk-t': ['#eef0f1', '#5d6772'],
  'kiosk-f': ['#d3d5d1', '#383d46'],
  'kiosk-r': ['#54575a', '#15171c'],

  // the playground: painted tube
  'rk-r': ['#b4473a', '#392124'],
  'rk-y': ['#cba63d', '#3c3424'],
  'rk-b': ['#4d79a0', '#1c2735'],
  'mush-r': ['#b6433a', '#372022'],

  // the snowman
  carrot: ['#cf6f2d', '#4a2a1a'],
  pail: ['#5d7f97', '#1e2934'],
  'pail-d': ['#486679', '#18212b'],

  // New Year: the fir, its star, bulbs lit steady, paper snowflakes on the glass
  fir: ['#3e5e44', '#142118'],
  'fir-d': ['#324d38', '#0f1812'],
  star: ['#c4402f', '#ff5a3a'],
  g1: ['#b6473c', '#ff5b4a'],
  g2: ['#5c8e4e', '#7cf26a'],
  g3: ['#c8a540', '#ffd75a'],
  g4: ['#4c78a6', '#6aa8ff'],
  pflake: ['#f2f3ef', '#d6c299'],

  // the yard
  bench: ['#6c5944', '#2a2520'],
  'bench-l': ['#806b53', '#322c26'],
  'bench-leg': ['#8a8b86', '#262930'],
  birch: ['#dad9d0', '#596070'],
  'birch-k': ['#38383a', '#15161a'],
  twig: ['#5a5651', '#1c1e24'],
  'twig-l': ['#76726b', '#262930'],
  post: ['#8a8c88', '#252830'],
  'post-s': ['#6c6e6a', '#1c1e25'],
  'lamp-head': ['#44464a', '#15171c'],
  'lamp-on': ['#b7b8b2', '#ffc66a'],
  glow: ['#00000000', '#ffaa4a16'],
  'glow-door': ['#00000000', '#ffd07a1a'],
  car: ['#7b886d', '#252a27'],
  'car-s': ['#64705a', '#1c201e'],
  'car-glass': ['#5a6367', '#11151e'],
  wheel: ['#2a2b2d', '#0a0b0d'],
  rack: ['#5d6265', '#1b1e24'],
  carpet: ['#8a3433', '#2b1b1f'],
  'carpet-p': ['#c39a4c', '#493a24'],
  'carpet-b': ['#2f496a', '#192232'],
  swing: ['#4c6e85', '#1b2632'],
  seat: ['#985939', '#2b1f1b'],
}

export const PAL = new Palette(PAINTS)
