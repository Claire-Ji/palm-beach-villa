// Evaluate on a direction, so the star field stays fixed during camera motion.
// The same patch of sky is visible in the terrace panorama and the walk.
export const nightSky=`
float seedSky(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float dust(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(seedSky(i),seedSky(i+vec2(1.,0.)),f.x),
            mix(seedSky(i+vec2(0.,1.)),seedSky(i+1.),f.x),f.y);
}
float stars(vec2 p,float rate){
 vec2 tile=floor(p);
 float h=seedSky(tile);
 vec2 d=fract(p)-.16-.68*vec2(seedSky(tile+4.),seedSky(tile-7.));
 float r2=dot(d,d);
 float w=clamp(length(fwidth(p)),.06,.6);
 float falloff=exp(-r2/(.0014+.19*w*w));
 return smoothstep(1.-rate,1.,h)*falloff*min(1.,.14/w);
}
vec3 milkyWay(vec3 dir){
 // Stereographic projection centred above the Atlantic.
 vec2 p=dir.xy*2./max(.1,1.-dir.z);
 vec2 q=mat2(.86,-.51,.51,.86)*p-vec2(.13,.255);
 float cloud=.44*dust(q*12.)+.28*dust(q*29.)+.18*dust(q*66.)+.1*dust(q*155.);
 float y=q.y+.067*(dust(q*7.)-.5);
 float band=exp(-58.*y*y)*(.48+.52*exp(-3.*q.x*q.x));
 float lane=1.-.67*exp(-1200.*y*y);
 float mist=band*lane*max(.0,cloud-.25)*.19;
 float points=stars(p*112.,.047+band*.13)*.37+stars(p*256.,.04+band*.3)*.17;
 return smoothstep(.028,.22,dir.y)*smoothstep(-.15,.54,-dir.z)*
  (vec3(.91,.84,1.)*mist+vec3(.9,.94,1.)*points);
}
`;
