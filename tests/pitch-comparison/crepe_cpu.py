"""Frame-local torchcrepe inference. No future samples or Viterbi decoding."""
from pathlib import Path
import numpy as np
from scipy.signal import firwin, lfilter
import torch
import torchcrepe


def predictor(capacity):
    torch.set_num_threads(1)
    net = torchcrepe.Crepe(capacity)
    path = Path(torchcrepe.__file__).parent / "assets" / (capacity+".pth")
    net.load_state_dict(torch.load(path, map_location="cpu", weights_only=True))
    net.eval()
    cents = np.arange(360)*20 + 1997.3794084376191
    filt = firwin(61, 7400, fs=48000)

    @torch.inference_mode()
    def predict(audio, ends):
        filtered = lfilter(filt, [1.], audio)
        frames = filtered[ends[:,None] + np.arange(-3072,0,3)]
        x = torch.from_numpy(frames.astype("float32"))
        x = (x - x.mean(1,keepdim=True)) / x.std(1,keepdim=True).clamp(min=1e-10)
        values = torch.cat([net(group) for group in x.split(16)]).numpy()
        peaks = values.argmax(1)
        weights = values * (np.abs(np.arange(360)-peaks[:,None])<=4)
        center = (weights*cents).sum(1)/weights.sum(1).clip(min=1e-12)
        return 10*2**(center/1200), values.max(1)
    return predict
