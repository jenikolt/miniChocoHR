// ЗАГЛУШКА. Владелец: звукорежиссёр.
export function createAudio() { return { unlock() {}, play() {}, ambience() {}, babble: (v, text) => ({ duration: Math.min(6, 0.6 + text.length * 0.045), stop() {} }), setMuted() {}, muted: false, suspend() {}, resume() {} }; }
