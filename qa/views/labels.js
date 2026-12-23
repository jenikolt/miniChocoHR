// Плоский просмотр обёрток и эмблемы.
import { drawTwipsLabel, drawFactoryLogo } from '../../src/world/textures/labels.js'; import { canvasTex, card } from '../../src/core/kit.js'; import { preview } from './_base.js'; import * as THREE from 'three';
preview(({ scene }) => { scene.background = new THREE.Color('#d9c7a6');
  card(3.2, 1.8, new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, map: canvasTex(1600, 900, g => {
    g.fillStyle = '#d9c7a6'; g.fillRect(0, 0, 1600, 900); const at = (x, y, w, h, o) => { g.save(); g.translate(x, y); drawTwipsLabel(g, w, h, o); g.restore(); };
    at(20, 20, 900, 270); at(20, 310, 900, 270, { side: 'left' }); at(20, 600, 512, 128); at(20, 745, 256, 80); at(300, 745, 160, 48); at(560, 600, 360, 280, { crimp: false }); at(940, 560, 220, 320, { crimp: false });
    drawFactoryLogo(g, 1240, 260, 480); drawFactoryLogo(g, 1300, 720, 200); drawFactoryLogo(g, 1490, 660, 110); drawFactoryLogo(g, 1490, 800, 150, { mono: '#3a4f9a' }); }) }), { parent: scene }); }, { lights: false, view: { pos: [0, 0, 2.17], target: [0, 0, 0], fov: 45, hw: 0.1 } });
