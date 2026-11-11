import base64

from app import stimuli

PNG = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 20).decode()
GLB = "data:model/gltf-binary;base64," + base64.b64encode(b"glTF" + b"0" * 20).decode()


def test_accepts_png_photo():
    assert stimuli.check("photo", "screen.png", PNG) is None


def test_rejects_photo_with_model_bytes():
    assert stimuli.check("photo", "x.png", GLB) == "That image couldn't be read"


def test_accepts_glb():
    assert stimuli.check("model", "proto.glb", GLB) is None


def test_rejects_non_glb_name():
    assert stimuli.check("model", "proto.obj", GLB) is not None


def test_rejects_oversize_photo():
    big = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 400_001).decode()
    assert stimuli.check("photo", "big.png", big) == "Photo is too large"


def test_count_limits():
    photos = [{"kind": "photo"}] * 5
    assert stimuli.count_error(photos, "photo") is not None
    assert stimuli.count_error([{"kind": "model"}], "model") is not None
    assert stimuli.count_error([], "model") is None
