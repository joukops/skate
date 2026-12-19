"""Image models for the species lab: CLIP (ViT-B/32, ONNX) for similarity and view labels, IS-Net for cutting the subject
out of a photo. Weights are not kept in the repo; `python3 tools/lab/models.py` downloads them to $LAB_MODELS
(default /opt/labmodels) from hosts the Claude workspace can reach:
  clip-as-service.s3.us-east-2.amazonaws.com (CLIP ONNX), github.com/danielgatis/rembg releases (IS-Net),
  raw.githubusercontent.com/openai/CLIP (BPE vocabulary).
DINO weights (dl.fbaipublicfiles.com, huggingface.co) are not reachable from the workspace; CLIP alone is used."""
import os, gzip, html, functools, urllib.request
import numpy as np
from PIL import Image

DIR = os.environ.get('LAB_MODELS', '/opt/labmodels')
URLS = {'clip_visual.onnx': 'https://clip-as-service.s3.us-east-2.amazonaws.com/models/onnx/ViT-B-32/visual.onnx',
        'clip_textual.onnx': 'https://clip-as-service.s3.us-east-2.amazonaws.com/models/onnx/ViT-B-32/textual.onnx',
        'isnet.onnx': 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx',
        'bpe.txt.gz': 'https://raw.githubusercontent.com/openai/CLIP/main/clip/bpe_simple_vocab_16e6.txt.gz'}


def ensure():
    os.makedirs(DIR, exist_ok=True)
    for f, u in URLS.items():
        p = os.path.join(DIR, f)
        if not os.path.exists(p) or os.path.getsize(p) < 1000:
            print('downloading', f); urllib.request.urlretrieve(u, p)


@functools.lru_cache(None)
def _sess(name):
    import onnxruntime as ort
    ensure()
    o = ort.SessionOptions(); o.intra_op_num_threads = os.cpu_count() or 4
    return ort.InferenceSession(os.path.join(DIR, name), o, providers=['CPUExecutionProvider'])


# ---------- CLIP ----------
_MEAN = np.array([0.48145466, 0.4578275, 0.40821073], np.float32); _STD = np.array([0.26862954, 0.26130258, 0.27577711], np.float32)


def _prep(im):
    im = im.convert('RGB'); w, h = im.size; s = 224 / min(w, h)
    im = im.resize((max(224, round(w * s)), max(224, round(h * s))), Image.BICUBIC); w, h = im.size
    l, t = (w - 224) // 2, (h - 224) // 2; im = im.crop((l, t, l + 224, t + 224))
    return ((np.asarray(im, np.float32) / 255 - _MEAN) / _STD).transpose(2, 0, 1)


def pad_square(im, bg=(124, 116, 104)):
    """letterbox to a square so the centre crop keeps the whole subject"""
    w, h = im.size; s = max(w, h); o = Image.new('RGB', (s, s), bg); o.paste(im.convert('RGB'), ((s - w) // 2, (s - h) // 2)); return o


def embed_images(ims, batch=16):
    S = _sess('clip_visual.onnx'); out = []
    for i in range(0, len(ims), batch):
        x = np.stack([_prep(im) for im in ims[i:i + batch]]); out.append(S.run(None, {'input': x})[0])
    e = np.concatenate(out) if out else np.zeros((0, 512), np.float32)
    return e / np.linalg.norm(e, axis=1, keepdims=True)


@functools.lru_cache(None)
def _bpe():
    import regex as re
    ensure()
    merges = gzip.open(os.path.join(DIR, 'bpe.txt.gz')).read().decode('utf-8').split('\n')[1:49152 - 256 - 2 + 1]
    merges = [tuple(m.split()) for m in merges]
    bs = list(range(ord('!'), ord('~') + 1)) + list(range(ord('¡'), ord('¬') + 1)) + list(range(ord('®'), ord('ÿ') + 1)); cs = bs[:]; n = 0
    for b in range(256):
        if b not in bs: bs.append(b); cs.append(256 + n); n += 1
    b2u = dict(zip(bs, [chr(c) for c in cs]))
    vocab = list(b2u.values()); vocab = vocab + [v + '</w>' for v in vocab]
    for m in merges: vocab.append(''.join(m))
    vocab += ['<|startoftext|>', '<|endoftext|>']
    enc = dict(zip(vocab, range(len(vocab)))); rank = dict(zip(merges, range(len(merges))))
    pat = re.compile(r"""<\|startoftext\|>|<\|endoftext\|>|'s|'t|'re|'ve|'m|'ll|'d|[\p{L}]+|[\p{N}]|[^\s\p{L}\p{N}]+""", re.I)
    return enc, rank, b2u, pat


def _bpe_word(tok, rank):
    word = tuple(tok[:-1]) + (tok[-1] + '</w>',)
    while len(word) > 1:
        pairs = set(zip(word[:-1], word[1:])); bg = min(pairs, key=lambda p: rank.get(p, 1e18))
        if bg not in rank: break
        a, b = bg; new = []; i = 0
        while i < len(word):
            if i < len(word) - 1 and word[i] == a and word[i + 1] == b: new.append(a + b); i += 2
            else: new.append(word[i]); i += 1
        word = tuple(new)
    return word


def tokenize(texts):
    enc, rank, b2u, pat = _bpe(); out = np.zeros((len(texts), 77), np.int64)
    for k, t in enumerate(texts):
        t = ' '.join(html.unescape(t).split()).lower(); ids = [enc['<|startoftext|>']]
        for tok in pat.findall(t):
            tok = ''.join(b2u[b] for b in tok.encode('utf-8')); ids += [enc[x] for x in _bpe_word(tok, rank)]
        ids = ids[:76] + [enc['<|endoftext|>']]; out[k, :len(ids)] = ids
    return out


def embed_texts(texts):
    e = _sess('clip_textual.onnx').run(None, {'input': tokenize(texts)})[0]
    return e / np.linalg.norm(e, axis=1, keepdims=True)


def zero_shot(img_emb, prompts, temp=100.0):
    """rows: images, columns: softmax over the prompts"""
    l = temp * img_emb @ embed_texts(prompts).T; l -= l.max(1, keepdims=True); p = np.exp(l); return p / p.sum(1, keepdims=True)


# ---------- subject cut-out (IS-Net, the rembg model) ----------
def cutout(im):
    """PIL image -> float mask (H, W) in 0..1 of the main subject"""
    S = _sess('isnet.onnx'); w, h = im.size
    x = np.asarray(im.convert('RGB').resize((1024, 1024), Image.BILINEAR), np.float32) / 255
    x = ((x - .5) / 1.0).transpose(2, 0, 1)[None]
    m = S.run(None, {'input_image': x})[0][0, 0]; m = (m - m.min()) / (m.max() - m.min() + 1e-6)
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR), np.float32) / 255


if __name__ == '__main__':
    ensure(); print('models in', DIR)
    p = zero_shot(embed_texts(['a photo of a spruce tree']), ['a spruce', 'a seagull', 'a car']); print('self-test', p.round(3))
