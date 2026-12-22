"""Generate offline predictions for comparison with the JS tracker. No audio is written."""
import argparse
import json
from pathlib import Path
import subprocess
import time
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument("dataset", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("method", choices=["pyin","tiny","full"])
args = parser.parse_args()
method=args.method
if method=="pyin":
    import librosa
    def predict(audio, ends):
        # Centre each analysis window on the evaluation instant (offline only).
        start=4096-1024
        signal=np.pad(audio[start:], (0,1024))
        pitch, voiced, prob=librosa.pyin(signal, sr=48000, fmin=65,fmax=1100,
            frame_length=2048,hop_length=1920,center=False)
        return np.nan_to_num(pitch[:len(ends)]), prob[:len(ends)] * voiced[:len(ends)]
else:
    from crepe_cpu import predictor
    predict=predictor(method)
out={}
for i in range(1,41):
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(args.dataset/"Audio"/f"vocadito_{i}.wav"),"-ar","48000","-ac","1","-f","f32le","-"])
    audio=np.frombuffer(raw,dtype="<f4")
    ends=np.arange(4096,len(audio),1920)
    if i==1:
        predict(audio[:48000],ends[ends<48000])
    begin=time.perf_counter()
    hz, confidence=predict(audio,ends)
    elapsed=time.perf_counter()-begin
    assert len(ends)==len(hz)==len(confidence)
    out[i]=dict(seconds=elapsed, hz=hz.tolist(),confidence=confidence.tolist())
    if i%10==0:
        print(method,i,round(sum(v["seconds"] for v in out.values()),2),flush=True)
(args.output/(method+".json")).write_text(json.dumps(out,allow_nan=False))
