"""Generate a single-file offline synthetic preview; never embeds local configuration."""
from pathlib import Path
from base64 import b64encode
import argparse
import json
import re

DASHBOARD = Path(__file__).resolve().parents[1] / "dashboard"
APP = DASHBOARD / "homelab"

def inline_js(text):
    return re.sub(r"</script", r"<\\/script", text, flags=re.I)

def build(destination):
    html = (APP/"index.html").read_text(encoding="utf-8")
    license_text=(DASHBOARD.parent/"LICENSE").read_text(encoding="utf-8")
    html=html.replace("<head>", "<head>\n<!-- Upstream license:\n"+license_text+"\n-->")
    for rel in ("assets/tokens.css","assets/footer.css","style.css"):
        html=html.replace(f'<link rel="stylesheet" href="{rel}">', "<style>"+(APP/rel).read_text(encoding="utf-8")+"</style>")
    for rel in ("assets/icon.svg","assets/wordmark.svg"):
        uri="data:image/svg+xml;base64,"+b64encode((APP/rel).read_bytes()).decode()
        html=html.replace(f'"{rel}"', f'"{uri}"')
    for rel in ("../js/lib/d3.v7.min.js","../js/lib/topojson-client.min.js","app.js"):
        # Execute only after the body is parsed; inline defer does not work.
        html=html.replace(f'<script defer src="{rel}"></script>', "")
    global_js="window.HOMELAB_PREVIEW_DATA="+json.dumps(json.loads((APP/"demo.json").read_text()),separators=(",",":"))+";\nwindow.HOMELAB_PREVIEW_WORLD="+(DASHBOARD/"data/world-110m.json").read_text()+";"
    scripts=[(DASHBOARD/"js/lib/d3.v7.min.js").read_text(),(DASHBOARD/"js/lib/topojson-client.min.js").read_text(),global_js,(APP/"app.js").read_text()]
    html=html.replace("</body>", "\n".join("<script>"+inline_js(js)+"</script>" for js in scripts)+"\n</body>")
    destination.parent.mkdir(parents=True,exist_ok=True)
    destination.write_text(html,encoding="utf-8")

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output",type=Path)
    build(parser.parse_args().output)
