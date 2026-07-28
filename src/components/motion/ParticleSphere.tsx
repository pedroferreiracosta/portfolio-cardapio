"use client";

// Adapted from Originkit's "Particle Sphere" (tested preview values: speed
// 13, cursorRadiusUI 40, sphereColor #205CED — kept as this component's
// defaults). Stripped of the Framer-only bits: the RenderTarget/canvas-mode
// branch (a zoom-probe resize loop that only matters inside the Framer
// editor canvas) and the CSS-variable token resolver (var(--x, fallback)
// parsing) — this always takes the plain ResizeObserver path and sphereColor
// is passed as a literal color. The rotation/cursor-repulsion/click-scatter
// physics are otherwise unchanged.
import { useEffect, useMemo, useRef } from "react";
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  InstancedBufferAttribute,
  SphereGeometry,
  MeshBasicMaterial,
  InstancedMesh,
  Matrix4,
  Group,
  Vector3,
  AdditiveBlending,
  type Material,
} from "three";

interface ParticleSphereProps {
  particlesCount?: number;
  particleScale?: number;
  speed?: number;
  smoothing?: number;
  scale?: number;
  stopOnHover?: boolean;
  rotationDirection?: "clockwise" | "anticlockwise";
  dragSpeed?: number;
  drag?: boolean;
  cursorOn?: boolean;
  cursorRadiusUI?: number;
  cursorStrengthUI?: number;
  clickForce?: number;
  sphereColor?: string;
  className?: string;
  style?: React.CSSProperties;
}

function parseColorToRgba(input: string | undefined): { r: number; g: number; b: number; a: number } {
  if (!input || input.trim() === "") return { r: 0, g: 0, b: 0, a: 0 };
  const str = input.trim();

  const rgbaMatch = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/i);
  if (rgbaMatch) {
    const r = Math.max(0, Math.min(255, parseFloat(rgbaMatch[1]))) / 255;
    const g = Math.max(0, Math.min(255, parseFloat(rgbaMatch[2]))) / 255;
    const b = Math.max(0, Math.min(255, parseFloat(rgbaMatch[3]))) / 255;
    const a = rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(rgbaMatch[4]))) : 1;
    return { r, g, b, a };
  }

  const hex = str.replace(/^#/, "");
  if (hex.length === 8) {
    return {
      r: parseInt(hex.slice(0, 2), 16) / 255,
      g: parseInt(hex.slice(2, 4), 16) / 255,
      b: parseInt(hex.slice(4, 6), 16) / 255,
      a: parseInt(hex.slice(6, 8), 16) / 255,
    };
  }
  if (hex.length === 6) {
    return {
      r: parseInt(hex.slice(0, 2), 16) / 255,
      g: parseInt(hex.slice(2, 4), 16) / 255,
      b: parseInt(hex.slice(4, 6), 16) / 255,
      a: 1,
    };
  }
  if (hex.length === 4) {
    return {
      r: parseInt(hex[0] + hex[0], 16) / 255,
      g: parseInt(hex[1] + hex[1], 16) / 255,
      b: parseInt(hex[2] + hex[2], 16) / 255,
      a: parseInt(hex[3] + hex[3], 16) / 255,
    };
  }
  if (hex.length === 3) {
    return {
      r: parseInt(hex[0] + hex[0], 16) / 255,
      g: parseInt(hex[1] + hex[1], 16) / 255,
      b: parseInt(hex[2] + hex[2], 16) / 255,
      a: 1,
    };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

function mapLinear(value: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  if (inMax === inMin) return outMin;
  const t = (value - inMin) / (inMax - inMin);
  return outMin + t * (outMax - outMin);
}

function mapSpeedUiToInternal(ui: number): number {
  return mapLinear(ui, 0.1, 1.0, 0.01, 0.05);
}
function mapScaleUiToMultiplier(ui: number): number {
  const clamped = Math.max(0, Math.min(1, ui));
  return mapLinear(clamped, 0, 1.0, 0.25, 1.25);
}
function mapParticleSizeUiToInternal(ui: number): number {
  const clamped = Math.max(0.1, Math.min(1, ui));
  return mapLinear(clamped, 0.1, 1.0, 0.01, 0.1);
}
function mapCursorStrengthUiToMultiplier(ui: number): number {
  const clamped = Math.max(0, Math.min(1, ui));
  return mapLinear(clamped, 0, 1.0, 0, 15);
}

const CURSOR_PHYSICS = {
  RETURN_FORCE: 0.015,
  FRICTION: 0.94,
} as const;

export function ParticleSphere({
  particlesCount = 10000,
  speed = 20,
  smoothing = 7,
  scale = 10,
  stopOnHover = false,
  rotationDirection = "clockwise",
  dragSpeed = 5,
  drag = true,
  particleScale = 4,
  cursorOn = true,
  cursorRadiusUI = 40,
  cursorStrengthUI = 10,
  clickForce = 5,
  sphereColor = "#205CED",
  className,
  style,
}: ParticleSphereProps) {
  const cursorConfig = {
    enabled: cursorOn,
    radius: cursorRadiusUI,
    strength: cursorStrengthUI,
    clickForce,
  };

  const speedN = speed / 10;
  const smoothingN = smoothing / 10;
  const scaleN = scale / 10;
  const dragN = dragSpeed / 10;
  const sizeN = particleScale / 10;
  const strengthN = cursorConfig.strength / 10;
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const cameraRef = useRef<PerspectiveCamera | null>(null);
  const rendererRef = useRef<WebGLRenderer | null>(null);
  const particlesRef = useRef<InstancedMesh | null>(null);
  const particlesGroupRef = useRef<Group | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const baseParticlePositionsRef = useRef<Vector3[]>([]);
  const particleDisplacementsRef = useRef<Vector3[]>([]);
  const particleScatterVelocitiesRef = useRef<Vector3[]>([]);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);

  const rotationSpeed = useMemo(() => {
    const baseSpeed = mapSpeedUiToInternal(speedN);
    return rotationDirection === "anticlockwise" ? -baseSpeed : baseSpeed;
  }, [speedN, rotationDirection]);

  const scaleMultiplier = useMemo(() => mapScaleUiToMultiplier(scaleN), [scaleN]);
  const particleSize = useMemo(() => mapParticleSizeUiToInternal(sizeN), [sizeN]);
  const cursorRadius = useMemo(() => Math.max(0, Math.min(600, cursorConfig.radius)), [cursorConfig.radius]);
  const cursorStrength = useMemo(() => mapCursorStrengthUiToMultiplier(strengthN), [strengthN]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const containerWidth = container.clientWidth || container.offsetWidth || 400;
    const containerHeight = container.clientHeight || container.offsetHeight || 400;

    // Was 2.5 (6.25x the container's pixel area) to give headroom against
    // clipping in the old Framer editor canvas; that overdraw was a real GPU
    // cost for a decorative element, so it's trimmed to just enough margin
    // to keep the sphere's rotation from clipping at its own bounding box.
    const canvasOverflowMultiplier = 1.3;
    const canvasWidth = containerWidth * canvasOverflowMultiplier;
    const canvasHeight = containerHeight * canvasOverflowMultiplier;

    const scene = new Scene();
    sceneRef.current = scene;

    const baseFOV = 50;
    const adjustedFOV =
      2 * Math.atan(Math.tan((baseFOV * Math.PI) / 180 / 2) * canvasOverflowMultiplier) * (180 / Math.PI);

    const camera = new PerspectiveCamera(adjustedFOV, canvasWidth / canvasHeight, 0.1, 1000);
    const baseCameraDistance = 3.0;
    const currentSphereRadius = 1.0 * scaleMultiplier;
    const cameraDistance = Math.max(baseCameraDistance, currentSphereRadius + 1.0);
    camera.position.z = cameraDistance;
    cameraRef.current = camera;

    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(canvasWidth, canvasHeight);
    const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    renderer.outputColorSpace = "srgb";
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    const offsetX = (canvasWidth - containerWidth) / 2;
    const offsetY = (canvasHeight - containerHeight) / 2;
    canvas.style.left = `-${offsetX}px`;
    canvas.style.top = `-${offsetY}px`;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    canvas.style.display = "block";
    container.appendChild(canvas);
    rendererRef.current = renderer;

    const vertices = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const baseSphereRadius = 1.0;
    const sphereRadius = baseSphereRadius * scaleMultiplier;

    baseParticlePositionsRef.current = [];
    particleDisplacementsRef.current = [];
    particleScatterVelocitiesRef.current = [];

    const sphereRgba = parseColorToRgba(sphereColor);
    const baseColorObj = { r: sphereRgba.r, g: sphereRgba.g, b: sphereRgba.b };
    const particleOpacity = sphereRgba.a;

    for (let i = 0; i < particlesCount; i++) {
      const y = 1 - (i / (particlesCount - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;

      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      const posX = x * sphereRadius;
      const posY = y * sphereRadius;
      const posZ = z * sphereRadius;
      vertices.push(posX, posY, posZ);

      baseParticlePositionsRef.current.push(new Vector3(posX, posY, posZ));
      particleDisplacementsRef.current.push(new Vector3(0, 0, 0));
      particleScatterVelocitiesRef.current.push(new Vector3(0, 0, 0));
    }

    // Only the sphere shape is exposed publicly (the source component's
    // shape option was already hardcoded to "sphere"), so the square/Points
    // rendering variant was dead code and has been dropped.
    const instRadius = particleSize * 0.15;
    const sphereGeometry = new SphereGeometry(instRadius, 8, 8);
    const sphereMaterial = new MeshBasicMaterial({
      color: 0xffffff,
      blending: AdditiveBlending,
      transparent: particleOpacity < 1,
      opacity: particleOpacity,
    });

    const particles = new InstancedMesh(sphereGeometry, sphereMaterial, particlesCount);

    const matrix = new Matrix4();
    for (let i = 0; i < particlesCount; i++) {
      const idx = i * 3;
      matrix.setPosition(vertices[idx], vertices[idx + 1], vertices[idx + 2]);
      particles.setMatrixAt(i, matrix);
    }
    particles.instanceMatrix.needsUpdate = true;

    const instanceColors = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount; i++) {
      const idx = i * 3;
      instanceColors[idx] = baseColorObj.r;
      instanceColors[idx + 1] = baseColorObj.g;
      instanceColors[idx + 2] = baseColorObj.b;
    }
    const instanceColorAttr = new InstancedBufferAttribute(instanceColors, 3);
    particles.instanceColor = instanceColorAttr;
    sphereMaterial.vertexColors = false;
    instanceColorAttr.needsUpdate = true;

    particlesRef.current = particles;

    const particlesGroup = new Group();
    particlesGroupRef.current = particlesGroup;
    particlesGroup.add(particles);
    scene.add(particlesGroup);

    const rotation = { x: 0, y: 0 };
    const targetRotation = { x: 0, y: 0 };
    const velocity = { x: 0, y: 0 };
    let isDragging = false;
    let isHovering = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let animationFrameId: number | null = null;

    let lastFrameTime = performance.now();
    const targetDeltaTime = 1000 / 60;

    const lerpFactor = smoothingN === 0 ? 1 : mapLinear(smoothingN, 0, 1, 0.4, 0.03);
    const velocityDecay = mapLinear(smoothingN, 0, 1, 0.7, 0.96);

    const animate = () => {
      animateCore();
    };

    const animateCore = () => {
      const now = performance.now();

      const deltaTime = now - lastFrameTime;
      lastFrameTime = now;
      const deltaFactor = deltaTime / targetDeltaTime;

      let needsRender = false;
      const threshold = 0.01;

      if (!isDragging && rotationSpeed !== 0 && (!stopOnHover || !isHovering)) {
        targetRotation.x += rotationSpeed * 0.1 * deltaFactor;
      }

      if (!isDragging && smoothingN > 0) {
        if (Math.abs(velocity.x) > threshold || Math.abs(velocity.y) > threshold) {
          targetRotation.x += velocity.x * deltaFactor;
          targetRotation.y += velocity.y * deltaFactor;
          targetRotation.y = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.y));
          const decayFactor = Math.pow(velocityDecay, deltaFactor);
          velocity.x *= decayFactor;
          velocity.y *= decayFactor;
        } else {
          velocity.x = 0;
          velocity.y = 0;
        }
      }

      const dx = targetRotation.x - rotation.x;
      const dy = targetRotation.y - rotation.y;

      if (Math.abs(dx) > threshold || Math.abs(dy) > threshold || rotationSpeed !== 0 || isDragging) {
        const timeLerpFactor = 1 - Math.pow(1 - lerpFactor, deltaFactor);
        rotation.x += dx * timeLerpFactor;
        rotation.y += dy * timeLerpFactor;
        rotation.y = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotation.y));
        needsRender = true;
      }

      particlesGroup.rotation.y = rotation.x;
      particlesGroup.rotation.x = rotation.y;
      particlesGroup.updateMatrixWorld(true);

      const currentContainerWidth = containerRef.current?.clientWidth || 400;
      const currentContainerHeight = containerRef.current?.clientHeight || 400;
      const currentCanvasWidth = currentContainerWidth * canvasOverflowMultiplier;
      const currentCanvasHeight = currentContainerHeight * canvasOverflowMultiplier;
      const currentCamera = cameraRef.current!;
      const cursorRadiusSquared = cursorRadius * cursorRadius;

      if (cursorConfig.enabled && baseParticlePositionsRef.current.length > 0) {
        for (let i = 0; i < baseParticlePositionsRef.current.length; i++) {
          const basePos = baseParticlePositionsRef.current[i];
          const displacement = particleDisplacementsRef.current[i];

          if (mouseRef.current) {
            const mouse = mouseRef.current;

            const currentLocalPos = new Vector3();
            currentLocalPos.copy(basePos);
            currentLocalPos.add(displacement);

            const worldPos = new Vector3();
            worldPos.copy(currentLocalPos);
            worldPos.applyMatrix4(particlesGroup.matrixWorld);

            const projected = worldPos.clone().project(currentCamera);
            const screenX = (projected.x * 0.5 + 0.5) * currentCanvasWidth;
            const screenY = (-projected.y * 0.5 + 0.5) * currentCanvasHeight;

            const dxs = mouse.x - screenX;
            const dys = mouse.y - screenY;
            const distanceSquared = dxs * dxs + dys * dys;

            if (distanceSquared < cursorRadiusSquared && distanceSquared > 0 && worldPos.z > 0) {
              const distance = Math.sqrt(distanceSquared);
              const force = (cursorRadius - distance) / cursorRadius;
              const angle = Math.atan2(dys, dxs);

              const cameraRight = new Vector3();
              const cameraUp = new Vector3();
              cameraRight.setFromMatrixColumn(currentCamera.matrixWorld, 0).normalize();
              cameraUp.setFromMatrixColumn(currentCamera.matrixWorld, 1).normalize();

              const repulsion2D = force * cursorStrength * speedN * deltaFactor;
              const repulsionX = -Math.cos(angle) * repulsion2D * 0.01;
              const repulsionY = Math.sin(angle) * repulsion2D * 0.01;

              const worldRepulsion = new Vector3();
              worldRepulsion.addScaledVector(cameraRight, repulsionX);
              worldRepulsion.addScaledVector(cameraUp, repulsionY);

              const localRepulsion = new Vector3();
              localRepulsion.copy(worldRepulsion);
              const inverseGroupMatrix = new Matrix4();
              inverseGroupMatrix.copy(particlesGroup.matrixWorld).invert();
              localRepulsion.applyMatrix4(inverseGroupMatrix);

              displacement.add(localRepulsion);
            }
          }

          const frictionFactor = Math.pow(CURSOR_PHYSICS.FRICTION, deltaFactor);
          const returnForce = CURSOR_PHYSICS.RETURN_FORCE * speedN * deltaFactor;
          displacement.multiplyScalar(frictionFactor);
          displacement.multiplyScalar(1 - returnForce);
        }
      }

      if (particleScatterVelocitiesRef.current.length > 0) {
        for (let i = 0; i < particleScatterVelocitiesRef.current.length; i++) {
          const scatterVelocity = particleScatterVelocitiesRef.current[i];
          const displacement = particleDisplacementsRef.current[i];

          displacement.addScaledVector(scatterVelocity, deltaFactor * 0.1);

          const scatterFriction = Math.pow(0.95, deltaFactor);
          scatterVelocity.multiplyScalar(scatterFriction);

          const scatterReturnForce = CURSOR_PHYSICS.RETURN_FORCE * speedN * deltaFactor;
          scatterVelocity.multiplyScalar(1 - scatterReturnForce);
        }
      }

      if (particlesRef.current) {
        const matrix = new Matrix4();

        for (let i = 0; i < baseParticlePositionsRef.current.length; i++) {
          const basePos = baseParticlePositionsRef.current[i];
          const displacement = particleDisplacementsRef.current[i];
          const finalPos = new Vector3();
          finalPos.copy(basePos);
          finalPos.add(displacement);
          matrix.setPosition(finalPos.x, finalPos.y, finalPos.z);
          particlesRef.current.setMatrixAt(i, matrix);
        }
        particlesRef.current.instanceMatrix.needsUpdate = true;
      }

      needsRender = true;

      if (needsRender || rotationSpeed !== 0 || isDragging) {
        renderer.render(scene, camera);
      }

      const hasVelocity = Math.abs(velocity.x) > threshold || Math.abs(velocity.y) > threshold;
      const hasLerpDelta = Math.abs(dx) > threshold || Math.abs(dy) > threshold;
      const hasCursorInteraction =
        cursorConfig.enabled &&
        particleDisplacementsRef.current.some(
          (disp) => Math.abs(disp.x) > threshold || Math.abs(disp.y) > threshold || Math.abs(disp.z) > threshold
        );
      const needsContinue =
        isDragging || rotationSpeed !== 0 || hasVelocity || hasLerpDelta || hasCursorInteraction;

      if (needsContinue) {
        animationFrameId = requestAnimationFrame(animate);
        animationFrameRef.current = animationFrameId;
      } else {
        animationFrameId = null;
        animationFrameRef.current = null;
      }
    };

    // Scrolled off-screen, the sphere still has an interactive canvas with a
    // live WebGL context — without this gate it keeps rendering every frame
    // even when nobody can see it, which is wasted GPU work that shows up as
    // jank elsewhere on the page (this sits alongside a full-page starfield
    // and, further down, the footer globe, so idle cost adds up).
    let isInView = true;

    const startAnimation = () => {
      if (!isInView) return;
      if (animationFrameId === null) {
        lastFrameTime = performance.now();
        animationFrameId = requestAnimationFrame(animate);
        animationFrameRef.current = animationFrameId;
      }
    };

    const stopAnimation = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
        animationFrameRef.current = null;
      }
    };

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView) {
          startAnimation();
        } else {
          stopAnimation();
        }
      },
      { threshold: 0 }
    );
    visibilityObserver.observe(container);

    startAnimation();

    const handleMouseDown = (event: MouseEvent) => {
      if (!drag) return;
      isDragging = true;
      velocity.x = 0;
      velocity.y = 0;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;
      startAnimation();

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const sensitivity = mapLinear(dragN, 0, 1, 0.001, 0.02);
        const dxm = moveEvent.clientX - lastMouseX;
        const dym = moveEvent.clientY - lastMouseY;

        targetRotation.x += dxm * sensitivity;
        targetRotation.y += dym * sensitivity;
        targetRotation.y = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotation.y));

        velocity.x = dxm * sensitivity * 0.3;
        velocity.y = dym * sensitivity * 0.3;

        lastMouseX = moveEvent.clientX;
        lastMouseY = moveEvent.clientY;
      };

      const handleMouseUp = () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
        isDragging = false;
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    };

    if (drag) {
      canvas.addEventListener("mousedown", handleMouseDown);
    }

    const handleMouseMoveHover = (event: MouseEvent) => {
      if (!stopOnHover) return;
      const containerRect = container.getBoundingClientRect();
      const mouseX = event.clientX - containerRect.left;
      const mouseY = event.clientY - containerRect.top;
      isHovering = mouseX >= 0 && mouseX <= containerRect.width && mouseY >= 0 && mouseY <= containerRect.height;
    };

    if (stopOnHover) {
      canvas.addEventListener("mousemove", handleMouseMoveHover);
    }

    const handleMouseMoveCursor = (event: MouseEvent) => {
      const containerRect = container.getBoundingClientRect();
      const mouseXInContainer = event.clientX - containerRect.left;
      const mouseYInContainer = event.clientY - containerRect.top;
      if (
        mouseXInContainer >= 0 &&
        mouseXInContainer <= containerRect.width &&
        mouseYInContainer >= 0 &&
        mouseYInContainer <= containerRect.height
      ) {
        mouseRef.current = { x: mouseXInContainer + offsetX, y: mouseYInContainer + offsetY };
        startAnimation();
      } else {
        mouseRef.current = null;
      }
    };

    const handleMouseLeaveCursor = () => {
      mouseRef.current = null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      event.preventDefault();
      const containerRect = container.getBoundingClientRect();
      const touch = event.touches[0];
      if (touch) {
        const touchXInContainer = touch.clientX - containerRect.left;
        const touchYInContainer = touch.clientY - containerRect.top;
        if (
          touchXInContainer >= 0 &&
          touchXInContainer <= containerRect.width &&
          touchYInContainer >= 0 &&
          touchYInContainer <= containerRect.height
        ) {
          mouseRef.current = { x: touchXInContainer + offsetX, y: touchYInContainer + offsetY };
          startAnimation();
        } else {
          mouseRef.current = null;
        }
      }
    };

    const handleTouchEnd = () => {
      mouseRef.current = null;
    };

    const handleClick = (event: MouseEvent) => {
      if (!cursorConfig.enabled || !cursorConfig.clickForce) return;

      particlesGroup.updateMatrixWorld(true);

      const containerRect = container.getBoundingClientRect();
      const clickX = event.clientX - containerRect.left + offsetX;
      const clickY = event.clientY - containerRect.top + offsetY;
      const cursorRadiusSquared = cursorRadius * cursorRadius;
      const clickForceValue = cursorConfig.clickForce || 10;

      const clickContainerWidth = containerRef.current?.clientWidth || 400;
      const clickContainerHeight = containerRef.current?.clientHeight || 400;
      const clickCanvasWidth = clickContainerWidth * canvasOverflowMultiplier;
      const clickCanvasHeight = clickContainerHeight * canvasOverflowMultiplier;
      const currentCamera = cameraRef.current!;

      const ndcX = (clickX / clickCanvasWidth) * 2 - 1;
      const ndcY = 1 - (clickY / clickCanvasHeight) * 2;

      const clickRay = new Vector3(ndcX, ndcY, 0.5);
      clickRay.unproject(currentCamera);

      const cameraWorldPos = new Vector3();
      cameraWorldPos.setFromMatrixPosition(currentCamera.matrixWorld);

      const clickDirection = new Vector3();
      clickDirection.subVectors(clickRay, cameraWorldPos).normalize();

      const sphereCenter = new Vector3(0, 0, 0);
      const cameraToCenter = new Vector3();
      cameraToCenter.subVectors(sphereCenter, cameraWorldPos);
      const sphereDistance = cameraToCenter.length();
      const clickWorldPos = new Vector3();
      clickWorldPos.copy(cameraWorldPos);
      clickWorldPos.addScaledVector(clickDirection, sphereDistance);

      for (let i = 0; i < baseParticlePositionsRef.current.length; i++) {
        const basePos = baseParticlePositionsRef.current[i];
        const displacement = particleDisplacementsRef.current[i];
        const scatterVelocity = particleScatterVelocitiesRef.current[i];

        const currentLocalPos = new Vector3();
        currentLocalPos.copy(basePos);
        currentLocalPos.add(displacement);

        const worldPos = new Vector3();
        worldPos.copy(currentLocalPos);
        worldPos.applyMatrix4(particlesGroup.matrixWorld);

        const projected = worldPos.clone().project(currentCamera);
        const screenX = (projected.x * 0.5 + 0.5) * clickCanvasWidth;
        const screenY = (-projected.y * 0.5 + 0.5) * clickCanvasHeight;

        const dxc = clickX - screenX;
        const dyc = clickY - screenY;
        const distanceSquared = dxc * dxc + dyc * dyc;

        if (distanceSquared < cursorRadiusSquared && distanceSquared > 0) {
          const screenDistance = Math.sqrt(distanceSquared);
          const force = ((cursorRadius - screenDistance) / cursorRadius) * clickForceValue;

          const radialDirection = new Vector3();
          radialDirection.subVectors(worldPos, clickWorldPos);
          const radialDistance = radialDirection.length();

          if (radialDistance > 0.001) {
            radialDirection.normalize();

            const scatterMagnitude = force * 0.5;
            const worldScatter = new Vector3();
            worldScatter.copy(radialDirection);
            worldScatter.multiplyScalar(scatterMagnitude);

            const localScatter = new Vector3();
            localScatter.copy(worldScatter);
            const inverseGroupMatrix = new Matrix4();
            inverseGroupMatrix.copy(particlesGroup.matrixWorld).invert();
            localScatter.applyMatrix4(inverseGroupMatrix);

            scatterVelocity.add(localScatter);
          }
        }
      }

      startAnimation();
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (!cursorConfig.enabled || !cursorConfig.clickForce) return;

      event.preventDefault();

      particlesGroup.updateMatrixWorld(true);

      const containerRect = container.getBoundingClientRect();
      const touch = event.touches[0];
      if (!touch) return;

      const touchX = touch.clientX - containerRect.left + offsetX;
      const touchY = touch.clientY - containerRect.top + offsetY;
      const cursorRadiusSquared = cursorRadius * cursorRadius;
      const clickForceValue = cursorConfig.clickForce || 10;

      const touchContainerWidth = containerRef.current?.clientWidth || 400;
      const touchContainerHeight = containerRef.current?.clientHeight || 400;
      const touchCanvasWidth = touchContainerWidth * canvasOverflowMultiplier;
      const touchCanvasHeight = touchContainerHeight * canvasOverflowMultiplier;
      const currentCamera = cameraRef.current!;

      const ndcX = (touchX / touchCanvasWidth) * 2 - 1;
      const ndcY = 1 - (touchY / touchCanvasHeight) * 2;

      const touchRay = new Vector3(ndcX, ndcY, 0.5);
      touchRay.unproject(currentCamera);

      const cameraWorldPos = new Vector3();
      cameraWorldPos.setFromMatrixPosition(currentCamera.matrixWorld);

      const touchDirection = new Vector3();
      touchDirection.subVectors(touchRay, cameraWorldPos).normalize();

      const sphereCenter = new Vector3(0, 0, 0);
      const cameraToCenter = new Vector3();
      cameraToCenter.subVectors(sphereCenter, cameraWorldPos);
      const sphereDistance = cameraToCenter.length();
      const touchWorldPos = new Vector3();
      touchWorldPos.copy(cameraWorldPos);
      touchWorldPos.addScaledVector(touchDirection, sphereDistance);

      for (let i = 0; i < baseParticlePositionsRef.current.length; i++) {
        const basePos = baseParticlePositionsRef.current[i];
        const displacement = particleDisplacementsRef.current[i];
        const scatterVelocity = particleScatterVelocitiesRef.current[i];

        const currentLocalPos = new Vector3();
        currentLocalPos.copy(basePos);
        currentLocalPos.add(displacement);

        const worldPos = new Vector3();
        worldPos.copy(currentLocalPos);
        worldPos.applyMatrix4(particlesGroup.matrixWorld);

        const projected = worldPos.clone().project(currentCamera);
        const screenX = (projected.x * 0.5 + 0.5) * touchCanvasWidth;
        const screenY = (-projected.y * 0.5 + 0.5) * touchCanvasHeight;

        const dxt = touchX - screenX;
        const dyt = touchY - screenY;
        const distanceSquared = dxt * dxt + dyt * dyt;

        if (distanceSquared < cursorRadiusSquared && distanceSquared > 0) {
          const screenDistance = Math.sqrt(distanceSquared);
          const force = ((cursorRadius - screenDistance) / cursorRadius) * clickForceValue;

          const radialDirection = new Vector3();
          radialDirection.subVectors(worldPos, touchWorldPos);
          const radialDistance = radialDirection.length();

          if (radialDistance > 0.001) {
            radialDirection.normalize();

            const scatterMagnitude = force * 0.5;
            const worldScatter = new Vector3();
            worldScatter.copy(radialDirection);
            worldScatter.multiplyScalar(scatterMagnitude);

            const localScatter = new Vector3();
            localScatter.copy(worldScatter);
            const inverseGroupMatrix = new Matrix4();
            inverseGroupMatrix.copy(particlesGroup.matrixWorld).invert();
            localScatter.applyMatrix4(inverseGroupMatrix);

            scatterVelocity.add(localScatter);
          }
        }
      }

      startAnimation();
    };

    if (cursorConfig.enabled) {
      canvas.addEventListener("mousemove", handleMouseMoveCursor);
      canvas.addEventListener("mouseleave", handleMouseLeaveCursor);
      canvas.addEventListener("click", handleClick);
      canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
      canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
      canvas.addEventListener("touchend", handleTouchEnd);
      canvas.addEventListener("touchcancel", handleTouchEnd);
    }

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;

      const newWidth = containerRef.current.clientWidth || containerRef.current.offsetWidth || 400;
      const newHeight = containerRef.current.clientHeight || containerRef.current.offsetHeight || 400;

      const newCanvasWidth = newWidth * canvasOverflowMultiplier;
      const newCanvasHeight = newHeight * canvasOverflowMultiplier;
      const newOffsetX = (newCanvasWidth - newWidth) / 2;
      const newOffsetY = (newCanvasHeight - newHeight) / 2;

      cameraRef.current.aspect = newCanvasWidth / newCanvasHeight;
      cameraRef.current.updateProjectionMatrix();

      const baseDistance = 3.0;
      const sphereRadiusNow = 1.0 * scaleMultiplier;
      const distance = Math.max(baseDistance, sphereRadiusNow + 1.0);
      cameraRef.current.position.z = distance;

      rendererRef.current.setSize(newCanvasWidth, newCanvasHeight);
      const canvasEl = rendererRef.current.domElement;
      canvasEl.style.left = `-${newOffsetX}px`;
      canvasEl.style.top = `-${newOffsetY}px`;
      canvasEl.style.width = `${newCanvasWidth}px`;
      canvasEl.style.height = `${newCanvasHeight}px`;

      rendererRef.current.render(sceneRef.current!, cameraRef.current);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);
    window.addEventListener("resize", handleResize);

    return () => {
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (drag) {
        canvas.removeEventListener("mousedown", handleMouseDown);
      }
      if (stopOnHover) {
        canvas.removeEventListener("mousemove", handleMouseMoveHover);
      }
      if (cursorConfig.enabled) {
        canvas.removeEventListener("mousemove", handleMouseMoveCursor);
        canvas.removeEventListener("mouseleave", handleMouseLeaveCursor);
        canvas.removeEventListener("click", handleClick);
        canvas.removeEventListener("touchmove", handleTouchMove);
        canvas.removeEventListener("touchstart", handleTouchStart);
        canvas.removeEventListener("touchend", handleTouchEnd);
        canvas.removeEventListener("touchcancel", handleTouchEnd);
      }
      if (rendererRef.current) {
        rendererRef.current.dispose();
        if (containerRef.current && canvas.parentNode) {
          containerRef.current.removeChild(canvas);
        }
      }
      if (particlesRef.current) {
        if (particlesRef.current.geometry) {
          particlesRef.current.geometry.dispose();
        }
        if (particlesRef.current.material) {
          if (Array.isArray(particlesRef.current.material)) {
            particlesRef.current.material.forEach((mat: Material) => mat.dispose());
          } else {
            particlesRef.current.material.dispose();
          }
        }
      }
    };
  }, [
    particlesCount,
    speed,
    smoothing,
    scale,
    stopOnHover,
    rotationDirection,
    dragSpeed,
    drag,
    particleScale,
    cursorOn,
    clickForce,
    cursorRadius,
    cursorStrength,
    sphereColor,
    rotationSpeed,
    scaleMultiplier,
    particleSize,
  ]);

  const containerStyle: React.CSSProperties = {
    ...style,
    position: "relative",
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  };

  return (
    <div style={containerStyle} className={className}>
      <div ref={containerRef} style={{ width: "100%", height: "100%", position: "relative", overflow: "visible" }} />
    </div>
  );
}
