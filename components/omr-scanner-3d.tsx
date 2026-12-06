'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTheme } from '../lib/theme-context';

type CameraPreset = 'perspective' | 'deskew' | 'layers';

interface BubbleMarkerMeta {
  qIndex: number;
  x: number; // local sheet 3D x
  y: number; // local sheet 3D y
  status: 'ok' | 'review';
}

const SHEET_W = 2.42;
const SHEET_H = 3.42;

/**
 * Generates an ultra-crisp 1024x1448 physical A4 OMR answer sheet texture
 * plus the exact 3D local coordinates of every marked bubble for laser lock-on.
 */
function buildOmrSheetTexture(): {
  texture: THREE.CanvasTexture;
  markers: BubbleMarkerMeta[];
} {
  const W = 1024;
  const H = 1448;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Tactile warm-white archival paper background
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, W, H);

  // Ultra-subtle paper weave lines
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.025)';
  ctx.lineWidth = 1;
  for (let y = 24; y < H; y += 28) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(W - 24, y);
    ctx.stroke();
  }

  // Outer precision border
  ctx.strokeStyle = '#D6CFC4';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  // 4 Solid Corner Fiducial Alignment Anchors
  const drawFiducial = (cx: number, cy: number) => {
    ctx.fillStyle = '#141312';
    ctx.fillRect(cx - 22, cy - 22, 44, 44);
    ctx.strokeStyle = '#141312';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - 30, cy - 30, 60, 60);
  };
  drawFiducial(74, 74);
  drawFiducial(W - 74, 74);
  drawFiducial(74, H - 74);
  drawFiducial(W - 74, H - 74);

  // Header Typography Block
  ctx.fillStyle = '#141312';
  ctx.font = '700 28px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('SMARTOMR · OPTICAL ANSWER SHEET', 132, 82);

  ctx.fillStyle = '#57534E';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('EXAM: JEE-2026-01   |   SET: A   |   ROLL: 2026001', 132, 114);

  // Header metadata boxes
  ctx.strokeStyle = '#C8C0B4';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(132, 134, 620, 74);
  ctx.fillStyle = '#F2EEE7';
  ctx.fillRect(133, 135, 618, 28);

  ctx.fillStyle = '#44403C';
  ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CANDIDATE NAME', 148, 154);
  ctx.fillText('CENTER CODE', 450, 154);
  ctx.fillText('BOOKLET', 630, 154);

  ctx.fillStyle = '#1C1917';
  ctx.font = '600 18px Inter, -apple-system, sans-serif';
  ctx.fillText('Aarav Sharma', 148, 192);
  ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('DEL-042', 450, 192);
  ctx.fillText('SET-A', 630, 192);

  // Deterministic Crisp QR Code Matrix (Top Right)
  const qrX = 786;
  const qrY = 58;
  const cell = 10;
  const grid = 15;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrX - 8, qrY - 8, grid * cell + 16, grid * cell + 16);
  ctx.strokeStyle = '#C8C0B4';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(qrX - 8, qrY - 8, grid * cell + 16, grid * cell + 16);

  const drawFinder = (gx: number, gy: number) => {
    ctx.fillStyle = '#141312';
    ctx.fillRect(qrX + gx * cell, qrY + gy * cell, 5 * cell, 5 * cell);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX + (gx + 1) * cell, qrY + (gy + 1) * cell, 3 * cell, 3 * cell);
    ctx.fillStyle = '#141312';
    ctx.fillRect(qrX + (gx + 2) * cell, qrY + (gy + 2) * cell, cell, cell);
  };
  drawFinder(0, 0);
  drawFinder(10, 0);
  drawFinder(0, 10);

  ctx.fillStyle = '#141312';
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inFinder =
        (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6);
      if (inFinder) continue;
      if (((r * 17 + c * 31 + r * c * 7) % 11) < 5) {
        ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
      }
    }
  }

  // Divider line below header
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, 240);
  ctx.lineTo(W - 68, 240);
  ctx.stroke();

  // Section header band
  ctx.fillStyle = '#EFEAE1';
  ctx.fillRect(68, 256, W - 136, 36);
  ctx.fillStyle = '#44403C';
  ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('SECTION I · PHYSICS (Q01–Q12)', 90, 279);
  ctx.fillText('SECTION II · CHEMISTRY (Q13–Q24)', 396, 279);
  ctx.fillText('SECTION III · MATHS (Q25–Q36)', 702, 279);

  // Deterministic realistic answer distribution (3 cols x 12 rows = 36 questions)
  const answers = [
    0, 2, 1, 3, 0, 1, 2, 0, 3, 1, 2, 0,
    2, 0, 1, 3, 1, 2, 0, 3, 2, 1, 0, 3,
    1, 3, 0, 2, 1, 0, 3, 2, 1, 0, 2, 3,
  ];
  const reviewSet = new Set([6, 13, 29]); // realistic low-density marks flagged for review
  const blankSet = new Set([19]);

  const colXs = [86, 392, 698];
  const startY = 336;
  const rowGap = 80;
  const optGap = 52;
  const bubbleR = 16;
  const labels = ['A', 'B', 'C', 'D'];
  const markers: BubbleMarkerMeta[] = [];

  for (let col = 0; col < 3; col++) {
    const baseX = colXs[col];

    // Column container card
    ctx.strokeStyle = '#DFD8CC';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(baseX - 18, 304, 286, rowGap * 12 + 12);

    for (let row = 0; row < 12; row++) {
      const qIdx = col * 12 + row;
      const cy = startY + row * rowGap;

      // Subtle alternating row tint
      if (row % 2 === 1) {
        ctx.fillStyle = 'rgba(28, 25, 23, 0.025)';
        ctx.fillRect(baseX - 16, cy - 26, 282, 52);
      }

      // Left timing track mark for first column
      if (col === 0) {
        ctx.fillStyle = '#141312';
        ctx.fillRect(42, cy - 5, 14, 10);
      }

      // Question number
      ctx.fillStyle = '#292524';
      ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(String(qIdx + 1).padStart(2, '0'), baseX, cy + 6);

      const markedOpt = answers[qIdx];
      const isBlank = blankSet.has(qIdx);
      const isReview = reviewSet.has(qIdx);

      for (let opt = 0; opt < 4; opt++) {
        const cx = baseX + 68 + opt * optGap;
        const isFilled = !isBlank && opt === markedOpt;

        // Outer circle ring
        ctx.beginPath();
        ctx.arc(cx, cy, bubbleR, 0, Math.PI * 2);
        ctx.strokeStyle = isFilled ? '#1C1917' : '#A8A29E';
        ctx.lineWidth = isFilled ? 2.4 : 1.8;
        ctx.stroke();

        if (isFilled) {
          // Realistic graphite pen/pencil fill
          ctx.beginPath();
          ctx.arc(cx, cy, isReview ? bubbleR - 4.5 : bubbleR - 1.5, 0, Math.PI * 2);
          ctx.fillStyle = isReview ? 'rgba(41, 37, 36, 0.56)' : '#1C1917';
          ctx.fill();

          // Convert canvas pixel (cx, cy) -> 3D local sheet coordinate
          const localX = (cx / W - 0.5) * SHEET_W;
          const localY = (0.5 - cy / H) * SHEET_H;
          markers.push({
            qIndex: qIdx + 1,
            x: localX,
            y: localY,
            status: isReview ? 'review' : 'ok',
          });
        } else {
          ctx.fillStyle = '#78716C';
          ctx.font = '600 14px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labels[opt], cx, cy + 1);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
        }
      }
    }
  }

  // Bottom Optical Calibration Strip & Serial Barcode
  const footerY = H - 118;
  ctx.fillStyle = '#57534E';
  ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('200 DPI CANONICAL GRID · DO NOT FOLD OR STAPLE', 132, footerY + 26);

  // Crisp serial barcode bars
  let bx = W - 360;
  for (let i = 0; i < 42; i++) {
    const bw = (i * 7 + 3) % 4 === 0 ? 5 : 2;
    ctx.fillStyle = '#1C1917';
    ctx.fillRect(bx, footerY, bw, 36);
    bx += bw + ((i % 3) + 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { texture, markers };
}

/**
 * Generates a soft diffused contact shadow texture under the levitating sheet.
 */
function buildShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 12, 10, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 12, 10, 0.14)');
  grad.addColorStop(1, 'rgba(15, 12, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a faded radial architectural coordinate plane texture.
 */
function buildCalibrationPlaneTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const step = 48;
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(120, 82, 52, 0.19)';
  ctx.lineWidth = 1;

  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle cross-ticks at intersections
  ctx.strokeStyle = isDark ? 'rgba(165, 180, 252, 0.42)' : 'rgba(180, 83, 9, 0.34)';
  ctx.lineWidth = 1.5;
  for (let x = step * 2; x < size; x += step * 2) {
    for (let y = step * 2; y < size; y += step * 2) {
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }
  }

  // Smooth circular edge fade mask so the grid dissolves seamlessly
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.49);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.65, 'rgba(0,0,0,0.55)');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface OmrScanner3DProps {
  authMode?: 'signin' | 'signup';
  authFocused?: boolean;
  onScanProgress?: (progress: number) => void;
}

export function OmrScanner3D({
  authMode = 'signin',
  authFocused = false,
  onScanProgress,
}: OmrScanner3DProps = {}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { theme, mounted } = useTheme();
  const isDark = mounted && theme === 'dark';

  const [preset, setPreset] = useState<CameraPreset>('perspective');
  const [webglFailed, setWebglFailed] = useState(false);
  const [scanHud, setScanHud] = useState({ row: 1, detected: 0, review: 0 });

  const presetRef = useRef<CameraPreset>('perspective');
  const themeRef = useRef<boolean>(isDark);
  const syncRef = useRef({ authMode, authFocused });
  const scanCallbackRef = useRef(onScanProgress);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => {
    themeRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    syncRef.current = { authMode, authFocused };
  }, [authMode, authFocused]);

  useEffect(() => {
    scanCallbackRef.current = onScanProgress;
  }, [onScanProgress]);

  // Ref for theme-reactive scene materials so switching Light/Dark updates WebGL instantly without recreating the canvas
  const sceneThemeUpdaterRef = useRef<((dark: boolean) => void) | null>(null);

  useEffect(() => {
    sceneThemeUpdaterRef.current?.(isDark);
  }, [isDark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 360);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
    camera.position.set(0, 0.02, 7.15);

    // Studio Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.92);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.05);
    keyLight.position.set(3.4, 4.6, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc7d2fe, 0.55);
    rimLight.position.set(-4.2, -2.5, 3.2);
    scene.add(rimLight);

    // Master assembly that floats, tilts, and reacts to pointer/drag
    const assembly = new THREE.Group();
    scene.add(assembly);

    // 1. Calibration Stage Grid Plane behind sheet
    const gridGeo = new THREE.PlaneGeometry(6.8, 6.8);
    let gridTex = buildCalibrationPlaneTexture(themeRef.current);
    const gridMat = new THREE.MeshBasicMaterial({
      map: gridTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    });
    const gridMesh = new THREE.Mesh(gridGeo, gridMat);
    gridMesh.position.set(0, 0, -0.58);
    assembly.add(gridMesh);

    // 2. Soft Floating Drop Shadow
    const shadowGeo = new THREE.PlaneGeometry(3.55, 4.55);
    const shadowTex = buildShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: themeRef.current ? 0.55 : 0.42,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0.08, -0.1, -0.52);
    assembly.add(shadowMesh);

    // 3. Subtle Secondary Backing Paper Sheets (Real 3D Stack Depth)
    const stackGeo = new THREE.BoxGeometry(SHEET_W, SHEET_H, 0.024);
    const stackMat1 = new THREE.MeshStandardMaterial({
      color: 0xe9e4dc,
      roughness: 0.88,
      metalness: 0.02,
      transparent: true,
      opacity: 0.92,
    });
    const stackMat2 = new THREE.MeshStandardMaterial({
      color: 0xddd6cb,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0.78,
    });
    const backSheet1 = new THREE.Mesh(stackGeo, stackMat1);
    backSheet1.position.set(0.07, -0.06, -0.14);
    backSheet1.rotation.z = -0.018;
    assembly.add(backSheet1);

    const backSheet2 = new THREE.Mesh(stackGeo, stackMat2);
    backSheet2.position.set(0.14, -0.12, -0.28);
    backSheet2.rotation.z = -0.034;
    assembly.add(backSheet2);

    // 4. Primary High-Resolution Physical A4 OMR Sheet
    const { texture: omrTexture, markers } = buildOmrSheetTexture();
    omrTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const paperEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.85,
      metalness: 0.02,
    });
    const paperFrontMat = new THREE.MeshStandardMaterial({
      map: omrTexture,
      roughness: 0.68,
      metalness: 0.03,
    });
    const sheetGeo = new THREE.BoxGeometry(SHEET_W, SHEET_H, 0.036);
    const sheetMesh = new THREE.Mesh(sheetGeo, [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperFrontMat,
      paperEdgeMat,
    ]);
    assembly.add(sheetMesh);

    // 5. Floating 3D Alignment Perimeter Frame & 4 Corner Fiducial Lock Tethers
    const frameGroup = new THREE.Group();
    assembly.add(frameGroup);

    const frameZ = 0.22;
    const fx = SHEET_W * 0.5 + 0.08;
    const fy = SHEET_H * 0.5 + 0.08;

    // Translucent outer wireframe perimeter
    const borderPoints = [
      new THREE.Vector3(-fx, -fy, frameZ),
      new THREE.Vector3(fx, -fy, frameZ),
      new THREE.Vector3(fx, fy, frameZ),
      new THREE.Vector3(-fx, fy, frameZ),
      new THREE.Vector3(-fx, -fy, frameZ),
    ];
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPoints);
    const borderMat = new THREE.LineBasicMaterial({
      color: themeRef.current ? 0x818cf8 : 0xb45309,
      transparent: true,
      opacity: 0.34,
    });
    const borderLine = new THREE.Line(borderGeo, borderMat);
    frameGroup.add(borderLine);

    // 4 3D Corner L-Brackets + vertical laser tethers down to the paper fiducials
    const bracketVertices: number[] = [];
    const tetherVertices: number[] = [];
    const bLen = 0.22;
    const corners = [
      { sx: -1, sy: 1 },
      { sx: 1, sy: 1 },
      { sx: -1, sy: -1 },
      { sx: 1, sy: -1 },
    ];
    const fidX = SHEET_W * 0.5 - 0.175;
    const fidY = SHEET_H * 0.5 - 0.175;

    for (const c of corners) {
      const cx = c.sx * fx;
      const cy = c.sy * fy;
      // L-bracket horizontal & vertical arm
      bracketVertices.push(cx, cy, frameZ, cx - c.sx * bLen, cy, frameZ);
      bracketVertices.push(cx, cy, frameZ, cx, cy - c.sy * bLen, frameZ);

      // Vertical projection tether from printed fiducial square -> floating frame corner
      tetherVertices.push(
        c.sx * fidX,
        c.sy * fidY,
        0.025,
        c.sx * fidX,
        c.sy * fidY,
        frameZ,
      );
    }

    const bracketGeo = new THREE.BufferGeometry();
    bracketGeo.setAttribute('position', new THREE.Float32BufferAttribute(bracketVertices, 3));
    const bracketMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.92,
    });
    frameGroup.add(new THREE.LineSegments(bracketGeo, bracketMat));

    const tetherGeo = new THREE.BufferGeometry();
    tetherGeo.setAttribute('position', new THREE.Float32BufferAttribute(tetherVertices, 3));
    const tetherMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.52,
    });
    frameGroup.add(new THREE.LineSegments(tetherGeo, tetherMat));

    // 6. Real-Time 3D Bubble Detection Halos floating slightly above the paper
    const ringGeo = new THREE.RingGeometry(0.036, 0.056, 28);
    const haloMeshes: {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      meta: BubbleMarkerMeta;
    }[] = [];

    for (const m of markers) {
      const color = m.status === 'review' ? 0xf59e0b : 0x10b981;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.set(m.x, m.y, 0.045);
      assembly.add(mesh);
      haloMeshes.push({ mesh, mat, meta: m });
    }

    // 7. Volumetric 3D Optical Scan Bar & Translucent Light Curtain
    const scannerGroup = new THREE.Group();
    assembly.add(scannerGroup);

    const beamCoreGeo = new THREE.BoxGeometry(SHEET_W + 0.34, 0.014, 0.016);
    const beamCoreMat = new THREE.MeshBasicMaterial({
      color: themeRef.current ? 0xa5b4fc : 0xd97706,
      transparent: true,
      opacity: 0.96,
    });
    const beamCore = new THREE.Mesh(beamCoreGeo, beamCoreMat);
    beamCore.position.set(0, 0, 0.18);
    scannerGroup.add(beamCore);

    // End caps of the optical scanner head
    const capGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    const capMat = new THREE.MeshStandardMaterial({
      color: themeRef.current ? 0x334155 : 0x292524,
      roughness: 0.35,
      metalness: 0.65,
    });
    const leftCap = new THREE.Mesh(capGeo, capMat);
    leftCap.position.set(-(SHEET_W * 0.5 + 0.17), 0, 0.18);
    const rightCap = new THREE.Mesh(capGeo, capMat);
    rightCap.position.set(SHEET_W * 0.5 + 0.17, 0, 0.18);
    scannerGroup.add(leftCap, rightCap);

    // Translucent volumetric curtain projecting from beam down onto the sheet
    const curtainGeo = new THREE.PlaneGeometry(SHEET_W + 0.18, 0.24);
    const curtainMat = new THREE.MeshBasicMaterial({
      color: themeRef.current ? 0x6366f1 : 0xea580c,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
    curtainMesh.position.set(0, 0, 0.09);
    curtainMesh.rotation.x = Math.PI / 2;
    scannerGroup.add(curtainMesh);

    // Soft surface sweep glow band directly across the paper face
    const sweepGlowGeo = new THREE.PlaneGeometry(SHEET_W + 0.04, 0.28);
    const sweepGlowMat = new THREE.MeshBasicMaterial({
      color: themeRef.current ? 0x818cf8 : 0xf59e0b,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    const sweepGlow = new THREE.Mesh(sweepGlowGeo, sweepGlowMat);
    sweepGlow.position.set(0, 0, 0.025);
    scannerGroup.add(sweepGlow);

    // Live theme updater callback (zero WebGL teardown on Light/Dark ripple!)
    sceneThemeUpdaterRef.current = (dark: boolean) => {
      const nextGridTex = buildCalibrationPlaneTexture(dark);
      gridMat.map = nextGridTex;
      gridMat.needsUpdate = true;
      gridTex.dispose();
      gridTex = nextGridTex;

      shadowMat.opacity = dark ? 0.55 : 0.38;
      borderMat.color.setHex(dark ? 0x818cf8 : 0xb45309);
      beamCoreMat.color.setHex(dark ? 0xa5b4fc : 0xd97706);
      curtainMat.color.setHex(dark ? 0x6366f1 : 0xea580c);
      sweepGlowMat.color.setHex(dark ? 0x818cf8 : 0xf59e0b);
      capMat.color.setHex(dark ? 0x334155 : 0x292524);
      rimLight.color.setHex(dark ? 0xa5b4fc : 0xfdba74);
      ambientLight.intensity = dark ? 0.88 : 1.02;
    };

    // Pointer hover parallax + click-and-drag 3D inspection
    const pointer = { x: 0, y: 0 };
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragRotX = 0;
    let dragRotY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (isDragging) {
        const dx = (e.clientX - dragStartX) * 0.008;
        const dy = (e.clientY - dragStartY) * 0.008;
        dragRotY = THREE.MathUtils.clamp(dragRotY + dx, -1.1, 1.1);
        dragRotX = THREE.MathUtils.clamp(dragRotX + dy, -0.75, 0.75);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerUp = () => {
      isDragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerLeave = () => {
      isDragging = false;
      pointer.x = 0;
      pointer.y = 0;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 280);
      const h = Math.max(entry.contentRect.height, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let rafId = 0;
    let lastHudUpdate = 0;

    // Camera preset targets
    const PRESET_TARGETS: Record<
      CameraPreset,
      { rx: number; ry: number; rz: number; camZ: number; layerSpread: number }
    > = {
      perspective: { rx: -0.22, ry: 0.30, rz: -0.04, camZ: 7.15, layerSpread: 1.0 },
      deskew: { rx: 0.0, ry: 0.0, rz: 0.0, camZ: 6.75, layerSpread: 0.55 },
      layers: { rx: -0.32, ry: 0.62, rz: -0.05, camZ: 7.55, layerSpread: 2.2 },
    };

    let currentSpread = 1.0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      const target = PRESET_TARGETS[presetRef.current];

      // Smoothly return drag offsets when released
      if (!isDragging) {
        dragRotX *= 0.93;
        dragRotY *= 0.93;
      }

      // Smoothly interpolate 3D Z-layer separation when switching to "Layers" mode
      currentSpread += (target.layerSpread - currentSpread) * 0.08;
      backSheet1.position.z = -0.14 * currentSpread;
      backSheet2.position.z = -0.28 * currentSpread;
      frameGroup.position.z = (currentSpread - 1.0) * 0.22;
      scannerGroup.position.z = (currentSpread - 1.0) * 0.16;

      // Damped spring-like orientation + subtle levitation + synchronized Auth stage awareness
      const floatY = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.055;
      const idleRoll = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.75) * 0.024;
      const modeYawOffset = syncRef.current.authMode === 'signup' ? -0.14 : 0.0;
      const focusYawOffset = syncRef.current.authFocused ? 0.08 : 0.0;

      const desiredRotX = target.rx + dragRotX - pointer.y * 0.14;
      const desiredRotY =
        target.ry + dragRotY + pointer.x * 0.18 + idleRoll + modeYawOffset + focusYawOffset;

      assembly.rotation.x += (desiredRotX - assembly.rotation.x) * 0.08;
      assembly.rotation.y += (desiredRotY - assembly.rotation.y) * 0.08;
      assembly.rotation.z += (target.rz - assembly.rotation.z) * 0.08;
      assembly.position.y += (floatY - assembly.position.y) * 0.08;

      camera.position.z += (target.camZ - camera.position.z) * 0.08;

      // Optical Scanner Beam Sweep (Top -> Bottom across bubble zone)
      const cycleDuration = 5.4;
      const phase = prefersReducedMotion ? 0.45 : (elapsed % cycleDuration) / cycleDuration;
      // Smooth top-down scan for 82% of cycle, quick crisp retrace for last 18%
      const scanProgress =
        phase < 0.84
          ? phase / 0.84
          : 1 - (phase - 0.84) / 0.16;
      const scanTop = 1.12;
      const scanBottom = -1.42;
      const beamY = THREE.MathUtils.lerp(scanTop, scanBottom, scanProgress);
      scannerGroup.position.y = beamY;
      scanCallbackRef.current?.(scanProgress);

      // Highlight 3D Bubble Detection Halos as beam passes over each row
      let detectedCount = 0;
      let reviewCount = 0;
      const isForwardScan = phase < 0.84;

      for (const h of haloMeshes) {
        const dist = h.meta.y - beamY;
        const alreadyScanned = isForwardScan ? dist >= -0.04 : true;
        if (alreadyScanned) {
          detectedCount++;
          if (h.meta.status === 'review') reviewCount++;
        }

        // Brightest pop right as beam hits the bubble, then settles into clean persistent verification ring
        const nearBeam = Math.max(0, 1 - Math.abs(dist) / 0.24);
        const baseAlpha = alreadyScanned ? (h.meta.status === 'review' ? 0.88 : 0.52) : 0.0;
        const targetOpacity = Math.min(1, baseAlpha + nearBeam * 0.55);
        h.mat.opacity += (targetOpacity - h.mat.opacity) * 0.18;

        const targetScale = 1 + nearBeam * 0.34;
        h.mesh.scale.setScalar(targetScale);
        h.mesh.position.z = 0.045 + (currentSpread - 1.0) * 0.10 + nearBeam * 0.03;
      }

      // Throttled live HUD telemetry sync (~8Hz)
      if (elapsed - lastHudUpdate > 0.12) {
        lastHudUpdate = elapsed;
        const activeRow = Math.min(12, Math.max(1, Math.round(scanProgress * 12)));
        setScanHud({
          row: activeRow,
          detected: detectedCount,
          review: reviewCount,
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      sceneThemeUpdaterRef.current = null;

      // Dispose GPU resources cleanly
      gridGeo.dispose();
      gridMat.dispose();
      gridTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      stackGeo.dispose();
      stackMat1.dispose();
      stackMat2.dispose();
      sheetGeo.dispose();
      paperEdgeMat.dispose();
      paperFrontMat.dispose();
      omrTexture.dispose();
      borderGeo.dispose();
      borderMat.dispose();
      bracketGeo.dispose();
      bracketMat.dispose();
      tetherGeo.dispose();
      tetherMat.dispose();
      ringGeo.dispose();
      haloMeshes.forEach((h) => h.mat.dispose());
      beamCoreGeo.dispose();
      beamCoreMat.dispose();
      capGeo.dispose();
      capMat.dispose();
      curtainGeo.dispose();
      curtainMat.dispose();
      sweepGlowGeo.dispose();
      sweepGlowMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-[380px] rounded-2xl border border-stone-200/90 bg-white/80 flex items-center justify-center text-xs font-mono text-zinc-500">
        200 DPI Optical Capture Engine Ready
      </div>
    );
  }

  return (
    <div className="relative w-full flex flex-col">
      {/* Interactive WebGL 3D Canvas Stage */}
      <div
        ref={mountRef}
        className="relative w-full h-[370px] sm:h-[430px] lg:h-[470px] select-none"
        aria-label="Interactive 3D OMR optical sheet scanner visualization"
      />

      {/* Minimal Precision Telemetry & 3D Camera Controls */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-200/80">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-zinc-500">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            4/4 FIDUCIALS
          </span>
          <span>ROW {String(scanHud.row).padStart(2, '0')}/12</span>
          <span>MARKS {String(scanHud.detected).padStart(2, '0')}/35</span>
          {scanHud.review > 0 && (
            <span className="text-amber-700 font-semibold">{scanHud.review} REVIEW</span>
          )}
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-stone-100 border border-stone-200/90 text-[11px] font-medium">
          {(
            [
              { id: 'perspective', label: '3D Scan' },
              { id: 'deskew', label: 'Deskew' },
              { id: 'layers', label: 'Depth' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setPreset(mode.id)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                preset === mode.id
                  ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
