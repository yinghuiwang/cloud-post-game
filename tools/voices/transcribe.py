"""回听：标准输入为 wav 路径 JSON 数组，标准输出为转写文本数组。由装有 mlx-whisper 的 Python 运行。"""
import json, sys, contextlib
import mlx_whisper

paths, out = json.load(sys.stdin), []
with contextlib.redirect_stdout(sys.stderr):
    for p in paths:
        r = mlx_whisper.transcribe(p, path_or_hf_repo="mlx-community/whisper-small-mlx", language="zh",
                                   initial_prompt="以下是普通话的句子。", condition_on_previous_text=False)
        out.append(r["text"].strip())
json.dump(out, sys.stdout, ensure_ascii=False)
