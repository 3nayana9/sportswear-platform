import json
import os
import shutil
import sys

from gradio_client import Client, handle_file


def classify(message: str) -> str:
    m = message.lower()
    if "quota" in m or ("exceeded" in m and "gpu" in m):
        return "quota"
    if any(w in m for w in ("paused", "sleeping", "building", "runtime error", "could not get space", "no running")):
        return "unavailable"
    if "timed out" in m or "timeout" in m:
        return "timeout"
    if "connect" in m or "not found" in m:
        return "unavailable"
    return "failed"


def main():
    person, garment, out_path, description = sys.argv[1:5]
    space = sys.argv[5] if len(sys.argv) > 5 else "yisol/IDM-VTON"
    token = os.environ.get("HF_TOKEN") or None

    try:
        client = Client(space, token=token, verbose=False)
        result = client.predict(
            dict={"background": handle_file(person), "layers": [], "composite": None},
            garm_img=handle_file(garment),
            garment_des=description,
            is_checked=True,        # let the model find the clothing area itself
            is_checked_crop=True,   # crop and resize photos that are not 3:4
            denoise_steps=30,
            seed=42,
            api_name="/tryon",
        )
        shutil.copyfile(result[0], out_path)  # result[0] is the generated image
        print(json.dumps({"ok": True}))
    except Exception as e:  # report every failure as one clean line of JSON
        message = str(e)
        print(json.dumps({"ok": False, "error": classify(message), "message": message[:300]}))


if __name__ == "__main__":
    main()