# Prepara el vocabulario del cerebro: ordena primero lo que se usa en español (alfabeto latino, signos, emojis),
# para que la última cuenta de cada palabra sea la mitad de grande. Uso: python3 letras.py carpeta_original salida.bin
import json, struct, sys, unicodedata
src, out = sys.argv[1:3]
t = json.load(open(src + "/tokenizer.json", encoding="utf-8"))
vocab, merges = t["model"]["vocab"], t["model"]["merges"]
b = list(range(33, 127)) + list(range(161, 173)) + list(range(174, 256)); c = b[:]; n = 0
for x in range(256):
    if x not in b: b.append(x); c.append(256 + n); n += 1
aB = {chr(v): k for k, v in zip(b, c)}
datos = {i: bytes(aB[ch] for ch in s) for s, i in vocab.items()}
esp = {a["id"]: a["content"].encode() for a in t["added_tokens"]}
total = json.load(open(src + "/config.json"))["text_config"]["vocab_size"]
def comun(d):
    if len(d) == 1: return True
    try: s = d.decode("utf-8")
    except UnicodeDecodeError:
        s = d.decode("utf-8", "ignore"); k = d[-1] if not s else 0
        sueltos = [x for x in d if x >= 0xC0]
        if not all(x in range(0xC2, 0xD0) or x in (0xE2, 0xEF, 0xF0) for x in sueltos): return False
        if not sueltos: return d[0] in (0x9F,)            # pedazos de emoji
    for ch in s:
        o = ord(ch)
        if o < 0x400 or 0x1E00 <= o < 0x2C00 or 0xFE00 <= o < 0xFE10 or o >= 0x1F000 and o < 0x20000 or o in (0xFFFD, 0x3000, 0xFEFF): continue
        return False
    return True
orden = sorted(esp) + [i for i in sorted(datos) if comun(datos[i])]; lat = len(orden)
ya = set(orden); orden += [i for i in range(total) if i not in ya]
nuevo = {v: k for k, v in enumerate(orden)}
o = bytearray(b"LETRAS1\0") + struct.pack("<III", total, lat, len(merges))
for i in orden:
    d = esp.get(i) or datos.get(i, b""); o += struct.pack("<BB", len(d) & 255, (1 if i in esp else 0) | (len(d) >> 8) << 1) + d
o += struct.pack("<%dI" % total, *orden)
for m in merges:
    x, y = m if isinstance(m, list) else m.split(" "); o += struct.pack("<III", nuevo[vocab[x]], nuevo[vocab[y]], nuevo[vocab[x + y]])
# Clases de letras de Unicode: 1 letra, 2 marca, 3 número, 4 espacio
r = []; ult = None
def clase(o):
    ch = chr(o); k = unicodedata.category(ch)[0]
    return 4 if o in (9, 10, 11, 12, 13, 32, 0x85, 0xA0, 0x1680, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000) or 0x2000 <= o <= 0x200A else {"L": 1, "M": 2, "N": 3}.get(k, 0)
for x in range(0x110000):
    k = clase(x)
    if k and ult and ult[2] == k and ult[1] == x: ult[1] = x + 1
    elif k: ult = [x, x + 1, k]; r.append(ult)
o += struct.pack("<I", len(r)) + b"".join(struct.pack("<III", *q) for q in r)
comp = []
for x in range(0xC0, 0x1F00):
    d = unicodedata.normalize("NFD", chr(x))
    if len(d) == 2 and unicodedata.normalize("NFC", d) == chr(x): comp.append((ord(d[0]), ord(d[1]), x))
o += struct.pack("<I", len(comp)) + b"".join(struct.pack("<III", *q) for q in comp)
open(out, "wb").write(o); print("palabras", total, "de uso común", lat, "bytes", len(o))
