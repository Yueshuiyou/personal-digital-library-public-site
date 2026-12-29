(()=>{
const cv=document.querySelector('#model'),{sin,cos,PI}=Math
if(!cv&&(location.search.includes('&id=')||location.search.includes('&new')))return
if(!cv)return
const still=matchMedia('(prefers-reduced-motion: reduce)').matches
let seed=321
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const names=['动画演出','电影','漫画','作画','个人随笔'],routes=['anime','movie','manga','archive','reading']
const tip=document.createElement('div');tip.id='room';tip.hidden=true;document.body.append(tip)
const gl=cv.getContext('webgl',{antialias:true,alpha:true})
const mesh=[]
let room=0,moving=0
function tri(a,b,c,color){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
 let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0]
 const light=color===lamp||color===cinemaScreen?1:.48+.52*Math.abs((-.43*x+.86*y+.28*z)/(Math.hypot(x,y,z)||1))
 const col=color.map(n=>n*light/255)
 for(const p of [a,b,c])mesh.push(...p,...(p.shade&&color!==lamp?color.map(n=>n*p.shade/255):col),room,color===cinemaScreen?2:color===lamp?1:moving)
}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function box(x,y,z,w,h,d,col){
 const p=[]
 for(let i=0;i<8;i++)p.push([x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d])
 for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[2,3,7,6],[0,1,5,4]])quad(p[a],p[b],p[c],p[d],col)
}
const cinemaScreen=[255,246,226]
const snow=[231,250,255],ice=[133,193,239],dark=[24,48,79],beam=[69,99,136],lamp=[255,196,108],wall=[148,182,211]
// Rounded cap and convex glacial keel with a continuous tangent at the snow line.
function hull(a,t){
 const k=cos(t),r=4.295*k*(1+.014*sin(5*a+.34)+.012*cos(8*a-1.4)*k)
 const f=sin(t)
 const y=-.419+(t>=0?.435*(1-(1-f)**2.1):1.349*f)+.034*sin(4*a-.6)*k*k*(1-f)+.055*Math.exp(-((k-.89)**2)*115)*Math.max(0,1+Math.sin(8*a)+.24*Math.cos(17*a))*Math.max(0,2*f)
 const q=Math.min(1,Math.max(0,(y+.72)/.46)),c=q*q*(3-2*q)
 const light=.67+.29*Math.max(0,.83*f+k*(-.52*cos(a)+.36*sin(a)))+.12*Math.pow(1-Math.abs(k*sin(a)),2)
 const col=[.139+.15*k+.68*c,.318+.265*k+.43*c,.62+.242*k+.126*c]
 return [r*cos(a),y,.826*r*sin(a),...col.map(v=>v*light),0,0]
}
let rim=[]
for(let j=0;j<=48;j++){
 const row=[]
 for(let i=0;i<=128;i++){
  row.push(hull(i*PI/64,(j/48-.5)*PI))
  if(i&&j)mesh.push(...rim[i-1],...row[i-1],...row[i],...rim[i-1],...row[i],...rim[i])
 }
 rim=row
}
for(let i=0;i<380;i++)rand()

const ivory=[255,239,211],coral=[235,122,134],blush=[255,189,184],mint=[144,224,203],jade=[48,137,137],gold=[236,171,79],oak=[187,115,78],walnut=[104,62,65],berry=[151,51,78],peach=[251,202,148],lav=[174,170,229],green=[49,141,101],glass=[94,166,199]
const inks=[coral,jade,ivory,gold,lav,berry,mint]
function disk(x,y,z,r,h,c,r2=r,n=18){
 for(let j=0;j<n;j++){
  const p=(i,t)=>[x+cos(i*2*PI/n)*(t?r2:r),y+t*h,z+sin(i*2*PI/n)*(t?r2:r)]
  quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),c)
  tri([x,y+h,z],p(j,1),p(j+1,1),c)
 }
}
function ball(x,y,z,w,h,d,c,n=12){
 const p=(i,j)=>{
 const u=i*2*PI/n,v=j*PI/8,X=cos(u)*cos(v),Y=sin(v),Z=sin(u)*cos(v),pt=[x+w*X,y+h*Y,z+d*Z]
 pt.shade=.54+.51*Math.max(0.,-.43*X+.86*Y+.28*Z)+.135*(1.-Math.abs(Z))
 return pt
 }
 for(let i=0;i<n;i++)for(let j=-4;j<4;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c)
}
function slab(x,y,z,w,h,d,r,c){
 const pt=(i,k)=>{
 i%=24;const a=(Math.floor(i/6)+i%6/5)*PI/2
 return [x+(i<6||i>=18?1:-1)*(w/2-r)+r*cos(a),y+k*h,z+(i<12?1:-1)*(d/2-r)+r*sin(a)]
 }
 for(let i=0;i<24;i++){
 quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),c)
 for(let k=0;k<2;k++)tri([x,y+k*h,z],pt(i,k),pt(i+1,k),c)
 }
}
// Reuse the atlas from the shore for the little island's evergreen silhouettes.
const sprays=[[0.0382,0.1642,0.1667,0.794],[0.8178,0.1562,0.1438,0.849],[1.8825,0.2126,0.159,1.03],[2.569,0.202,0.1406,1.012],[3.157,0.21,0.1633,0.765],[3.933,0.2172,0.1545,0.919],[4.7173,0.226,0.1546,1.087],[5.7619,0.1934,0.1582,0.992],[2.6169,0.1681,0.1982,0.783],[3.4323,0.1523,0.2205,0.844],[4.0384,0.2246,0.2344,1.002],[5.0202,0.1574,0.1985,1.015],[5.7558,0.1759,0.2233,0.825],[6.3119,0.1454,0.1984,1.053],[7.2737,0.1517,0.2174,1.094],[7.988,0.2129,0.1963,0.993],[4.8671,0.1752,0.2743,0.962],[5.7378,0.1628,0.2581,0.981],[6.5037,0.1385,0.2746,0.851],[7.3242,0.2023,0.2602,0.834],[8.1553,0.1919,0.2836,0.814],[8.7155,0.1452,0.281,0.907],[9.6284,0.1657,0.3054,0.878],[10.3251,0.1408,0.2996,1.009],[7.1389,0.1804,0.3355,1.04],[8.1329,0.1891,0.3645,0.86],[8.7413,0.1339,0.3351,0.852],[9.6955,0.1441,0.3668,0.991],[10.2708,0.1549,0.3733,0.945],[11.1343,0.1351,0.3526,0.863],[12.0166,0.1133,0.3537,0.921],[12.6469,0.1479,0.3586,0.905],[9.5648,0.16,0.4039,0.811],[10.3947,0.1633,0.409,0.787],[11.0726,0.1307,0.4146,0.862],[12.1214,0.1505,0.4039,0.972],[12.9086,0.1659,0.4212,0.953],[13.7175,0.1637,0.4085,0.795],[14.3859,0.156,0.432,0.905],[15.0273,0.1695,0.4134,0.883],[12.1456,0.0935,0.4846,0.829],[12.7982,0.1248,0.5005,0.983],[13.63,0.1503,0.4682,1.099],[14.4841,0.1389,0.4835,1.101],[15.1479,0.1373,0.4907,0.827],[16.0668,0.0959,0.4979,0.885],[16.8561,0.099,0.5028,0.968],[17.4198,0.1289,0.487,1.054],[14.4548,0.1338,0.5742,0.774],[15.4073,0.1192,0.5723,0.838],[16.1398,0.094,0.5633,1.033],[16.9142,0.1174,0.5793,1.058],[18.1548,0.1172,0.5576,0.761],[18.9146,0.0941,0.5773,0.821],[19.9155,0.0809,0.5666,1.109],[16.76,0.1157,0.6472,0.821],[17.5091,0.0726,0.653,0.888],[18.4336,0.0878,0.6192,0.976],[19.4142,0.1107,0.6204,0.945],[20.291,0.0851,0.6465,0.929],[21.0794,0.0916,0.6504,0.765],[22.266,0.086,0.6372,0.974],[19.1333,0.064,0.7152,1.054],[20.0358,0.09,0.719,0.95],[21.0869,0.0817,0.7159,0.806],[21.7661,0.0744,0.704,0.928],[22.8235,0.0844,0.7035,1.019],[23.6755,0.088,0.7178,0.82],[24.4088,0.0896,0.682,0.794],[21.5395,0.0599,0.7781,0.84],[22.6585,0.0689,0.7674,1.002],[24.1943,0.0747,0.7609,0.886],[25.2505,0.0778,0.7852,1.044],[26.5642,0.073,0.7581,0.989],[23.832,0.0365,0.8481,0.824],[25.1366,0.0353,0.8324,1.068],[26.2608,0.0449,0.8626,0.8],[27.9154,0.0368,0.8529,1.089],[28.8902,0.0527,0.8611,0.834],[26.1362,0.0324,0.8939,0.907],[27.4748,0.0283,0.8914,0.833],[29.0401,0.0311,0.9288,0.783],[30.0863,0.0319,0.8873,0.863],[31.3593,0.0304,0.8976,0.895],[0,0.017,1,1],[1.571,0.017,1,1],[3.142,0.017,1,1],[4.713,0.017,1,1]]
const firData=new DataView(Uint8Array.from(atob('XABqAH0CmwCC/t6WPP0QVu4R5d6WPJ4skN7K2t6WPEIfJe+r7t6WPEYDTgF3BT1rHH0CmwA1BhbkecwB/f93BZm9HX0CmwAABcMvnAMdxfbc9VVd9mwVg+1F/izTbrIOTOXc9bSc9mwVg+2D8Mwkk8wkV+Tg6ExOwEwkfOOS6UnCUs0joOLg6M6ew0wkfONh6NQcjXgbdQTn6+CVO0Ul4vYM1uCVO507e+qCzuCVOzY0I/e83uCVO3M0NAGI3eKTOI05VPhDy+KTOJxKTO93xuKTOCpJBfgK0+KTOA41vgF+5C5xInM0NAEQ5RDqe+szugB+5JPKIHM0NAEi5L00oz9ESf5821Vc9Wk+Kff04SzTbjs51/B827Wb9mk+Kfde18wkk55Gi/IG1FM/uTxG4/GQ1E++SNpFOvEG1N2bvjxG4/Gl09kYipUFWAGd/BSauBUUthYs4xSauLYvZCPl2BSauFoizhLG7BSauM0ECwKSA5c/H5UFWAFQBBsXeUcGuQCSA0CWGZUFWAEbA8fNnO4Qsx3387Rl94QYcRRg/DAobj8fOgz381Si9YQYcRSe7s/Yk+UmUx/75tJiv2QneB6t50w5U+QnnR375kyuxWQneB585tfgjZAecgRQ6RKZuV0oHRV10xKZubU+bB7syxKZuU43xREm3BKZuYs3dgAO3Q6WvKU8bwzIyg6WvLRNXxL9xQ6WvEJMpgmQ0g6WvPE2AAEE5JEyI4s3dgCW5BQRfBQ4/f8E5DORHos3dgCo48HIoqo7ohEB27Vl9oFBggp64TAobq5GMAQB21Wj9YFBggrk1s/Yk/JIcRCM0+JkulRJyA8V1FI+SbZJIA+M01O8vlRJyA8r09zkijf+UAcVC9d1GIL/BgL3DzEjb2MBUfpRDjS5W2MBUfoLCdGV0YL/BgIACKkKpUITFRES++h89ScUjAitBTUsar0VY/n7ACafR84Vxfge98ygwCoUZwiV9LsZmnNAyQma4hl557Q+bQIE6z8cauc7oPZR5yCZQqo7nfVD3+ahsaY+MAKn3eQdiERZF/7M3C5x4FhZUPx13jcScHZZhvny3SGaQ3RZuvkk3AKkqVdZXPyt2/wVgwAAAQACAAEAAAIAAwABBAAFAAkAAAQACQAIAAAFAAYACgAABQAKAAkAAAYABwALAAAGAAsACgAABwAEAAgAAAcACAALAAAIAAkADQAACAANAAwAAAkACgAOAAAJAA4ADQAACgALAA8AAAoADwAOAAALAAgADAAACwAMAA8AABAAEQASAAEQABIAEwABFAAVABYAARQAFgAXAAEYABkAHQAAGAAdABwAABkAGgAeAAAZAB4AHQAAGgAbAB8AABoAHwAeAAAbABgAHAAAGwAcAB8AABwAHQAhAAAcACEAIAAAHQAeACIAAB0AIgAhAAAeAB8AIwAAHgAjACIAAB8AHAAgAAAfACAAIwAAJAAlACYAASQAJgAnAAEoACkALQAAKAAtACwAACkAKgAuAAApAC4ALQAAKgArAC8AACoALwAuAAArACgALAAAKwAsAC8AACwALQAxAAAsADEAMAAALQAuADIAAC0AMgAxAAAuAC8AMwAALgAzADIAAC8ALAAwAAAvADAAMwAANAA1ADYAATQANgA3AAE4ADkAOgABOAA6ADsAATwAPQBBAAA8AEEAQAAAPQA+AEIAAD0AQgBBAAA+AD8AQwAAPgBDAEIAAD8APABAAAA/AEAAQwAAQABBAEUAAEAARQBEAABBAEIARgAAQQBGAEUAAEIAQwBHAABCAEcARgAAQwBAAEQAAEMARABHAABIAEkATgAASABOAE0AAEkASgBPAABJAE8ATgAASgBLAFAAAEoAUABPAABLAEwAUQAASwBRAFAAAEwASABNAABMAE0AUQAATQBOAFMAAE0AUwBSAABOAE8AVAAATgBUAFMAAE8AUABVAABPAFUAVAAAUABRAFYAAFAAVgBVAABRAE0AUgAAUQBSAFYAAFIAUwBYAABSAFgAVwAAUwBUAFkAAFMAWQBYAABUAFUAWgAAVABaAFkAAFUAVgBbAABVAFsAWgAAVgBSAFcAAFYAVwBbAAA='),c=>c.charCodeAt(0)).buffer)
const firN=firData.getUint16(0,true),firT=firData.getUint16(2,true)
function tree(x,z,h){
 disk(x,-.12,z,.035*h,h+.104,walnut,.007,8)
 const bark=[19,54,67],spruce=[42,89,98]
 const phase=rand()*6.28
 const verts=new Float32Array(firN*4)
 for(let i=0;i<sprays.length;i++){
  if(i%3===1&&i<72)continue
  const [a,r,level,w]=sprays[i],s=h*r*1.08,c=cos(phase+a),b=sin(phase+a)
  for(let j=0,off=4;j<firN;j++,off+=9){
   const X=firData.getInt16(off,true)/22000,Y=w*firData.getInt16(off+2,true)/22000,Z=firData.getInt16(off+4,true)/22000
   const nx=firData.getInt8(off+6)/127,ny=firData.getInt8(off+7)/127,nz=firData.getInt8(off+8)/127
   verts[j*4]=x+s*(X*c-Y*b)
   verts[j*4+1]=h*level+s*Z
   verts[j*4+2]=z-s*(X*b+Y*c)
   const sun=-.43*(nx*c-ny*b)+.86*nz-.28*(nx*b+ny*c)
   verts[j*4+3]=(.52+.53*Math.max(0,sun))*(.74+.26*level)
  }
  for(let j=0,o=4+firN*9;j<firT;j++,o+=7){
   const mat=firData.getUint8(o+6),rgb=mat===0?snow:mat===1?bark:spruce
   for(let k=0;k<3;k++){
    const v=firData.getUint16(o+2*k,true)*4,f=verts[v+3]/255
    mesh.push(verts[v],verts[v+1],verts[v+2],rgb[0]*f,rgb[1]*f,rgb[2]*f,0,0)
   }
  }
 }
 // Preserve the original layout seed for all subsequent architecture.
 for(let j=1;j<90;j++)rand()
}

for(let i=0;i<14;i++){const a=PI*(1+i/13);tree(3.91*cos(a),2.93*sin(a),1.6+rand()*1.7)}
for(let s of [-1,1]){tree(s*3.34,1.24,1.95);tree(s*2.97,1.98,1.11)}
for(let i=0;i<76;i++)rand()
slab(0,-.06,0,6.07,.26,2.96,.24,beam)
slab(0,.19,0,6.16,.07,3,.26,snow)
for(let j=0;j<6;j++){
 const z=1.57+j*.29
 slab(0,.19-j*.04,z,1.8,.085,.34,.06,j%2?ice:snow)
}
for(let s of [-1,1])for(let j=0;j<3;j++){
 const x=s*1.07,z=1.77+j*.55
 disk(x,0,z,.047,.69,dark)
 disk(x,.68,z,.12,.22,lamp,.14,8)
 disk(x,.9,z,.19,.15,dark,.025,8)
 disk(x,.94,z,.155,.13,snow,.015,8)
}
function suite(id,x,y,w,col){
 room=id
 const b=(u,v,z,W,H,D,c)=>box(x+u,y+v,z,W,H,D,c)
 const dot=(u,v,z,r,h,d,c)=>ball(x+u,y+v,z,r,h,d,c)
 const cyl=(u,v,z,r,h,c,R)=>disk(x+u,y+v,z,r,h,c,R)
 function plant(u,z){
 cyl(u,0,z,.13,.32,ivory,.19)
 for(let j=0;j<5;j++)dot(u+.1*cos(j*2.4),.45+j*.048,z+.1*sin(j*2.4),.082,.16+j*.013,.083,j%2?jade:green)
 }
 function frame(u,v,z,W,H){
 b(u,v,z,W,H,.085,ivory);b(u,v,z+.056,W-.09,H-.09,.035,glass)
 b(u,v,z+.085,.035,H,.04,ivory);b(u,v,z+.085,W,.034,.04,ivory)
 b(u,v-H*.5,z+.08,W+.1,.055,.2,ivory)
 }
 slab(x,y-.17,0,w+.075,.17,2.71,.15,ivory)
 slab(x,y-.15,0,w+.085,.057,2.72,.15,col)
 b(0,.89,-1.16,w,1.78,.15,col)
 for(let k=0;k<10;k++)b(0,.005,-.96+k*.24,w-.16,.01,.012,peach)
 for(let a of [-1,1]){
 b(a*(w*.5-.055),.89,-.035,.11,1.78,2.38,col)
 cyl(a*(w*.5-.063),0,1.16,.068,1.78,ivory)
 b(a*(w*.5-.07),.065,0,.08,.13,2.3,ivory)
 }
 b(0,.056,-1.07,w-.13,.105,.1,ivory)
 b(0,1.73,1.15,w,.081,.106,ivory)
 frame(0,.91,-1.35,w*.66,1.18)
 for(let a of [-1,1]){
 const X=a*w*.29
 cyl(X,1.46,.54,.012,.32,walnut)
 cyl(X,1.35,.54,.143,.14,id===2?berry:gold,.056)
 dot(X,1.345,.54,.104,.055,.104,lamp)
 }
 if(id===1||id===3){
 const n=id===3?16:5
 for(let j=0;j<4;j++){
 const v=.12+j*.35
 b(0,v,-.82,w-.3,.05,.45,oak)
 for(let k=0;k<n;k++){
 let W=(w-.48)/n,H=.21+rand()*.095,U=-w*.5+.24+W*(k+.5)
 b(U,v+.025+H*.5,-.754,W*.91,H,.19,inks[(j*3+k)%7])
 b(U,v+.09,-.652,W*.74,.019,.014,ivory)
 }
 }
 for(let a of [-1,1])b(a*(w/2-.18),.76,-.82,.064,1.52,.45,oak)
 if(id===1){
 b(-.1,.58,.39,1.75,.085,.63,oak)
 for(let a of [-1,1])b(a*.75-.1,.28,.39,.085,.56,.52,ivory)
 b(-.1,.92,.29,.92,.55,.1,dark);b(-.1,.92,.356,.83,.463,.03,[34,59,96])
 dot(-.1,.92,.38,.045,.045,.01,lamp)
 b(-.1,.645,.57,.61,.038,.16,mint)
 cyl(.57,.63,.46,.079,.16,coral)
 for(let i=0;i<5;i++)cyl(.525+i*.022,.76,.46,.008,.08+rand()*.16,inks[i])
 cyl(-.15,0,.98,.047,.36,walnut);dot(-.15,.38,.98,.31,.078,.24,jade)
 plant(1.04,.61)
 }else{
 cyl(0,.012,.45,.84,.021,lav)
 cyl(0,.035,.4,.082,.33,oak);cyl(0,.35,.4,.42,.06,peach)
 for(let k=0;k<3;k++){moving=k===2?-1:0;b(-.04+k*.03,.45+k*.07,.4,.43,.067,.26,inks[k])}moving=0
 for(let a of [-1,1]){dot(a*.87,.24,.47,.32,.25,.35,mint);dot(a*1.07,.42,.47,.12,.34,.34,jade)}
 }
 }else if(id===2){
 b(0,.99,-1.022,2.37,1.25,.11,walnut);b(0,.99,-.955,2.24,1.11,.032,cinemaScreen)
 moving=-1;for(let i=-10;i<10;i++)cyl((i+.5)*.111,.435,-.885,.073,1.112,i%2?berry:[194,57,71]);moving=0
 for(let a of [-1,1])for(let k=0;k<3;k++)cyl(a*(1.25-k*.095),.04,-.79,.081,1.65,k%2?coral:berry)
 for(let row=0;row<2;row++)for(let k=-2;k<=2;k++){
 const X=k*.46,Z=.04+row*.68
 slab(x+X,y+.08,Z,.42,.19,.45,.07,berry)
 slab(x+X,y+.22,Z+.18,.43,.39,.14,.065,coral)
 dot(X,.58,Z+.18,.215,.11,.085,coral)
 }
 }else if(id===4){
 frame(-.51,1,-1.04,1.28,1.19)
 for(let j=0;j<2;j++){
 const a=-.26+.91*j
 b(a,.71,.27,.062,1.39,.08,oak)
 b(a,.73,.36,.79,.93,.081,walnut);b(a,.73,.413,.726,.864,.038,ivory)
 moving=-1;dot(a,.84,.444,.22,.22,.013,j?coral:gold);moving=0
 b(a,.56,.45,.66,.14,.015,j?lav:mint)
 b(a,.26,.41,.87,.061,.19,oak)
 }
 plant(-1.05,.7)
 }else{
 frame(0,.95,-1.025,2.26,1.2)
 slab(x,y+.55,.41,2.07,.126,.78,.09,oak)
 for(let a of [-1,1])b(a*.84,.28,.41,.16,.56,.53,walnut)
 b(0,.717,.46,.63,.073,.48,jade)
 for(let a of [-1,1])b(.147*a,.76,.46,.28,.026,.445,ivory)
 moving=-1;b(.147,.776,.46,.28,.008,.445,ivory);moving=0
 cyl(-.71,.67,.37,.023,.51,walnut);cyl(-.71,1.07,.37,.195,.21,gold,.1)
 cyl(.68,.676,.46,.096,.18,blush)
 plant(1.41,-.22)
 }
}
suite(1,-1.423,.43,2.82,mint)
suite(2,1.423,.43,2.82,blush)
suite(3,-1.423,2.38,2.82,lav)
suite(4,1.423,2.38,2.82,peach)
suite(5,0,4.33,3.55,blush)
room=0
slab(0,4.16,0,5.96,.14,2.86,.18,snow)
for(let a of [-1,1]){
 for(let j=0;j<=5;j++)box(a*(1.82+j*.21),4.56,1.29,.035,.55,.041,jade)
 box(a*2.34,4.84,1.29,1.13,.06,.072,snow)
 ball(a*2.33,4.57,0,.29,.37,.32,green)
 ball(a*2.33,4.78,0,.28,.2,.32,snow)
}
room=5
// Snow packed along the edges, a timber gable and a brass attic window.
room=5
const spruce=[22,72,87], slate=[39,67,100], frosted=[188,217,247],brass=[230,147,55]
const ridgeY=7.23
function cornice(x,z,y,w,h,d){
 slab(x,y,z,w,h,d,Math.min(.055,d*.4),walnut)
 slab(x,y+h,z,w+.038,.058,d+.036,Math.min(.075,d*.38),snow)
}
for(const z of [-1.28,1.28]){
 tri([-1.96,6.1,z],[0,ridgeY,z],[1.96,6.1,z],oak)
 for(let i=-10;i<=10;i++){
  const x=i*.17,height=1.08-.57*Math.abs(x)
  box(x,6.1+height/2,z,.153,height,.09,i%2?walnut:oak)
 }
 for(let a of [-1,1]){
  const point=(x,y,depth)=>[a*x,ridgeY-.55*x+y,depth]
  for(let k=0;k<15;k++){
   const x=k*.147
   quad(point(x,0,z),point(x+.15,0,z),point(x+.15,.11,z),point(x,.11,z),slate)
  }
 }
}
for(const side of [-1,1]){
 const slope=(x,h,z)=>[side*x,ridgeY-.55*x+h,z]
 for(let j=0;j<2;j++){
  const h=j*.135
  quad(slope(0,h,-1.57),slope(2.17,h,-1.57),slope(2.17,h,1.57),slope(0,h,1.57),j?snow:walnut)
 }
 for(const z of [-1.57,1.57]){
  quad(slope(0,-.068,z),slope(2.17,-.068,z),slope(2.17,.068,z),slope(0,.068,z),oak)
  quad(slope(0,.062,z),slope(2.17,.062,z),slope(2.17,.15,z),slope(0,.15,z),frosted)
  for(let j=0;j<=17;j++){
   const x=j*.125
   ball(...slope(x,.15,z),.127,.108+rand()*.035,.135,snow,8)
   if(j%2)ball(...slope(x,-.104,z),.045,.05,.046,lamp,7)
  }
 }
 for(let j=-9;j<=9;j++){
  ball(...slope(2.15,.087,j*.17),.145,.145,.16,snow,8)
  if(j%2)disk(side*2.17,6.09,j*.17,.048,-.12-rand()*.18,ice,.004,7)
 }
}
function roundWindow(x,y,z,r){
 const pt=(i,rad,dist)=>[x+rad*cos(PI*i/16),y+rad*sin(PI*i/16),dist]
 for(let i=0;i<32;i++){
  tri([x,y,z],pt(i,r,z),pt(i+1,r,z),lamp)
  quad(pt(i,r,z+.02),pt(i+1,r,z+.02),pt(i+1,r+.054,z+.02),pt(i,r+.054,z+.02),brass)
 }
 box(x,y,z+.032,r*2,.031,.033,walnut)
 box(x,y,z+.032,.031,r*2,.033,walnut)
}
roundWindow(0,6.62,1.37,.248)
for(let j=0;j<6;j++){
 slab(-1.17,6.63+j*.14,-.34,.468,.14,.495,.046,j%2?walnut:oak)
 for(let k=-1;k<=1;k++)box(-1.17+.133*k,6.696+j*.14,-.087,.114,.092,.023,(j+k)%3?coral:oak)
}
cornice(-1.17,-.34,7.46,.59,.099,.6)
room=0
for(let side of [-1,1]){
 for(let j=0;j<2;j++){
  const y=.41+j*1.95
  for(const z of [-.98,-.41,.15,.73]){
   box(2.85*side,y+.89,z,.084,1.72,.04,oak)
  }
  for(const z of [-.56,.52]){
   box(2.9*side,y+.93,z,.115,.95,.73,walnut)
   box(2.96*side,y+.93,z,.018,.82,.62,lamp)
   box(2.98*side,y+.93,z,.03,.036,.64,walnut)
   box(2.98*side,y+.93,z,.03,.84,.038,walnut)
   cornice(2.96*side,z,y+.397,.2,.07,.83)
  }
  for(let k=0;k<6;k++)box(side*2.84,y+.22+k*.26,1.19,.166,.05,.167,oak)
 }
 for(let j=0;j<3;j++){
  const x=side*(1.85+.42*j)
  ball(x,4.37,1.03,.27,.22,.18,spruce)
  ball(x,4.51,1.03,.25,.12,.18,snow)
 }
}
for(const y of [.24,2.19,4.14]){
 cornice(0,1.35,y,5.99,.09,.176)
 for(const side of [-1,1])cornice(side*2.925,0,y,.14,.085,2.814)
}
for(let j=-21;j<=21;j++){
 const x=j*.136
 ball(x,4.308+rand()*.04,1.379,.122,.064+rand()*.03,.14,snow,8)
 if(j%3===0)disk(x,4.255,1.426,.042,-.09-rand()*.13,frosted,.005,7)
}
for(const y of [2.15,4.1]){
 for(let j=-23;j<24;j++){
  const x=j*.12,v=y-.084*Math.abs(sin(x*2.24))
  box(x,v,1.405,.136,.017,.015,spruce)
  if(j%2)ball(x,v-.034,1.41,.031,.039,.031,lamp,6)
 }
}
for(let i=0;i<166;i++)rand()
for(let side of [-1,1])for(let j=0;j<3;j++){
 const z=1.77+j*.55
 disk(side*1.07,.65,z,.148,.05,brass)
 for(let k=0;k<4;k++){
  const a=k*PI/2+.78
  disk(side*1.07+cos(a)*.128,.7,z+sin(a)*.128,.012,.2,walnut)
 }
}
for(let j=0;j<10;j++){
 const x=-1.47+.055*sin(j*4)
 ball(x,.014,1.54+j*.161,.045,.012,.074,frosted,6)
}
const manX=1.91,manZ=2.09
ball(manX,.28,manZ,.35,.365,.33,snow,16)
ball(manX,.78,manZ,.26,.257,.255,snow,16)
disk(manX,.54,manZ,.253,.092,berry)
box(manX+.147,.438,manZ+.28,.104,.29,.065,berry)
for(const side of [-1,1])ball(manX+.094*side,.813,manZ+.225,.027,.028,.026,dark,7)
ball(manX,.742,manZ+.271,.044,.04,.109,[253,114,34],8)
disk(manX,.958,manZ,.288,.048,jade)
ball(manX,1,manZ,.247,.189,.245,jade)
ball(manX,1.198,manZ,.085,.087,.083,ivory,8)
for(let j=0;j<2;j++)ball(manX,.23+j*.14,manZ+.326,.033,.031,.025,walnut,7)

let yaw=-.23,pitch=.163,zoom=1,goal=1,entering=false,hot=0,drag=null,until=0,prevTime=0,pos=null
let focusX=0,focusY=3.02,panX=0,panY=3.02;let draw
// Damped focus stays in model space, independent of pointer event frequency.
const interest = new Float32Array(5)
let scanFrame=0, focusLink=0
function aim(dt){
 const picked=motion ? motion.target : drag ? 0 : hot||focusLink
 const alpha=still?1:1-Math.exp(-Math.min(90,dt)*.007)
 for(let i=0;i<5;i++)interest[i]+=((picked===i+1?1:0)-interest[i])*alpha
 if(motion)return
 const w=still?0:.072
 const horizontal=(interest[1]+interest[3]-interest[0]-interest[2])*1.423
 const vertical=(1.25-3.02)*(interest[0]+interest[1])+.21*(interest[2]+interest[3])+2.15*interest[4]
 panX=horizontal*w;panY=3.02+vertical*w
 zoom+=(goal*(1+(picked&&!still?.047:0))-zoom)*alpha
}
for (const link of document.querySelectorAll('.profile a')) {
 const index=routes.indexOf(new URL(link.href).searchParams.get('s'))+1
 const start=()=>{focusLink=index}
 const stop=()=>{focusLink=0}
 link.addEventListener('pointerenter',start)
 link.addEventListener('pointerleave',stop)
 link.addEventListener('focus',start)
 link.addEventListener('blur',stop)
}
// Soft particles live on a separate plane. Project the flue with the model camera.
const drift=document.createElement('canvas')
drift.id='drift';drift.setAttribute('aria-hidden','true');cv.after(drift)
const dust=drift.getContext('2d')
const particle=document.createElement('canvas')
particle.width=particle.height=64
const paint=particle.getContext('2d'),spot=paint.createRadialGradient(32,32,0,32,32,32)
for(const [stop,opacity] of [[0,.98],[.46,.55],[1,0]])spot.addColorStop(stop,'rgba(218,240,255,'+opacity+')')
paint.fillStyle=spot;paint.fillRect(0,0,64,64)
function flurry(t){
 const w=drift.width,h=drift.height
 dust.clearRect(0,0,w,h)
 const xr=-1.17*cos(yaw)-.34*sin(yaw)-panX*cos(yaw)
 const yr=7.614-panY,zr=-.34*cos(yaw)+1.17*sin(yaw)
 const s=Math.min(w/10.38,h/11.03)*zoom/(1-zoom*.047*(zr*cos(pitch)+yr*sin(pitch)))
 const cx=w/2+xr*s,cy=h/2-(yr*cos(pitch)-zr*sin(pitch))*s
 for(let j=0;j<16;j++){
  const p=(t*.34+j/16)%1
  let r=s*(.075+.23*p)
  dust.globalAlpha=.2*(1-p)
  dust.drawImage(particle,cx+s*(.56*p*p+.115*sin(p*8-t*1.4)*p)-r,cy-s*(p*1.4+.05)-r,2*r,2*r)
 }
 cv.iceInFront?.(dust,w,h,particle)

}
if(gl){
const prog=gl.createProgram()
function shader(type,source){
 const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(prog,sh)
}
shader(gl.VERTEX_SHADER,`
attribute vec3 p,col;attribute float id,lamp;
uniform vec4 insight;uniform float study;
uniform vec2 pan;uniform float perspective;uniform vec4 turn;uniform vec2 scale;uniform float time;
varying float focusLight;varying vec3 world;varying float glow;varying vec3 rgb;varying float room;
void main(){
 vec3 q=p;
 float light=id<.5?0.:id<1.5?insight.x:id<2.5?insight.y:id<3.5?insight.z:id<4.5?insight.w:study;
 float k=light*light*(3.-2.*light);
 // Negative material numbers identify moving mesh groups.
 if(lamp<-.5){
  if(id==2.){
   float dx=p.x-1.423;
   float pull=k*(.72+.085*sin((p.y-.91)*2.93));
   q.x+=pull*(sign(dx)*1.09-dx);
   q.z+=.07*k*sin(26.*p.x+2.7*p.y);
  }else if(id==3.){
   q.y+=k*(.14+.026*sin(time*2.6));
   q.z+=.105*k;
   q.x+=.07*k;
  }else if(id==4.){
   q.z+=k*.17;
   q.y+=k*(.08+.04*sin(2.*time+4.*p.x));
  }else if(id==5.){
   float a=k*2.65;
   q.x=p.x*cos(a)-(p.y-5.106)*sin(a);
   q.y=5.106+p.x*sin(a)+(p.y-5.106)*cos(a);
  }
 }
 focusLight=k;
 float x=q.x*turn.x+q.z*turn.y;
 float z=q.z*turn.x-q.x*turn.y;
 x-=pan.x*turn.x;float y=q.y-pan.y;
 float depth=z*turn.z+y*turn.w;
 gl_Position=vec4(vec2(x,y*turn.z-z*turn.w)*scale,-depth*.08,1.-depth*perspective);
 world=q;glow=max(0.,lamp);rgb=col+glow*vec3(.1,.07,.03)*sin(time*1.7+id);
 room=id;
}`)
shader(gl.FRAGMENT_SHADER,`
precision highp float;
varying float focusLight;varying vec3 world;varying float glow;varying vec3 rgb;varying float room;uniform float active,pick;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main(){
 if(pick>.5){gl_FragColor=vec4(room/10.,0.,0.,1.);return;}
 vec3 c=rgb;
 vec3 p=world;
 float grain=noise((p.xz+p.y*.46)*92.);
 if(glow>1.5){c=vec3(255.,246.,226.)/255.;}else if(glow>.5){
 c=vec3(1.,.82,.49)+vec3(.12,.11,.2)*grain;
 }else if(room>.5){
 float center=room>4.5?0.:(mod(room,2.)>.5?-1.423:1.423);
 float y=p.y-(room>4.5?4.33:(room>2.5?2.38:.43));
 float halfW=room>4.5?1.775:1.41;
 float x=abs(p.x-center);
 float l=length(vec3(x-halfW*.58,y-1.34,p.z-.54));
 float a=1.-smoothstep(.0,.3,halfW-x);
 float b=1.-smoothstep(-1.13,-.71,p.z);
 float f=1.-smoothstep(.0,.29,abs(y));
 float occlusion=clamp(.28*(a*b+a*f+b*f),0.,.6);
 float shadow=exp(-4.*pow(max(0.,abs(p.z-.42)-.22),2.))*f*(1.-smoothstep(.54,1.2,x));
 c*=vec3(.68,.65,.78)*(1.-occlusion-.49*shadow);
 c+=vec3(.66,.355,.105)/(1.+6.2*l*l);
 c+=vec3(.16,.07,.025)*smoothstep(-1.3,1.2,p.z);
 
 float pool=exp(-5.*(x-halfW*.58)*(x-halfW*.58)-4.*(p.z-.54)*(p.z-.54));
 c+=vec3(.19,.116,.04)*pool*exp(-3.*abs(y));
 c+=vec3(.32,.162,.04)*exp(-6.*length(vec2(x-halfW*.58,y-1.42)))*smoothstep(.92,1.11,p.z);
 c+=vec3(.19,.085,.023)*exp(-3.*abs(y-1.45))*exp(-5.*abs(p.z+1.04));
 if(room==2.) c+=vec3(.24,.14,.082)*exp(-abs(p.z+.98));
 if(room==5.) c+=vec3(.48,.26,.09)*exp(-3.8*length(vec3(p.x+.71,y-1.05,p.z-.37)));

 // Indirect warm light, timber grain and occlusion under the cornices.
 float timber=noise(vec2(p.x*4.+p.z*6.,p.y*180.+noise(p.xz*5.)*3.));
 float facing=smoothstep(.65,1.14,p.z);
 float floorPlane=1.-smoothstep(.01,.033,abs(y));
 float edge=1.-smoothstep(.0,.13,abs(y-1.76));
 float under=1.-smoothstep(.0,.15,abs(y-.17));
 float warmth=exp(-1.7*abs(y-1.35)-1.55*abs(x-halfW*.58));
 c*=1.-.32*edge-.09*under*facing;
 c+=vec3(.41,.19,.038)*warmth;
 c+=vec3(.05,.12,.21)*facing*max(0.,1.-warmth);
 c+=.034*(grain-.5)+.042*(timber-.5);
 c+=floorPlane*.04*noise(vec2(p.z*135.,p.x*3.));
 if(p.y>6.1){
  c*=vec3(.8,.86,1.);
  c+=vec3(.62,.28,.054)*exp(-3.9*length(vec3(p.x,p.y-6.62,p.z-1.39)));
 }

 }else if(p.y<.23&&p.y>-.31){
 float dist=length(max(vec2(abs(p.x)-2.98,abs(p.z)-1.36),0.));
 c*=mix(vec3(.35,.46,.68),vec3(.93,.99,1.),smoothstep(.02,.92,dist));
 c+=vec3(.67,.31,.085)*exp(-2.1*abs(p.z-1.43))*exp(-2.*max(abs(p.x)-2.6,0.));
 for(int j=0;j<3;j++){
 float radius=length(vec2(abs(p.x)-1.07,p.z-1.77-float(j)*.55));
 c+=vec3(.61,.267,.055)*exp(-4.3*radius);
 }
 c+=.05*(grain-.5);
 }else if(p.y<-.31){
 float a=smoothstep(-.696,-.31,p.y); c*=mix(vec3(.65,.809,1.12),vec3(1.),a)*(.954+.046*noise(p.xy*7.));c+=vec3(.024,.118,.156)*(1.-smoothstep(-1.76,-.781,p.y));
 }else{c*=vec3(.76,.87,1.09)*(.89+.11*grain);}
 c=pow(max(c,vec3(0.)),vec3(1.14,1.11,1.045));
  if(room>.5){
  float cx=room>4.5?0.:(mod(room,2.)>.5?-1.423:1.423);
  float y=p.y-(room>4.5?4.33:(room>2.5?2.38:.43));
  float x=p.x-cx;
  float light=focusLight;
  float l=length(vec3(abs(x)-(room>4.5?1.03:.818),y-1.35,p.z-.54));
  c+=light*(vec3(.095,.071,.038)+vec3(.57,.325,.122)/(1.+4.*l*l));
  if(room==1.){
   float d=length(vec3(x+.1,y-.92,p.z-.37));
   c+=vec3(.15,.45,.92)*light*exp(-2.75*d);
  }
  if(room==2.){
   c+=light*vec3(.24,.22,.2)*exp(-.94*abs(p.z+.97)-.6*abs(y-.93));
  }
  if(room==5.&&p.y<6.12)c+=light*vec3(.83,.44,.1)*exp(-3.15*length(vec3(x+.71,y-1.,p.z-.37)));
 }
 if(glow<.5){
  c=1.09*c/(1.+.14*c);
 }
 gl_FragColor=vec4(c,1.);
}`)
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW)
for(const [name,n,o] of [['p',3,0],['col',3,3],['id',1,6],['lamp',1,7]]){
 const i=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o*4)
}
// Depth-tested, additive light sprites stay on the surface of bulbs as the house turns.
const lights=[]
function shine(x,y,z,r,opacity){
 lights.push(x,y,z,r,opacity)
}
for (const x of [-1.07,1.07]) for(let k=0;k<3;k++)shine(x,.8,1.77+.55*k,.87,.62)
for(const [x,y,w] of [[-1.423,.43,2.82],[1.423,.43,2.82],[-1.423,2.38,2.82],[1.423,2.38,2.82],[0,4.33,3.55]]){
 for(let s of [-1,1])shine(x+s*.29*w,y+1.36,.56,.82,.37)
}
for(const y of [2.15,4.1])for(let j=-23;j<24;j+=2){
 const x=j*.12
 shine(x,y-.084*Math.abs(sin(x*2.24))-.034,1.415,.3,.42)
}
for(const s of [-1,1])for(let j=1;j<=17;j+=2)shine(s*j*.125,ridgeY-.55*j*.125-.104,1.58,.33,.48)
shine(0,6.62,1.39,1.25,.52)
shine(-.71,5.41,.39,1.12,.36)
const sprites=gl.createProgram()
function compileSprite(type,source){
 const stage=gl.createShader(type)
 gl.shaderSource(stage,source)
 gl.compileShader(stage)
 if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage))
 gl.attachShader(sprites,stage)
}
compileSprite(gl.VERTEX_SHADER,`
 attribute vec3 point;
 attribute vec2 params;
 uniform vec4 view;
 uniform vec2 focus;
 uniform vec2 factor;
 uniform float unit,distanceScale;
 varying float energy;
 void main(){
  float x=(point.x-focus.x)*view.x+point.z*view.y;
  float y=point.y-focus.y;
  float z=point.z*view.x-point.x*view.y;
  float depth=z*view.z+y*view.w;
  gl_Position=vec4(vec2(x,y*view.z-z*view.w)*factor,-(depth+.17)*.08,1.-depth*distanceScale);
  gl_PointSize=params.x*unit/max(.5,gl_Position.w);
  energy=params.y;
 }`)
compileSprite(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying float energy;
 void main(){
  vec2 v=gl_PointCoord-.5;
  float r=dot(v,v);
  float soft=exp(-20.*r)+.67*exp(-150.*r);
  gl_FragColor=vec4(vec3(1.,.56,.19)*energy*soft,0.);
 }`)
gl.linkProgram(sprites)
if(!gl.getProgramParameter(sprites,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sprites))
const geometry=gl.getParameter(gl.ARRAY_BUFFER_BINDING)
const bulbs=gl.createBuffer()
gl.bindBuffer(gl.ARRAY_BUFFER,bulbs)
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lights),gl.STATIC_DRAW)
gl.bindBuffer(gl.ARRAY_BUFFER,geometry)
function attribute(program,name,count,stride,offset){
 const at=gl.getAttribLocation(program,name)
 gl.enableVertexAttribArray(at)
 gl.vertexAttribPointer(at,count,gl.FLOAT,false,stride*4,offset*4)
}
function radiance(s,w,h){
 const uniform=name=>gl.getUniformLocation(sprites,name)
 gl.useProgram(sprites)
 gl.bindBuffer(gl.ARRAY_BUFFER,bulbs)
 for(const name of ['p','col','id','lamp'])gl.disableVertexAttribArray(gl.getAttribLocation(prog,name))
 attribute(sprites,'point',3,5,0)
 attribute(sprites,'params',2,5,3)
 gl.uniform4f(uniform('view'),cos(yaw),sin(yaw),cos(pitch),sin(pitch))
 gl.uniform2f(uniform('focus'),panX,panY)
 gl.uniform2f(uniform('factor'),2*s/w,2*s/h)
 gl.uniform1f(uniform('distanceScale'),zoom*.047)
 gl.uniform1f(uniform('unit'),s)
 gl.depthMask(false)
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE)
 gl.drawArrays(gl.POINTS,0,lights.length/5)
 gl.disable(gl.BLEND)
 gl.depthMask(true)
 gl.bindBuffer(gl.ARRAY_BUFFER,geometry)
 gl.useProgram(prog)
 for(const [name,n,o] of [['p',3,0],['col',3,3],['id',1,6],['lamp',1,7]]) attribute(prog,name,n,8,o)
}

const U=n=>gl.getUniformLocation(prog,n)
draw=(t,point)=>{
 const w=cv.width,h=cv.height,s=Math.min(w/10.38,h/11.03)*zoom
 gl.viewport(0,0,w,h)
 gl.uniform4fv(U('insight'),interest.subarray(0,4));gl.uniform1f(U('study'),interest[4]);
 gl.uniform2f(U('pan'),panX,panY);gl.uniform4f(U('turn'),cos(yaw),sin(yaw),cos(pitch),sin(pitch))
 gl.uniform2f(U('scale'),2*s/w,2*s/h)
 gl.uniform1f(U('time'),t);gl.uniform1f(U('perspective'),zoom*.047)
 function pass(pick){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(U('pick'),pick);gl.uniform1f(U('active'),hot)
 gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)
 }
 if(point){
 const b=cv.getBoundingClientRect(),pixel=new Uint8Array(4)
 pass(1);gl.readPixels(Math.floor((point.x-b.left)*w/b.width),h-1-Math.floor((point.y-b.top)*h/b.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
 hot=Math.round(pixel[0]/25.5)
 }
 pass(0)
 radiance(s,w,h)
}
}else{
const ctx=cv.getContext('2d')
draw=(t,point)=>{
 const w=cv.width,h=cv.height,s=Math.min(w/10.38,h/11.03)*zoom,faces=[]
 ctx.clearRect(0,0,w,h)
 for(let i=0;i<mesh.length;i+=24){
 const path=new Path2D();let depth=0
 for(let j=i;j<i+24;j+=8){
 const x=(mesh[j]-panX)*cos(yaw)+mesh[j+2]*sin(yaw),z=mesh[j+2]*cos(yaw)-mesh[j]*sin(yaw),y=mesh[j+1]-panY
 const d=z*cos(pitch)+y*sin(pitch),k=s/(1-.047*zoom*d)
 path.lineTo(w/2+x*k,h/2-(y*cos(pitch)-z*sin(pitch))*k);depth+=d
 }
 path.closePath();faces.push({path,depth,i})
 }
 faces.sort((a,b)=>a.depth-b.depth)
 const b=cv.getBoundingClientRect()
 if(point)hot=0
 for(const {path,i} of faces){
 if(point&&ctx.isPointInPath(path,(point.x-b.left)*w/b.width,(point.y-b.top)*h/b.height))hot=mesh[i+6]
 ctx.fillStyle='rgb('+mesh.slice(i+3,i+6).map(v=>Math.round(v*255)).join(',')+')';ctx.fill(path)
 }
}
}
addEventListener('pageshow',()=>{document.body.classList.remove('entering');entering=false;focusX=panX=0;focusY=panY=3.02;goal=zoom=1})
function size(){
 const d=Math.min(devicePixelRatio,1.7)
 drift.width=cv.clientWidth;drift.height=cv.clientHeight;drift.style.left=cv.offsetLeft+"px";drift.style.top=cv.offsetTop+"px"
 cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d)
}
size();addEventListener('resize',size)
const clamp=(v,a,b)=>Math.min(b,Math.max(v,a))
function hover(e){if(entering)return;
 pos={x:e.clientX,y:e.clientY}
 draw(performance.now()/1000,pos)
 tip.hidden=!names[hot-1];tip.textContent=names[hot-1]||''
 tip.style.left=clamp(pos.x,58,innerWidth-58)+'px';tip.style.top=Math.max(54,pos.y)+'px'
 cv.style.cursor=hot?'pointer':'grab'
 if(hot)until=performance.now()+1800
}
cv.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};cv.setPointerCapture(e.pointerId);tip.hidden=true}
cv.onpointermove=e=>{
 if(!drag){cancelAnimationFrame(scanFrame);scanFrame=requestAnimationFrame(()=>{if(!drag)hover(e)});return}
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>5)drag.moved=true
 if(drag.moved){hot=0;yaw=drag.yaw+dx*.009;pitch=clamp(drag.pitch+dy*.006,.08,1.04);cv.style.cursor='grabbing'}
}
const tones=['#a6dbca','#f3b7b5','#c3badd','#ffd1a5','#ffc3b8']
let motion=null
function enter(i){
 if(entering||i<0||i>=5)return
 const route=routes[i]
 if(still){location.assign('./shelf.html?v=lake42&s='+route);return}
 sessionStorage.setItem('island-view',JSON.stringify({yaw,pitch,zoom:goal,i}))
 motion={start:performance.now(),yaw,pitch,zoom,panX,panY,target:i+1}
 entering=true;tip.hidden=true;hot=0;drag=null
 focusX=i===4?0:(i%2?1.423:-1.423);focusY=i===4?5.17:i>1?3.23:1.25
 document.body.style.setProperty('--wall',tones[i])
 document.body.classList.remove('arrive')
 document.body.classList.add('entering')
 setTimeout(()=>location.assign('./shelf.html?v=lake42&s='+route),850)
}
document.querySelectorAll('.profile a').forEach(a=>a.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 const i=routes.indexOf(new URL(a.href).searchParams.get('s'))
 if(i>=0){e.preventDefault();enter(i)}
}))
addEventListener('pageshow',()=>{
 const cache=sessionStorage.getItem('island-view')
 if(!cache)return
 sessionStorage.removeItem('island-view')
 const orig=JSON.parse(cache)
 motion=null;hot=focusLink=0;interest.fill(0);yaw=orig.yaw;pitch=orig.pitch;goal=orig.zoom;zoom=still?goal:goal*1.14
 document.body.style.setProperty('--wall',tones[orig.i])
 document.body.classList.add('arrive');until=performance.now()+1200
})
cv.onpointerup=e=>{
 if(drag&&!drag.moved&&!entering){hover(e);enter(hot-1)}
 drag=null;until=performance.now()+1600
}
cv.onpointercancel=()=>{drag=null;hot=0;tip.hidden=true}
cv.onpointerleave=()=>{cancelAnimationFrame(scanFrame);tip.hidden=true;hot=0}
cv.addEventListener('wheel',e=>{if(!e.shiftKey)return;e.preventDefault();goal=clamp(goal*Math.exp(-e.deltaY*.0012),.61,2.05);until=performance.now()+2000;tip.hidden=true;hot=0},{passive:false})
function animate(ms){
 requestAnimationFrame(animate)
 if(document.hidden||scrollY>cv.clientHeight+100)return
 const dt=ms-prevTime
 if(dt<(gl?24:120))return
 prevTime=ms;aim(dt)
 if(motion){
 const p=clamp((ms-motion.start)/845,0,1),ease=p*p*(3-2*p)
 yaw=motion.yaw-Math.atan2(sin(motion.yaw),cos(motion.yaw))*ease
 pitch=motion.pitch+(.055-motion.pitch)*ease
 panX=motion.panX+(focusX-motion.panX)*ease;panY=motion.panY+(focusY-motion.panY)*ease
 zoom=motion.zoom+(3.85-motion.zoom)*p*p*(1.42-.42*p)
 }else{
 
 if(!drag&&!still&&!hot&&!focusLink&&ms>until){yaw+=Math.min(dt,90)*.000115*cos(ms*.00038);hot=0;tip.hidden=true}
 }
 draw(still?0:ms/1000);flurry(still?0:ms/1000)
}
requestAnimationFrame(animate)
})()






