import * as THREE from 'three';

export interface RingConfig {
  colorBase: number;
  colorGlow: number;
  speed: number;
  thickness: number;
  radiusOffset: number;
  intensity: number;
  organicComplexity: number;
}

export const DEFAULT_CONFIG = {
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

function generateFragmentShader(config: typeof DEFAULT_CONFIG) {
  let ringLogic = "";
  
  config.rings.forEach((r, i) => {
    const cb = new THREE.Color(r.colorBase);
    const cbStr = "vec3(" + cb.r.toFixed(3) + ", " + cb.g.toFixed(3) + ", " + cb.b.toFixed(3) + ")";
    const cg = new THREE.Color(r.colorGlow);
    const cgStr = "vec3(" + cg.r.toFixed(3) + ", " + cg.g.toFixed(3) + ", " + cg.b.toFixed(3) + ")";
    
    const speed = r.speed.toFixed(3);
    const thickness = r.thickness.toFixed(4);
    const radOff = r.radiusOffset.toFixed(4);
    const intensity = r.intensity.toFixed(3);
    const complex = r.organicComplexity.toFixed(3);
    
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

export class MagicPortal extends HTMLElement {
  private config: typeof DEFAULT_CONFIG;
  private scene?: THREE.Scene;
  private camera?: THREE.OrthographicCamera;
  private renderer?: THREE.WebGLRenderer;
  private portalMaterial?: THREE.ShaderMaterial;
  private particleMaterial?: THREE.ShaderMaterial;
  private clock?: THREE.Clock;
  private animationFrameId?: number;
  private resizeObserver?: ResizeObserver;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.config = JSON.parse(JSON.stringify(DEFAULT_CONFIG)); 
  }

  // Allow setting custom configuration dynamically
  set portalConfig(newConfig: Partial<typeof DEFAULT_CONFIG>) {
    this.config = { ...this.config, ...newConfig };
    this.rebuildShader();
  }

  get portalConfig() {
    return this.config;
  }

  // Observed attributes for easy HTML-level configuration
  static get observedAttributes() {
    return ['video-id', 'no-interaction', 'pitch', 'yaw', 'roll', 'scale', 'width', 'height'];
  }

  attributeChangedCallback(name: string, _oldVal: string, newVal: string) {
    if (name === 'video-id') {
      const iframe = this.shadowRoot?.querySelector('#yt-iframe') as HTMLIFrameElement;
      if (iframe && newVal) {
        iframe.src = "https://www.youtube.com/embed/" + newVal + "?autoplay=1&mute=0&controls=1&loop=1&playlist=" + newVal;
      }
    } else if (['pitch', 'yaw', 'roll', 'scale'].includes(name)) {
      this.updateTransform();
    } else if (name === 'width') {
      this.style.width = isNaN(Number(newVal)) ? newVal : newVal + 'px';
    } else if (name === 'height') {
      this.style.height = isNaN(Number(newVal)) ? newVal : newVal + 'px';
    }
  }

  private updateTransform() {
      const container = this.shadowRoot?.getElementById('portal-container');
      if (container) {
          const pitch = this.getAttribute('pitch') || '0';
          const yaw = this.getAttribute('yaw') || '0';
          const roll = this.getAttribute('roll') || '0';
          const scale = this.getAttribute('scale') || '1';
          container.style.transform = `perspective(1200px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg) scale(${scale})`;
      }
  }

  connectedCallback() {
      // Define inner markup with isolated styles
      this.shadowRoot!.innerHTML = `
        <style>
          :host {
            display: block;
            position: relative;
            width: 100%;
            height: 100%;
            min-width: 300px;
            min-height: 200px;
          }
          
          #portal-container {
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            pointer-events: none; /* Let canvas handle its own depth, but mostly we want clicks to pass to iframe if possible */
            transform-style: preserve-3d;
            transition: transform 0.1s ease-out;
          }
          
          canvas.webgl {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 10;
            pointer-events: none; /* Let clicks pass through the magic ring to the iframe */
          }
          
          #iframe-wrapper {
            position: relative;
            width: 86%; /* Slightly smaller than canvas bounds to fit inside ring (0.86 aligns with 0.88 radius) */
            height: 86%;
            border-radius: 50%; /* Oval/ellipse shape to match WebGL */
            overflow: hidden;
            z-index: 5;
            box-shadow: 0 0 50px rgba(0, 0, 0, 0.9) inset;
            background: #000;
            pointer-events: auto; 
            border: 4px solid rgba(130, 90, 255, 0.2);
          }
          
          #yt-iframe {
            width: 150%;
            height: 150%;
            border: none;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            /* Fill the bounding box */
            pointer-events: auto;
          }
          
          /* Full interactable block if not disabled */
          :host([no-interaction]) #yt-iframe {
            pointer-events: none;
          }
        </style>
        
        <div id="portal-container">
          <div id="iframe-wrapper">
            <iframe id="yt-iframe" src="" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
          </div>
        </div>
      `;

      // Initialization
      const videoId = this.getAttribute('video-id');
      if (videoId) {
        this.attributeChangedCallback('video-id', '', videoId);
      }
      this.updateTransform();
      
      this.initThreeBase();
  }

  disconnectedCallback() {
      if (this.animationFrameId) {
          cancelAnimationFrame(this.animationFrameId);
      }
      if (this.resizeObserver) {
          this.resizeObserver.disconnect();
      }
      if (this.renderer) {
          this.renderer.dispose();
      }
      if (this.portalMaterial) this.portalMaterial.dispose();
      if (this.particleMaterial) this.particleMaterial.dispose();
  }

  private initThreeBase() {
      const container = this.shadowRoot!.getElementById('portal-container')!;
      
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      this.camera.position.z = 1;
      
      this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      this.renderer.domElement.classList.add('webgl');
      container.appendChild(this.renderer.domElement);
      
      // Portal Material
      this.portalMaterial = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: generateFragmentShader(this.config),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      
      const planeGeometry = new THREE.PlaneGeometry(2, 2);
      const portalMesh = new THREE.Mesh(planeGeometry, this.portalMaterial);
      this.scene.add(portalMesh);
      
      // Particles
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
      
      this.particleMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(this.config.particleColor) }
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
      
      const particles = new THREE.Points(pGeom, this.particleMaterial);
      this.scene.add(particles);
      
      // Responsive Handling via ResizeObserver
      this.resizeObserver = new ResizeObserver(() => {
          const w = this.clientWidth;
          const h = this.clientHeight;
          this.renderer!.setSize(w, h, false);
      });
      this.resizeObserver.observe(this);
      
      this.clock = new THREE.Clock();
      
      const animate = () => {
        this.animationFrameId = requestAnimationFrame(animate);
        const time = this.clock!.getElapsedTime() * this.config.animationSpeed;
        
        this.portalMaterial!.uniforms.uTime.value = time;
        this.particleMaterial!.uniforms.uTime.value = time;
        
        this.renderer!.render(this.scene!, this.camera!);
      };
      
      animate();
  }

  private rebuildShader() {
      if (this.portalMaterial) {
          this.portalMaterial.fragmentShader = generateFragmentShader(this.config);
          this.portalMaterial.needsUpdate = true;
          
          if (this.particleMaterial) {
              this.particleMaterial.uniforms.uColor.value = new THREE.Color(this.config.particleColor);
          }
      }
  }
}

// Define the custom element
if (!customElements.get('magic-portal')) {
  customElements.define('magic-portal', MagicPortal);
}
