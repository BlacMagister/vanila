import * as T from "three";

// Reproject visible surfaces into the previous camera frame. Reject depth edges.
export function motion(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  cam: T.PerspectiveCamera,
) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
  });
  const previous = new T.Matrix4(),
    current = new T.Matrix4(),
    warp = new T.Matrix4();
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        blur: { value: false },
        skyMap: { value: null as T.Texture | null },
        outdoor: { value: false },
        colorMap: { value: target.texture },
        depthMap: { value: target.depthTexture },
        warp: { value: warp },
      },
      vertexShader: `varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
 varying vec2 vUv;
 uniform sampler2D colorMap,depthMap,skyMap;
 uniform bool outdoor;
 uniform mat4 warp; uniform bool blur;
 void main(){
 float depth=texture2D(depthMap,vUv).r;
 vec3 sum = (outdoor && depth>=1.) ? texture2D(skyMap,vUv).rgb : texture2D(colorMap,vUv).rgb;
 float count=1.;
 if(blur && depth<1.){
 vec4 old=warp*vec4(vec3(vUv,depth)*2.-1.,1.);
 vec2 delta=clamp(.5*old.xy/old.w+.5-vUv,vec2(-.023),vec2(.023));
 // Keep the tracked character sharp.
 delta*=smoothstep(.09,.27,length(vUv-vec2(.5,.39)));
 if(dot(delta,delta)>0.) for(int i=1;i<=4;i++){
 vec2 p=vUv+delta*float(i)*.16;
 if(abs(texture2D(depthMap,p).r-depth)<.00065){
 sum+=texture2D(colorMap,p).rgb;
 count+=1.;
 }
 }
 }
 gl_FragColor=vec4(sum/count,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  quad.frustumCulled = false;
  const size = new T.Vector2();
  let lastInside = false,
    valid = false;
  return (
    moving: boolean,
    inside: boolean,
    low: boolean,
    dirty: boolean,
    sky: T.Texture | undefined,
  ) => {
    cam.updateMatrixWorld();
    current.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    renderer.getDrawingBufferSize(size);
    if (!low) {
      quad.material.uniforms.blur.value =
        moving &&
        inside === lastInside &&
        target.width === size.x &&
        target.height === size.y;
      quad.material.uniforms.skyMap.value = sky ?? null;
      quad.material.uniforms.outdoor.value = !!sky;
      if (quad.material.uniforms.blur.value)
        warp.copy(current).invert().premultiply(previous);
      if (
        !valid ||
        dirty ||
        moving ||
        inside !== lastInside ||
        target.width !== size.x ||
        target.height !== size.y
      ) {
        target.setSize(size.x, size.y);
        renderer.setRenderTarget(target);
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
        valid = true;
      }
      renderer.render(quad, cam);
    } else {
      valid = false;
      target.setSize(1, 1);
      renderer.render(scene, cam);
    }
    previous.copy(current);
    lastInside = inside;
    return target.depthTexture!;
  };
}
