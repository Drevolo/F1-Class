// Build the original 384 x 216 dusk circuit and bitmap wordmark.
import {writeFileSync} from 'node:fs'
let seed=85,rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
let svg=''
function box(x,y,w,h,col){svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#'+col+'"/>'}
function save(name,w,h){writeFileSync('src/art/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">'+svg+'</svg>');svg=''}
const sky=['273052','343961','444475','585080','735986','925e80','b6697b','d47670','f08e68','ffae69','ffd07d']
sky.forEach((c,i)=>box(0,i*10,384,11,c))
for(let i=0;i<50;i++)box(rand(384),rand(41),1,1,'e5c2ac')
for(let i=-22;i<=22;i++){
 const r=Math.round(Math.sqrt(510-i*i))
 if(i<7||i%4)box(313-r,77+i,2*r,1,i<4?'ffe598':'ffca72')
}
for(let i=0;i<17;i++){
 const x=rand(384),y=32+rand(54)
 for(let j=0;j<7;j++)box(x+rand(40)-20,y-rand(5),5+rand(30),1+rand(2),y<60?'886184':'df7b74')
 box(x-13,y+1,33,1,y<60?'b86c80':'ffa36e')
}
for(let n=0;n<3;n++)for(let x=0;x<384;x+=2){
 const y=Math.floor(94+12*n+9*Math.cos(x/19+3*n)+5*Math.sin(x/7)+rand(3))
 box(x,y,2,148-y,['97546c','5c4766','393951'][n])
}
const ink='192338'
for(let i=0;i<60;i++){
 const x=rand(384),y=108+rand(24),w=4+rand(12)
 box(x,y,w,150-y,'273047');box(x+1,y-2,3,2,'273047')
 for(let j=0;j<7;j++)box(x+rand(w-1),y+rand(12)+2,1,1,rand(2)?'f19a65':'aa7066')
}
for(const x of [25,73,315,362]){
 const y=x===25||x===362?62:91
 box(x,y,2,151-y,ink);box(x-11,y-1,24,10,ink)
 for(let j=0;j<12;j++)box(x-10+j%6*4,y+Math.floor(j/6)*4,3,3,'ffe3a0')
 for(let j=0;j<7;j++)box(x-8+j,y+9+j,18-2*j,1,ink)
}
box(0,131,384,30,ink)
for(let i=0;i<1250;i++)box(rand(384),133+rand(15),1+rand(2),1,['aa6152','c18c77','37425b','536280','2e3a53'][rand(5)])
for(let x=0;x<384;x+=11)box(x,127,1,26,'121b30')
for(let y of [128,135,142])box(0,y,384,1,'343449')
for(let y=0;y<3;y++){box(0,150+y*3,384,1,'99929a');box(0,151+y*3,384,2,'46465e')}
box(0,159,384,57,'222b41')
for(let x=0;x<384;x+=28){box(x,160,14,3,'bf4c40');box(x+14,160,14,3,'dbc6ac')}
for(let i=0;i<490;i++)box(rand(384),164+rand(52),rand(8)+1,1,rand(2)?'293349':'1d263b')
for(let x=-13;x<384;x+=57)box(x,182,27,2,'928a83')
for(let x=0;x<384;x+=44){box(x,202,22,6,'a33839');box(x+22,202,22,6,'d5b697')}
box(0,200,384,2,'d5b697');box(0,208,384,8,ink)
save('dusk',384,216)
const glyphs={F:[31,31,24,30,24,24,24],1:[6,14,30,6,6,6,15],C:[15,31,24,24,24,31,15],L:[24,24,24,24,24,31,31],A:[14,31,27,27,31,27,27],S:[15,31,24,14,3,31,30]}
for(const dy of [1,0])Array.from('F1CLASS').forEach((ch,k)=>glyphs[ch].forEach((bits,y)=>{
 for(let i=0;i<5;i++)if(bits&(16>>i))box(k*7+i+(k>=2?2:0)+Math.floor((7-y)/3),y+dy,1,1,dy?'101727':k<2?'ffca34':'fff5dc')
}))
save('wordmark',51,8)
