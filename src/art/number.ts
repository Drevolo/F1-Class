import one from './car.svg?raw';
import two from './car2.svg?raw';
const cache=new Map<string,string>();
const glyphs=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
export function livery(num:number,second=false){
 const key=num+'-'+second;
 if(!cache.has(key)){
  const [x,y,k]=second?[258,105,1]:[413,168,1.6];
  let badge='<g transform="translate('+x+' '+y+') scale('+k+')"><circle r="19" fill="#fffdf4"/>';
  const digits=String(num);
  [...digits].forEach((n,i)=>[...glyphs[+n]].forEach((row,j)=>{
   for(let b=0;b<3;b++)if(+row&(4>>b))badge+='<rect fill="#141722" x="'+(i*16+b*4-(digits.length===1?6:14))+'" y="'+(4*j-10)+'" width="4" height="4"/>';
  }));
  cache.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent((second?two:one).replace('</svg>',badge+'</g></svg>')));
 }
 return cache.get(key)!;
}
