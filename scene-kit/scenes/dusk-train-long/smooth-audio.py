from pathlib import Path
import numpy as np
from scipy.io import wavfile

folder = Path(__file__).parent
rate, data = wavfile.read(folder/'ambience.wav')
count = round(rate * 0.0025)
center = (data[0].astype(float) + data[-1].astype(float))/2
weight = 0.5 + 0.5*np.cos(np.linspace(0,np.pi,count))
for section in (data[:count], data[-count:][::-1]):
    correction = (center-section[0]) * weight[:,None]
    section[:] = np.round(section + correction).astype(np.int16)
wavfile.write(folder/'ambience-final.wav',rate,data)
