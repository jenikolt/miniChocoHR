"""Клиент blender-mcp. python tools/blender/client.py props.py plant.py ... — выполнить скрипты моделей в открытом Blender.
Перед каждым скриптом подгружается lib.py, вывод print и ошибки возвращаются сюда."""
import json, os, socket, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))

def send(kind, params=None):
    with socket.create_connection(("127.0.0.1", 9876), timeout=600) as s:
        s.sendall(json.dumps({"type": kind, "params": params or {}}).encode())
        buf = b""
        while True:
            d = s.recv(65536)
            if not d: return buf.decode(errors="replace")
            buf += d
            try: return json.loads(buf)
            except ValueError: pass

WRAP = '''
import io, contextlib, traceback
_out = io.StringIO()
with contextlib.redirect_stdout(_out):
    try:
        _g = {"__name__": "chocohr", "HERE": %r}
        for _p in %r:
            exec(compile(open(_p, encoding="utf8").read(), _p, "exec"), _g)
    except Exception:
        print(traceback.format_exc())
open(%r, "w", encoding="utf8").write(_out.getvalue())
'''

if __name__ == "__main__":
    for name in sys.argv[1:]:
        path = name if os.path.exists(name) else os.path.join(HERE, name)
        log = os.path.join(tempfile.gettempdir(), "chocohr_blender.log")
        if os.path.exists(log): os.remove(log)
        r = send("execute_code", {"code": WRAP % (HERE, [os.path.join(HERE, "lib.py"), os.path.abspath(path)], log)})
        print("==", os.path.basename(path), r if not os.path.exists(log) else "\n" + open(log, encoding="utf8").read())
