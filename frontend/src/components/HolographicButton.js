/* ═══════════════════════════════════════════════════════════════════
   HolographicButton.js — Ultra-Premium WebGL Fluid Glass Button

   A React component that renders an interactive holographic fluid
   hover effect using raw WebGL shaders, custom spring physics,
   and advanced noise-based domain warping.

   Zero external dependencies — pure Vanilla WebGL/GLSL.
   ═══════════════════════════════════════════════════════════════════ */

import React, { useRef, useEffect } from 'react';
import './HolographicButton.css';

/* ═══════════════════════════════════════════════════════
   SpringPhysics — Custom OOP Spring Simulation Engine

   Provides organic, physically-based interpolation using
   Hooke's law with configurable tension and friction.
   No linear interpolation — creates a heavy, liquid feel
   where values lag and overshoot naturally.
   ═══════════════════════════════════════════════════════ */
class SpringPhysics {
  /**
   * @param {number} initial  — Starting value
   * @param {number} tension  — Spring stiffness (higher = snappier)
   * @param {number} friction — Damping coefficient (higher = less bounce)
   */
  constructor(initial = 0, tension = 170, friction = 26) {
    this.value = initial;
    this.target = initial;
    this.velocity = 0;
    this.tension = tension;
    this.friction = friction;
  }

  /**
   * Advance the spring by one time step using Euler integration.
   * @param {number} dt — Delta time in seconds
   * @returns {number} Current spring value
   */
  update(dt) {
    // Hooke's law: F_spring = -k * (x - x_target)
    const displacement = this.value - this.target;
    const springForce = -this.tension * displacement;

    // Viscous damping: F_damp = -c * v
    const dampingForce = -this.friction * this.velocity;

    // Net acceleration (mass = 1, so a = F)
    const acceleration = springForce + dampingForce;

    // Semi-implicit Euler integration for stability
    this.velocity += acceleration * dt;
    this.value += this.velocity * dt;

    return this.value;
  }

  /**
   * Instantly teleport the spring to a value with zero velocity.
   * Used on mouseenter to avoid the fluid flying in from center.
   * @param {number} value — Value to snap to
   */
  snap(value) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }
}

/* ═══════════════════════════════════════════════════════
   GLSL Vertex Shader
   Simple full-screen quad pass-through.
   ═══════════════════════════════════════════════════════ */
const VERT_SRC = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

/* ═══════════════════════════════════════════════════════
   GLSL Fragment Shader — The Holographic Fluid Engine

   Implements:
   - 3D Simplex Noise (Ashima Arts, optimized)
   - Fractal Brownian Motion (4 octaves)
   - Advanced double-pass Domain Warping
   - Iridescent color gradient mapping
   - Mouse-tracking soft spotlight
   - Click-triggered shockwave ripple
   - Pill-shaped vignette mask
   ═══════════════════════════════════════════════════════ */
const FRAG_SRC = `
precision highp float;

uniform vec2  u_resolution;  // Canvas size in physical pixels
uniform float u_time;        // Elapsed time in seconds
uniform vec2  u_mouse;       // Normalized mouse [0,1] within button
uniform float u_hover;       // Spring-interpolated hover state 0→1
uniform float u_click;       // Spring-interpolated click pulse 0→1

/* ─────────────────────────────────────────────────────────
   3D Simplex Noise — Ashima Arts (MIT License)
   Produces smooth, isotropic gradient noise in 3D space.
   Used as the base building block for FBM and warping.
   ───────────────────────────────────────────────────────── */
vec3 mod289_3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289_4(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x)  { return mod289_4(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  // Skew input space to determine simplex cell
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  // Determine which simplex we are in
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  // Offsets for remaining corners
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  // Permutations for gradient selection
  i = mod289_3(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  // Gradient computation via 7x7 octahedron mapping
  float n_ = 0.142857142857;   // 1/7
  vec3  ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x2_ = x_ * ns.x + ns.yyyy;
  vec4 y2_ = y_ * ns.x + ns.yyyy;
  vec4 h   = 1.0 - abs(x2_) - abs(y2_);

  vec4 b0 = vec4(x2_.xy, y2_.xy);
  vec4 b1 = vec4(x2_.zw, y2_.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  // Normalize gradients
  vec4 norm = taylorInvSqrt(vec4(
    dot(p0, p0), dot(p1, p1),
    dot(p2, p2), dot(p3, p3)
  ));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  // Radial falloff kernel and final dot products
  vec4 m = max(0.5 - vec4(
    dot(x0, x0), dot(x1, x1),
    dot(x2, x2), dot(x3, x3)
  ), 0.0);
  m = m * m;

  return 105.0 * dot(m * m, vec4(
    dot(p0, x0), dot(p1, x1),
    dot(p2, x2), dot(p3, x3)
  ));
}

/* ─────────────────────────────────────────────────────────
   Fractal Brownian Motion (FBM)
   4 octaves of simplex noise with halving amplitude and
   doubling frequency. Creates multi-scale turbulence.
   ───────────────────────────────────────────────────────── */
float fbm(vec3 p) {
  float value     = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;
  for (int i = 0; i < 4; i++) {
    value     += amplitude * snoise(p * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

/* ─────────────────────────────────────────────────────────
   Advanced Domain Warping
   Two-pass coordinate distortion through noise space.
   Creates complex, organic streaks resembling iridescent
   fluid glass or soap-bubble surfaces.
   ───────────────────────────────────────────────────────── */
float domainWarpedNoise(vec3 p) {
  // First warp pass — initial coordinate distortion
  vec3 q = vec3(
    fbm(p + vec3(0.0, 0.0, 0.0)),
    fbm(p + vec3(5.2, 1.3, 2.8)),
    fbm(p + vec3(2.1, 7.3, 4.1))
  );

  // Second warp pass — compound distortion for complexity
  vec3 r = vec3(
    fbm(p + 4.0 * q + vec3(1.7, 9.2, 0.0)),
    fbm(p + 4.0 * q + vec3(8.3, 2.8, 0.0)),
    fbm(p + 4.0 * q + vec3(3.1, 5.7, 0.0))
  );

  // Final noise sample through doubly-warped coordinates
  return fbm(p + 4.0 * r);
}

/* ─────────────────────────────────────────────────────────
   Main Fragment Output
   Composites fluid noise, spotlight, shockwave, vignette
   and iridescent color mapping into the final pixel.
   ───────────────────────────────────────────────────────── */
void main() {
  // Normalize pixel coordinates to [0, 1]
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // Aspect ratio correction for circular spotlight
  float aspect = u_resolution.x / u_resolution.y;
  vec2 st = uv;
  st.x *= aspect;

  // Mouse position with matching aspect correction
  vec2 mouse = u_mouse;
  mouse.x *= aspect;

  // ── Spotlight: soft circle tracking the cursor ──
  float dist = length(st - mouse);
  float spotlightRadius = 0.35 + u_click * 0.25;
  float spotlight = smoothstep(spotlightRadius, 0.0, dist);

  // ── Click shockwave: expanding ring of light ──
  float shockwave = 0.0;
  if (u_click > 0.01) {
    float ring = abs(dist - u_click * 0.6) * 8.0;
    shockwave = u_click * exp(-ring * ring) * 2.0;
  }

  // ── Generate domain-warped fluid noise ──
  float timeScale = u_time * 0.3;
  vec3 noiseCoord = vec3(st * 2.5, timeScale);

  // Subtly shift noise space toward cursor for reactivity
  noiseCoord.xy += mouse * 0.3;

  float fluid = domainWarpedNoise(noiseCoord);

  // Remap from [-1, 1] to [0, 1]
  fluid = fluid * 0.5 + 0.5;

  // Inject shockwave energy into the fluid field
  fluid += shockwave * 0.3;

  // ── Iridescent color gradient ──
  // Deep Blue → Electric Cyan → Vivid Orange → Core White
  vec3 deepBlue     = vec3(0.05, 0.12, 0.45);
  vec3 electricCyan = vec3(0.0,  0.85, 1.0);
  vec3 vividOrange  = vec3(1.0,  0.45, 0.05);
  vec3 coreWhite    = vec3(1.0,  0.95, 0.9);

  vec3 color;
  if (fluid < 0.35) {
    color = mix(deepBlue, electricCyan, smoothstep(0.0, 0.35, fluid));
  } else if (fluid < 0.6) {
    color = mix(electricCyan, vividOrange, smoothstep(0.35, 0.6, fluid));
  } else if (fluid < 0.8) {
    color = mix(vividOrange, coreWhite, smoothstep(0.6, 0.8, fluid));
  } else {
    color = coreWhite;
  }

  // Boost luminance + shockwave flash
  color *= 1.3 + shockwave;

  // ── Pill-shaped vignette mask ──
  // Fades fluid to black before reaching CSS border
  vec2 vignetteUV = uv * 2.0 - 1.0;
  float vignetteX = smoothstep(1.0, 0.6, abs(vignetteUV.x));
  float vignetteY = smoothstep(1.0, 0.4, abs(vignetteUV.y));
  float vignette  = vignetteX * vignetteY;

  // ── Final composite: spotlight × vignette × hover × fluid ──
  float alpha = spotlight * vignette * u_hover * fluid;
  alpha = clamp(alpha, 0.0, 1.0);
  color = clamp(color, 0.0, 1.0);

  gl_FragColor = vec4(color * alpha, alpha);
}
`;

/* ═══════════════════════════════════════════════════════
   HolographicButton — React Component

   Props:
     children   — Button label / inner content
     onClick    — Click handler
     className  — Additional CSS classes
     fullWidth  — Whether button stretches to 100% width
     type       — HTML button type (default: 'button')
     size       — 'sm' | 'md' | 'lg' (default: 'md')
   ═══════════════════════════════════════════════════════ */
export default function HolographicButton({
  children,
  onClick,
  className = '',
  fullWidth = false,
  type = 'button',
  size = 'md',
}) {
  const buttonRef = useRef(null);
  const canvasRef = useRef(null);

  /* Mutable state stored in ref to avoid re-renders.
     Contains WebGL context, program, uniform locations,
     spring instances, and animation bookkeeping. */
  const stateRef = useRef({
    gl: null,
    program: null,
    vertShader: null,
    fragShader: null,
    buffer: null,
    uniforms: {},
    springs: {
      mouseX: new SpringPhysics(0.5, 120, 18),
      mouseY: new SpringPhysics(0.5, 120, 18),
      hover:  new SpringPhysics(0, 200, 28),
      click:  new SpringPhysics(0, 300, 20),
    },
    animId: null,
    lastTime: 0,
    elapsedTime: 0,
    isHovering: false,
  });

  useEffect(() => {
    const button = buttonRef.current;
    const canvas = canvasRef.current;
    if (!button || !canvas) return;

    const state = stateRef.current;
    const dpr = window.devicePixelRatio || 1;

    /* ────────────────────────────────────────────────
       Canvas Sizing — Retina-aware
       Matches physical button dimensions × DPR for
       razor-sharp rendering on 4K / Apple displays.
       ──────────────────────────────────────────────── */
    const resize = () => {
      const rect = button.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
      if (state.gl) {
        state.gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    /* ────────────────────────────────────────────────
       WebGL Context & Shader Compilation
       ──────────────────────────────────────────────── */
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
    });
    if (!gl) {
      console.warn('HolographicButton: WebGL not available');
      return;
    }
    state.gl = gl;

    /** Compile a GLSL shader from source */
    const compileShader = (source, shaderType) => {
      const shader = gl.createShader(shaderType);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(VERT_SRC, gl.VERTEX_SHADER);
    const fs = compileShader(FRAG_SRC, gl.FRAGMENT_SHADER);
    if (!vs || !fs) return;
    state.vertShader = vs;
    state.fragShader = fs;

    /** Link shaders into a program */
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);
    state.program = program;

    /* ────────────────────────────────────────────────
       Geometry — Full-screen quad (two triangles)
       Covers the entire canvas for fragment shading.
       ──────────────────────────────────────────────── */
    const positions = new Float32Array([
      -1, -1,   1, -1,  -1,  1,
      -1,  1,   1, -1,   1,  1,
    ]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    state.buffer = buffer;

    const aPosition = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    /* ────────────────────────────────────────────────
       Uniform Locations — Cached for render loop perf
       ──────────────────────────────────────────────── */
    state.uniforms = {
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      time:       gl.getUniformLocation(program, 'u_time'),
      mouse:      gl.getUniformLocation(program, 'u_mouse'),
      hover:      gl.getUniformLocation(program, 'u_hover'),
      click:      gl.getUniformLocation(program, 'u_click'),
    };

    // Enable alpha blending for the screen blend mode
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Initial sizing
    resize();

    /* ────────────────────────────────────────────────
       Render Loop — Delta-time consistent animation
       Runs at display refresh rate via rAF. Uses dt
       capping (50ms) to handle tab-switch pauses
       gracefully without physics explosion.
       ──────────────────────────────────────────────── */
    const render = (timestamp) => {
      // Delta time in seconds, capped to prevent spiral-of-death
      const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
      state.lastTime = timestamp;
      state.elapsedTime += dt;

      // Advance all spring simulations
      state.springs.mouseX.update(dt);
      state.springs.mouseY.update(dt);
      state.springs.hover.update(dt);
      state.springs.click.update(dt);

      // Exponentially decay click pulse toward zero
      if (state.springs.click.target > 0) {
        state.springs.click.target *= 0.90;
        if (state.springs.click.target < 0.005) {
          state.springs.click.target = 0;
        }
      }

      // Drive canvas opacity from hover spring
      canvas.style.opacity = state.springs.hover.value;

      // Upload uniforms to GPU
      gl.uniform2f(state.uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(state.uniforms.time, state.elapsedTime);
      gl.uniform2f(
        state.uniforms.mouse,
        state.springs.mouseX.value,
        state.springs.mouseY.value
      );
      gl.uniform1f(state.uniforms.hover, state.springs.hover.value);
      gl.uniform1f(state.uniforms.click, state.springs.click.value);

      // Draw the full-screen quad
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Schedule next frame
      state.animId = requestAnimationFrame(render);
    };

    state.lastTime = performance.now();
    state.animId = requestAnimationFrame(render);

    /* ────────────────────────────────────────────────
       Event Handlers — Mouse interaction bindings
       ──────────────────────────────────────────────── */

    /** Track normalized mouse position within button */
    const onMouseMove = (e) => {
      const rect = button.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height; // Flip Y for WebGL
      state.springs.mouseX.target = x;
      state.springs.mouseY.target = y;
    };

    /** Fade in fluid, snap mouse to entry coordinate */
    const onMouseEnter = (e) => {
      state.isHovering = true;
      state.springs.hover.target = 1.0;
      // Snap to entry point so fluid appears at cursor, not center
      const rect = button.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1.0 - (e.clientY - rect.top) / rect.height;
      state.springs.mouseX.snap(x);
      state.springs.mouseY.snap(y);
      resize(); // Ensure canvas dimensions match
    };

    /** Fade out fluid */
    const onMouseLeave = () => {
      state.isHovering = false;
      state.springs.hover.target = 0.0;
    };

    /** Trigger click shockwave — spike click spring to 1.0 */
    const onMouseDown = () => {
      state.springs.click.snap(1.0);
      state.springs.click.target = 0.0;
    };

    const onMouseUp = () => {
      // Click spring is already decaying via the render loop
    };

    // Bind events
    button.addEventListener('mousemove', onMouseMove);
    button.addEventListener('mouseenter', onMouseEnter);
    button.addEventListener('mouseleave', onMouseLeave);
    button.addEventListener('mousedown', onMouseDown);
    button.addEventListener('mouseup', onMouseUp);

    // Observe button resize (layout shifts, responsive)
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(button);

    /* ────────────────────────────────────────────────
       Cleanup — Cancel animation, remove listeners,
       and release all WebGL resources.
       ──────────────────────────────────────────────── */
    return () => {
      if (state.animId) cancelAnimationFrame(state.animId);
      button.removeEventListener('mousemove', onMouseMove);
      button.removeEventListener('mouseenter', onMouseEnter);
      button.removeEventListener('mouseleave', onMouseLeave);
      button.removeEventListener('mousedown', onMouseDown);
      button.removeEventListener('mouseup', onMouseUp);
      resizeObserver.disconnect();
      if (state.program) gl.deleteProgram(state.program);
      if (state.vertShader) gl.deleteShader(state.vertShader);
      if (state.fragShader) gl.deleteShader(state.fragShader);
      if (state.buffer) gl.deleteBuffer(state.buffer);
    };
  }, []);

  /* ── Build CSS class string ── */
  const sizeClass = size === 'sm' ? 'holo-btn--sm'
                  : size === 'lg' ? 'holo-btn--lg'
                  : '';

  return (
    <button
      ref={buttonRef}
      type={type}
      className={`holo-btn ${sizeClass} ${fullWidth ? 'holo-btn--full' : ''} ${className}`}
      onClick={onClick}
    >
      <canvas ref={canvasRef} className="holo-canvas" />
      <span className="holo-text">{children}</span>
    </button>
  );
}
