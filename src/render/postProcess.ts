// src/render/postProcess.ts - WebGL2 GLSL post-processing pass (4-tap Speed Motion Blur, Unsharp Sharpening, Color Grading, Chromatic Impact & Vignette)

import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { PlanetVisualProfile } from './planetEnv';

export interface NextGenPostHandle {
  pass: ShaderPass;
  setPlanetProfile(profile: PlanetVisualProfile): void;
  setSpeedBlur(amount: number): void;
  triggerImpact(amount: number): void;
  update(dt: number): void;
}

const NEXTGEN_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.12 },
    uMotionBlur: { value: 0.0 },
    uImpact: { value: 0.0 },
    uVignette: { value: 0.22 },
    uSharpen: { value: 0.16 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uTint;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uMotionBlur;
    uniform float uImpact;
    uniform float uVignette;
    uniform float uSharpen;
    varying vec2 vUv;

    void main() {
      vec2 center = vUv - vec2(0.5);
      float dist = length(center);
      vec2 dir = dist > 0.0001 ? center / dist : vec2(0.0);

      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // Subtle unsharp-mask micro-sharpening when not motion-blurring
      if (uSharpen > 0.01 && uMotionBlur < 0.25) {
        vec2 px = vec2(0.0009, 0.0016);
        vec3 avg = (
          texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb +
          texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb
        ) * 0.25;
        col = col + (col - avg) * uSharpen;
      }

      // 4-tap radial speed motion blur at screen edges when boosting / at high speed
      if (uMotionBlur > 0.004) {
        float blurAmt = uMotionBlur * dist * 0.014;
        vec3 s1 = texture2D(tDiffuse, vUv - dir * blurAmt).rgb;
        vec3 s2 = texture2D(tDiffuse, vUv - dir * blurAmt * 2.0).rgb;
        vec3 s3 = texture2D(tDiffuse, vUv - dir * blurAmt * 3.0).rgb;
        vec3 s4 = texture2D(tDiffuse, vUv - dir * blurAmt * 4.0).rgb;
        col = col * 0.34 + s1 * 0.24 + s2 * 0.18 + s3 * 0.14 + s4 * 0.10;
      }

      // Combat impact chromatic aberration (RGB split on hits/explosions)
      if (uImpact > 0.005) {
        float ca = uImpact * dist * 0.014;
        float r = texture2D(tDiffuse, vUv + dir * ca).r;
        float b = texture2D(tDiffuse, vUv - dir * ca).b;
        col.r = mix(col.r, r, 0.75);
        col.b = mix(col.b, b, 0.75);
      }

      // Per-planet cinematic color grading (tint + contrast + saturation)
      col *= uTint;
      col = (col - 0.5) * uContrast + 0.5;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Cinematic vignette + warm impact edge pulse
      float vig = smoothstep(0.42, 0.92, dist);
      col *= 1.0 - vig * (uVignette + uImpact * 0.25);
      col += vec3(0.45, 0.08, 0.02) * vig * uImpact * 0.55;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export function createNextGenPostPass(): NextGenPostHandle {
  const pass = new ShaderPass(NEXTGEN_SHADER);
  let impact = 0;
  let targetBlur = 0;
  let currentBlur = 0;

  return {
    pass,
    setPlanetProfile(profile: PlanetVisualProfile): void {
      const u = pass.uniforms;
      (u.uTint!.value as THREE.Vector3).set(profile.gradeTint[0], profile.gradeTint[1], profile.gradeTint[2]);
      u.uContrast!.value = profile.contrast;
      u.uSaturation!.value = profile.saturation;
    },
    setSpeedBlur(amount: number): void {
      targetBlur = Math.max(0, Math.min(1, amount));
    },
    triggerImpact(amount: number): void {
      impact = Math.min(1, impact + amount);
    },
    update(dt: number): void {
      const clampedDt = Math.max(0, Math.min(dt, 0.1));
      currentBlur += (targetBlur - currentBlur) * Math.min(1, clampedDt * 8);
      impact = Math.max(0, impact - clampedDt * 2.4);
      pass.uniforms.uMotionBlur!.value = currentBlur;
      pass.uniforms.uImpact!.value = impact;
    },
  };
}
