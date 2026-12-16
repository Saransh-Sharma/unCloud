const sharp=require('sharp')
const fs=require('node:fs')
let s='<svg xmlns="http://www.w3.org/2000/svg" width="2880" height="840" viewBox="0 0 720 210"><defs>'
for(const [id,c,dir] of [
 ['hull',['#ff9a45','#f25b20','#e44513','#9b2115','#3b151a'],0],
 ['steel',['#321d27','#e05724','#ff7024','#d44210','#ff6c1b','#ff7f34','#a5321d','#ffb86a'],1],
 ['white',['#fcdfb2','#fff6da','#c98960','#964832'],0],
 ['warm',['#ffd578','#ffd77b','#fda73e','#e25816'],0],
 ['turbo',['#512329','#ea4514','#ff6422','#ea4417','#7d2111'],1],
 ['base',['#130c18','#112132','#1c1923'],0],
 ['top',['#39323e','#161827','#121121'],1],
 ['glass',['#151a2a','#151b28','#715256','#ffac49'],0],
 ['accent',['#ffdc88','#ff8c21','#a92619'],0]]){
 s+='<linearGradient id="'+id+'" x1="0%" y1="0%" x2="'+(dir?'100%':'0%')+'" y2="'+(dir?'0%':'100%')+'">'+c.map((v,i)=>'<stop offset="'+100*i/(c.length-1)+'%" stop-color="'+v+'"/>').join('')+'</linearGradient>'
}
s+='<radialGradient id="lamp"><stop stop-color="#fff"/><stop stop-color="#ffcb62" offset=".225"/><stop stop-color="#ff8723" offset=".45" stop-opacity=".7"/><stop stop-color="#ff5e07" offset="1" stop-opacity="0"/></radialGradient></defs>'
const col=c=>c.startsWith('$')?'url(#'+c.slice(1)+')':c
function path(d,c,n='none',w=.5,op=1){s+='<path d="'+d+'" fill="'+col(c)+'" stroke="'+col(n)+'" stroke-width="'+w+'" opacity="'+op+'"/>'}
function line(x,y,u,v,c,w=1,a=1){path('M'+x+' '+y+'L'+u+' '+v,'none',c,w,a)}
function rect(x,y,w,h,c,r=0,a=1){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+col(c)+'" opacity="'+a+'"/>'}
function circ(x,y,r,c,a=1){s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col(c)+'" opacity="'+a+'"/>'}
function lamp(x,y,r=7){circ(x,y,r,'$lamp',.79);circ(x,y,1.45,'#fffbea')}
function rail(x,y,len,h){for(let j=0;j<=len;j+=7)line(x+j,y,x+j,y-h,'#ffeacb',.72);for(let j=0;j<=3;j++)line(x,y-j*h/3,x+len,y-j*h/3,j===3?'#ffeba9':'#a68b76',j===3?1.05:.55)}
let seed=432;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const dk='#191825',lit='#ffe2a0'
path('M16 148L500 147 Q618 148 706 125 L676 181 Q659 201 633 205 L45 205 L16 184Z','$base')
path('M13 142L525 141 Q625 139 707 124 L682 171 Q675 182 649 191 L20 191 13 180Z','$hull','#fe7b32',.65)
path('M13 143L525 141 Q625 139 707 124 L682 171 Q675 182 649 191 L20 191 13 180Z','$steel','none',0,.34)
path('M13 143Q599 147 706 124','none',dk,5)
path('M13 140Q599 144 706 121','none','#ffd57d',1.3)
line(26,192,646,192,'#ffbf66',1.5);line(74,197,631,197,'#46323b',1.5)
for(let j=0;j<22;j++){let x=89+j*23.1,y=163-Math.max(0,x-478)*.034;circ(x,y,6.7,'#bb3f17');circ(x,y-1,6.4,'#fec061',.5);circ(x,y+.7,6.2,dk);circ(x,y,4.6,rnd()<.17?'#343137':'$warm');if(j%3>0)line(x-3,y-2,x+3,y-2,'#fff9c0',.7)}
for(let j=0;j<17;j++){let x=41+j*34;line(x,146,x,189,'#61201a',.5,.5)}
for(let j=0;j<6;j++)line(28+j,155,29+j,190,'#c66941',.5,.3)
circ(655,155,4.2,'#571311');circ(655,155,2.8,dk);line(655,155,653,170,dk,2.4);line(648,159,660,158,dk,1.5);path('M645 165Q652 176 662 163','none',dk,1.8);line(645,166,645,163,dk,2);line(662,164,663,161,dk,2)
for(let j=0;j<4;j++){let x=608+j*19;rect(x,145-j*1.6,9,3,dk,1)}
path('M65 140L70 106 550 101 Q580 101 587 117L596 136Z','$white',dk,.8)
path('M65 143L70 119L589 115 598 136Z','#cc5025')
for(let i=0;i<27;i++){
 let x=82+i*18.2,y=114-Math.max(0,x-403)*.019
 rect(x-1,y-1,16,14,dk,1.1);rect(x,y,14,11,rnd()<.14?'$glass':'$warm',.6)
 line(x+4,y,x+4,y+12,dk,.8);line(x+10,y,x+10,y+12,dk,.7)
 line(x,y+1,x+14,y+1,'#fff8a2',.8,.86)
 if(i%3===1){circ(x+6,y+5,1.8,'#52241a');rect(x+4,y+6,5,6,'#52241a',2)}
}
for(let j=0;j<16;j++){let x=74+j*32.6;rect(x,107,1.7,30,'#db9661');rect(x+.55,106,.7,31,'#ffe9b2')}
path('M43 104L487 102L578 99L575 105L42 109Z',dk)
line(42,103,571,99,'#ffe9ac',1.2);rail(43,103,400,8)
for(let i=0;i<3;i++){let x=112+i*113;rect(x,89,65,12,dk,7);rect(x+2,90,60,5,'#f05e28',4);line(x+9,98,x+53,98,lit,1)}
path('M185 94L211 50L257 50L277 99Z','$turbo',dk,.9)
path('M202 60L207 46L253 46L262 61Z','$top')
path('M204 49L207 45L251 45L254 49Z','#0d141b')
line(205,64,263,64,'#ffac63',1);line(197,78,268,78,'#722720',1.6)
for(let j=0;j<4;j++){line(216,71+j*3,231,71+j*3,'#842517',.9)}
for(let j=0;j<8;j++)line(244,69+j*3,251,69+j*3,'#481615',.8)
line(245,66,245,96,dk,1);line(250,66,250,96,dk,1)
path('M380 101L394 78L482 78L489 102Z','$white',dk,.75)
for(let i=0;i<6;i++)rect(401+i*13,83,10,9,i%3?'$glass':dk,1)
path('M439 102L456 65L533 58L552 67L556 76 543 90 559 100Z','$white',dk,1)
path('M443 71L450 58L541 58L555 68 550 81 448 81Z','$glass',dk,1)
for(let i=0;i<8;i++)line(453+i*12,62,453+i*12,81,'#fff3c3',1.2)
path('M440 61L446 56L540 56 555 66 555 69 534 63Z',dk)
line(444,56,540,56,lit,1.2)
line(459,89,542,89,'#a06844',1.5);line(442,82,552,82,'#fffbd5',1.1);rail(387,79,55,9)
for(let q=0;q<4;q++){rect(479+q*15,86,9,8,'#33212a',2)}
for(let i=0;i<4;i++){let x=[64,158,306,419][i];line(x,102,x,86,dk,1.5);line(x+.5,101,x+.5,86,lit,.5);lamp(x,86,8.4)}
rail(18,140,99,10);rail(116,140,290,10);rail(407,140,154,10)
for(let j=0;j<4;j++){let x=575+j*30;rail(x,137-j*3,30,9)}
for(let j=0;j<3;j++){let x=611+j*18;rect(x,120-j,8,13,dk,1);line(x-2,121-j,x+11,121-j,'#d68745',2)}
line(687,124,687,102,lit,1.4);lamp(687,101,9)
for(let j=0;j<2;j++){let x=472+j*32;rect(x,46,5,9,dk,1);circ(x+2.5,46,4.3,'#fce6bc')}
line(490,56,483,8,dk,3.4);line(492,56,484,8,'#ffdd9e',1.5)
line(453,56,484,8,'#fcca7c',.65);line(515,57,485,14,lit,.45);line(482,14,341,96,dk,.6)
line(444,31,511,31,dk,2);line(444,30,511,30,lit,1)
line(470,18,498,18,dk,1);line(464,42,505,42,'#f3b557',2)
line(501,55,514,25,'#fcbb66',1.3);line(462,56,461,43,dk,1.7);line(394,76,394,59,dk,2)
lamp(461,41,7.5);lamp(483,8,7.5);lamp(503,42,6);lamp(394,58,7)
for(let i=0;i<9;i++){let x=68+i*61;lamp(x,109,6.2)}
line(16,144,12,103,'#ffeccc',1.2);path('M12 106L-1 108 13 115Z','#e04d26');lamp(14,104)
s+='</svg>';fs.writeFileSync('vessel.svg',s)
sharp(Buffer.from(s)).ensureAlpha().raw().toFile('ship.raw').catch(()=>sharp(Buffer.from(s)).ensureAlpha().raw().toBuffer().then(b=>fs.writeFileSync('ship.raw',b)))
