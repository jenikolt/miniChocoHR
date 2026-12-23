// Громкости выровнены измерением: node tools/shot.mjs --view=audio --eval="CALIBRATE()" печатает новую таблицу.
export const LEVELS = {
  click: 0.685, tick: 0.798, pop: 0.473, mail: 0.195, ringVideo: 0.338, pickup: 0.197, hangup: 0.2, beep: 0.167,
  buzz: 0.378, ding: 0.306, coin: 0.209, fanfare: 0.31, fail: 0.341, alarm: 0.461, whoosh: 0.308, boing: 0.214,
  paper: 0.774, paperSlide: 0.199, stampOk: 0.525, stampNo: 0.534, knock: 0.253, doorOpen: 0.647, doorClose: 0.157, footstep: 0.529,
  chair: 0.377, ringPhone: 0.282, typing: 0.572, squeak: 0.134, lampSwitch: 0.552, printer: 0.655, brush: 0.284, crunch: 0.857,
  slurp: 0.376, sizzle: 0.645, drip: 0.5, crumble: 0.923, robot: 0.358, conveyor: 0.263, sneeze: 0.152, laugh: 0.775,
  gasp: 0.375
};
