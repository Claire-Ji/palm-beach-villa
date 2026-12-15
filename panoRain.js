// Overlay three-dimensional particles using the panorama camera's measured
// world position. A Blender-derived radial depth map masks foreground objects.
export async function rainField(gl){
 const z=new Image();z.src='quick/rain-depth.png';await z.decode();
 const depth=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,depth);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,z);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.activeTexture(gl.TEXTURE0);
 const program=gl.createProgram();
 function attach(type,text){
  const shader=gl.createShader(type);gl.shaderSource(shader,'#version 300 es\n'+text);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`
 precision highp float;
 uniform float clock;
 uniform vec4 aim;
 uniform highp sampler2D depth;
 uniform bool hit;
 uniform float px;
 out float alpha;
 out float widthCoord;
 vec3 seed3(float i){
   vec3 q=fract((i+1.)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
   return fract((q.xxy+q.yzz)*q.zyx);
 }
 void main(){
  // A narrow ribbon follows the path the drop travels during exposure.
  // Use the projected width of millimetre drops, with defocus up close.
  int j=gl_VertexID%6;
  float id=float(gl_VertexID/6);
  float tip=(j==1||j==4||j==5)?1.:0.;
  widthCoord=hit?0.:((j==2||j==3||j==5)?1.:-1.);
  float thickness=0.;
  vec3 r=seed3(id),p;
  if(hit){
   float theta=6.2831853*float(gl_VertexID%32/2+gl_VertexID%2)/16.;
   r=seed3(float(gl_VertexID/32)+.331);
   float age=fract(clock*1.88+r.y);
   float radius=.008+.131*age;
   p=vec3((r.x-.5)*16.36+radius*cos(theta),-.048,13.22+7.04*r.z+radius*sin(theta));
   alpha=(.048+.274*max(0.,sin(theta)))*(1.-age)*smoothstep(0.,.091,age);
  }else{
   float seed=fract(r.y*348.12);
   float y=mod(r.y*11.-clock*(6.25+2.16*seed),11.);
   p=vec3((r.x-.5)*29.-.144*y,y,9.46+r.z*16.25+.027*y);
   p+=vec3(.147,-1.,-.026)*(.051+seed*.118)*tip;
   float d=length(p-vec3(-.23,1.65,9.78));
   alpha=(.096+.359*seed)*mix(.113,1.,tip)*smoothstep(.53,1.57,d)*(1.-smoothstep(6.7,18.,d));
   thickness=.0012+.0018*seed+.0019*(1.-smoothstep(.55,1.84,d));
   alpha*=mix(1.,.52,smoothstep(2.9,10.,d));
   if((abs(p.x)>4.65&&p.z<11.21&&p.y<3.4)||
    (p.y<2.4&&min(distance(p.xz,vec2(-3.44,10.72)),distance(p.xz,vec2(3.65,11.24)))<1.38))alpha=0.;
  }
  vec3 rel=p-vec3(-.23,1.65,9.78);
  float d=length(rel);
  vec2 uv=vec2(.5+atan(rel.x,rel.z)*.159154943,.5-asin(rel.y/d)*.318309886);
  if(d>textureLod(depth,uv,0.).r*32.+(hit?.182:.008))alpha=0.;
  vec3 right=vec3(cos(aim.x),0.,-sin(aim.x));
  float f=dot(rel,vec3(-right.z,0.,right.x));
  float up=rel.y*cos(aim.y)-f*sin(aim.y);
  float w=rel.y*sin(aim.y)+f*cos(aim.y);
  float dx=widthCoord*max(thickness,px*aim.z*w);
  gl_Position=vec4((dot(rel,right)+dx)/aim.z,up/aim.w,0.,w);
 }`);
 attach(gl.FRAGMENT_SHADER,`precision highp float;
 in float alpha;in float widthCoord;out vec4 outColor;
 void main(){outColor=vec4(.878,.927,.97,alpha*(1.-smoothstep(.08,1.,abs(widthCoord))));}`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc=name=>gl.getUniformLocation(program,name);
 const clock=loc('clock'),aim=loc('aim'),hit=loc('hit'),map=loc('depth'),px=loc('px');
 return (base,yaw,pitch,sx,sy)=>{
  gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(map,1);gl.uniform4f(aim,yaw,pitch,sx,sy);
  gl.uniform1f(clock,performance.now()*.001);
  gl.uniform1f(px,2.6/gl.drawingBufferWidth);
  gl.uniform1i(hit,0);gl.drawArrays(gl.TRIANGLES,0,6*18000);
  gl.uniform1i(hit,1);gl.drawArrays(gl.LINES,0,32*395);
  gl.disable(gl.BLEND);gl.useProgram(base);
 };
}
