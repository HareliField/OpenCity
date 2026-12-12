"""Bounded structural checks for a self-contained binary glTF 2.0 mesh."""

import json
import struct

STANDARD = 250_000_000
MAXIMUM = 500_000_000
MAX_JSON = 16 * 1024 * 1024


def tier(size):
    if not 28 < size <= MAXIMUM:
        raise ValueError("Choose one GLB up to 500 MB. Ask a maintainer about larger files.")
    return "standard" if size <= STANDARD else "large"


def _object(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("Duplicate JSON key")
    if "uri" in obj:
        raise ValueError("Embed all resources in the GLB binary buffer.")
    return obj


def _check(condition):
    if not condition:
        raise ValueError("Invalid model structure")


def _integer(value, minimum=0):
    _check(type(value) is int and value >= minimum)
    return value


def _validate(doc, binary):
    _check(doc["asset"]["version"] == "2.0")
    buffers = doc["buffers"]
    _check(isinstance(buffers, list) and len(buffers) == 1)
    length = _integer(buffers[0]["byteLength"], 1)
    _check(length <= binary <= length + 3)
    views = doc["bufferViews"]
    accessors = doc["accessors"]
    meshes = doc["meshes"]
    _check(all(isinstance(items, list) and items for items in (views, accessors, meshes)))
    for view in views:
        _check(_integer(view["buffer"]) == 0)
        _check(_integer(view.get("byteOffset", 0)) + _integer(view["byteLength"], 1) <= length)
    for image in doc.get("images", []):
        _check(_integer(image["bufferView"]) < len(views))
    for mesh in meshes:
        primitives = mesh["primitives"]
        _check(isinstance(primitives, list) and primitives)
        for primitive in primitives:
            position = accessors[_integer(primitive["attributes"]["POSITION"])]
            _check(position["type"] == "VEC3")
            count = _integer(position["count"], 1)
            if "KHR_draco_mesh_compression" in primitive.get("extensions", {}):
                draco = primitive["extensions"]["KHR_draco_mesh_compression"]
                _check(_integer(draco["bufferView"]) < len(views))
                continue
            view = views[_integer(position["bufferView"])]
            width = 3 * {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5126: 4}[position["componentType"]]
            stride = _integer(view.get("byteStride", width), width)
            end = _integer(position.get("byteOffset", 0)) + (count - 1) * stride + width
            _check(end <= view["byteLength"])


def inspect_glb(stream, size):
    """Only parse the container and bounded JSON. Never load textures or execute a renderer."""
    tier(size)
    try:
        magic, version, total, length, kind = struct.unpack("<4sIII4s", stream.read(20))
        _check((magic, version, total, kind) == (b"glTF", 2, size, b"JSON"))
        _check(0 < length <= min(MAX_JSON, size - 28) and length % 4 == 0)
        doc = json.loads(stream.read(length).decode("utf-8"), object_pairs_hook=_object)
        binary, kind = struct.unpack("<I4s", stream.read(8))
        _check(kind == b"BIN\0" and binary % 4 == 0 and length + binary + 28 == size)
        _validate(doc, binary)
    except (AttributeError, IndexError, KeyError, RecursionError, TypeError, ValueError, struct.error) as exc:
        raise ValueError("Use a GLB 2.0 mesh with one embedded binary buffer and embedded textures.") from exc
