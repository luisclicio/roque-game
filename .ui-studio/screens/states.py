import json
import subprocess

initial='rnbqkbnr'+'p'*8+' '*32+'P'*8+'RNBQKBNR'
def move(pos,*steps):
    cells=list(pos)
    for a,b in steps:
        cells[b],cells[a]=cells[a],' '
    return ''.join(cells)

# Demonstration codes contain only a preview label. No camera or live peer.
matrix=json.loads(subprocess.check_output(['bun','-e','import qr from "../src/vendor/qr/index.js"; console.log(JSON.stringify(qr("Roque Demo","raw",{border:4})))']))
