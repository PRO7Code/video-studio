// @ts-nocheck
// Imported from the user's «الراصد» character pack (code/rig2.js), written in their own project.
// Added for Remotion: updateAt(t) — a stateless, frame-exact pose (every action time is set from t, then the mixer is evaluated).
// Agent from the Mixamo character (Ch33, suit) with its own mocap clips (same skeleton, no retarget).
// Procedural layer on top: two-hand pistol aim, head look, breathing; pistol + fedora follow the bones.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const strip = n => n.replace(/^mixamorig\d*:?/, '');
function firstMappedChild(b, ok) { for (const c of b.children) if (c.isBone && !/_\d+$/.test(c.name) && ok(strip(c.name))) return c; return null; }

export function buildAgent(gltf) {
  const root = new THREE.Group(); const model = gltf.scene; root.add(model);
  const tB = {}; model.traverse(o => { if (o.isBone && !/_\d+$/.test(o.name)) tB[strip(o.name)] = o; });
  // noir wardrobe: black suit, trousers, tie and shoes; white shirt; skin as is
  model.traverse(o => {
    if (!o.isMesh) return; const n = o.name; o.castShadow = /Suit|Pants|Shoes/.test(n); o.receiveShadow = !/Hair|Eyelash/.test(n); o.frustumCulled = false;
    const m = o.material = o.material.clone();
    if (/Suit|Pants|Belt/.test(n)) { m.color.setRGB(.075, .075, .085); m.roughness = .62; m.metalness = 0; }
    else if (/Tie/.test(n)) { m.color.setRGB(.03, .03, .035); m.roughness = .4; }
    else if (/Shoes/.test(n)) { m.color.setRGB(.05, .05, .05); m.roughness = .22; m.metalness = .15; }
    else if (/Shirt/.test(n)) { m.color.setRGB(1.05, 1.05, 1.05); m.roughness = .7; }
    else if (/Hair/.test(n)) { m.color.setRGB(.25, .25, .25); }
    else if (/Body/.test(n)) { m.roughness = .6; }
    else if (/Eyelash/.test(n)) { o.visible = false; }
  });
  // clips: walking in place (strip hips travel, keep bob/sway)
  const clips = {}; for (const a of gltf.animations) clips[a.name] = a;
  const hipsName = tB.Hips.name;
  for (const k of ['Walk']) { const c = clips[k]; if (!c) continue; const tr = c.tracks.find(t => t.name === hipsName + '.position'); if (tr) { const v = tr.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0 + (v[i] - x0) * .5; v[i + 2] = z0; } } }
  model.updateMatrixWorld(true);
  const height = (() => { const b = new THREE.Box3().setFromObject(model); return b.max.y - b.min.y; })();

  const mixer = new THREE.AnimationMixer(model);
  const act = {}; for (const k in clips) { act[k] = mixer.clipAction(clips[k]); act[k].play(); act[k].setEffectiveWeight(0); }
  act.Idle.setEffectiveWeight(1);
  const walkSpeed = (() => {
    const mx = new THREE.AnimationMixer(model), a = mx.clipAction(clips.Walk); a.play(); let mn = 1e9, mxz = -1e9, n = 40;
    for (let i = 0; i < n; i++) { mx.setTime(i / n * clips.Walk.duration); model.updateMatrixWorld(true); const z = tB.LeftFoot.getWorldPosition(V()).z - tB.Hips.getWorldPosition(V()).z; mn = Math.min(mn, z); mxz = Math.max(mxz, z); }
    a.stop(); mx.uncacheRoot(model); return (mxz - mn) / (clips.Walk.duration * .5);
  })();

  // fedora (original simple felt hat) — keeps the face in shadow, noir silhouette
  const hatM = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: .85 });
  const crownPts = [[0, .0], [.108, 0], [.11, .03], [.106, .09], [.092, .122], [.045, .133], [0, .126]].map(p => new THREE.Vector2(p[0], p[1]));
  const hat = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 40), hatM); crown.scale.set(1, 1, 1.18); crown.castShadow = true; hat.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .008, 48), hatM); brim.scale.set(1, 1, 1.12); brim.castShadow = true; hat.add(brim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.111, .111, .024, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .4 })); band.scale.set(1, 1, 1.18); band.position.y = .016; hat.add(band);
  // place the hat relative to the head bone (calibrated from the rest pose: skull top)
  const headTop = height * (window.HAT_Y || .947), headFwd = window.HAT_Z ?? .008;
  const hatOff = (() => { const hp = tB.Head.getWorldPosition(V()), hq = tB.Head.getWorldQuaternion(Q()); const local = V(0, headTop - hp.y, headFwd).applyQuaternion(hq.clone().invert()); return { local, q: hq.clone().invert() }; })();
  let hatOn = true;
  // mouth point and cigar direction in head space (calibrated from the rest pose, like the hat)
  const mouthOff = (() => { const hp = tB.Head.getWorldPosition(V()), hq = tB.Head.getWorldQuaternion(Q()).invert();
    const p = V(-(window.MOUTH_X ?? .004), headTop - (window.MOUTH_Y ?? .11) - hp.y, window.MOUTH_Z ?? .098).applyQuaternion(hq);
    const d = V(-.1, -.14, 1).normalize().applyQuaternion(hq); return { p, d }; })();

  /* ---------- pistol (original simple design: compact frame + suppressor) ---------- */
  const gun = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .32, metalness: .85 });
  const add = (geo, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, gm); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; gun.add(m); return m; };
  add(new THREE.BoxGeometry(.03, .032, .17), 0, .02, .05);                       // slide
  add(new THREE.BoxGeometry(.028, .1, .045), 0, -.03, -.005, -.28);              // grip
  add(new THREE.CylinderGeometry(.007, .007, .02, 12).rotateX(Math.PI / 2), 0, .022, .14);   // barrel tip (no suppressor: a real, loud pistol)
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, .022, .155); gun.add(muzzle);

  /* ---------- cigar + lighter (original simple props) ---------- */
  const props = new THREE.Group();
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const flameTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(16, 44, 1, 16, 38, 26); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(16, 2); g.bezierCurveTo(30, 30, 28, 60, 16, 60); g.bezierCurveTo(4, 60, 2, 30, 16, 2); g.fill(); return new THREE.CanvasTexture(c); })();
  const cigar = new THREE.Group(); cigar.visible = false; props.add(cigar);
  const cig = (geo, mat, z) => { const m = new THREE.Mesh(geo.rotateX(Math.PI / 2), mat); m.position.z = z; cigar.add(m); return m; };
  cig(new THREE.CylinderGeometry(.0088, .0078, .128, 14), new THREE.MeshStandardMaterial({ color: 0x3b2516, roughness: .82 }), .064);
  cig(new THREE.CylinderGeometry(.0091, .0091, .011, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xa01c22, roughness: .45, metalness: .2 }), .026);   // the band
  cig(new THREE.CylinderGeometry(.0086, .0088, .007, 14), new THREE.MeshStandardMaterial({ color: 0x6e6a66, roughness: 1 }), .1265);                           // ash
  const emberM = new THREE.MeshBasicMaterial({ color: 0xff5010 }); const ember = new THREE.Mesh(new THREE.SphereGeometry(.0085, 12, 8), emberM); ember.scale.z = .35; ember.position.z = .1305; cigar.add(ember);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff6a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.position.z = .132; cigar.add(glow);
  const tipO = new THREE.Object3D(); tipO.position.z = .135; cigar.add(tipO);
  const lighter = new THREE.Group(); lighter.visible = false; props.add(lighter);
  const lm = new THREE.MeshStandardMaterial({ color: 0x9a9a9c, roughness: .25, metalness: 1 });
  lighter.add(new THREE.Mesh(new THREE.BoxGeometry(.024, .038, .013), lm)); { const lid = new THREE.Mesh(new THREE.BoxGeometry(.024, .012, .013), lm); lid.position.set(-.006, .03, 0); lid.rotation.z = .9; lighter.add(lid); }
  const flameTop = new THREE.Object3D(); flameTop.position.y = .022; lighter.add(flameTop);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffa040, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); props.add(flame);
  const flameLight = new THREE.PointLight(0xff9a48, 0, .75, 2); props.add(flameLight);   // always in the scene (intensity 0) so the light count never changes
  const offL = V(0, 0, .08), offR = V(0, .04, .02);   // hand → held point offsets, refined each frame

  /* ---------- procedural layer ---------- */
  const st = { pos: V(), yaw: 0, speed: 0, turning: 0, aimK: 0, aim: null, lookK: 0, look: null, recoil: 0, breathe: 1, headDown: 0, t: 0, lookAround: 0, point: 0, pointStart: false, blow: 0, hatTouch: 0, blowLook: 0, puff: 0, gunHidden: false, spinK: 0, spinE: 0, holster: 0, pocketK: 0, lowerL: 0, lowerR: 0, flameBoost: 1, camPos: null, cigarOn: 0, cigarLift: 0, cigarMouth: 0, lightK: 0, flame: 0, ember: 0 };
  const tmpQ = Q(), tmpV = V(), tmpV2 = V();
  function aimBone(b, dirWorld, k) {   // rotate bone so its bone→child direction points along dirWorld (blended by k)
    const c = firstMappedChild(b, n => !!tB[n]); if (!c || k <= 0) return;
    b.updateMatrixWorld(true);
    const cur = c.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize();
    const R = Q().setFromUnitVectors(cur, dirWorld.clone().normalize());
    const w = b.getWorldQuaternion(Q()), pw = b.parent.getWorldQuaternion(Q()).invert();
    const target = pw.multiply(R.multiply(w)); b.quaternion.slerp(target, k); b.updateMatrixWorld(true);
  }
  function rotWorld(b, axis, ang) { if (!ang) return; const pw = b.parent.getWorldQuaternion(Q()); const la = axis.clone().applyQuaternion(pw.clone().invert()); b.quaternion.premultiply(Q().setFromAxisAngle(la, ang)); b.updateMatrixWorld(true); }

  const fingers = side => ['Index', 'Middle', 'Ring', 'Pinky'].flatMap(f => [1, 2, 3].map(i => tB[side + 'Hand' + f + i])).filter(Boolean);
  const curlAxis = new THREE.Vector3(...(window.CURL_AXIS || [1, 0, 0])), curlSign = window.CURL_SIGN || 1;
  function curl(side, k) { const ax = side === 'Right' ? curlAxis : curlAxis; for (const b of fingers(side)) b.quaternion.multiply(Q().setFromAxisAngle(ax, curlSign * 1.25 * k)); }
  function update(dt) {
    st.t += dt;
    // locomotion blend
    const wk = Math.min(1, st.speed / .9), tk = st.turning * (1 - wk);
    if (st.pointStart && act.Point) { act.Point.reset().play(); act.Point.time = .2; st.pointStart = false; }
    const wWalk = Math.max(wk, tk * .55), wPoint = act.Point ? (1 - wWalk) * st.point : 0, wLook = (1 - wWalk - wPoint) * st.lookAround * (1 - st.aimK), wIdle = Math.max(0, 1 - wWalk - wLook - wPoint);
    act.Walk.setEffectiveWeight(wWalk); act.Idle.setEffectiveWeight(wIdle); if (act.Look) act.Look.setEffectiveWeight(wLook); if (act.Point) act.Point.setEffectiveWeight(wPoint);
    act.Walk.timeScale = st.speed > .05 ? st.speed / walkSpeed : .8;
    mixer.update(dt);
    curl('Right', 1 - Math.max(st.point, st.pointAimK || 0)); curl('Left', Math.max(st.aimK, st.cigarOn * .5, (st.hatTouch || 0) * .55, (st.pocketK || 0) * .7, st.cigarMouth * .85, (st.lowerL || 0) * .85));   // a loose pinch on the brim, never an open pointing hand
    root.position.copy(st.pos); root.rotation.y = st.yaw; root.updateMatrixWorld(true);

    const up = V(0, 1, 0);
    // breathing + head down
    const br = Math.sin(st.t * 1.6) * .012 * st.breathe;
    tB.Spine2 && rotWorld(tB.Spine2, V(1, 0, 0).applyAxisAngle(up, st.yaw), -br);
    if (st.headDown) rotWorld(tB.Neck, V(1, 0, 0).applyAxisAngle(up, st.yaw), .45 * st.headDown);

    // aim: spine twist + both arms extended toward the target
    if (st.aim && st.aimK > 0.001) {
      const k = st.aimK, sh = tB.RightArm.getWorldPosition(V());
      const dir = tmpV.copy(st.aim).sub(sh).normalize();
      const fwd = V(Math.sin(st.yaw), 0, Math.cos(st.yaw));
      const flat = V(dir.x, 0, dir.z).normalize();
      let yawErr = Math.atan2(fwd.clone().cross(flat).y, fwd.dot(flat));
      rotWorld(tB.Spine1, up, yawErr * .35 * k); rotWorld(tB.Spine2, up, yawErr * .35 * k);
      rotWorld(tB.Spine2, V(-Math.cos(st.yaw), 0, Math.sin(st.yaw)), .06 * k);         // lean slightly into the aim
      const sh2 = tB.RightArm.getWorldPosition(V()), d2 = V().copy(st.aim).sub(sh2).normalize();
      const rec = st.recoil * .18;
      const armDir = d2.clone().add(V(0, rec, 0)).normalize();
      aimBone(tB.RightArm, armDir, k); aimBone(tB.RightForeArm, armDir, k);
      // left hand meets the right hand
      const rh = tB.RightHand.getWorldPosition(V()), side = d2.clone().cross(up).normalize();
      const goal = rh.clone().addScaledVector(side, .03).addScaledVector(d2, -.04).add(V(0, -.035, 0));
      const ls = tB.LeftArm.getWorldPosition(V()), L1 = tB.LeftForeArm.getWorldPosition(V()).distanceTo(ls), L2 = tB.LeftHand.getWorldPosition(V()).distanceTo(tB.LeftForeArm.getWorldPosition(V()));
      const D = Math.min(goal.distanceTo(ls), L1 + L2 - .001), toG = goal.clone().sub(ls).normalize();
      const a = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
      const bend = toG.clone().cross(up).normalize().negate();                         // elbow points down/out
      const elbowDir = toG.clone().applyAxisAngle(bend, -a);
      aimBone(tB.LeftArm, elbowDir, k); const el = tB.LeftForeArm.getWorldPosition(V()); aimBone(tB.LeftForeArm, goal.clone().sub(el), k);
      // hands: neutral wrists along the arm
      aimBone(tB.RightHand, armDir, k * .8);
    }
    // two-bone IK: put a hand on a world-space goal, elbow bending toward `pole`
    function ik(arm, fore, hand, goal, pole, k) {
      const sp = arm.getWorldPosition(V()), L1 = fore.getWorldPosition(V()).distanceTo(sp), L2 = hand.getWorldPosition(V()).distanceTo(fore.getWorldPosition(V()));
      const D = Math.max(.05, Math.min(goal.distanceTo(sp), L1 + L2 - .002)), toG = goal.clone().sub(sp).normalize();
      const a = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
      const axis = toG.clone().cross(pole).normalize(); const elbowDir = toG.clone().applyAxisAngle(axis, a);
      aimBone(arm, elbowDir, k); aimBone(fore, goal.clone().sub(fore.getWorldPosition(V())), k);
    }
    const f0 = V(Math.sin(st.yaw), 0, Math.cos(st.yaw)), r0 = V(-Math.cos(st.yaw), 0, Math.sin(st.yaw));   // facing, character's right
    // "case closed": pistol raised beside the face, muzzle up, then he blows the smoke away
    if (st.blow > .001 && st.aimK < .05) {
      const k = st.blow, hd = tB.Head.getWorldPosition(V());
      const goal = hd.clone().addScaledVector(f0, .2).addScaledVector(r0, .1).add(V(0, -.16, 0));
      ik(tB.RightArm, tB.RightForeArm, tB.RightHand, goal, V(0, -1, 0).addScaledVector(r0, .6).normalize(), k);
      aimBone(tB.RightHand, V(0, 1, 0).addScaledVector(f0, .15).normalize(), k * .9);
    }
    // the head turns to the smoking muzzle, leans in, and pushes forward on the puff, then settles back
    if (st.blowLook > .001) {
      const k = st.blowLook, pf = st.puff, hp = tB.Head.getWorldPosition(V()), d = gun.position.clone().add(V(0, .08, 0)).sub(hp).normalize();
      const fwd = V(0, 0, 1).applyQuaternion(tB.Neck.getWorldQuaternion(Q())), f = V(fwd.x, 0, fwd.z).normalize(), fl = V(d.x, 0, d.z).normalize();
      const yaw = Math.max(-.95, Math.min(.95, Math.atan2(f.clone().cross(fl).y, f.dot(fl))));
      const down = V(1, 0, 0).applyAxisAngle(up, st.yaw);
      rotWorld(tB.Spine2, down, (.05 + .05 * pf) * k);                          // lean the chest in a touch
      rotWorld(tB.Neck, up, yaw * .5 * k); rotWorld(tB.Head, up, yaw * .45 * k);  // turn toward the gun
      rotWorld(tB.Neck, down, (.16 + .1 * pf) * k); rotWorld(tB.Head, down, (.08 + .16 * pf) * k);   // chin down to the muzzle, a push on the breath
      rotWorld(tB.Head, f0, -.1 * k);                                           // a slight cock of the head toward the pistol
    }
    // cigar: left hand brings it to the lips; right hand brings the lighter under the tip
    const mouthW = () => { const hq = tB.Head.getWorldQuaternion(Q()); return tB.Head.getWorldPosition(V()).add(mouthOff.p.clone().applyQuaternion(hq)); };
    // hand -> cigar mouth-end offset from the current pose (two passes, so every frame is exact on its own)
    const cigOff = () => { const lh = tB.LeftHand.getWorldPosition(V()), i2 = (tB.LeftHandIndex2 || tB.LeftHand).getWorldPosition(V()), m2 = (tB.LeftHandMiddle2 || tB.LeftHand).getWorldPosition(V()), p1 = (tB.LeftHandPinky1 || tB.LeftHand).getWorldPosition(V()), x1 = (tB.LeftHandIndex1 || tB.LeftHand).getWorldPosition(V());
      offL.copy(i2.lerp(m2, .5)).addScaledVector(x1.sub(p1).normalize(), .05).sub(lh); };
    // left hand: one path through its targets (inside-pocket lapel -> lips -> rest by the hip), so the arm never flips between two IKs
    const wP = st.pocketK || 0, wC = st.cigarLift || 0, wR = st.lowerL || 0, wSum = wP + wC + wR;
    if (wSum > .001) for (let pass = 0; pass < 2; pass++) {
      cigOff();
      const lips = mouthW().addScaledVector(mouthOff.d.clone().applyQuaternion(tB.Head.getWorldQuaternion(Q())), .015).sub(offL);
      const lapel = tB.Spine2.getWorldPosition(V()).addScaledVector(f0, .17).addScaledVector(r0, -.02).add(V(0, -.02, 0));
      const rest = tB.Hips.getWorldPosition(V()).addScaledVector(r0, -.27).addScaledVector(f0, .14).add(V(0, .06, 0));
      const goal = lapel.multiplyScalar(wP / wSum).addScaledVector(lips, wC / wSum).addScaledVector(rest, wR / wSum);
      ik(tB.LeftArm, tB.LeftForeArm, tB.LeftHand, goal, V(0, -1, 0).addScaledVector(r0, -.6).addScaledVector(f0, .3).normalize(), Math.min(1, wSum));   // elbow down and a little forward, never behind the head
    }
    const wLk = st.lightK || 0, wLr = st.lowerR || 0;
    if (wLk + wLr > .001) for (let pass = 0; pass < 2; pass++) {
      // lighter offset from the current right-hand pose, so the flame lands under the tip on every frame
      const rh = tB.RightHand.getWorldPosition(V()), rm = (tB.RightHandMiddle1 || tB.RightHand).getWorldPosition(V());
      lighter.position.copy(rh).lerp(rm, .75); lighter.quaternion.identity(); lighter.rotation.y = st.yaw; lighter.updateMatrixWorld(true);
      offR.copy(flameTop.getWorldPosition(V())).sub(rh);
      const restR = tB.Hips.getWorldPosition(V()).addScaledVector(r0, .26).addScaledVector(f0, .14).add(V(0, .06, 0));
      const tip = st.cigarMouth > .99 ? mouthW().addScaledVector(mouthOff.d.clone().applyQuaternion(tB.Head.getWorldQuaternion(Q())), .135) : tipO.getWorldPosition(V()); const gL = tip.add(V(0, -.03, 0)).addScaledVector(f0, .005).sub(offR);
      ik(tB.RightArm, tB.RightForeArm, tB.RightHand, gL.multiplyScalar(wLk / (wLk + wLr)).addScaledVector(restR, wLr / (wLk + wLr)), V(0, -1, 0).addScaledVector(r0, .7).normalize(), Math.min(1, wLk + wLr));
    }
    // a touch on the hat brim with the left hand
    if (st.hatTouch > .001) {
      const k = st.hatTouch, hd = tB.Head.getWorldPosition(V());
      const goal = hd.clone().addScaledVector(f0, .16).addScaledVector(r0, -.07).add(V(0, .07, 0));
      ik(tB.LeftArm, tB.LeftForeArm, tB.LeftHand, goal, V(0, -1, 0).addScaledVector(r0, -.6).normalize(), k);
    }
    // gun spin + holster (right hand): the hand comes to the front of the hip, the pistol spins, then he drops it into the holster
    if ((st.spinK || 0) > .001 || (st.holster || 0) > .001) {
      const hips = tB.Hips.getWorldPosition(V());
      const front = hips.clone().addScaledVector(f0, .3).addScaledVector(r0, .24).add(V(0, .1, 0));
      const hip = hips.clone().addScaledVector(r0, .22).addScaledVector(f0, .02).add(V(0, -.1, 0));
      const goal = front.lerp(hip, st.holster);
      ik(tB.RightArm, tB.RightForeArm, tB.RightHand, goal, V(0, -1, 0).addScaledVector(r0, .6).addScaledVector(f0, -.4).normalize(), Math.max(st.spinK, st.holster));
    }
    // Remotion addition: open-hand point at a world target (a partner, never a weapon), right arm only
    if (st.pointAt && (st.pointAimK || 0) > .001) {
      const k = st.pointAimK, sh = tB.RightArm.getWorldPosition(V());
      const dir = V().copy(st.pointAt).sub(sh).normalize();
      aimBone(tB.RightArm, dir, k); aimBone(tB.RightForeArm, dir, k); aimBone(tB.RightHand, dir, k * .8);
    }
    // head look (aim target wins)
    const lookAt = st.aim && st.aimK > .1 ? st.aim : st.look;
    const lk = st.aim && st.aimK > .1 ? 1 : st.lookK;
    if (lookAt && lk > .01) {
      const hp = tB.Head.getWorldPosition(V()), d = tmpV2.copy(lookAt).sub(hp).normalize();
      const fwd = V(0, 0, 1).applyQuaternion(tB.Neck.getWorldQuaternion(Q()));
      const f = V(fwd.x, 0, fwd.z).normalize(), fl = V(d.x, 0, d.z).normalize();
      const yaw = Math.max(-1.1, Math.min(1.1, Math.atan2(f.clone().cross(fl).y, f.dot(fl))));
      rotWorld(tB.Neck, up, yaw * .45 * lk); rotWorld(tB.Head, up, yaw * .45 * lk);
    }
    // pistol in the right hand
    const hand = tB.RightHand; hand.updateMatrixWorld(true);
    const hp = hand.getWorldPosition(V()), mid = tB.RightHandMiddle1 ? tB.RightHandMiddle1.getWorldPosition(V()) : hp;
    const along = mid.clone().sub(hp).normalize();
    gun.position.copy(hp).lerp(mid, .7);
    const aimDir = st.aim ? V().copy(st.aim).sub(gun.position).normalize() : along;
    const dirG = along.clone().lerp(aimDir, st.aimK).lerp(V(0, 1, 0).addScaledVector(f0, .12).addScaledVector(r0, .22), st.blow * (1 - st.aimK)).normalize();
    let upG = up;
    if ((st.spinK || 0) > .001 && st.camPos) {
      // spin in the plane facing the camera, so the muzzle never sweeps toward the viewer; it ends pointing down for the holster
      const ax = V().copy(st.camPos).sub(gun.position).normalize();
      const u = V(0, -1, 0).addScaledVector(ax, ax.y).normalize(), v = ax.clone().cross(u);
      const phi0 = Math.atan2(dirG.dot(v), dirG.dot(u)), th = phi0 + st.spinE * (2 * Math.PI * 2 - phi0);
      const dS = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
      dirG.lerp(dS, st.spinK).normalize(); upG = ax;
    }
    const m = new THREE.Matrix4().lookAt(V(), dirG.clone().negate(), upG); gun.quaternion.setFromRotationMatrix(m);
    if (st.holster > .6) gun.position.add(V(0, -.12 * (st.holster - .6) / .4, 0));
    gun.updateMatrixWorld(true);
    // fedora follows the head
    gun.visible = st.point < .35 && (st.pointAimK || 0) < .35 && !st.gunHidden;   // holstered while pointing
    // cigar: between the left fingers, blended to the corner of the mouth
    cigar.visible = st.cigarOn > .5;
    if (cigar.visible) { tB.Head.updateMatrixWorld(true); const hq = tB.Head.getWorldQuaternion(Q());
      const pM = tB.Head.getWorldPosition(V()).add(mouthOff.p.clone().applyQuaternion(hq)), dM = mouthOff.d.clone().applyQuaternion(hq);
      const lh = tB.LeftHand.getWorldPosition(V()), i2 = (tB.LeftHandIndex2 || tB.LeftHand).getWorldPosition(V()), m2 = (tB.LeftHandMiddle2 || tB.LeftHand).getWorldPosition(V()), p1 = (tB.LeftHandPinky1 || tB.LeftHand).getWorldPosition(V()), x1 = (tB.LeftHandIndex1 || tB.LeftHand).getWorldPosition(V());
      const dH = x1.clone().sub(p1).normalize(), grip = i2.clone().lerp(m2, .5), pH = grip.clone().addScaledVector(dH, .05);   // mouth end out past the index finger
      offL.copy(pH).sub(lh);
      const k = st.cigarMouth * st.cigarMouth * (3 - 2 * st.cigarMouth);
      cigar.position.copy(pH).lerp(pM, k); cigar.quaternion.setFromUnitVectors(V(0, 0, 1), dH.clone().negate().lerp(dM, k).normalize());   // lit end away from the face
      const e = st.ember, on = Math.min(1, e * 8); emberM.color.setRGB(.16 + .84 * on * (.6 + .4 * e), .1 + on * (.08 + .3 * e), .07 * (1 - on) + .04 * on); glow.visible = on > .02; glow.material.opacity = on * (.25 + .75 * e); glow.scale.setScalar(.03 + .05 * e); cigar.updateMatrixWorld(true); }
    // lighter in the right fist, with a live flame
    lighter.visible = st.lightK > .02 || (st.lowerR || 0) > .02;
    if (lighter.visible) { const rh = tB.RightHand.getWorldPosition(V()), rm = (tB.RightHandMiddle1 || tB.RightHand).getWorldPosition(V()); lighter.position.copy(rh).lerp(rm, .75); lighter.quaternion.copy(tB.Head.getWorldQuaternion(Q()).identity()); lighter.rotation.y = st.yaw; lighter.updateMatrixWorld(true);
      offR.copy(flameTop.getWorldPosition(V())).sub(rh); }
    const fl = st.flame * (.85 + .15 * Math.sin(st.t * 37) * Math.sin(st.t * 23));
    flame.visible = fl > .01; if (flame.visible) { flame.position.copy(flameTop.getWorldPosition(V())).add(V(0, .012, 0)); flame.scale.set(.016 * fl, .032 * fl, 1); flame.material.opacity = fl; }
    flameLight.distance = (st.flameBoost || 1) > 1 ? 1.8 : .75; flameLight.intensity = 2.2 * (st.flameBoost || 1) * fl * (.8 + .2 * Math.sin(st.t * 51 + Math.sin(st.t * 13) * 3)); flameLight.position.copy(flame.position);
    hat.visible = hatOn;
    if (hatOn) { tB.Head.updateMatrixWorld(true); const hq = tB.Head.getWorldQuaternion(Q()), hp = tB.Head.getWorldPosition(V());
      hat.quaternion.copy(hq).multiply(hatOff.q); hat.position.copy(hp).add(hatOff.local.clone().applyQuaternion(hq)); hat.rotateX(-.06 + .12 * (st.hatTilt || 0)); hat.translateY(-.02 * (st.hatTilt || 0)); hat.updateMatrixWorld(true); }
  }
  /** frame-exact update for Remotion: set every clip time from the absolute time t (seconds), then evaluate.
   *  st.pointT = seconds since the pointing gesture began (drives the Point clip from 0.2 s). */
  function updateAt(t) {
    for (const k in act) {
      const a = act[k], d = a.getClip().duration;
      const ts = k === 'Walk' ? (st.speed > .05 ? st.speed / walkSpeed : .8) : 1;
      // Idle/Look/etc. are not seamless loops: a plain wrap snaps the pose (visible stutter). Play them forward and
      // back on a cosine so the pose never jumps and the speed never exceeds the clip's own. Walk is a clean cycle.
      a.time = k === 'Point' ? Math.min((st.pointFrom ?? .2) + (st.pointT || 0), d - .001)
        : k === 'Walk' ? (t * ts) % d
        : Math.min(d - .001, d * .5 * (1 - Math.cos(2 * t / d)));
    }
    st.pointStart = false;
    st.t = t;
    update(0);
  }
  const J = { mouth: () => { const hq = tB.Head.getWorldQuaternion(Q()); return tB.Head.getWorldPosition(V()).add(mouthOff.p.clone().applyQuaternion(hq)); }, tip: () => tipO.getWorldPosition(V()), head: () => tB.Head.getWorldPosition(V()), muzzle: () => muzzle.getWorldPosition(V()), chest: () => tB.Spine2.getWorldPosition(V()), bones: tB };
  return { root, gun, hat, props, st, update, updateAt, J, walkSpeed, height, setHat(v) { hatOn = v; } };
}
