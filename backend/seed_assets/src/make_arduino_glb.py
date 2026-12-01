"""Writes arduino-uno.glb: a simplified Arduino Uno-style board built from boxes (standard library only).
Seed asset for the demo study "Smart plant watering kit". Run: python3 make_arduino_glb.py"""
import json
import struct
from pathlib import Path

MM = 0.001  # model units are meters

# (name, material, size x/y/z mm, center x/y/z mm); board spans x -34.3..34.3, z -26.7..26.7, top at y 1.6
PARTS = [
    ("board", "pcb", (68.6, 1.6, 53.4), (0, 0.8, 0)),
    ("usb", "metal", (16, 11, 12), (-30.5, 7.1, -12.5)),
    ("dc_jack", "plastic", (14, 11, 9), (-29.5, 7.1, 19)),
    ("mcu", "plastic", (35, 4, 7.6), (9, 3.6, 12)),
    ("header_top", "plastic", (52, 8.5, 2.6), (6, 5.85, -25)),
    ("header_power", "plastic", (20, 8.5, 2.6), (-1, 5.85, 25)),
    ("header_analog", "plastic", (15, 8.5, 2.6), (21, 5.85, 25)),
    ("icsp", "plastic", (7.6, 8.5, 5), (31, 5.85, 0)),
    ("crystal", "metal", (11, 3.5, 4.5), (-8, 3.35, 3)),
    ("cap_a", "metal", (6, 10, 6), (-19, 6.6, 20)),
    ("cap_b", "metal", (6, 10, 6), (-12, 6.6, 20)),
    ("reset", "button", (6, 3.4, 6), (-27, 3.3, -23)),
    ("usb_chip", "plastic", (7, 1.6, 7), (-14, 2.4, -14)),
    ("led_on", "led", (2, 1, 3), (14, 2.1, -16)),
]
MATERIALS = {
    "pcb": ((0.0, 0.305, 0.337, 1), 0.0, 0.55),  # Arduino teal #00979D, converted to linear (glTF colors are linear)
    "plastic": ((0.06, 0.06, 0.07, 1), 0.0, 0.5),
    "metal": ((0.78, 0.79, 0.82, 1), 1.0, 0.28),
    "button": ((0.55, 0.55, 0.58, 1), 0.2, 0.4),
    "led": ((0.35, 0.95, 0.35, 1), 0.0, 0.3),
}

# unit cube, 24 vertices (one normal per face), 36 indices
FACES = [((1, 0, 0), [(1, -1, -1), (1, 1, -1), (1, 1, 1), (1, -1, 1)]),
         ((-1, 0, 0), [(-1, -1, 1), (-1, 1, 1), (-1, 1, -1), (-1, -1, -1)]),
         ((0, 1, 0), [(-1, 1, -1), (-1, 1, 1), (1, 1, 1), (1, 1, -1)]),
         ((0, -1, 0), [(-1, -1, 1), (-1, -1, -1), (1, -1, -1), (1, -1, 1)]),
         ((0, 0, 1), [(1, -1, 1), (1, 1, 1), (-1, 1, 1), (-1, -1, 1)]),
         ((0, 0, -1), [(-1, -1, -1), (-1, 1, -1), (1, 1, -1), (1, -1, -1)])]


def build() -> bytes:
    pos, nrm, idx = [], [], []
    for n, quad in FACES:
        base = len(pos)
        for v in quad:
            pos.append(tuple(c * 0.5 for c in v))
            nrm.append(n)
        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    bin_pos = b"".join(struct.pack("<3f", *p) for p in pos)
    bin_nrm = b"".join(struct.pack("<3f", *p) for p in nrm)
    bin_idx = b"".join(struct.pack("<H", i) for i in idx)
    bin_idx += b"\0" * (-len(bin_idx) % 4)
    blob = bin_pos + bin_nrm + bin_idx

    mat_names = list(MATERIALS)
    gltf = {
        "asset": {"version": "2.0", "generator": "respondee make_arduino_glb.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "arduino_uno", "children": list(range(1, len(PARTS) + 1))}],
        "buffers": [{"byteLength": len(blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(bin_pos), "target": 34962},
            {"buffer": 0, "byteOffset": len(bin_pos), "byteLength": len(bin_nrm), "target": 34962},
            {"buffer": 0, "byteOffset": len(bin_pos) + len(bin_nrm), "byteLength": len(idx) * 2, "target": 34963},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": 24, "type": "VEC3", "min": [-0.5] * 3, "max": [0.5] * 3},
            {"bufferView": 1, "componentType": 5126, "count": 24, "type": "VEC3"},
            {"bufferView": 2, "componentType": 5123, "count": 36, "type": "SCALAR"},
        ],
        "materials": [{"name": m, "pbrMetallicRoughness": {"baseColorFactor": list(c), "metallicFactor": met, "roughnessFactor": rough}}
                      for m, (c, met, rough) in MATERIALS.items()],
        "meshes": [{"name": m, "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2, "material": i}]}
                   for i, m in enumerate(mat_names)],
    }
    for name, mat, size, center in PARTS:
        gltf["nodes"].append({"name": name, "mesh": mat_names.index(mat),
                              "translation": [c * MM for c in center], "scale": [s * MM for s in size]})

    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(blob)
    return (struct.pack("<4sII", b"glTF", 2, total) + struct.pack("<I4s", len(js), b"JSON") + js
            + struct.pack("<I4s", len(blob), b"BIN\0") + blob)


if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "arduino-uno.glb"
    out.write_bytes(build())
    print(out, out.stat().st_size, "bytes")
