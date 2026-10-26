import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createPhotoMode } from '../src/render/photoMode';
import { Renderer } from '../src/render/renderer';

describe('photoMode', () => {
  it('initializes inactive and toggles on and off', () => {
    const gl = Object.create(THREE.WebGLRenderer.prototype) as THREE.WebGLRenderer;
    Object.assign(gl, {
      domElement: { clientWidth: 800, clientHeight: 600 } as HTMLCanvasElement,
      render: () => {},
    });

    const mockRenderer = Object.create(Renderer.prototype) as Renderer;
    Object.assign(mockRenderer, {
      scene: new THREE.Scene(),
      gl,
    });

    const dummyUI = {} as HTMLElement;
    const pm = createPhotoMode(mockRenderer, dummyUI);

    expect(pm.isActive()).toBe(false);
    expect(pm.getSamples()).toBe(0);

    // Toggle on
    const active = pm.toggle({ x: 50, y: 50 }, 6);
    expect(active).toBe(true);
    expect(pm.isActive()).toBe(true);

    // Update frame
    pm.update();

    // Toggle off
    const inactive = pm.toggle();
    expect(inactive).toBe(false);
    expect(pm.isActive()).toBe(false);
  });
});
