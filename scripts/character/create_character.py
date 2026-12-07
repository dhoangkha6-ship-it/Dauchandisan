"""Build a textured, rigged 3D male student character for DẤU CHÂN DI SẢN from the reference sheets.
Uses Meshy API v2. Running this may consume API credits.

Usage (from project root):
  export MESHY_API_KEY="YOUR_KEY"
  python scripts/character/create_character.py
"""
import argparse
import base64
import io
import os
import time
from pathlib import Path
import requests
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CHARACTER_DIR = PROJECT_ROOT / "public" / "assets" / "characters" / "male"
REFERENCES = CHARACTER_DIR / "references"
OUTPUT = CHARACTER_DIR / "models"
API = "https://api.meshy.ai/openapi/v2"


def image_uri(path: Path, left: float, right: float) -> str:
    with Image.open(path) as image:
        w, h = image.size
        crop = image.crop((round(w * left), 0, round(w * right), h))
        crop.thumbnail((1200, 1200))
        buf = io.BytesIO()
        crop.convert("RGB").save(buf, format="JPEG", quality=96)
        return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def api_json(method: str, path: str, payload=None):
    r = requests.request(
        method,
        API + path,
        headers={"Authorization": "Bearer " + os.environ["MESHY_API_KEY"]},
        json=payload,
        timeout=120,
    )
    if not r.ok:
        raise RuntimeError(f"Meshy HTTP {r.status_code}: {r.text[:1000]}")
    return r.json()


def wait_task(task_id: str):
    deadline = time.monotonic() + 1800
    while time.monotonic() < deadline:
        task = api_json("GET", "/tasks/" + task_id)
        status = task.get("status")
        print(f"{task_id}: {status} {task.get('progress', 0)}%", flush=True)
        if status == "SUCCEEDED":
            return task["output"]
        if status in ("FAILED", "CANCELED", "CANCELLED"):
            raise RuntimeError(
                f"Task {task_id}: {task.get('error') or task.get('task_error') or status}"
            )
        time.sleep(10)
    raise TimeoutError(f"Task still pending: {task_id}. Check Meshy before restarting.")


def download(url: str, filename: str):
    if not url:
        print(f"No file produced: {filename}")
        return
    OUTPUT.mkdir(parents=True, exist_ok=True)
    target = OUTPUT / filename
    temp = target.with_suffix(".part")
    with requests.get(url, stream=True, timeout=180) as r:
        r.raise_for_status()
        with temp.open("wb") as f:
            for chunk in r.iter_content(1024 * 1024):
                f.write(chunk)
    with temp.open("rb") as f:
        if f.read(4) != b"glTF":
            raise ValueError(f"Not a GLB: {filename}")
    temp.replace(target)
    print(f"Saved: {target}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--model-task",
        help="Reuse an already successful multi-image task ID; avoid creating another.",
    )
    parser.add_argument("--skip-rig", action="store_true")
    args = parser.parse_args()
    if not os.environ.get("MESHY_API_KEY"):
        raise SystemExit(
            "Set MESHY_API_KEY in your terminal first. Never expose this key in frontend code."
        )
    if not args.model_task:
        sheet = REFERENCES / "turnaround.png"
        second = REFERENCES / "additional-views.png"
        # Images from four unique angles, first image is front.
        refs = [
            image_uri(sheet, 0.0, 0.285),
            image_uri(sheet, 0.285, 0.49),
            image_uri(sheet, 0.49, 0.785),
            image_uri(second, 0.355, 0.635),
        ]
        task = api_json(
            "POST",
            "/multi-image-to-3d",
            {
                "image_urls": refs,
                "ai_model": "meshy-7.1",
                "geometry_resolution": "2k",
                "should_texture": True,
                "texture_model": "meshy-7",
                "enable_pbr": True,
                "texture_resolution": "2k",
                "target_formats": ["glb"],
                "should_remesh": True,
                "topology": "triangle",
                "target_polycount": 60000,
                "pose_mode": "a-pose",
                "texture_prompt": (
                    "Vietnamese schoolboy, black hair, warm brown eyes, orange-trimmed white polo, "
                    "navy trousers, white sneakers, orange and navy backpack. "
                    "Faithfully preserve colors and details of the reference images."
                ),
            },
        )
        model_id = task["id"]
    else:
        model_id = args.model_task
    print("Model task ID:", model_id, flush=True)
    model = wait_task(model_id)
    download(model["model_urls"]["glb"], "student-male.glb")
    if args.skip_rig:
        return
    rig_task = api_json(
        "POST",
        "/rigging",
        {
            "input_task_id": model_id,
            "height_meters": 1.55,
        },
    )
    print("Rig task ID:", rig_task["id"], flush=True)
    rig = wait_task(rig_task["id"])
    download(rig.get("rigged_character_glb_url"), "student-male-rigged.glb")
    animations = rig.get("basic_animations") or {}
    download(animations.get("walking_glb_url"), "student-male-walk.glb")
    download(animations.get("running_glb_url"), "student-male-run.glb")


if __name__ == "__main__":
    main()
