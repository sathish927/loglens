"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(1.0, uResolution.y);

    // Continuous S-curve liquid pour path driven by scroll progress
    float yProgress = (1.0 - uv.y) + uScroll * 1.15;
    float streamCenter = 0.52
      + 0.24 * sin(yProgress * 3.2 - 0.6)
      + 0.12 * cos(yProgress * 5.8 + uTime * 0.25);

    vec2 flowUv = vec2(uv.x * aspect, uv.y * 2.2 + uTime * 0.14 + uScroll * 1.8);
    float n = fbm(flowUv * 1.9);
    float dist = abs(uv.x - streamCenter + (n - 0.5) * 0.14);

    float bodyMask = smoothstep(0.14, 0.02, dist);
    float rimMask = smoothstep(0.065, 0.008, abs(dist - 0.055));

    vec3 wine = vec3(0.31, 0.06, 0.10);
    vec3 crimson = vec3(0.60, 0.145, 0.20);
    vec3 coral = vec3(0.937, 0.42, 0.447);
    vec3 blush = vec3(1.0, 0.788, 0.71);

    vec3 col = mix(wine, crimson, smoothstep(0.2, 0.85, n));
    col = mix(col, coral, bodyMask * 0.55);
    col += blush * rimMask * 0.48;

    float alpha = clamp(bodyMask * 0.42 + rimMask * 0.28, 0.0, 0.65);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function LiquidLayer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const ribbonPathRef = useRef<SVGPathElement>(null);
  const highlightPathRef = useRef<SVGPathElement>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement>(null);

  // Lazy-load Three.js liquid pour shader on desktop after first paint
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    if (prefersReduced || !isDesktop) return;

    let rafId = 0;
    let disposed = false;
    let cleanupFn: (() => void) | null = null;

    const timer = window.setTimeout(async () => {
      const canvas = webglCanvasRef.current;
      if (!canvas || disposed) return;

      try {
        const THREE = await import("three");
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight, false);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        const uniforms = {
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uResolution: {
            value: new THREE.Vector2(window.innerWidth, window.innerHeight),
          },
        };

        const material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          uniforms,
          transparent: true,
          depthWrite: false,
        });

        const geometry = new THREE.PlaneGeometry(2, 2);
        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);

        const onResize = () => {
          renderer.setSize(window.innerWidth, window.innerHeight, false);
          uniforms.uResolution.value.set(
            window.innerWidth,
            window.innerHeight
          );
        };
        window.addEventListener("resize", onResize, { passive: true });

        const clock = new THREE.Clock();
        const animate = () => {
          if (disposed) return;
          uniforms.uTime.value = clock.getElapsedTime();
          const maxScroll = Math.max(
            1,
            document.documentElement.scrollHeight - window.innerHeight
          );
          uniforms.uScroll.value = window.scrollY / maxScroll;
          renderer.render(scene, camera);
          rafId = window.requestAnimationFrame(animate);
        };
        animate();

        cleanupFn = () => {
          window.removeEventListener("resize", onResize);
          window.cancelAnimationFrame(rafId);
          geometry.dispose();
          material.dispose();
          renderer.dispose();
        };
      } catch {
        // Fallback SVG ribbon remains visible if WebGL is unavailable
      }
    }, 150);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      if (cleanupFn) cleanupFn();
    };
  }, []);

  useGSAP(
    () => {
      const path = ribbonPathRef.current;
      const highlight = highlightPathRef.current;
      if (!path || !highlight) return;

      const length = path.getTotalLength();
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([path, highlight], {
          strokeDasharray: length,
          strokeDashoffset: 0,
          opacity: 0.75,
        });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(path, {
          strokeDasharray: length,
          strokeDashoffset: length * 0.68,
        });
        gsap.set(highlight, {
          strokeDasharray: `${length * 0.14} ${length}`,
          strokeDashoffset: length * 0.14,
        });

        gsap.to(path, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: document.documentElement,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.4,
          },
        });

        gsap.to(highlight, {
          strokeDashoffset: -length,
          ease: "none",
          scrollTrigger: {
            trigger: document.documentElement,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.25,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Desktop Three.js WebGL Liquid Pour Shader */}
      <canvas
        ref={webglCanvasRef}
        className="hidden h-full w-full lg:block"
      />

      {/* Continuous SVG Liquid Ribbon (mobile + WebGL backdrop) */}
      <svg
        viewBox="0 0 1440 2400"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-0 h-full w-full opacity-75"
      >
        <defs>
          <linearGradient
            id="liquidBodyGrad"
            x1="0.8"
            y1="0"
            x2="0.2"
            y2="1"
          >
            <stop offset="0%" stopColor="#FFC9B5" stopOpacity="0.45" />
            <stop offset="18%" stopColor="#EF6B72" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#9A2533" stopOpacity="0.65" />
            <stop offset="85%" stopColor="#4F0F19" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#EF6B72" stopOpacity="0.45" />
          </linearGradient>

          <linearGradient
            id="liquidHighlightGrad"
            x1="0"
            y1="0"
            x2="1"
            y2="1"
          >
            <stop offset="0%" stopColor="#FFF1EA" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#FFC9B5" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#EF6B72" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <path
          d="M 1180 -60 C 1100 180, 1280 340, 1020 480 C 740 630, 320 560, 220 760 C 120 960, 480 1080, 740 1160 C 1020 1245, 1220 1380, 1080 1600 C 940 1820, 420 1860, 560 2080 C 680 2260, 1080 2240, 1220 2360"
          fill="none"
          stroke="rgba(154, 37, 51, 0.24)"
          strokeWidth="120"
          strokeLinecap="round"
        />

        <path
          ref={ribbonPathRef}
          d="M 1180 -60 C 1100 180, 1280 340, 1020 480 C 740 630, 320 560, 220 760 C 120 960, 480 1080, 740 1160 C 1020 1245, 1220 1380, 1080 1600 C 940 1820, 420 1860, 560 2080 C 680 2260, 1080 2240, 1220 2360"
          fill="none"
          stroke="url(#liquidBodyGrad)"
          strokeWidth="44"
          strokeLinecap="round"
        />

        <path
          ref={highlightPathRef}
          d="M 1180 -60 C 1100 180, 1280 340, 1020 480 C 740 630, 320 560, 220 760 C 120 960, 480 1080, 740 1160 C 1020 1245, 1220 1380, 1080 1600 C 940 1820, 420 1860, 560 2080 C 680 2260, 1080 2240, 1220 2360"
          fill="none"
          stroke="url(#liquidHighlightGrad)"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
