import * as THREE from 'three';

interface RingConfig {
  colorBase: number;
  colorGlow: number;
  speed: number;
  thickness: number;
  radiusOffset: number;
  intensity: number;
  organicComplexity: number;
}

// --- CONFIGURATION ---
const CONFIG = {
  particleColor: new THREE.Color(0xdca3ff),
  animationSpeed: 1.0,
  rings: [
    {
      colorBase: 0x3300ff,
      colorGlow: 0xaa00ff,
      speed: 1.0,
      thickness: 0.012,
      radiusOffset: 0.0,
      intensity: 1.0,
      organicComplexity: 0.15
    },
    {
      colorBase: 0xff00cc,
      colorGlow: 0xff88ff,
      speed: -1.5,
      thickness: 0.008,
      radiusOffset: 0.02,
      intensity: 0.8,
      organicComplexity: 0.2
    },
    {
      colorBase: 0x00ffff,
      colorGlow: 0x0088cc,
      speed: 0.5,
      thickness: 0.005,
      radiusOffset: -0.015,
      intensity: 0.5,
      organicComplexity: 0.1
    }
  ] as RingConfig[]
};
// ---------------------

const container = document.getElementById('portal-container')!;
const appLayer = document.getElementById('app')!;
const urlInput = document.getElementById('video-url') as HTMLInputElement;
const summonBtn = document.getElementById('open-portal')!;
const ytIframe = document.getElementById('yt-iframe') as HTMLIFrameElement;

function extractYouTubeID(url: string) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
camera.position.z = 1;

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.domElement.classList.add('webgl');
container.appendChild(renderer.domElement);

function resize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize);

function generateFragmentShader() {
  let ringLogic = "";
  
  CONFIG.rings.forEach((r, i) => {
    const cb = new THREE.Color(r.colorBase);
    const cbStr = "vec3(" + cb.r.toFixed(3) + ", " + cb.g.toFixed(3) + ", " + cb.b.toFixed(3) + ")";
    const cg = new THREE.Color(r.colorGlow);
    const cgStr = "vec3(" + cg.r.toFixed(3) + ", " + cg.g.toFixed(3) + ", " + cg.b.toFixed(3) + ")";
    
    const speed = r.speed.toFixed(3);
    const thickness = r.thickness.toFixed(4);
    const radOff = r.radiusOffset.toFixed(4);
    const intensity = r.intensity.toFixed(3);
    const complex = r.organicComplexity.toFixed(3);
    
    // Construct the GLSL safely without $
    ringLogic += `
      {
          float speed = ` + speed + `;
          float thickness = ` + thickness + `;
          float radiusOffset = ` + radOff + `;
          float intensity = ` + intensity + `;
          float complexity = ` + complex + `;
          vec3 colorBase = ` + cbStr + `;
          vec3 colorGlow = ` + cgStr + `;
          
          float s = sin(uTime * 0.2 * speed);
          float c = cos(uTime * 0.2 * speed);
          mat2 rot = mat2(c, -s, s, c);
          
          vec2 fbmUV = rot * uv * 3.0 - vec2(float(` + i + `), uTime * 0.5 * abs(speed));
          float organicOffset = (fbm(fbmUV) - 0.5) * complexity;
          
          float r = dist + organicOffset;
          float baseRadius = 0.88 + radiusOffset; 
          
          float glowLine = min(100.0, thickness / abs(r - baseRadius));
          
          float t = floor(uTime * 12.0 + float(` + i + `) * 3.14); 
          float strikeAngle = hash(vec2(t, 0.0)) * 6.283 - 3.141; 
          float strikeChance = hash(vec2(t, 1.0));
          
          float lightningGlow = 0.0;
          if (strikeChance > 0.85) { 
              float angDiff = abs(angle - strikeAngle);
              if (angDiff > 3.14159) angDiff = 6.28318 - angDiff;
              
              if (angDiff < 0.6) {
                  float boltOffset = (fbm(dir * 5.0 + uTime * 20.0 * abs(speed)) - 0.5) * 0.12;
                  float boltR = dist + boltOffset;
                  float boltLine = min(100.0, (thickness * 0.5) / abs(boltR - baseRadius));
                  boltLine *= smoothstep(0.6, 0.0, angDiff);
                  lightningGlow += boltLine;
              }
          }
          
          float staticElec = fbm(dir * 8.0 + dist * 15.0 - uTime * 5.0 * sign(speed));
          float staticMask = pow(staticElec, 5.0) * smoothstep(baseRadius + 0.15, baseRadius - 0.15, r);
          
          vec3 colLayer = mix(colorBase, colorGlow, glowLine * 1.0);
          colLayer *= glowLine * intensity; 
          
          colLayer += vec3(0.9, 0.95, 1.0) * lightningGlow * 3.0 * intensity; 
          colLayer += colorGlow * staticMask * (0.5 + 0.5 * sin(uTime * 8.0));
          
          float alphaLayer = glowLine + lightningGlow + staticMask;
          
          finalColor += colLayer;
          finalAlpha += alphaLayer;
      }
    `;
  });

  return `
    uniform float uTime;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
                 mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
    }

    float fbm(vec2 p) {
      float value = 0.0;
      float amplitude = 0.5;
      for (int i = 0; i < 4; i++) {
        value += amplitude * noise(p);
        p *= 2.0;
        amplitude *= 0.5;
      }
      return value;
    }

    void main() {
      vec2 uv = vUv * 2.0 - 1.0;
      float dist = length(uv);
      float angle = atan(uv.y, uv.x);
      
      vec2 dir = vec2(cos(angle), sin(angle));
      
      vec3 finalColor = vec3(0.0);
      float finalAlpha = 0.0;
      
      ` + ringLogic + `
      
      finalAlpha = clamp(finalAlpha, 0.0, 1.0);
      finalAlpha *= smoothstep(1.0, 0.95, dist);
      
      gl_FragColor = vec4(finalColor, finalAlpha);
    }
  `;
}

// Shader Material for Portal Ring
const portalMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: generateFragmentShader(),
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const planeGeometry = new THREE.PlaneGeometry(2, 2);
const portalMesh = new THREE.Mesh(planeGeometry, portalMaterial);
scene.add(portalMesh);

// Particles System for Magical Dust
const particleCount = 150;
const pGeom = new THREE.BufferGeometry();
const pPos = new Float32Array(particleCount * 3);
const pScale = new Float32Array(particleCount);
const pOffset = new Float32Array(particleCount);

for (let i = 0; i < particleCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.88 + (Math.random() - 0.5) * 0.08;
  pPos[i*3] = Math.cos(angle) * radius;
  pPos[i*3+1] = Math.sin(angle) * radius;
  pPos[i*3+2] = 0;
  
  pScale[i] = Math.random();
  pOffset[i] = Math.random() * Math.PI * 2;
}

pGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeom.setAttribute('aScale', new THREE.BufferAttribute(pScale, 1));
pGeom.setAttribute('aOffset', new THREE.BufferAttribute(pOffset, 1));

const particleMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: CONFIG.particleColor }
  },
  vertexShader: `
    uniform float uTime;
    attribute float aScale;
    attribute float aOffset;
    varying float vAlpha;
    void main() {
      float angle = atan(position.y, position.x) + uTime * 0.2 * (aScale > 0.5 ? 1.0 : -0.8);
      float radius = length(position.xy) + sin(uTime + aOffset) * 0.02;
      vec3 newPos = vec3(cos(angle) * radius, sin(angle) * radius, position.z);
      
      vec4 mvPosition = modelViewMatrix * vec4(newPos, 1.0);
      gl_PointSize = (15.0 + sin(uTime * 3.0 + aOffset) * 8.0 * aScale);
      gl_Position = projectionMatrix * mvPosition;
      
      vAlpha = 0.4 + 0.6 * sin(uTime * 2.0 + aOffset);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying float vAlpha;
    void main() {
      vec2 st = gl_PointCoord - vec2(0.5);
      float dist = length(st);
      if (dist > 0.5) discard;
      float glow = 0.5 / dist - 1.0;
      gl_FragColor = vec4(uColor * glow, vAlpha * clamp(glow, 0.0, 1.0));
    }
  `,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const particles = new THREE.Points(pGeom, particleMaterial);
scene.add(particles);

// Animation Loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime() * CONFIG.animationSpeed;
  
  portalMaterial.uniforms.uTime.value = time;
  particleMaterial.uniforms.uTime.value = time;
  
  renderer.render(scene, camera);
}

requestAnimationFrame(() => {
  resize();
  animate();
});

// Event Listeners for Interaction
summonBtn.addEventListener('click', () => {
  const url = urlInput.value.trim();
  const videoId = extractYouTubeID(url);
  
  if (videoId) {
    ytIframe.src = "https://www.youtube.com/embed/" + videoId + "?autoplay=1&mute=0&controls=1&loop=1&playlist=" + videoId;
    appLayer.classList.add('playing');
    container.classList.add('active');
  } else {
    alert("Please enter a valid YouTube link... The magic cannot manifest an empty vision.");
  }
});

urlInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') summonBtn.click();
});
