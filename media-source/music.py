import numpy as np, wave
from math import pi
rng=np.random.default_rng(2931)
s=48000
beat=60/64
T=15
N=s*T
A=np.zeros((2,N))
def fr(m):return 440*2**((m-69)/12)
def wavelet(b,d,m,v,p,mode):
 start=int(max(0,b*beat*s));stop=min(N,start+int(d*s))
 t=np.arange(stop-start)/s
 hz=fr(m);ph=2*pi*hz*t
 if mode=="pad":
  env=np.minimum(1,(t/.92)**1.5)*np.minimum(1,abs((t-d)/2.0))**1.45
  env*=.7+.15*np.cos(2*pi*.172*t)+.1*np.sin(2*pi*.54*t)
  for i in [-1,1]:
   w=(1+.0027*i+rng.random()*.001)*ph+rng.random()*2*pi+.11*np.sin(2*pi*t*rng.uniform(.32,.71))
   sig=.66*np.sin(w)+.155*np.sin(2*w+.17*np.sin(2*pi*t*.55))+.08*np.sin(3*w-.32)+.022*np.sin(6*w+1)+.032*np.sin(5*w+.2)
   for chan in (0,1): A[chan,start:stop]+=v*env*sig*np.sqrt(.5+(.16*i+p*.5)*(-1 if chan==0 else 1))
  return
 if mode=="bass":
  env=(1-np.exp(-t*3.2))*np.minimum(1,(d-t)/1.7)
  sig=.77*np.sin(ph)+.14*np.sin(ph*2+.14*np.sin(t*2))+.054*np.sin(ph*3)
 elif mode=="felt":
  env=(1-np.exp(-t*94))*np.exp(-1.58*t)*np.minimum(1,(d-t)/.35)
  for h,a in [(1,.7),(2,.27),(3,.14),(4,.07),(5,.043),(6,.03),(7,.018),(9,.003)]:
   q=.000054*h*h
   w=ph*h*(1+q)+rng.random()*.3
   v1=np.sin(w)+.42*np.sin(w*1.0013)+.38*np.sin(w*.99913)
   if h==1:sig=0
   sig+=v1*a*np.exp(-.74*(h-1)*t)
  sig+=rng.standard_normal(len(t))*.023*np.exp(-42*t)
 elif mode=="spark":
  env=(1-np.exp(-t*31))*np.exp(-t*1.27)*np.minimum(1,(d-t)/.41)
  sig=np.sin(ph+.5*np.exp(-2.4*t)*np.sin(ph*2))+.25*np.sin(2*ph+.042*np.sin(2*t))+.04*np.sin(4.1*ph)*np.exp(-3*t)
  sig+=.2*np.sin(.998*ph)
 for chan in (0,1): A[chan,start:stop]+=v*env*sig*np.sqrt(.5+p*.5*(-1 if chan==0 else 1))

for bar,(bass,notes) in enumerate([(38,(50,57,61,64,66)), (37,(49,52,57,59,64)), (35,(47,54,57,62,66)),(31,(43,50,54,59,62))]):
 off=bar*4
 wavelet(off,4.85,bass,.26,0,"bass")
 for j,m in enumerate(notes):
  wavelet(off+.00+j*.075,5.67,m,.116 if j<3 else .063,[-.25,.18,.58,-.4,-.54][j],"pad")
 for j in range(4):
  wavelet(off+[.025,.05,.57,2.06][j],3.5,notes[[0,1,2,3][j]],[.126,.098,.072,.046][j],[-.3,.2,.35,-.4][j],"felt")
for b,m,v,p in [(.32,69,.141,-.11),(1.01,73,.138,.22),(1.44,76,.136,.16),(2.48,78,.15,-.27),(3.04,76,.107,.14),(4.51,73,.128,-.18),(5.53,71,.106,.36),(6.02,69,.13,-.21),(7.46,64,.077,.12),(8.01,66,.15,.26),(8.56,69,.11,-.28),(9.18,74,.145,.2),(10.48,73,.119,-.22),(11.04,69,.1,-.14),(12.02,66,.128,.17),(12.54,69,.11,.28),(13.15,62,.14,-.2)]:
 wavelet(b,4.1,m,v,p,"felt")
for b,m in [(1.96,88),(3.5,81),(5.99,83),(8.99,81),(10.98,85),(13.03,78)]:
 wavelet(b,3,m,.025,rng.uniform(-.7,.7),"spark")
for delta,amp,flip in [(beat*.75,.13,True),(beat*1.5,.069,False),(beat*2.25,.032,True)]:
 idx=round(s*delta)
 A[:,idx:]+=amp*A[::-1 if flip else 1,:N-idx]
def air(n,low,high):
 f=np.fft.rfftfreq(n,1/s)
 z=np.fft.rfft(rng.standard_normal(n))
 z*=1/np.sqrt(f+1)*np.exp(-(f/high)**2)*np.minimum(1,f/low)**1.85
 sig=np.fft.irfft(z,n=n)
 return sig/np.std(sig)
t=np.arange(N)/s
for c in range(2):
 # Stereo room with dark, diffuse tails.
 n=s*4
 h=air(n,240,2950)*np.exp(-np.arange(n)/s*1.65)
 h[:1100]=0
 for ts in (.032,.057,.090,.143,.186):
  h[round((ts+.002*c)*s)]+=rng.normal(0,8)
 L=2**20
 while L<N+n: L*=2
 y=np.fft.irfft(np.fft.rfft(A[c],n=L)*np.fft.rfft(h,n=L),n=L)[:N]
 A[c]+=.43*y*np.std(A[c])/np.std(y)
 A[c]+=air(N,160,2700)*.0064*(.79+.24*np.sin(2*pi*.33*t+c*.4)+.17*np.sin(2*pi*.19*t+c*.71))
 A[c]+=air(N,600,6900)*.0017*(.8+.4*np.sin(2*pi*.194*t))
A*=np.minimum(1,t/.27)**1.4*np.minimum(1,(T-t)/2.15)**1.5
A=np.tanh(A*.75)
A*=.839/np.max(np.abs(A))
print('peak/rms',np.max(np.abs(A)),np.sqrt((A**2).mean()),'RMS dB',20*np.log10(np.sqrt((A**2).mean())))
print('channels',np.corrcoef(A))
with wave.open('night.wav','wb') as file:
 file.setnchannels(2);file.setsampwidth(2);file.setframerate(s);file.writeframes((A.T*32767).astype('<i2').tobytes())
