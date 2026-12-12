import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { TwinCameraPreset } from '../../config/demoScenes';
import type { DoorStatus, RefrigerationStatus } from '../../config/types';

interface ColdChainTwin3DProps {
  cargoTempC: number;
  payloadTempC: number;
  ambientTempC: number;
  refrigerationStatus: RefrigerationStatus;
  doorStatus: DoorStatus;
  cameraPreset: TwinCameraPreset;
  cutawayEnabled: boolean;
  isPaused: boolean;
  batchId: string;
  shipmentId: string;
  waitingAtBay?: boolean;
  dark?: boolean;
  onSelectCameraPreset?: (preset: TwinCameraPreset) => void;
}

const CAMERA_TARGETS: Record<
  TwinCameraPreset,
  { pos: [number, number, number]; look: [number, number, number]; label: string }
> = {
  exterior: { pos: [7.6, 3.8, 8.2], look: [-0.2, 1.35, 0], label: 'Exterior Vehicle' },
  cutaway: { pos: [5.4, 3.1, 5.4], look: [-0.9, 1.5, 0], label: 'Cargo Cutaway' },
  reefer: { pos: [3.2, 2.85, 3.6], look: [1.3, 2.15, 0], label: 'Refrigeration Unit' },
  sensor: { pos: [1.55, 2.55, 2.1], look: [-0.4, 2.1, 0], label: 'Compartment Sensors' },
  containers: { pos: [0.65, 2.05, 1.85], look: [-0.35, 1.4, 0.35], label: 'Inside Insulated Shipper' },
  unloading: { pos: [-7.2, 3.3, 6.2], look: [-4.4, 1.35, 0], label: 'Hospital Receiving Bay' },
};

function createBatchLabelTexture(batchId: string, shipmentId: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#0f5c6e';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = '#0f5c6e';
    ctx.fillRect(10, 10, 492, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('VITA VIP-48L INSULATED SHIPPER', 24, 46);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(batchId, 24, 114);

    ctx.fillStyle = '#334155';
    ctx.font = '22px monospace';
    ctx.fillText(`SHIPMENT: ${shipmentId}`, 24, 158);
    ctx.fillText('PAYLOAD LOGGER: INDEPENDENT', 24, 198);

    ctx.fillStyle = '#0f172a';
    for (let x = 365; x < 478; x += 6) {
      const w = x % 12 === 0 ? 3 : 2;
      ctx.fillRect(x, 145, w, 70);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const ColdChainTwin3D: React.FC<ColdChainTwin3DProps> = ({
  cargoTempC,
  payloadTempC,
  ambientTempC,
  refrigerationStatus,
  doorStatus,
  cameraPreset,
  cutawayEnabled,
  isPaused,
  batchId,
  shipmentId,
  waitingAtBay = false,
  dark = true,
  onSelectCameraPreset,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const livePropsRef = useRef({
    cargoTempC,
    payloadTempC,
    ambientTempC,
    refrigerationStatus,
    doorStatus,
    cameraPreset,
    cutawayEnabled,
    isPaused,
    waitingAtBay,
  });

  const orbitOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const lastPresetRef = useRef<TwinCameraPreset>(cameraPreset);

  useEffect(() => {
    livePropsRef.current = {
      cargoTempC,
      payloadTempC,
      ambientTempC,
      refrigerationStatus,
      doorStatus,
      cameraPreset,
      cutawayEnabled,
      isPaused,
      waitingAtBay,
    };
    if (lastPresetRef.current !== cameraPreset) {
      lastPresetRef.current = cameraPreset;
      orbitOffsetRef.current = { yaw: 0, pitch: 0 };
    }
  }, [cargoTempC, payloadTempC, ambientTempC, refrigerationStatus, doorStatus, cameraPreset, cutawayEnabled, isPaused, waitingAtBay]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      queueMicrotask(() => setWebglError('WebGL rendering context unavailable in this browser environment.'));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(dark ? '#0b0e12' : '#e6eaef');
    scene.fog = new THREE.Fog(dark ? '#0b0e12' : '#e6eaef', 16, 42);

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight),
      0.1,
      100
    );
    const initialCam = CAMERA_TARGETS[livePropsRef.current.cameraPreset];
    camera.position.set(...initialCam.pos);
    const currentLook = new THREE.Vector3(...initialCam.look);
    camera.lookAt(currentLook);

    const hemi = new THREE.HemisphereLight(dark ? 0xbdd7ee : 0xffffff, dark ? 0x1b222c : 0x64748b, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(8, 12, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8ecae6, 0.5);
    fillLight.position.set(-7, 5, -6);
    scene.add(fillLight);

    // Ground & Highway Lane Markings
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 26),
      new THREE.MeshStandardMaterial({
        color: dark ? 0x12161c : 0xcfd6df,
        roughness: 0.9,
        metalness: 0.05,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(36, 36, dark ? 0x26313f : 0xaab4c2, dark ? 0x1a212b : 0xc0c8d2);
    gridHelper.position.y = 0.005;
    scene.add(gridHelper);

    const roadStrips: THREE.Mesh[] = [];
    const stripMat = new THREE.MeshBasicMaterial({ color: dark ? 0x3b4859 : 0x94a3b8 });
    for (let i = -14; i <= 14; i += 3.5) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.14), stripMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(i, 0.012, 2.2);
      scene.add(strip);
      roadStrips.push(strip);
    }

    // Hospital Receiving Bay Dock
    const dockGroup = new THREE.Group();
    dockGroup.position.set(-5.8, 0, 0);

    const dockPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.95, 5.2),
      new THREE.MeshStandardMaterial({ color: dark ? 0x242c37 : 0x9aa5b4, roughness: 0.85 })
    );
    dockPlatform.position.set(-0.6, 0.475, 0);
    dockPlatform.receiveShadow = true;
    dockPlatform.castShadow = true;
    dockGroup.add(dockPlatform);

    const dockWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 3.6, 5.2),
      new THREE.MeshStandardMaterial({ color: dark ? 0x2d3745 : 0xb0bac6, roughness: 0.7 })
    );
    dockWall.position.set(-2.1, 2.7, 0);
    dockWall.castShadow = true;
    dockGroup.add(dockWall);

    const portalFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.4, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x0f5c6e, roughness: 0.45 })
    );
    portalFrame.position.set(-1.95, 2.1, 0);
    dockGroup.add(portalFrame);

    // Dock readiness indicator beacon (turns amber when receiving personnel unavailable)
    const dockBeaconMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const dockBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.25), dockBeaconMat);
    dockBeacon.position.set(-1.8, 3.5, 1.3);
    dockGroup.add(dockBeacon);

    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.08, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.5 })
    );
    ramp.position.set(1.2, 0.92, 0);
    ramp.rotation.z = -0.06;
    dockGroup.add(ramp);

    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
    [-1.5, 1.5].forEach((z) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 12), bollardMat);
      b.position.set(1.2, 0.45, z);
      dockGroup.add(b);
    });
    scene.add(dockGroup);

    // Truck Group
    const truckGroup = new THREE.Group();
    scene.add(truckGroup);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 0.22, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x1e252e, metalness: 0.6, roughness: 0.45 })
    );
    chassis.position.set(0.15, 0.68, 0);
    chassis.castShadow = true;
    truckGroup.add(chassis);

    const wheels: THREE.Mesh[] = [];
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20);
    wheelGeo.rotateX(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.85 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });

    const wheelPositions: Array<[number, number, number]> = [
      [2.35, 0.42, 0.85],
      [2.35, 0.42, -0.85],
      [-1.0, 0.42, 0.85],
      [-1.0, 0.42, -0.85],
      [-2.05, 0.42, 0.85],
      [-2.05, 0.42, -0.85],
    ];
    wheelPositions.forEach(([x, y, z]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(x, y, z);
      w.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12), hubMat);
      hub.rotation.x = Math.PI / 2;
      w.add(hub);
      truckGroup.add(w);
      wheels.push(w);
    });

    // Cab
    const cabGroup = new THREE.Group();
    cabGroup.position.set(2.25, 0.8, 0);
    const cabBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.45, 1.85),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.1 })
    );
    cabBody.position.set(0, 0.72, 0);
    cabBody.castShadow = true;
    cabGroup.add(cabBody);

    const cabAccent = new THREE.Mesh(
      new THREE.BoxGeometry(1.57, 0.24, 1.87),
      new THREE.MeshStandardMaterial({ color: 0x0f5c6e, roughness: 0.4 })
    );
    cabAccent.position.set(0, 0.35, 0);
    cabGroup.add(cabAccent);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.62, 1.62),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.15 })
    );
    windshield.position.set(0.76, 1.05, 0);
    cabGroup.add(windshield);
    truckGroup.add(cabGroup);

    // Insulated Cargo Box
    const cargoGroup = new THREE.Group();
    cargoGroup.position.set(-0.65, 0.82, 0);
    truckGroup.add(cargoGroup);

    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.14, 1.98),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.2 })
    );
    floorMesh.position.set(0, 0.07, 0);
    floorMesh.receiveShadow = true;
    cargoGroup.add(floorMesh);

    const wallSolidMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.45,
      metalness: 0.12,
    });
    const cutawayWallMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.45,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });

    const farWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.72, 0.1), wallSolidMat);
    farWall.position.set(0, 0.93, -0.94);
    farWall.castShadow = true;
    cargoGroup.add(farWall);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.72, 1.98), wallSolidMat);
    frontWall.position.set(2.0, 0.93, 0);
    cargoGroup.add(frontWall);

    const nearWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.72, 0.08), cutawayWallMat);
    nearWall.position.set(0, 0.93, 0.95);
    cargoGroup.add(nearWall);

    const roofWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 1.98), cutawayWallMat);
    roofWall.position.set(0, 1.82, 0);
    cargoGroup.add(roofWall);

    // Compartment thermal air overlay
    const thermalOverlayMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const thermalPlane = new THREE.Mesh(new THREE.BoxGeometry(3.75, 1.45, 1.65), thermalOverlayMat);
    thermalPlane.position.set(0, 0.92, 0);
    cargoGroup.add(thermalPlane);

    // Front Refrigeration Unit
    const reeferGroup = new THREE.Group();
    reeferGroup.position.set(2.26, 1.45, 0);
    cargoGroup.add(reeferGroup);

    const reeferHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.72, 1.38),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.25 })
    );
    reeferHousing.castShadow = true;
    reeferGroup.add(reeferHousing);

    const fanBlades: THREE.Mesh[] = [];
    [-0.36, 0.36].forEach((zOff) => {
      const fanRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      fanRing.rotation.z = Math.PI / 2;
      fanRing.position.set(0.23, 0, zOff);
      reeferGroup.add(fanRing);

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.36, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
      );
      blade.position.set(0.25, 0, zOff);
      reeferGroup.add(blade);
      fanBlades.push(blade);
    });

    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), beaconMat);
    beacon.position.set(0, 0.42, 0);
    reeferGroup.add(beacon);

    // Rear Double Doors
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-2.05, 0.93, -0.94);
    const leftDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.66, 0.92), wallSolidMat);
    leftDoorMesh.position.set(0, 0, 0.46);
    leftDoorPivot.add(leftDoorMesh);
    cargoGroup.add(leftDoorPivot);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(-2.05, 0.93, 0.94);
    const rightDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.66, 0.92), wallSolidMat);
    rightDoorMesh.position.set(0, 0, -0.46);
    rightDoorPivot.add(rightDoorMesh);
    cargoGroup.add(rightDoorPivot);

    // Background standard pallets + HERO CUTAWAY INSULATED PHARMACEUTICAL SHIPPER at [0.3, 0.35]
    const labelTex = createBatchLabelTexture(batchId, shipmentId);
    const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.4 });
    const crateBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const palletMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });

    // Background shippers
    [
      [1.15, -0.42],
      [1.15, 0.42],
      [-1.15, -0.42],
      [-1.15, 0.42],
    ].forEach(([cx, cz]) => {
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.68), palletMat);
      pallet.position.set(cx, 0.19, cz);
      cargoGroup.add(pallet);

      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.66, 0.58), crateBodyMat);
      crate.position.set(cx, 0.57, cz);
      crate.castShadow = true;
      cargoGroup.add(crate);
    });

    // HERO INSULATED PHARMACEUTICAL SHIPPER (Center-Near [0.25, 0.35]) with internal cutaway!
    const heroShipperGroup = new THREE.Group();
    heroShipperGroup.position.set(0.25, 0.15, 0.35);
    cargoGroup.add(heroShipperGroup);

    const heroPallet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.84), palletMat);
    heroPallet.position.set(0, 0.04, 0);
    heroShipperGroup.add(heroPallet);

    // Insulated VIP outer shell (bottom, back, left, right solid; near wall & top cutaway)
    const vipShellMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
    const vipCutawayMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });

    const vipBase = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.76), vipShellMat);
    vipBase.position.set(0, 0.13, 0);
    heroShipperGroup.add(vipBase);

    const vipBack = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.76, 0.07), vipShellMat);
    vipBack.position.set(0, 0.53, -0.345);
    heroShipperGroup.add(vipBack);

    const vipLeft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.76, 0.76), vipShellMat);
    vipLeft.position.set(-0.475, 0.53, 0);
    heroShipperGroup.add(vipLeft);

    const vipRight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.76, 0.76), vipShellMat);
    vipRight.position.set(0.475, 0.53, 0);
    heroShipperGroup.add(vipRight);

    const vipNearCut = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.76, 0.05), vipCutawayMat);
    vipNearCut.position.set(0, 0.53, 0.355);
    heroShipperGroup.add(vipNearCut);

    const vipLidCut = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.76), vipCutawayMat);
    vipLidCut.position.set(0, 0.94, 0);
    heroShipperGroup.add(vipLidCut);

    const heroLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.26), labelMat);
    heroLabel.position.set(0, 0.5, 0.382);
    heroShipperGroup.add(heroLabel);

    // Conditioned Coolant Packs (PCM/Gel bricks lining interior walls of shipper)
    const pcmMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.1 });
    [
      [-0.39, 0.5, 0, 0.06, 0.56, 0.56], // left PCM wall
      [0.39, 0.5, 0, 0.06, 0.56, 0.56], // right PCM wall
      [0, 0.5, -0.27, 0.72, 0.56, 0.06], // back PCM wall
      [0, 0.2, 0, 0.72, 0.05, 0.52], // bottom PCM brick
    ].forEach(([px, py, pz, sx, sy, sz]) => {
      const pcm = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), pcmMat);
      pcm.position.set(px, py, pz);
      heroShipperGroup.add(pcm);
    });

    // Vaccine Payload Cartons inside the shipper core
    const vaccineBoxMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const vaccineBandMat = new THREE.MeshStandardMaterial({ color: 0x0f5c6e, roughness: 0.4 });
    [
      [-0.17, 0.36, -0.06],
      [0.14, 0.36, -0.06],
      [-0.17, 0.60, -0.06],
      [0.14, 0.60, -0.06],
      [-0.17, 0.36, 0.14],
      [0.14, 0.36, 0.14],
    ].forEach(([vx, vy, vz]) => {
      const vBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.16), vaccineBoxMat);
      vBox.position.set(vx, vy, vz);
      heroShipperGroup.add(vBox);

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.05, 0.165), vaccineBandMat);
      band.position.set(vx, vy, vz);
      heroShipperGroup.add(band);
    });

    // Independent Payload Temperature Logger mounted right in the payload core
    const payloadLoggerBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
    );
    payloadLoggerBody.position.set(0.0, 0.66, 0.18);
    heroShipperGroup.add(payloadLoggerBody);

    const payloadLoggerLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const payloadLoggerLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), payloadLoggerLedMat);
    payloadLoggerLed.position.set(0.0, 0.71, 0.215);
    heroShipperGroup.add(payloadLoggerLed);

    // 3 Ceiling Compartment Sensors (separate from independent payload logger)
    const sensorMats: THREE.MeshBasicMaterial[] = [];
    [1.35, 0.0, -1.35].forEach((sx) => {
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.08, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      housing.position.set(sx, 1.72, 0);
      cargoGroup.add(housing);

      const ledMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), ledMat);
      led.position.set(sx, 1.66, 0);
      cargoGroup.add(led);
      sensorMats.push(ledMat);
    });

    // Animated Airflow Particles
    const particleCount = 60;
    const airPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      airPositions[i * 3] = 1.7 - Math.random() * 3.5;
      airPositions[i * 3 + 1] = 0.4 + Math.random() * 1.15;
      airPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.45;
    }
    const airGeo = new THREE.BufferGeometry();
    airGeo.setAttribute('position', new THREE.BufferAttribute(airPositions, 3));
    const airMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.08,
      transparent: true,
      opacity: 0.85,
    });
    const airflowPoints = new THREE.Points(airGeo, airMat);
    cargoGroup.add(airflowPoints);

    // Mouse drag orbit handlers
    let dragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      orbitOffsetRef.current.yaw = Math.max(-1.1, Math.min(1.1, orbitOffsetRef.current.yaw - dx * 0.006));
      orbitOffsetRef.current.pitch = Math.max(-0.45, Math.min(0.65, orbitOffsetRef.current.pitch + dy * 0.005));
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!mount) return;
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(mount);

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const props = livePropsRef.current;

      // Compartment status color
      let compHex = 0x10b981;
      let thermalHex = 0x0ea5e9;
      let thermalOpacity = 0.1;
      let airHex = 0x38bdf8;
      let fanSpeed = 12.0;
      let airSpeed = 1.8;

      if (props.cargoTempC > 8.0) {
        compHex = 0xef4444;
        thermalHex = 0xef4444;
        thermalOpacity = 0.22;
        airHex = 0xf87171;
      } else if (props.cargoTempC >= 7.0 || props.refrigerationStatus === 'FAULT') {
        compHex = 0xf59e0b;
        thermalHex = 0xf59e0b;
        thermalOpacity = 0.18;
        airHex = 0xfbbf24;
      }

      // Independent payload logger LED color
      const payloadHex =
        props.payloadTempC > 8.0 ? 0xef4444 : props.payloadTempC >= 7.0 ? 0xf59e0b : 0x10b981;
      payloadLoggerLedMat.color.setHex(payloadHex);

      // Dock waiting beacon
      dockBeaconMat.color.setHex(props.waitingAtBay ? 0xf59e0b : 0x10b981);

      if (props.refrigerationStatus === 'FAULT') {
        fanSpeed = 1.4;
        airSpeed = 0.25;
      } else if (props.refrigerationStatus === 'CONTINGENCY_ACTIVE') {
        fanSpeed = 16.0;
        airSpeed = 2.4;
      }

      beaconMat.color.setHex(compHex);
      sensorMats.forEach((m) => m.color.setHex(compHex));
      thermalOverlayMat.color.setHex(thermalHex);
      thermalOverlayMat.opacity += (thermalOpacity - thermalOverlayMat.opacity) * 0.08;
      airMat.color.setHex(airHex);

      const targetWallOpacity = props.cutawayEnabled || props.cameraPreset !== 'exterior' ? 0.14 : 0.96;
      cutawayWallMat.opacity += (targetWallOpacity - cutawayWallMat.opacity) * 0.1;

      const targetVipOpacity = props.cameraPreset === 'containers' ? 0.1 : 0.25;
      vipCutawayMat.opacity += (targetVipOpacity - vipCutawayMat.opacity) * 0.1;

      const doorTargetAngle = props.doorStatus === 'OPEN' || props.cameraPreset === 'unloading' ? 1.65 : 0;
      leftDoorPivot.rotation.y += (-doorTargetAngle - leftDoorPivot.rotation.y) * 0.1;
      rightDoorPivot.rotation.y += (doorTargetAngle - rightDoorPivot.rotation.y) * 0.1;

      const targetTruckX = props.cameraPreset === 'unloading' || props.waitingAtBay ? -1.4 : 0.2;
      truckGroup.position.x += (targetTruckX - truckGroup.position.x) * 0.05;

      if (!props.isPaused) {
        fanBlades.forEach((b) => {
          b.rotation.x += fanSpeed * dt;
        });

        if (props.cameraPreset !== 'unloading' && !props.waitingAtBay) {
          wheels.forEach((w) => {
            w.rotation.y -= 5.2 * dt;
          });
          roadStrips.forEach((s) => {
            s.position.x -= 4.8 * dt;
            if (s.position.x < -14) s.position.x += 31.5;
          });
        }

        const posAttr = airGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < particleCount; i++) {
          let x = posAttr.getX(i);
          let y = posAttr.getY(i);
          if (y > 0.95) {
            x -= airSpeed * dt;
            if (x < -1.8) y = 0.45;
          } else {
            x += airSpeed * 0.8 * dt;
            if (x > 1.75) y = 1.48;
          }
          posAttr.setXY(i, x, y);
        }
        posAttr.needsUpdate = true;
      }

      const preset = CAMERA_TARGETS[props.cameraPreset];
      const basePos = new THREE.Vector3(...preset.pos);
      const lookTarget = new THREE.Vector3(...preset.look);
      const rel = basePos.clone().sub(lookTarget);

      if (orbitOffsetRef.current.yaw !== 0 || orbitOffsetRef.current.pitch !== 0) {
        rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbitOffsetRef.current.yaw);
        rel.y = Math.max(0.4, rel.y + orbitOffsetRef.current.pitch * 3.0);
      }

      const desiredCamPos = lookTarget.clone().add(rel);
      camera.position.lerp(desiredCamPos, 0.08);
      currentLook.lerp(lookTarget, 0.08);
      camera.lookAt(currentLook);

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      labelTex.dispose();
      renderer.dispose();
    };
  }, [batchId, shipmentId, dark]);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center border border-[#232B35] bg-[#11161C] p-6 text-center text-slate-300">
        <p className="font-mono text-xs uppercase tracking-wider text-amber-400">
          3D Digital Twin Fallback Mode
        </p>
        <p className="mt-2 text-sm text-slate-400">{webglError}</p>
        <div className="mt-4 grid grid-cols-3 gap-4 border border-[#232B35] bg-[#0B0E12] p-4 font-mono text-xs">
          <div>COMPARTMENT: +{cargoTempC.toFixed(1)}°C</div>
          <div>PAYLOAD CORE: +{payloadTempC.toFixed(1)}°C</div>
          <div>REEFER: {refrigerationStatus}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Live Dual-Probe HUD (Compartment vs Independent Payload Core) */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
        <div className="rounded-[5px] border border-[#282D35] bg-[#16191D]/92 px-3 py-1.5">
          <div className="text-[10.5px] font-medium text-slate-400">Truck compartment</div>
          <div
            className={`font-mono text-[14px] font-semibold tabular-nums ${
              cargoTempC > 8 ? 'text-red-400' : cargoTempC >= 7 ? 'text-amber-400' : 'text-[#38BDF8]'
            }`}
          >
            +{cargoTempC.toFixed(1)}°C
          </div>
        </div>
        <div className="rounded-[5px] border border-[#0E5A6D] bg-[#16191D]/92 px-3 py-1.5">
          <div className="text-[10.5px] font-medium text-[#7DD3FC]">Payload core (logger)</div>
          <div
            className={`font-mono text-[14px] font-semibold tabular-nums ${
              payloadTempC > 8 ? 'text-red-400' : payloadTempC >= 7 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            +{payloadTempC.toFixed(1)}°C
          </div>
        </div>
        {waitingAtBay && (
          <div className="flex items-center rounded-[5px] border border-amber-500/60 bg-amber-950/90 px-3 py-1.5 text-[11px] font-medium text-amber-200">
            Hospital bay wait: staff unavailable
          </div>
        )}
      </div>

      {/* Camera Preset Strip */}
      {onSelectCameraPreset && (
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap gap-1 rounded-[5px] border border-[#282D35] bg-[#16191D]/92 p-1">
            {(Object.keys(CAMERA_TARGETS) as TwinCameraPreset[]).map((presetKey) => {
              const active = cameraPreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onSelectCameraPreset(presetKey)}
                  className={`rounded-[3px] px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    active
                      ? 'bg-[#0E5A6D] text-white'
                      : 'text-slate-300 hover:bg-[#232830] hover:text-white'
                  }`}
                >
                  {CAMERA_TARGETS[presetKey].label}
                </button>
              );
            })}
          </div>
          <div className="pointer-events-none rounded-[5px] border border-[#282D35] bg-[#16191D]/92 px-2.5 py-1 text-[11px] text-slate-400">
            Cutaway: Truck, VIP shipper, PCM packs &amp; logger · Drag to orbit
          </div>
        </div>
      )}
    </div>
  );
};
