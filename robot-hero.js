import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;

const PALETTE = {
  shell: 0xe9f4fb,
  shellDark: 0x122033,
  trim: 0x0b1424,
  accent: 0x22d3ee,
  accentWarm: 0xfacc15,
  glow: 0x67e8f9,
  visor: 0x0a1626,
};

/**
 * Minimal rounded-box shape — no addon dependency.
 * Builds a body from a center box plus 6 thin slab pieces with bevelled spheres at the corners.
 * For visual fidelity we keep it simple: scaled BoxGeometry with material that reads as soft.
 * If we really need rounded edges, we use ShapeGeometry + extrude — but for a small hero figure
 * a plain BoxGeometry with good lighting is more than enough.
 */
function panel(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function createRobot() {
  const root = new THREE.Group();

  const shellMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.shell,
    metalness: 0.4,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.14,
    sheen: 0.5,
    sheenColor: new THREE.Color(0x88c5d6),
    reflectivity: 0.6,
  });

  const darkPanelMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.shellDark,
    metalness: 0.6,
    roughness: 0.4,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  });

  const trimMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.trim,
    metalness: 0.5,
    roughness: 0.5,
  });

  const accentMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.accent,
    metalness: 0.4,
    roughness: 0.28,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
  });

  const warmAccentMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.accentWarm,
    metalness: 0.5,
    roughness: 0.34,
    emissive: 0xb45309,
    emissiveIntensity: 0.2,
  });

  const glowMaterial = new THREE.MeshStandardMaterial({
    color: 0xe0fbff,
    emissive: PALETTE.glow,
    emissiveIntensity: 1.6,
    metalness: 0.05,
    roughness: 0.2,
  });

  const visorMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.visor,
    metalness: 0.85,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });

  // Torso
  const body = panel(1.55, 1.85, 0.98, shellMaterial);
  body.position.y = 0.22;
  root.add(body);

  // Chest dark panel
  const torsoPanel = panel(1.05, 1.18, 0.06, darkPanelMaterial);
  torsoPanel.position.set(0, 0.22, 0.5);
  root.add(torsoPanel);

  // Heart light
  const heart = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), glowMaterial);
  heart.position.set(0, 0.6, 0.535);
  root.add(heart);

  // Chest lines
  const chestLineA = panel(0.55, 0.04, 0.02, accentMaterial);
  chestLineA.position.set(0, 0.32, 0.535);
  root.add(chestLineA);

  const chestLineB = panel(0.34, 0.04, 0.02, warmAccentMaterial);
  chestLineB.position.set(-0.1, 0.18, 0.535);
  root.add(chestLineB);

  const chestLineC = panel(0.22, 0.04, 0.02, accentMaterial);
  chestLineC.position.set(0.18, 0.04, 0.535);
  root.add(chestLineC);

  // Shoulder rig
  const shoulderRig = panel(1.86, 0.34, 0.7, darkPanelMaterial);
  shoulderRig.position.set(0, 1.04, 0);
  root.add(shoulderRig);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 24), trimMaterial);
  neck.position.y = 1.32;
  root.add(neck);

  // Head group
  const head = new THREE.Group();
  head.position.y = 1.82;
  root.add(head);

  const headMesh = panel(1.32, 1.08, 1.1, shellMaterial);
  head.add(headMesh);

  // Top accent stripe
  const headTopAccent = panel(1.06, 0.06, 0.86, accentMaterial);
  headTopAccent.position.y = 0.56;
  head.add(headTopAccent);

  // Visor (dark glossy face)
  const visor = panel(1.04, 0.5, 0.06, visorMaterial);
  visor.position.set(0, 0.12, 0.56);
  head.add(visor);

  // Eyes group (so we can scale on blink)
  const eyes = new THREE.Group();
  eyes.position.set(0, 0.12, 0.595);
  head.add(eyes);

  const eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 24), glowMaterial);
  eyeLeft.position.x = -0.21;
  eyes.add(eyeLeft);

  const eyeRight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 24), glowMaterial);
  eyeRight.position.x = 0.21;
  eyes.add(eyeRight);

  // Cheeks (warm dots)
  const cheekLeft = new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), warmAccentMaterial);
  cheekLeft.position.set(-0.42, -0.12, 0.56);
  head.add(cheekLeft);

  const cheekRight = new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), warmAccentMaterial);
  cheekRight.position.set(0.42, -0.12, 0.56);
  head.add(cheekRight);

  // Mouth
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.02), accentMaterial);
  mouth.position.set(0, -0.22, 0.56);
  head.add(mouth);

  // Side "ear" caps
  const earLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 24), darkPanelMaterial);
  earLeft.rotation.z = Math.PI / 2;
  earLeft.position.set(-0.7, 0.04, 0);
  head.add(earLeft);

  const earLeftAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 24), accentMaterial);
  earLeftAccent.rotation.z = Math.PI / 2;
  earLeftAccent.position.set(-0.74, 0.04, 0);
  head.add(earLeftAccent);

  const earRight = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 24), darkPanelMaterial);
  earRight.rotation.z = Math.PI / 2;
  earRight.position.set(0.7, 0.04, 0);
  head.add(earRight);

  const earRightAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 24), accentMaterial);
  earRightAccent.rotation.z = Math.PI / 2;
  earRightAccent.position.set(0.74, 0.04, 0);
  head.add(earRightAccent);

  // Antenna
  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(0, 0.54, 0);
  head.add(antennaPivot);

  const antennaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 16), trimMaterial);
  antennaBase.position.y = 0.04;
  antennaPivot.add(antennaBase);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 16), trimMaterial);
  antenna.position.y = 0.28;
  antennaPivot.add(antenna);

  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 20), glowMaterial);
  antennaTip.position.y = 0.54;
  antennaPivot.add(antennaTip);

  // Arms
  const buildArm = (sign) => {
    const arm = new THREE.Group();
    arm.position.set(0.92 * sign, 0.92, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 20), darkPanelMaterial);
    arm.add(shoulder);

    const upperArm = panel(0.32, 0.86, 0.34, shellMaterial);
    upperArm.position.y = -0.5;
    arm.add(upperArm);

    // Forearm + hand pivot at the elbow so the arm can bend (used by the wave).
    const lower = new THREE.Group();
    lower.position.y = -0.92;
    arm.add(lower);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 18), accentMaterial);
    lower.add(elbow);

    const forearm = panel(0.28, 0.5, 0.3, shellMaterial);
    forearm.position.y = -0.26;
    lower.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.2, 22, 22), darkPanelMaterial);
    hand.position.y = -0.58;
    lower.add(hand);

    const handAccent = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 18), glowMaterial);
    handAccent.position.set(0, -0.58, 0.18);
    lower.add(handAccent);

    return { arm, lower };
  };

  const { arm: leftArm } = buildArm(-1);
  root.add(leftArm);

  const { arm: rightArm, lower: rightForearm } = buildArm(1);
  root.add(rightArm);

  // Hip bar
  const hipBar = panel(1.2, 0.22, 0.78, darkPanelMaterial);
  hipBar.position.y = -0.74;
  root.add(hipBar);

  // Legs
  const buildLeg = (sign) => {
    const leg = new THREE.Group();
    leg.position.set(0.36 * sign, -0.94, 0);

    const upper = panel(0.4, 0.8, 0.4, shellMaterial);
    upper.position.y = -0.18;
    leg.add(upper);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 18), accentMaterial);
    knee.position.y = -0.6;
    leg.add(knee);

    const shin = panel(0.36, 0.46, 0.36, shellMaterial);
    shin.position.y = -0.86;
    leg.add(shin);

    const foot = panel(0.52, 0.18, 0.78, trimMaterial);
    foot.position.set(0, -1.16, 0.08);
    leg.add(foot);

    return leg;
  };

  root.add(buildLeg(-1));
  root.add(buildLeg(1));

  root.scale.setScalar(1.02);

  return {
    root,
    head,
    eyes,
    eyeLeft,
    eyeRight,
    antennaPivot,
    antennaTip,
    leftArm,
    rightArm,
    rightForearm,
    heart,
    cheekLeft,
    cheekRight,
    mouth,
  };
}

function createPlatform() {
  const platform = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.82, 2.04, 0.28, 64),
    new THREE.MeshStandardMaterial({
      color: 0x0b1424,
      metalness: 0.6,
      roughness: 0.5,
    }),
  );
  base.position.y = -2.32;
  platform.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.04, 18, 96),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
      metalness: 0.1,
      roughness: 0.25,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -2.18;
  platform.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.022, 16, 80),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.9,
      metalness: 0.1,
      roughness: 0.3,
    }),
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = -2.16;
  platform.add(innerRing);

  return { platform, ring, innerRing };
}

export function initRobotHero(host) {
  if (!host || host.dataset.robotReady === "true" || !window.WebGLRenderingContext) {
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.className = "robot-hero-canvas";
  canvas.setAttribute("aria-label", "Interactive 3D robot — drag to rotate, click to wave");
  canvas.style.touchAction = "none";
  host.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    canvas.remove();
    throw error;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.2, 7.6);

  const ambient = new THREE.AmbientLight(0xc8e8ff, 0.9);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
  keyLight.position.set(3.2, 4.6, 4.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.1);
  rimLight.position.set(-3.8, 1.6, -2.6);
  scene.add(rimLight);

  const warmFill = new THREE.PointLight(0xfacc15, 6, 12, 2);
  warmFill.position.set(2.6, -1.4, 3.2);
  scene.add(warmFill);

  const fillLight = new THREE.PointLight(0x6366f1, 10, 10, 2);
  fillLight.position.set(-2.4, 1.2, 3.2);
  scene.add(fillLight);

  const stage = new THREE.Group();
  stage.rotation.x = -0.05;
  stage.position.y = 0.1;
  stage.scale.setScalar(0.78);
  scene.add(stage);

  const robot = createRobot();
  const platform = createPlatform();
  stage.add(robot.root);
  stage.add(platform.platform);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const pointer = {
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    inside: false,
  };

  const drag = {
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    rotX: 0,
    rotY: 0,
    velX: 0,
    velY: 0,
    pointerId: null,
    moved: false,
  };

  let waveTimer = 0;
  let waveElapsed = 0;
  let bounce = 0;
  let hoverStrength = 0;

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) {
      return;
    }
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  const setCursor = (value) => {
    canvas.style.cursor = value;
  };
  setCursor("grab");

  // Global pointer move so eyes follow even outside the canvas.
  window.addEventListener("pointermove", (event) => {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    pointer.targetX = clamp((event.clientX - cx) / (rect.width * 1.8), -1, 1);
    pointer.targetY = clamp((event.clientY - cy) / (rect.height * 1.8), -1, 1);
  });

  canvas.addEventListener("pointerenter", () => {
    pointer.inside = true;
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
  });

  canvas.addEventListener("pointerdown", (event) => {
    drag.active = true;
    drag.startX = event.clientX;
    drag.startY = event.clientY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.velX = 0;
    drag.velY = 0;
    drag.pointerId = event.pointerId;
    drag.moved = false;
    setCursor("grabbing");
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (_) {
      /* noop */
    }
    event.preventDefault();
  });

  // True when the pointer is outside the round robot frame (the shell clips to a circle).
  const outsideCircle = (event) => {
    const rect = host.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) / 2;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    return dx * dx + dy * dy > radius * radius;
  };

  canvas.addEventListener("pointermove", (event) => {
    if (!drag.active) return;
    // Stop dragging once the pointer leaves the circle, or if the button was released
    // somewhere we never heard about (e.g. outside the window).
    if (outsideCircle(event) || (event.pointerType === "mouse" && event.buttons === 0)) {
      endDrag(event);
      return;
    }
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.rotY += dx * 0.0095;
    drag.rotX += dy * 0.006;
    drag.rotX = clamp(drag.rotX, -0.6, 0.6);
    drag.velX = dx * 0.0095;
    drag.velY = dy * 0.006;
    if (Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 4) {
      drag.moved = true;
    }
  });

  function endDrag(event) {
    if (!drag.active) return;
    drag.active = false;
    setCursor("grab");
    try {
      if (event && drag.pointerId != null) {
        canvas.releasePointerCapture(drag.pointerId);
      }
    } catch (_) {
      /* noop */
    }
    drag.pointerId = null;
  }

  canvas.addEventListener("pointerup", (event) => {
    const wasDrag = drag.moved;
    endDrag(event);
    if (!wasDrag) {
      if (waveTimer <= 0) waveElapsed = 0;
      waveTimer = 1.6;
      bounce = 0.45;
    }
  });

  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("blur", () => endDrag());

  canvas.addEventListener("dblclick", () => {
    if (waveTimer <= 0) waveElapsed = 0;
    waveTimer = 2.4;
    bounce = 0.7;
  });

  const clock = new THREE.Clock();

  let frameId = 0;
  let onScreen = true;
  let lastRotY = 0;
  const TAU = Math.PI * 2;

  const animate = () => {
    // getDelta() also advances elapsedTime. (Calling getElapsedTime() first made dt ~0,
    // so the wave timer never ran down and the arm stayed raised after the first click.)
    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;
    const motionScale = reducedMotion.matches ? 0.3 : 1;

    pointer.x = lerp(pointer.x, pointer.targetX, 0.08);
    pointer.y = lerp(pointer.y, pointer.targetY, 0.08);

    if (!drag.active) {
      drag.rotY += drag.velX;
      drag.rotX += drag.velY;
      drag.rotX = clamp(drag.rotX, -0.6, 0.6);
      drag.velX *= 0.93;
      drag.velY *= 0.93;
    }

    // How far the body turned this frame (0 while the robot is held still).
    const spinStep = drag.rotY - lastRotY;
    // Keep the body angle within one turn; a full turn looks identical, and an
    // unbounded angle is what let the head drift until it faced backwards.
    if (Math.abs(drag.rotY) > Math.PI) {
      drag.rotY = ((drag.rotY + Math.PI) % TAU + TAU) % TAU - Math.PI;
    }
    lastRotY = drag.rotY;

    hoverStrength = lerp(hoverStrength, pointer.inside ? 1 : 0, 0.08);

    waveTimer = Math.max(0, waveTimer - dt);
    bounce *= 0.92;

    const idleSpin = (drag.active || Math.abs(drag.velX) > 0.001)
      ? 0
      : Math.sin(elapsed * 0.45) * 0.18 * motionScale;

    robot.root.rotation.y = drag.rotY + idleSpin + pointer.x * 0.18;
    robot.root.rotation.x = drag.rotX - 0.04 + pointer.y * 0.08;
    robot.root.position.y = Math.sin(elapsed * 1.6) * 0.08 * motionScale + bounce;

    // Head lags slightly behind the spin, capped so it can never turn around.
    const headYaw = clamp(pointer.x * 0.55 - spinStep * 8, -0.7, 0.7);
    const headPitch = -pointer.y * 0.32 - drag.rotX * 0.2;
    robot.head.rotation.y = lerp(robot.head.rotation.y, headYaw, 0.12);
    robot.head.rotation.x = lerp(robot.head.rotation.x, headPitch, 0.12);
    robot.head.rotation.z = Math.sin(elapsed * 0.7) * 0.04 * motionScale;

    const eyeX = pointer.x * 0.04;
    const eyeY = -pointer.y * 0.025;
    robot.eyeLeft.position.x = -0.21 + eyeX;
    robot.eyeRight.position.x = 0.21 + eyeX;
    robot.eyeLeft.position.y = eyeY;
    robot.eyeRight.position.y = eyeY;

    const blinkPhase = (elapsed * 0.6) % 5;
    const blinking = blinkPhase > 4.82;
    robot.eyes.scale.y = blinking ? 0.1 : 1;

    const targetMouthScale = 1 + hoverStrength * 0.4;
    robot.mouth.scale.x = lerp(robot.mouth.scale.x, targetMouthScale, 0.12);
    robot.cheekLeft.scale.setScalar(lerp(robot.cheekLeft.scale.x, 1 + hoverStrength * 0.3, 0.1));
    robot.cheekRight.scale.setScalar(lerp(robot.cheekRight.scale.x, 1 + hoverStrength * 0.3, 0.1));

    robot.leftArm.rotation.z = -0.18 + Math.sin(elapsed * 1.3) * 0.05 * motionScale;
    robot.leftArm.rotation.x = Math.sin(elapsed * 0.9) * 0.04 * motionScale;

    // Wave: lift the upper arm out to the side (positive z swings the right arm
    // outward), bend the forearm up at the elbow, and swing only the forearm.
    // Keeps the hand outside the body and inside the round frame.
    if (waveTimer > 0) {
      waveElapsed += dt;
      const swing = Math.sin(waveElapsed * 9);
      robot.rightArm.rotation.z = lerp(robot.rightArm.rotation.z, 1.1 + swing * 0.06, 0.18);
      robot.rightArm.rotation.x = lerp(robot.rightArm.rotation.x, 0, 0.18);
      robot.rightForearm.rotation.z = lerp(robot.rightForearm.rotation.z, 1.55 + swing * 0.4, 0.22);
    } else {
      robot.rightArm.rotation.z = lerp(robot.rightArm.rotation.z, 0.18 + Math.sin(elapsed * 1.6) * 0.06 * motionScale, 0.1);
      robot.rightArm.rotation.x = lerp(robot.rightArm.rotation.x, Math.sin(elapsed * 1.1) * 0.05 * motionScale, 0.1);
      robot.rightForearm.rotation.z = lerp(robot.rightForearm.rotation.z, 0, 0.12);
    }

    const wobbleSpeed = drag.active ? 5 : 2.4;
    robot.antennaPivot.rotation.z = Math.sin(elapsed * wobbleSpeed) * (0.08 + hoverStrength * 0.12) * motionScale;
    robot.antennaPivot.rotation.x = Math.cos(elapsed * wobbleSpeed * 0.85) * 0.05 * motionScale;

    const pulse = 0.7 + Math.sin(elapsed * 2.6) * 0.3;
    robot.antennaTip.material.emissiveIntensity = pulse * 1.6;
    robot.heart.material.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.6) * 0.4;

    platform.ring.rotation.z += 0.012 * motionScale;
    platform.innerRing.rotation.z -= 0.02 * motionScale;

    renderer.render(scene, camera);
    frameId = window.requestAnimationFrame(animate);
  };

  // Only animate while the robot is visible and the tab is in the foreground.
  const syncRunning = () => {
    const shouldRun = onScreen && document.visibilityState === "visible";
    if (shouldRun && !frameId) {
      clock.getDelta(); // drop the paused gap so motion resumes smoothly
      frameId = window.requestAnimationFrame(animate);
    } else if (!shouldRun && frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncRunning();
    }).observe(host);
  }
  document.addEventListener("visibilitychange", syncRunning);

  host.classList.add("robot-ready");
  host.dataset.robotReady = "true";
  clock.getDelta();
  frameId = window.requestAnimationFrame(animate);
}
