"""Where each click goes. Each rule: (frame, kind, label, destination); the first match wins.
frame: the slug where the click happens (None: any; a tuple: several; 'prefix*': a family).
kind: what reg() recorded: button, icon, tab, seg, row, card, nav, close, or any kind the shell adds.
label: the text or icon name; ends in '*' to match a prefix. destination: a frame's slug, or 'back'."""

RULES = [
    (None, 'close', '*', 'back'),
]
# Kinds that never need a destination (left out of build/unlinked.txt).
SILENT = ()
# Frames whose controls are specimens, not navigation (left out of build/unlinked.txt).
QUIET_FRAMES = ('foundations',)
