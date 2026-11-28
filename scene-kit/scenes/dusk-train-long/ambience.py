from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 48000
DURATION = 120
SIZE = DURATION * RATE
TAU = 2 * np.pi
rng = np.random.default_rng(11027)
mix = np.zeros((SIZE, 2), np.float32)
keys = np.zeros_like(mix)
pad = np.zeros_like(mix)
clock = np.arange(SIZE, dtype=np.float64) / RATE

def at(seconds):
    return np.arange(round(seconds * RATE), dtype=np.float64) / RATE

def band(data, low, high=None):
    limits, mode = ([low, high], 'bandpass') if high else (low, 'lowpass')
    return signal.sosfilt(signal.butter(2, limits, btype=mode, fs=RATE, output='sos'), data).astype(np.float32)

def pan_add(bus, start, mono, pan):
    pan = np.clip(pan, -1, 1)
    frames = mono[:, None] * np.stack((np.sqrt((1-pan)/2), np.sqrt((1+pan)/2)), axis=-1)
    pos = round(start * RATE) % SIZE
    first = min(SIZE-pos, len(frames))
    bus[pos:pos+first] += frames[:first]
    bus[:len(frames)-first] += frames[first:]

def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)

def synth_note(start, midi, hold, strength, pan, sustained=False):
    t = at(hold + (3.9 if sustained else 2.7))
    hz = frequency(midi)
    if sustained:
        env = np.sin(np.minimum(t/1.8, 1)*np.pi/2)**2 * np.exp(-np.maximum(t-hold, 0)/0.87)
        partials = sum(np.sin(TAU*hz*ratio*t + midi*0.77) for ratio in [0.9987, 1, 1.0019]) / 3
        mono = strength * env * (partials + 0.14*np.sin(TAU*hz*2*t + 1))
    else:
        env = np.sin(np.minimum(t/0.033, 1)*np.pi/2)**2
        env *= (0.29 + 0.71*np.exp(-t/0.59)) * np.exp(-np.maximum(t-hold, 0)/0.47)
        phase = TAU*hz*t + 0.017*np.sin(TAU*4.2*t)
        index = 0.16 + 1.32*np.exp(-t/0.26)
        mono = strength * env * (np.sin(phase + index*np.sin(2*phase)) + 0.13*np.sin(phase*2.001))
    mono *= np.minimum(1, np.maximum(0, (len(t)/RATE-t)/0.16))
    pan_add(pad if sustained else keys, start, mono, pan)

# Six slow phrases, with a reprise at the end. Melodic figures leave space for the scene.
chords = {
    'F': (41, 53, 57, 60, 64, 67), 'Dm': (38, 53, 57, 60, 64), 'Bb': (46, 53, 57, 60, 62),
    'C': (48, 55, 58, 62, 64), 'Am': (45, 52, 55, 59, 60, 64), 'Gm': (43, 53, 57, 58, 62),
    'Csus': (48, 53, 55, 58, 62),
}
progression = ['F','Dm','Bb','C', 'F','Am','Bb','Csus', 'Dm','Am','Gm','C',
               'Bb','F','Gm','C', 'Dm','Bb','F','C', 'F','Bb','Gm','C']
phrases = [
    [(0.55,69,1.1), (2.05,72,0.7), (3.32,74,1.15)],
    [(0.38,72,1.3), (2.20,69,0.9)],
    [(1.1,65,0.8), (2.48,69,0.65), (3.65,72,0.9)],
    [(0.72,67,1.5), (3.38,64,0.88)],
    [(0.65,69,1.12), (2.10,72,0.85), (3.33,76,1.2)],
    [(0.58,74,1.4), (2.75,72,0.85)],
    [(1.23,69,0.86), (2.90,65,1.35)],
    [(0.8,67,1.75)],
    [(0.90,65,0.8), (2.22,69,1.55)],
    [(0.75,72,1.1), (2.64,71,0.78), (3.80,69,0.83)],
    [(0.65,70,1.1), (2.73,67,1.5)],
    [(0.34,64,1.7)],
    [(0.61,74,1.1), (2.15,77,0.68), (3.20,79,1.25)],
    [(0.70,76,1.56), (2.90,72,1.06)],
    [(0.92,70,0.85), (2.54,74,1.45)],
    [(0.71,72,1.4), (3.21,67,1.14)],
    [(0.95,69,1.2), (2.68,72,0.6), (3.50,74,1.1)],
    [(0.45,77,0.82), (2.04,74,0.95), (3.57,72,0.9)],
    [(0.63,69,1.2), (2.40,67,1.2)],
    [(0.92,64,1.7)],
    [(0.55,69,1.1), (2.05,72,0.7), (3.32,74,1.15)],
    [(0.38,72,1.42), (2.72,69,0.9)],
    [(0.82,70,0.83), (2.03,67,1.21)],
    [(0.88,64,1.15), (2.72,67,1.35)],
]
for i, chord in enumerate(progression):
    for voice, note in enumerate(chords[chord]):
        synth_note(i*5 + voice*0.04 - 0.42, note, 5.18, 0.030 if voice == 0 else 0.014,
                   0 if voice == 0 else 0.13*(-1)**voice, sustained=True)
    for offset, note, hold in phrases[i]:
        synth_note(i*5+offset+rng.uniform(-0.022,0.022), note, hold, rng.uniform(0.088,0.112), -0.10)

def stereo_echo(bus, duration, amount, flip=False):
    return np.roll(bus[:, ::-1] if flip else bus, round(duration*RATE), axis=0) * amount

def room(bus, mix_level):
    wet = np.zeros_like(bus)
    for delay in np.linspace(0.052, 2.65, 46):
        gap = delay + rng.uniform(-0.022,0.022)
        wet += stereo_echo(bus, gap, mix_level*np.exp(-gap/0.82)*rng.uniform(0.21,0.36), rng.random()>0.5)
    return wet

for channel in range(2):
    keys[:,channel] = band(keys[:,channel], 2550)
mix += pad + keys
mix += room(pad, 0.18) + room(keys, 0.18)
mix += stereo_echo(keys, 0.73, 0.19, True) + stereo_echo(keys, 1.46, 0.08)

def circular_noise(low, high=None):
    white = rng.standard_normal(SIZE, dtype=np.float32)
    padding = RATE
    return band(np.concatenate((white[-padding:], white, white[:padding])), low, high)[padding:-padding]

# Two independent wash patterns. Circular filter padding keeps the water continuous at the wrap.
for side, wave_count in [(-0.49, 19), (0.48, 23)]:
    movement = (0.54 + 0.34*np.sin(TAU*clock*wave_count/DURATION + side) +
                0.12*np.sin(TAU*clock*7/DURATION + side))
    water = circular_noise(270, 1280)*0.051 + circular_noise(1850, 3200)*0.012
    pan_add(mix, 0, water*movement, side)

# Two sparse banks of soft chirps. A passing train masks the crickets for a few seconds.
for side, pitch in [(-0.56, 2980), (0.62, 3290)]:
    onset = rng.uniform(1.1, 3.3)
    while onset < DURATION:
        if not 35 < onset < 47:
            t = at(0.45)
            pulse = np.maximum(0, np.sin(TAU*rng.uniform(13,18)*t))**2
            shape = np.minimum(np.minimum(t/0.060, (0.45-t)/0.10),1)
            chirps = np.sin(TAU*(pitch*t + 75*t*t + 3*np.sin(t*17))) * pulse * shape
            pan_add(mix, onset, chirps*rng.uniform(0.005,0.009), side)
        onset += rng.uniform(5.4,8.5)

# The train crosses the viaduct once. The wheels and low horn move with it across the stereo field.
t = at(28)
approach = np.sin(np.pi*t/28)**3
stereo_path = -0.82 + 1.64*t/28
rolling = band(rng.standard_normal(len(t)), 32, 350)
body = np.sin(TAU*(53*t - 0.065*t*t)) + 0.45*np.sin(TAU*91*t)
pan_add(mix, 27, approach*(0.26*rolling + 0.041*body), stereo_path)
for i, onset in enumerate(np.arange(3.7, 24.0, 0.54)):
    tt = at(0.24)
    tone = band(rng.standard_normal(len(tt)), 155, 930) + 0.19*np.sin(TAU*132*tt)
    thump = np.minimum(tt/0.008,1)*np.exp(-tt/0.043)
    pan_add(mix, 27+onset+(i%2)*0.055, tone*thump*0.15*np.sin(np.pi*onset/28)**3, -0.82+1.64*onset/28)

for onset, length, gain in [(37.6, 2.8, 0.087), (41.1, 1.65, 0.053)]:
    t = at(length)
    env = np.minimum(np.minimum(t/0.29, (length-t)/0.68),1)**2
    pitches = [(146.8,1), (174.6,0.75), (220,0.63)]
    horn = sum(weight*(np.sin(TAU*f*t) + 0.24*np.sin(TAU*2*f*t)+0.09*np.sin(TAU*3*f*t)) for f, weight in pitches)
    pan = -0.82 + 1.64*(onset-27)/28
    pan_add(mix, onset, gain*band(horn,860)*env, pan)
    pan_add(mix, onset+0.23, 0.18*gain*band(horn,530)*env, pan*0.66)

mix *= min(2, 0.76/np.max(np.abs(mix)))
print('RMS', 20*np.log10(np.sqrt(np.mean(mix**2))), 'peak', 20*np.log10(np.max(np.abs(mix))))
wavfile.write(Path(__file__).with_name('ambience.wav'), RATE, np.round(mix*32767).astype(np.int16))
