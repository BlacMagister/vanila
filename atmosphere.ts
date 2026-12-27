import * as T from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { noise } from "./noise.ts";

export function atmosphere(renderer: T.WebGLRenderer, scene: T.Scene) {
  const sky = new Sky();
  sky.scale.setScalar(40);
  const mat = sky.material,
    u = mat.uniforms;
  u.sunPosition.value.set(-8, 14, 7);
  u.turbidity.value = 3;
  u.rayleigh.value = 1.65;
  const field = new T.Data3DTexture(
    Uint8Array.from(noise(48, true), (h) => Math.min(255, h * 255)),
    48,
    48,
    48,
  );
  field.format = T.RedFormat;
  field.minFilter = field.magFilter = T.LinearFilter;
  field.wrapS = field.wrapT = field.wrapR = T.RepeatWrapping;
  field.needsUpdate = true;
  const time = { value: 0 },
    dark = { value: 0 };
  Object.assign(u, { field: { value: field }, time, dark });
  mat.fragmentShader =
    "uniform highp sampler3D field; uniform float time,dark;\n" +
    mat.fragmentShader.replace(
      "gl_FragColor = vec4( retColor, 1.0 );",
      `
 vec3 atm=mix(vec3(.64,.84,.96),vec3(.075,.44,.89),smoothstep(0.,.32,direction.y));
 vec3 skyColor=mix(atm,retColor/(.6+retColor),.38);
 skyColor=mix(skyColor,vec3(.012,.025,.086),dark);
 // Integrate opacity through a horizontal slab of moving 3D density.
 if(direction.y>.025){
 float trans=1.;
 vec3 radiance=vec3(0.);
 for(int i=0;i<14;i++){
 float h=(float(i)+.5)/14.;
 vec3 p=direction*((1.+.42*h)/direction.y)*.21;
 p.x+=time*.006;
 float n=texture(field,p).r+.21*texture(field,p*3.6).r;
 float density=smoothstep(.53,.78,n-.48*pow(abs(h-.5)*2.,2.));
 float alpha=1.-exp(-density*.65);
 vec3 light=mix(vec3(.59,.73,.89),vec3(1.,.99,.94),smoothstep(.0,.45,h));
 radiance+=trans*alpha*light;
 trans*=1.-alpha;
 if(trans<.025)break;
 }
 skyColor=mix(skyColor,skyColor*trans+radiance*mix(1.,.095,dark),smoothstep(.025,.11,direction.y));
 }
 gl_FragColor=vec4(skyColor,1.);
 `,
    );
  const target = new T.WebGLRenderTarget(384, 192, { depthBuffer: false });
  const camera = new T.PerspectiveCamera();
  const dust = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time,
        dark,
        depthMap: { value: null },
        overlay: { value: false },
      },
      vertexShader: `
 uniform float time,dark;
 varying float glow;
 void main(){
 vec3 p=position;
 float seed=p.x*31.+p.z;
 // Wrap the field around the camera, without dragging the motes with Rubi.
 p.xz=mod(p.xz-modelMatrix[3].xz+vec2(13.,5.),vec2(26.,16.))-vec2(13.,5.);
 p.x+=.55*sin(time*.7+seed);
 p.y+=.38*sin(time+seed);
 p.z+=.45*cos(seed+time*.37);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp((46.+dark*50.)/-v.z,1.,13.);
 glow=(.58+.42*sin(seed+time*2.))*smoothstep(3.,8.,-v.z);
 }`,
      fragmentShader: `
 varying float glow; uniform float dark;
 uniform bool overlay;
 uniform sampler2D depthMap;
 void main(){
 if(overlay && gl_FragCoord.z>texelFetch(depthMap,ivec2(gl_FragCoord.xy),0).r) discard;
 float r=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(1.,.91,.32,glow*(1.-smoothstep(.1,1.,r))*(.76+.24*dark));
 #include <colorspace_fragment>
 }`,
    }),
  );
  const pts = [];
  for (let i = 0; i < 320; i++)
    pts.push(
      Math.random() * 26 - 13,
      0.5 + Math.random() * 4,
      Math.random() * 16 - 5,
    );
  dust.geometry.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  // Dust animates independently over the cached colour and depth buffers.
  const overlay = new T.Scene();
  overlay.add(dust);
  let next = 0;
  const flat = new T.Color();
  function weather(
    cam: T.PerspectiveCamera,
    t: number,
    night: boolean,
    low: boolean,
    inside: boolean,
    x: number,
    z: number,
  ) {
    dust.position.set(x, 0, z - 5);
    if (low && dust.parent !== scene) scene.add(dust);
    if (!low && dust.parent !== overlay) overlay.add(dust);
    dust.material.uniforms.overlay.value = !low;
    time.value = t;
    dust.visible = !inside;
    dust.geometry.setDrawRange(0, low ? 80 : 320);
    if (low || inside) {
      dark.value = Number(night);
      scene.background = flat.setHex(night ? 0x172548 : 0xabe3fa);
      next = 0;
      return;
    }
    if (
      t >= next ||
      dark.value !== Number(night) ||
      camera.aspect !== cam.aspect
    ) {
      dark.value = Number(night);
      camera.copy(cam);
      camera.position.set(0, 0, 0);
      target.setSize(Math.round(224 * cam.aspect), 224);
      renderer.setRenderTarget(target);
      renderer.render(sky, camera);
      renderer.setRenderTarget(null);
      next = t + 0.12;
    }
    scene.background = null;
    return target.texture;
  }
  function particles(cam: T.PerspectiveCamera, depth: T.Texture) {
    dust.material.uniforms.depthMap.value = depth;
    renderer.autoClear = false;
    renderer.render(overlay, cam);
    renderer.autoClear = true;
  }
  return { weather, particles };
}
