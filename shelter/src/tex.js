/* 贴图：全部自己画，每个方块面 16×16 像素，4 到 7 个颜色（规格见 README）。没有用任何现成素材 */
const TEX=(()=>{const N=24,S=16,im={data:new Uint8Array(N*S*N*S*4)},id={};let n=0;
const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),255];
const tile=(name,f)=>{const k=n++,X=k%N*S,Y=(k/N|0)*S,r=rng(k*7919+13);const px=[];for(let y=0;y<S;y++)for(let x=0;x<S;x++){let c=f(x,y,r,px);px.push(c);if(!c)c=[0,0,0,0];else if(typeof c=='string')c=C(c);im.data.set(c,((Y+y)*N*S+X+x)*4)}id[name]=k;return k};
const pick=(r,a)=>a[Math.floor(r()*a.length)];const P=s=>s.split(' ');
const noise=(name,pal)=>{const p=P(pal);tile(name,(x,y,r)=>pick(r,p))};
// 有团块的噪声：先 8×8 再细点
const clump=(name,pal,k=.35,sz=2)=>{const p=P(pal),m={};tile(name,(x,y,r)=>{const q=(x/sz|0)+','+(y/sz|0);if(!(q in m))m[q]=pick(r,p);return r()<k?pick(r,p):m[q]})};
const vor=(name,pal,edge,cnt,seed,moss)=>{const p=P(pal),mp=moss&&P(moss),R=rng(seed),pt=[];for(let i=0;i<cnt;i++)pt.push([R()*16,R()*16,i]);tile(name,(x,y,r)=>{const d=pt.map(q=>{let a=Math.abs(x-q[0]),b=Math.abs(y-q[1]);a=Math.min(a,16-a);b=Math.min(b,16-b);return[Math.max(a,b)+.45*Math.min(a,b),q]}).sort((a,b)=>a[0]-b[0]);if(mp&&Math.sin(x*.9+seed)+Math.cos(y*1.1+x*.4)>.75-r()*.6)return pick(r,mp);if(d[1][0]-d[0][0]<.95)return edge;const q=d[0][1];const up=(y-q[1]+24)%16-8<-.8;return p[Math.min(p.length-1,(up?0:1)+(q[2]%2)+(r()<.18?1:0))]})};
const planks=(name,pal)=>{const p=P(pal);tile(name,(x,y,r)=>{const b=y>>2,yy=y&3,j=[7,15,3,11][b];if(yy==3)return p[4];if(x==j)return p[3];if((x==(j+1)%16||x==(j+15)%16)&&yy==1)return p[3];const v=Math.sin(x*.7+b*2.3+yy*1.9);return v>.55?p[0]:v<-.72?p[2]:r()<.12?p[2]:p[1]})};
const log=(name,pal,ring)=>{const p=P(pal);const col=[];tile(name,(x,y,r)=>{if(!y)col[x]=Math.floor(r()*3);const s=(x*7+((y+x*5)>>2)*3)%5;return x%4==(y>9&&x%8<4?1:0)?p[3]:s==0?p[2]:r()<.2?p[1]:p[col[x]%2]});const q=P(ring);tile(name+'T',(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5))|0;return d>6?p[1]:d%2?q[0]:q[1]})};
clump('dirt','866043 79553a 96704f 6b4a32 8f684a',.6);
clump('grassT','6f9a45 7aa84c 658f3f 82b053 5d853a',.75);
{const p=P('866043 79553a 96704f 6b4a32'),q=P('6f9a45 7aa84c 658f3f 82b053'),h=[];tile('grassS',(x,y,r)=>{if(!y)h[x]=2+Math.floor(r()*3);return y<h[x]?pick(r,q):y==h[x]?'5a4029':pick(r,p)})}
clump('gravel','857f7c 6f6a68 9b9490 78726f 5e5a59',.7,2);clump('asph','4a4b4f 444549 505156 3f4044',.55);clump('conc','8f8f8b 878783 979792 82827e',.5);
{const p=P('4a4b4f 444549 505156');tile('line',(x,y,r)=>x>5&&x<10&&y>1&&y<14?(r()<.12?'9c8a48':pick(r,['d8b84a','cbab42'])):pick(r,p))}
clump('stone','7d7d7d 747474 868686 6d6d6d',.35,3);
vor('cobble','a3a3a3 8a8a8a 757575 666666','4c4c4c',9,5);vor('mossy','a3a3a3 8a8a8a 757575 666666','464a40',9,5,'5f7a3a 6d8a44 4f6832');
tile('sbrick',(x,y,r)=>{const b=y>>3,yy=y&7,xx=(x+b*4)&7;return yy==7||xx==7?'565656':yy==0||xx==0?'929292':r()<.2?'6e6e6e':'7c7c7c'});
const brick=(name,a,b,c,m)=>tile(name,(x,y,r)=>{const k=y>>2,yy=y&3,xx=(x+k*4)&7;return yy==3||xx==7?m:yy==0?a:r()<.22?c:b});brick('brick','a65f4e','95503f','83443a','8d8378');
brick('brickO','b8a58c','a8957c','97856e','7a6f60');
{const p=P('a65f4e 95503f 83443a');tile('brickM',(x,y,r)=>{const k=y>>2,yy=y&3,xx=(x+k*4)&7;if(Math.sin(x*.6+y*.3)+Math.cos(y*.8)>.6+r()*.5)return pick(r,P('5f7a3a 6d8a44 4f6832'));return yy==3||xx==7?'8d8378':pick(r,p)})}
planks('oak','c19f63 b08e55 a2824c 8a6c3d 6f5630');planks('spruce','8a663d 7a5933 6c4d2b 5a3f23 463119');planks('dark','5a3c20 4c3219 422a14 36220f 27180a');planks('birch','d8c88f cbba80 bfae75 a89761 8b7b4d');
log('slog','4a3420 3b2917 58402a 2a1c0f','7a5933 6c4d2b');log('olog','6f5838 5f4a2e 7e6644 4a3921','b08e55 9a7a47');
const wool=(name,pal)=>{const p=P(pal);tile(name,(x,y,r)=>{const s=(x+(y>>1)*3)%4;return s==0&&y%2?p[2]:r()<.25?p[1]:p[0]})};
wool('wWhite','dcdcd6 cfcfc9 c0c0ba');wool('wRed','a33a30 943329 842c23');wool('wGreen','5b6f35 52642f 485829');wool('wBlue','3f5c86 385279 30486b');wool('wSand','c2ad7c b5a06f a69262');wool('wGray','6d7174 63676a 585c5f');
const flat=(name,a,b)=>tile(name,(x,y,r)=>r()<.2?b:a);flat('cRed','a8322a','9d2d26');flat('cWhite','d5d8d6','c9ccca');flat('cYel','e0a51f','d49a1a');flat('cBlk','1e2023','25282b');flat('cBlue','3d6a94','376188');flat('cGray','5b6063','54595c');
// 瓦楞铁皮：竖棱，像素锈块
const sheet=(name,a,b,c,d)=>tile(name,(x,y,r)=>{const s=x%4;const rust=y>12-((x>>1)*5%7>4?3:(x>>1)%3==1?1:-9)||x>9&&x<13&&y<3;const q=rust?['94664a','865a40','6e4832','865a40']:[a,b,c,b];return (y==1||y==14)&&x%8==2?d:q[s]});
sheet('tin','b4babb','9ea5a7','858c8f','5c6163');sheet('tinR','b04a38','9c3f30','853427','5c2219');sheet('tinB','5f86a0','52768e','45667b','2c4351');
tile('iron',(x,y,r)=>x==0||y==0?'e8e8e8':x==15||y==15?'9a9a9a':y%5==4?'c4c4c4':r()<.1?'cfcfcf':'dadada');
tile('bars',(x,y)=>x%4==1?'8d9091':x%4==2?'5f6263':(y==2||y==13)?'767a7b':null);
tile('glass',(x,y)=>x==0||y==0||x==15||y==15?'d9ecf2':(x+y==9||x+y==10||x+y==20)&&x>2&&y>2&&x<13?'eef8fb':null);
tile('win',(x,y,r)=>x==0||y==0||x==15||y==15||x==7||y==7?'3b2917':(x+y)%7==1?'ffe9a8':'f5c863');
tile('winD',(x,y)=>x==0||y==0||x==15||y==15||x==7||y==7?'3b2917':(x+y)%9<2?'5d7480':'3d505c');
const leaf=(name,pal,k,hole)=>{const p=P(pal);tile(name,(x,y,r)=>r()<k?hole:pick(r,p))};leaf('leafS','3f5f3c 4a6d45 35523300 2d472b'.replace('35523300','355233'),.16,'1d3020');leaf('leafO','5b8a35 6a9c3f 4e782c 446a26',.18,'2c4a1b');leaf('vine','4f7a2e 5d8c37 436826',.45,null);
tile('tuft',(x,y,r,p)=>{const h=[0,5,8,4,10,12,7,13,9,14,6,11,8,4,7,0][x];return y>=16-h&&(x%2||y>10-(x%3))?(y<9?'82b053':y<13?'6f9a45':'5d853a'):null});
for(let k=0;k<3;k++)tile('crop'+k,(x,y,r)=>{const h=[4,9,13][k]+(x%3==1?1:0);if(y<16-h||x%4==3&&y<14||x%4==0&&y%3)return null;return k==2&&y<8?(r()<.4?'d9b13f':'c69a30'):y<11?'7aa84c':'5d853a'});
tile('carrot',(x,y,r)=>{const h=x%5==2?8:x%5==4?0:6;return y<16-h?null:y>13&&x%5==2?'d9762b':pick(r,['5f9a35','6fae40','4e8229'])});
tile('farmT',(x,y,r)=>y%4==0?'3f2716':y%4==1?'5a3a22':pick(r,['4f311c','573721']));
tile('barrelS',(x,y,r)=>y==2||y==3||y==12||y==13?(y%2?'5b5e60':'7c8082'):x%4==3?'4a331c':r()<.15?'6c4d2b':'7e5c35');tile('barrelT',(x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));return d>7?'5b5e60':d>6?'4a331c':x%4==3?'4a331c':'7e5c35'});
tile('chestF',(x,y,r)=>x==0||y==0||x==15||y==15?'3a2611':y==5?'2a1a0a':x>6&&x<9&&y>3&&y<8?(y<6?'d8d8d8':'9a9a9a'):r()<.2?'8f6527':'a0732d');tile('chestS',(x,y,r)=>x==0||y==0||x==15||y==15?'3a2611':y==5?'2a1a0a':r()<.2?'8f6527':'a0732d');
tile('crate',(x,y,r)=>x<2||y<2||x>13||y>13?((x+y)%5==0?'5a3f23':'6c4d2b'):Math.abs(x-y)<2?'6c4d2b':y%4==3?'8a6c3d':'b08e55');
tile('craftT',(x,y)=>x==0||y==0||x==15||y==15?'4a331c':x%5==0||y%5==0?'7a5933':'b08e55');tile('craftS',(x,y,r)=>y<3?'7a5933':x>2&&x<5&&y>4&&y<13?'4a331c':x>8&&x<13&&y>4&&y<8?'b9bdbe':x==10&&y>7&&y<13?'5a3f23':y%4==3?'6f5630':'a2824c');
tile('furn',(x,y,r)=>x>2&&x<13&&y>7&&y<14?(y>10?pick(r,['ffb83d','ff8a24','ffd873']):'2a2a2a'):y>2&&y<6&&x>2&&x<13?(y==3?'4c4c4c':'5e5e5e'):x==0||y==0?'929292':pick(r,['7d7d7d','747474']));
tile('hayS',(x,y,r)=>y==3||y==4||y==11||y==12?'a33a30':x%3==0?'a8861f':r()<.3?'d9b93f':'c9a62f');tile('hayT',(x,y,r)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5))|0;return d%3==0?'a8861f':'cfae35'});
tile('lamp',(x,y)=>x==0||y==0||x==15||y==15?'6b4a2a':(x*3+y*5)%7<2?'fff3c4':(x+y)%5==0?'ffc766':'ffdf93');tile('lampO',(x,y)=>x==0||y==0||x==15||y==15?'3b2917':(x*3+y*5)%7<2?'86705a':'6b5a48');
tile('torch',(x,y)=>x<7||x>8||y<6?null:y<7?'fff6c8':y<8?'ffd04a':y<9?'e8842a':x==7?'8a663d':'6c4d2b');
tile('torchO',(x,y)=>x<7||x>8||y<6?null:y<9?(y<7?'4a4440':'2a2522'):x==7?'8a663d':'6c4d2b');
const FL=['................','.......1........','.......1...1....','...1..11...1....','...1..121.11....','..11.1221.121...','..121.2211221...','.112112322221.1.','.122122332221.1.','1122223332322111','1223233433322221','1223334443332221','1233344444433321','1233444444443321','2334444444444332','2344444444444432'];
for(let k=0;k<4;k++)tile('fire'+k,(x,y)=>{const u=k%2?15-x:x,v=y+(y<9?[0,1,-1,2][(k+(x>>2))%4]:0);return[null,'c9421a','f0801f','ffb83d','fff0a8'][+(FL[Math.max(0,Math.min(15,v))]||'')[u]||0]});
tile('door',(x,y)=>x==0||x==15?'36220f':y==0||y==15?'36220f':(y>1&&y<14&&(y<4||y>11)&&x>1&&x<14)?((y==2||y==12)&&x%4==2?'dedede':y%2?'8d9091':'a7abac'):Math.abs((x)-(15-y))<2?'5a3f23':x%4==3?'463119':'7a5933');
tile('solar',(x,y)=>x%8==0||y%8==0?'9fb2c4':(x+y)%6==0?'35507f':'25395f');
tile('water',(x,y,r)=>Math.sin(x*.8+y*.5)>.75?'6f9bd8':r()<.2?'3f66b0':'4a74c4');
tile('ladder',(x,y)=>x==2||x==3||x==12||x==13?(x%2?'7a5933':'8a663d'):x>1&&x<14&&(y%5==1||y%5==2)?(y%5==1?'8a663d':'5a3f23'):null);
tile('white',()=>'ffffff');
tile('bedR',(x,y)=>y<5?'e4e4de':y==5?'c0c0ba':(x+y)%6==0?'943329':'a33a30');
tile('shelf',(x,y,r)=>y%8<1||y%8==7?'6c4d2b':['b33a30','3f5c86','5b6f35','c2ad7c','6d7174','a8861f'][(x*5+(y>>3)*3>>1)%6]);
// 裂纹（被砸的门和墙）
for(let k=0;k<3;k++){const R=rng(90+k),s=new Set();for(let b=0;b<4+k*2;b++){let x=7+R()*2|0,y=7+R()*2|0,a=b/(4+k*2)*6.28;for(let i=0;i<4+k*3;i++){s.add(x+','+y);if(R()<.6)a+=(R()-.5)*1.4;const dx=Math.round(Math.cos(a)),dy=Math.round(Math.sin(a));if(R()<.5&&dx&&dy)s.add((x+dx)+','+y);x+=dx;y+=dy}}tile('crack'+k,(x,y)=>s.has(x+','+y)?[18,14,10,215]:null)}
tile('moon',(x,y)=>x<2||x>13||y<2||y>13?null:((x-5)**2+(y-6)**2<5||(x-10)**2+(y-10)**2<4)?'b9c4d4':'e6ecf5');tile('sun',(x,y)=>x<2||x>13||y<2||y>13?null:x<4||x>11||y<4||y>11?'ffe98a':'fffbe0');
// 招牌数字：3 格宽 2 格高，木板底、发黄的灯字
const DG={0:'111101101101111',1:'010110010010111',2:'111001111100111',3:'111001111001111',4:'101101111001001',5:'111100111001111',6:'111100111101111',7:'111001010010010',8:'111101111101111',9:'111101111001111'};
for(let i=0;i<6;i++)tile('sg'+i,()=>'422a14');
const sign=str=>{const q=str.length>3?3:4,cw=4*q,w=str.length*cw-q,x0=(48-w)>>1,y0=(32-5*q)>>1,r=rng(5);for(let Y=0;Y<32;Y++)for(let X=0;X<48;X++){const u=X-x0,v=Y-y0;let c=X==0||Y==0||X==47||Y==31?'27180a':(Y&7)==7?'2b1b0d':r()<.15?'422a14':'4c3219';
  if(u>=0&&v>=0&&v<5*q&&u<w){const i=(u%cw)/q|0,j=v/q|0;if(i<3&&DG[str[u/cw|0]][j*3+i]=='1')c=u%cw%q==q-1||v%q==q-1?'f2cf7a':'ffeeb8'}
  const k=id.sg0+(Y>>4)*3+(X>>4);im.data.set(C(c),(((k/N|0)*S+(Y&15))*N*S+k%N*S+(X&15))*4)}if(tx){tx.needsUpdate=true}};let tx=null;
tile('blob',(x,y)=>Math.max(Math.abs(x-7.5),Math.abs(y-7.5))+.5*Math.min(Math.abs(x-7.5),Math.abs(y-7.5))<7.4?[0,0,0,255]:null);
// 节日和天气用的
const grainR=rng(77);tile('grain',()=>pick(grainR,['ffffff','f3f3f3','e8e8e8','fafafa','ededed']));
const BULB=['ffd34d','ff5a4a','5fc3ff','ffffff'],XB=[[3,3],[11,2],[7,7],[1,11],[13,9],[6,13]];
for(let k=0;k<4;k++){const R=rng(4242);tile('xl'+k,(x,y)=>{const a=R(),b=R(),i=XB.findIndex(q=>x>=q[0]&&x<q[0]+2&&y>=q[1]&&y<q[1]+2);return i>=0?(i+k)%4==3?'6b5a3a':BULB[i%4]:a<.13?'20361f':['355e34','3f6d3b','2d5230','47784a'][b*4|0]})}
for(let k=0;k<4;k++)tile('li'+k,(x,y)=>{const w=4+Math.round(Math.sin((x+.5)/16*Math.PI)*3),b=x>>2,u=x&3;return u>0&&u<3&&y>w&&y<w+3?(b+k)%4==3?'7a6a4a':BULB[b%4]:y==w?'2b3a2c':null});
tile('star',(x,y)=>{const a=Math.abs(x-7.5),b=Math.abs(y-7.5);return a+b<8&&(a<2||b<2||a+b<5)?a+b<4?'fffbe0':'ffd34d':null});
for(const[k,a,b,c]of[[0,'b5342c','a32d26','f2cf5a'],[1,'3f6fae','38639c','e8ecee'],[2,'4e8a3e','457b37','e05a48']])tile('gift'+k,(x,y,r)=>x>6&&x<9||y>7&&y<9?c:r()<.3?b:a);
tile('flags',(x,y)=>{const u=x&7,i=x>>3,h=y-2;return y==1||y==2&&u==7?'e8e0c8':h>=0&&u<7&&h<=7-Math.abs(u-3)*2?['d0483c','f0b83a'][i]:null});
tile('reds',(x,y)=>{const u=x&7,w=2;return y==w?'5a2a1a':u==3&&y>w&&y<5?'5a2a1a':u>0&&u<7&&y>4&&y<10?(y==5||y==9)&&(u==1||u==6)?null:u==3?'ff8a50':'d8322a':(u==3||u==4)&&y>9&&y<13?'f2cf5a':null});
tile('lanR',(x,y,r)=>y<2||y>13?'f2cf5a':x%5==2?'ff9a5a':r()<.2?'c92a24':'e0382e');
return{tile,id,N,pick,P,rng,sign,done(){tx=new THREE.DataTexture(im.data,N*S,N*S);tx.magFilter=tx.minFilter=THREE.NearestFilter;tx.generateMipmaps=false;tx.needsUpdate=true;return tx}}})();
