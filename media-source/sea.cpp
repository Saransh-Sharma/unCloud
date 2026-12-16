#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <cstdint>
#include <algorithm>
#include <vector>
#include <thread>
#include <atomic>
using namespace std;
const float PI=3.14159265358f,TAU=2*PI;
struct Col {
 float r,g,b;
 Col operator+(Col q) const{return {r+q.r,g+q.g,b+q.b};}
 Col operator-(Col q) const{return {r-q.r,g-q.g,b-q.b};}
 Col operator*(Col q) const{return {r*q.r,g*q.g,b*q.b};}
 Col operator*(float k) const{return {r*k,g*k,b*k};}
 void operator+=(Col q){*this=*this+q;}
};
inline float sat(float x){return fmaxf(0.f,fminf(1.f,x));}
inline float mix(float x,float y,float t){return x+(y-x)*t;}
inline Col mix(Col a,Col b,float t){return a+(b-a)*t;}
inline float ss(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
inline float sq(float a){return a*a;}
inline float bell(float x){return expf(-x*x);}
inline float pseudo(int x,int y){unsigned int a=x*1664525u+y*1013904223u;a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;return float(a>>8)*(1.f/16777216.f);}
inline float n(float x,float y){
 int ix=floorf(x),iy=floorf(y);float u=x-ix,v=y-iy;
 u=u*u*(3-2*u);v=v*v*(3-2*v);
 return mix(mix(pseudo(ix,iy),pseudo(ix+1,iy),u),mix(pseudo(ix,iy+1),pseudo(ix+1,iy+1),u),v);
}
inline float fb(float x,float y,int oct=6){
 float val=0,w=.53f;
 for(int i=0;i<oct;i++){val+=(n(x,y)-.5f)*w; w*=.523f;float xt=x*1.7f+y*1.13f;y=257-x*1.13f+y*1.7f;x=31+xt;}
 return val;
}
const int W=1280,H=720, SH=840,SW=2880,HZ=397;
Col sky[HZ][W];
unsigned char ship[SH][SW][4];
float peaks[7][W];
const int sunx=802,suny=254;
void bg(){
 for(int x=0;x<W;x++){
  float lateral=powf(fabsf((x-756.f)/758.f),1.2f);
  for(int k=0;k<7;k++){
   float rough=fb(x*.004f+30.f*k,k*52+74,9);
   float mnt=30+rough*244;
   peaks[k][x]=293+19*k-170*lateral -mnt*(.42f+.8f*lateral)-14*cosf(x*.018+2*k);
  }
  for(int k=1;k<=5;k++) peaks[k][x]+= (k*4.f+4.f)*(1-lateral);
  peaks[0][x]+=14;
  peaks[2][x]-=39*bell((x-370)/235.f);
  peaks[4][x]+=4+58*bell((x-300)/157.f);
  peaks[4][x]-=65*bell((x-1152)/125.f);
  peaks[5][x]+=11;peaks[6][x]=406-65*bell(x/185.f)-76*bell((x-1280)/115.f)+fb(.009*x,80)*74;
 }
 for(int y=0;y<HZ;y++)for(int x=0;x<W;x++){
  float yy=y/399.f, xx=x/1280.f;
  float d=sqrtf(sq(x-sunx)+sq(y-suny));
  float daylight=ss(45,300,y)*(.43+.57*bell((x-sunx)/570.f));
  Col c=mix({9,19,51},{45,67,111},ss(0,200,y));
  c=mix(c,{159,95,119},daylight);
  c=mix(c,{255,126,66},bell((y-265)/79.f)*(.48+.58*bell((x-sunx)/368.f)));
  c=mix(c,{255,177,90},bell((y-257)/44.f)*bell((x-sunx)/420.f)*.89f);
  float ac=x/315.f,bc=y/63.f+fb(x*.001f,50+y*.017f)*.85f;
  float cloud=fb(ac,bc,8)+.112f-yy*.25f;
  float rs=fb(ac*1.75f+50,bc*2,5);
  float edge=ss(-.075,.013,cloud)*ss(.12,-.014,cloud)*daylight;
  c=mix(c,{238,91,52},edge*.73f);
  Col cl=mix({20,32,67},{48,53,89},daylight)+Col{49,42,69}*rs;
  c=mix(c,cl,ss(.002f,.087f,cloud)*.91);
  c+=Col{90,40,6}*(expf(-d/152)*.97f);
  c+=Col{105,79,35}*expf(-d/35);
  c=mix(c,{255,246,202},ss(29,27.6f,d));
  if(y<136&&pseudo(x+3,y+53)>.99965f)c+=Col{140,120,100}*((1-y/135.f)*pseudo(y,x));
  for(int i=0;i<7;i++){
   float h=peaks[i][x],dist=y-h;
   if(dist < -1.f) continue;
   float u=i/6.f, shine=bell((x-sunx)/289.f);
   float q=fb(x*.018f+y*.012,y*.008f+199*i,6);
   float slope=(peaks[i][min(x+6,W-1)]-peaks[i][max(0,x-6)])*(x<sunx?1:-1);
   float lit=ss(.5,11,slope)*expf(-dist/26)*.52;
   Col rock=mix({97,83,124},{6,21,43},powf(u,.68f));
   rock+=Col{120,20,-16}*(shine*expf(-i*.74f));
   rock+=Col{150,63,28}*(expf(-i*.56f)*expf(-d/122.f));
   rock+=Col{12,21,31}*(q*1.25f+lit*.6f);
   float mist=ss(-18+q*48,89,dist+q*44)*.74f;
   rock=mix(rock,mix({136,143,172},{36,61,92},u),mist);
   rock+=Col{35,45,48}*(bell((y-340+q*37)/19.f)*ss(0,30,dist)*(.6+.53f*q)*ss(6,2,i));
   c=mix(c,rock,ss(-1,.85,dist));
  }
  c+=Col{41,42,32}*((1+fb(x*.01,y*.2))*expf((y-HZ)/17.f));
  sky[y][x]=c;
 }
 for(int i=0;i<110;i++){
  int x=int(pseudo(i,812)*W),y=HZ-3-int(14*sq(pseudo(i,434)))-int(2*n(i,345));
  if(n(x*.031f,37)<.5f)continue;
  for(int j=-4;j<5;j++)for(int k=-4;k<5;k++) if(x+k>=0&&x+k<W&&y+j<HZ)
   sky[y+j][x+k]+=Col{194,106,39}*((.5f+.7f*pseudo(x,y))*expf(-sqrtf(k*k+j*j)*1.37f));
 }
}
struct Frame {
 float t,ct,st,boatX,boatY,roll;
 Frame(int k){
  t=k*TAU/120.f;ct=cosf(t);st=sinf(t);boatX=632+10*st+4*cosf(t*2);
  boatY=496+1.38f*cosf(t*2)+.63f*sinf(t*3);roll=.0037f*sinf(t*2+.22)+.002f*cosf(3*t+.8f);
 }
 inline Col shipat(float x,float y,Col c) const{
   float dx=x-boatX,dy=y-boatY;
   int u=(int)((dx+dy*roll+360)*4), v=(int)((dy-dx*roll+202)*4);
   if(u<0||v<0||u>=SW||v>=SH)return c;
   auto b=ship[v][u];return mix(c,Col{float(b[0]),float(b[1]),float(b[2])},b[3]*(1.f/255));
 }
 inline Col ocean(float x,float y) const{
   float v=y-HZ, k=sqrtf(v+4), horizon=ss(0,45,v);
   float sx=(x-640)/(14+k),z=1145.f/(k+2);
   float l0=fb(sx*.205f+ct*.3f,z*.2f+st*.27f,3);
   float l1=fb(sx*.95f+st*.64f+l0*2,z*.82f+ct*.7f,4);
   float l2=fb(sx*2.58f+ct+2*l0,z*2.4f+st+l1*2,3);
   float w=sin(.011f*x+.311f*z-t+l1*5)+.81f*sinf(.078f*x-.46f*z-2*t+2*l1)+.28f*sinf(.173f*x+2.32f*z+3*t+l0*15);
   float energy=l1*.95f+l2*.57f+l0*.47f+w*.073f;
   float ripple=sin(.061f*x+z*1.43f-t*2+7*l2)+.48f*sin(z*2.94f-x*.125f+3*t+6*l0);
   float per=.8f*energy+.14f*ripple;
   Col deep=mix({38,64,100},{4,20,47},ss(0,225,v));
   deep+=Col{13,28,37}*(per+l0*1.8f);
   float up=.98f*per+.18f;
   float fx=x+(l1+l0*.45f+.05f*w)*(19+v*.89f);
   float fy=HZ-v+up*(23+v*.95f);
   Col refl=sky[clamp((int)fy,0,HZ-1)][clamp((int)fx,0,W-1)];
   Col c=mix(deep,refl*Col{.8f,.88f,1.f},.1f+.49f*ss(.09,.54,-per));
   c+=Col{15,38,52}*(.7f*ss(.14,.45,-per)+.2f*ss(-.19,-.47,energy));
   float dd=sq((fx-sunx)/(21+v*.176f));
   float glint=(ss(-.03f,.45,-per)*.46f+ss(.24,.6,per)*.8f+.08f)*ss(0,49,v);
   c+=Col{233,97,37}*(expf(-dd)*glint);
   c+=Col{137,31,3}*(expf(-dd*.33f)*glint*.51f);
   float d=y-boatY, dx=x-boatX;
   if(d>=-6){
    float qx=x+(l1+l0*.72f+per)*(.52f*d+12);
    float qy=boatY-d*(.79f+1.12f*per)+2*l2;
    Col shipmirror=shipat(qx,qy,c);
    c=c+(shipmirror-c)*Col{.79f,.65f,.40f}*((1-ss(14,195,d)*.99f)*ss(-4,4,d)*ss(.45f,-.05f,per));
    float sx=qx-boatX;
    float arm=ss(340,265,fabsf(sx-11));
    float streaks=powf(.5f+.5f*cosf(.28f*(sx-10)),4)*.69f+.31f;
    float window=streaks*arm*ss(-.12,.4,-per+l2*.41f)*.94f;
    c+=Col{233,81,20}*(window*expf(-d/132)*ss(-1,14,d));
    float shimmer=bell((sx-146)/53)*ss(.1,.43,-per+l2)*powf((.5+.5*sinf(.1*qx+l1)),2);
    c+=Col{228,104,29}*(shimmer*ss(4,45,d));
    float foam=expf(-fabsf(d+roll*dx-1+per*9)/3.f)*ss(345,301,abs(dx));
    c=mix(c,{216,165,107},foam*(.45f+l1*.79f));
   }
   float p=dx+325, pw=-p;
   if(p<42){
    float wv=10*energy+3*sinf(.054f*p+t*2)+l2*7;
    float w0=bell((d-wv-ss(0,80,pw)*4.5f)/10.f);
    float w1=bell((d-wv-pw*.084f-6)/5.5f)*.8;
    float noise=fb(x*.07f-.4f*ct,y*.31f+st,4)+.48f+.26f*sinf(x*.18f+t*5+w*.3f);
    float froth=ss(38,-3,p)*sat(noise+.25f)*(w0+w1);
    c=mix(c,{106,154,186},sat(.71f*froth));c+=Col{75,62,51}*(froth*ss(0,1,noise+.16f));
   }
   if(dx>201&&dx<391){
    float q=dx-314;
    float cushion=bell((d+10+q*.103f-energy*19)/8.f)*bell(q/32);
    c+=Col{230,157,81}*(cushion*(1.1f+l0+2*l1));
   }
   return c;
 }
 Col pixel(float x,float y) const{
  Col c;
  if(y<HZ) c=sky[int(y)][int(x)];else c=ocean(x,y);
  float dx=x-boatX,dy=y-boatY;
  if(dx>=-361&&dx<=361&&dy>-205&&dy<6){
    Col sub=shipat(x-.31,y-.27,c)+shipat(x+.24,y-.3,c)+shipat(x+.26,y+.29,c)+shipat(x-.2,y+.26,c);
    c=sub*.25;
  }
  if(y>boatY-43 && y<boatY+22){
    float q=dx-307.f;
    float splash=expf(-sq(q/36.f)-sq((dy+8+q*.124f+12*fb(x*.048f+st*.44f,y*.062f+.34f*ct,3))/8.f));
    float dust=fb(x*.17f+st,y*.32f+ct,4);
    c=mix(c,{255,207,131},sat(splash*(.67f+dust*2.f)));
    c+=Col{92,66,37}*(splash*ss(.025f,.32f,dust));
    float ws=fb(x*.074f,y*.19f+st*.84f,3);
    c+=Col{112,93,78}*(ss(345,288,fabsf(dx))*expf(-fabsf(dy-ws*7.f-dx*roll+.7f)*.59f)*(.61f+.7f*ws));
  }
  if(abs(dx)<420&&dy>-252&&dy<-20){
    float u=dx+360, v=dy-dx*roll+202;
    float bloom=.41f*expf(-fabsf(v-120.f)*.093f)*ss(283,180,abs(u-337.f));
    for(auto p : {pair<int,int>{483,8},{686,101},{461,41},{158,86},{306,86},{394,58},{419,86},{64,86}}){
     if(abs(p.first-u)<36&&abs(p.second-v)<36)bloom+=(.70f+.07f*sinf(t*3+p.first))*expf(-sqrtf(sq(p.first-u)+sq(p.second-v))*.195f);
    }
    c+=Col{175,75,18}*bloom;
  }
  float vign=1.026f-.152f*(sq((x-640)/656)+sq((y-360)/391));
  c=c*vign;
  float grain=(pseudo((int)x,(int)y)-.5f)*5.2f;
  c+=Col{grain,grain,grain};
  return c;
 }
};
int main(int argc,char**argv){
 FILE* f=fopen("ship.raw","rb");fread(ship,1,sizeof(ship),f);fclose(f);
 bg();
 int frames=argc>1?atoi(argv[1]):120;
 vector<unsigned char> buf(H*W*3);
 for(int k=0;k<frames;k++){
  Frame frame(k);atomic<int> next(0);vector<thread> workers;
  for(int t=0;t<7;t++)workers.emplace_back([&]{
   while(true){int y=next.fetch_add(1);if(y>=H)break;for(int x=0;x<W;x++){
    auto c=frame.pixel(x,y);int j=(y*W+x)*3;
    buf[j]=sat(c.r/255)*255;buf[j+1]=sat(c.g/255)*255;buf[j+2]=sat(c.b/255)*255;
   }}
  });
  for(auto& t:workers)t.join();
  fwrite(buf.data(),1,buf.size(),stdout);if(k%12==0)fprintf(stderr,"Frame %d\n",k);
 }
}
