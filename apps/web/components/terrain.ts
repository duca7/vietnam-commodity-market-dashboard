import {BufferGeometry,Float32BufferAttribute,LineBasicMaterial,LineSegments,PerspectiveCamera,Scene,WebGLRenderer,Color} from 'three';
export function draw(host:HTMLElement){
 let renderer:WebGLRenderer;
 try{renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
 const scene=new Scene(),camera=new PerspectiveCamera(35,1,0.1,100);
 camera.position.set(4.8,4.0,6.2);camera.lookAt(0,0,-0.35);
 const points:number[]=[];
 function vertex(i:number,j:number){const x=i/8-4,z=j/8-3;
   const ridge=(cx:number,cz:number,h:number,w:number)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)/w);
   const y=ridge(-1.15,-0.1,1.45,1.9)+ridge(1.2,-0.75,1.8,1.05)+ridge(1.9,1.4,.75,.9)+.09*Math.sin(3*x+2*z)*Math.cos(z);
   return [x,y-.65,z];}
 for(let i=0;i<=64;i++)for(let j=0;j<=48;j++){if(i<64)points.push(...vertex(i,j),...vertex(i+1,j));if(j<48)points.push(...vertex(i,j),...vertex(i,j+1));}
 const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(points,3));
 const material=new LineBasicMaterial({color:new Color('#49b693'),transparent:true,opacity:.57});
 scene.add(new LineSegments(geometry,material));renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.appendChild(renderer.domElement);
 const render=()=>{const w=host.clientWidth,h=host.clientHeight;if(!h||!w)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);};
 render();const observer=new ResizeObserver(render);observer.observe(host);
 return ()=>{observer.disconnect();geometry.dispose();material.dispose();renderer.dispose();renderer.domElement.remove();};
}
