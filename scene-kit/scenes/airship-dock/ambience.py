from pathlib import Path
import sys
import json

import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 48_000
score = json.load(sys.stdin)
DURATION = score['duration']
LENGTH = RATE * DURATION
TAU = 2 * np.pi
rng = np.random.default_rng(18731)
mix = np.zeros((LENGTH, 2), np.float32)
spatial_prefix = Path(sys.argv[2]) if len(sys.argv)>2 else None
foley = []
cue_sheet = []
bank_length = 0
bank_rate = 24000


def clock(seconds):
    return np.arange(round(seconds * RATE), dtype=np.float64) / RATE


def add(start, values, pan=0.0):
    left = np.sqrt((1-np.clip(pan, -1, 1))/2)
    right = np.sqrt((1+np.clip(pan, -1, 1))/2)
    position = round(start * RATE) % LENGTH
    first = min(len(values), LENGTH-position)
    for channel, balance in enumerate((left, right)):
        samples = values * balance
        mix[position:position+first, channel] += samples[:first]
        mix[:len(values)-first, channel] += samples[first:]


def cue(start, wave, position, gain, pan, travel=None):
    global bank_length
    add(start,wave*gain,pan)
    if spatial_prefix:
        sample=signal.resample_poly(wave, 1, 2).astype(np.float32)
        item={'time':start,'position':position,'offset':bank_length/bank_rate,'length':len(sample)/bank_rate}
        if travel is not None:
            item['travel']=travel
        cue_sheet.append(item)
        foley.append(sample)
        bank_length+=len(sample)


def band(values, lo, hi):
    coefficients = signal.butter(2, [lo, hi], 'bandpass', fs=RATE, output='sos')
    return signal.sosfilt(coefficients, values)


def fade(t, length, onset, tail):
    a = np.clip(t / onset, 0.0, 1.0)
    b = np.clip((length-t) / tail, 0.0, 1.0)
    return np.minimum(a, b)**2


# Independent wind registers are filtered with circular preroll, so no FFT jump appears.
t = clock(DURATION)
for p, count, low, high in [(-.45, 5, 112, 760), (.45, 7, 168, 1260)]:
    raw = rng.standard_normal(LENGTH).astype(np.float32)
    padded = np.concatenate((raw[-RATE:], raw))
    wind = band(padded, low, high)[RATE:]
    motion = .62+.17*np.sin(TAU*t*count/DURATION+p)+.14*np.cos(TAU*t*3/DURATION-p)
    add(0, wind*motion*.030, p)

# Quiet repeating musical harmony with a few widely spaced bell tones.
chords = [(45,52,57,60,64), (41,48,53,57,60), (48,55,60,64,67),
          (43,50,55,59,62), (45,52,57,60,64), (41,53,57,60,64),
          (38,50,53,57,60), (43,55,59,62,65)]
for i, chord in enumerate(chords):
    for v, n in enumerate(chord):
        hz = 440*2**((n-69)/12)
        s = clock(20)
        envelope = fade(s, 20, 5.7, 6.8)
        tone = np.sin(TAU*hz*s+n*.14)+.42*np.sin(TAU*hz*1.0016*s+.3*v)
        add(i*DURATION/len(chords)-2.6+v*.29, tone*envelope*(.015 if v==0 else .009), .11*(-1)**v)
# A five-note theme returns with a different ending over each chord.
melody = [
    (64,67,69,67,64), (65,67,69,72,69), (64,67,72,71,67), (62,67,71,69,67),
    (64,67,69,72,69), (65,69,72,69,65), (62,65,69,67,65), (62,67,71,67,64),
]
for phrase, notes in enumerate(melody):
    for note, (offset,n) in enumerate(zip((1.40,3.55,6.10,9.60,13.90),notes)):
        if phrase==7 and note==3:
            continue
        start=phrase*DURATION/len(melody)+offset
        hz=440*2**((n-69)/12)
        s=clock(4.9)
        envelope=fade(s,4.9,.052,.82)*np.exp(-s/(1.42+note*.10))
        vibrato=.013*np.sin(TAU*3.7*s)
        strike=.50*np.exp(-s/.23)*np.sin(TAU*hz*2.03*s)
        carrier=np.sin(TAU*hz*s+vibrato+strike)+.16*np.sin(TAU*hz*2*s)*np.exp(-s/1.4)
        tone=carrier*envelope*(.032 if note in (0,2) else .024)
        add(start,tone,-.16+.06*(note%3))
        add(start+.37,tone*.19,.28)

if spatial_prefix:
    bed=mix.copy()
    engines=np.zeros((LENGTH,2),np.float32)

# Engine volume, stereo position and Doppler follow the same continuous
# centre-of-ship trajectory used by the rig.
for engine in score['engines']:
    flying=np.asarray(engine['frames']).T
    ts, distance, pan = flying[:3]
    length = ts[-1]-ts[0]
    s = clock(length)
    d = np.interp(s+ts[0], ts, distance)
    p = np.interp(s+ts[0], ts, pan)
    rotation=np.interp(s+ts[0],ts,flying[6])
    speed = np.interp(s+ts[0], ts, np.gradient(distance, ts))
    base = 44+8*engine['i']
    wobble = 1+.023*np.sin(TAU*.37*s)+.012*np.sin(TAU*.83*s+1.9)
    phase = np.cumsum(TAU*base*wobble*(.68+.32*rotation)*(343/(343+speed))/RATE)
    near = np.clip(34/d, 0, 1)
    level = fade(s,length,5.0,5.8)
    flutter = .94+.035*np.sin(TAU*2.7*s+.49*np.sin(TAU*.39*s))
    noise=rng.standard_normal(len(s))
    exhaust=band(noise,26,107)*.115
    air=band(noise,93,410)*(.032+.049*near)
    pulse=(np.sin(phase)+near*.086*np.sin(2*phase))*.014
    dry=(exhaust+air+pulse)*flutter*level*rotation**.85
    add(ts[0],dry*near**1.48,p)
    if spatial_prefix:
        a=round(ts[0]*RATE)
        engines[a:a+len(dry),engine['i']]=dry

for mechanism in score['ramp']:
    for index,start in enumerate(mechanism['latch']):
        s = clock(.72)
        stop = index in (1,2)
        thump = np.sin(TAU*((78 if stop else 112)*s-13*s*s))*np.exp(-11*s)
        ring = np.sin(TAU*(259*s+39*s*s))*np.exp(-24*s)
        latch = band(rng.standard_normal(len(s)), 360, 1750)*np.exp(-19*s)
        pos=mechanism['receiver'] if index==1 else mechanism['position']
        cue(start,fade(s,.72,.008,.12)*(.076*thump+.018*ring+.112*latch),pos,.72,-.32)

    for start,end in mechanism['rolls']:
        s=clock(end-start)
        travel=np.sin(np.pi*s/(end-start))**1.2
        noise=rng.standard_normal(len(s))
        rollers=band(noise,205,950)*.084
        weight=band(noise,68,165)*.056
        pins=np.sin(TAU*(11*s+.28*np.sin(TAU*.4*s)))**6
        p0,p1=mechanism['position'],mechanism['receiver']
        if start==mechanism['rolls'][1][0]:
            p0,p1=p1,p0
        cue(start,(rollers+weight)*travel*(.77+.23*pins),p0,.75,-.26,p1)

for step in score['steps']:
    s=clock(.19)
    light = step['type'] in ('dog','child')
    steel = step['surface']=='steel'
    noise=rng.standard_normal(len(s))
    tap=band(noise, 390 if steel else 110, 2970 if steel else 1070)
    pitch=(340 if steel else 128)*rng.uniform(.88,1.12)*(1.32 if light else 1)
    body=np.sin(TAU*pitch*s)*np.exp(-s/(.018 if light else .039))
    drag=band(noise,540,2100)*np.exp(-((s-.064)/.018)**2)
    wave=tap*np.exp(-s/.030)*(.094 if light else .123)+body*.035+drag*.021
    if not steel and not light:
        grain=band(noise,290,720)*np.exp(-((s-.081)/.025)**2)
        wave+=grain*.020
    cue(step['time'],wave*step['weight']*fade(s,.19,.006,.043),step['position'],
        step['gain']/max(step['weight'],.01),step['pan'])

for item in score['baggage']:
    s=clock(.21)
    noise=rng.standard_normal(len(s))
    cart=item['type']=='cart'
    rattle=band(noise, 230 if cart else 460, 1240 if cart else 1710)*np.exp(-s/.048)
    body=np.sin(TAU*(167 if cart else 331)*s)*np.exp(-s/.034)
    grit=fade(s,.21,.012,.065)*(.061*rattle+.018*body)
    cue(item['time'],grit,item['position'],item['gain'],item['pan'])

for event in score['murmurs']:
    s=clock(.72)
    if event['type']=='dog':
        wave=np.sin(TAU*(1070*s-390*s*s))*np.exp(-18*s)*.034
        wave+=np.sin(TAU*1480*s)*np.exp(-22*np.maximum(0,s-.12))*(s>.12)*.018
    else:
        hz=rng.uniform(102,170)*(1.55 if event['type']=='child' else 1)
        syllables=np.sin(TAU*rng.uniform(3,4.5)*s+.38)**4
        breath=band(rng.standard_normal(len(s)),440,1510)
        voice=np.sin(TAU*(hz*s+11*s*s))+.42*np.sin(TAU*(2*hz*s-13*s*s))
        wave=(.012*voice+.025*breath)*syllables
    cue(event['time'],wave*fade(s,.72,.035,.19),event['position'],event['gain'],event['pan'])

mix *= min(2.6, .78/max(np.max(np.abs(mix)),.001))
def join_seam(track):
    # Equalize the seam samples with a tiny raised-cosine blend.
    window=round(RATE*.003)
    target=(track[0]+track[-1])/2
    weight=.5+.5*np.cos(np.linspace(0,np.pi,window))[:,None]
    for side in (track[:window], track[-window:][::-1]):
        side += ((target-side[0])*weight).astype(np.float32)


join_seam(mix)
print(f'peak {np.max(np.abs(mix)):.3f}, rms {np.sqrt(np.mean(mix**2)):.3f}')
wavfile.write(Path(sys.argv[1]), RATE, np.round(mix*32767).astype(np.int16))

if spatial_prefix:
    def write(suffix, rate, wave):
        wavfile.write(str(spatial_prefix)+suffix,rate,np.round(np.clip(wave,-1,1)*32767).astype(np.int16))

    join_seam(bed)
    write('-bed.wav',RATE,bed*1.7)
    write('-engines.wav',RATE,engines)
    write('-foley.wav',bank_rate,np.concatenate(foley))
    manifest={'cycle':DURATION,'engines':[entry['frames'] for entry in score['engines']],
              'cues':sorted(cue_sheet,key=lambda x:x['time'])}
    Path(str(spatial_prefix)+'.json').write_text(json.dumps(manifest,separators=(',',':')),encoding='utf-8')
