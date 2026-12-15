"""Builds story.json for "Don't Feed The Streetlights" (30 s).  Run:  python3 projects/streetlights/make_story.py
Edit the staging here, never story.json.  Word cues are found by phrase, so a script edit keeps working."""
import json, os, re
D = os.path.dirname(os.path.abspath(__file__))
toks = [re.sub(r"[^a-z0-9']", "", w.lower()) for w in open(D + "/script.txt", encoding="utf-8").read().split()]
toks = [t for t in toks if t]
def W(phrase, nth=0):
    ph = [re.sub(r"[^a-z0-9']", "", x.lower()) for x in phrase.split()]
    hits = [i for i in range(len(toks) - len(ph) + 1) if toks[i:i + len(ph)] == ph]
    return hits[nth]

LAMP_Z = [-4 - 16 * k for k in range(9)]
def flames(zs, size=1.5, light=10):
    return [{"type": "flame", "pos": [-7.6, 2.4, z], "size": size, "light": light} for z in zs]
def prop(items): return {"type": "props", "items": items}
def coin(x, z): return {"shape": "cyl", "pos": [x, 0.08, z], "size": [0.45, 0.12], "color": "#f2c230", "glow": 0.6}

DUSK = dict(set="fireStreet", look="DUSK_MAGENTA", lookOverrides={"fog": {"color": "#c9a6c8", "density": 0.0035}})
NIGHT_FOG = dict(set="fireStreet", look="NIGHT_EMBER", lookOverrides={"fog": {"color": "#2a2030", "density": 0.016}}, setParams={"flames": False})
NIGHT_LIT = dict(set="fireStreet", look="NIGHT_EMBER", lookOverrides={"fog": {"color": "#3a2a3a", "density": 0.008}}, setParams={"flames": False})
FIELD = dict(set="nightField", look="NIGHT_EMBER", lookOverrides={"fog": {"color": "#2a2030", "density": 0.014}})
KITCHEN = dict(set="kitchen", look="INTERIOR_NEUTRAL", lookOverrides={"lights": {
    "hemi": {"sky": "#e6ddd2", "ground": "#8a7a6a", "intensity": 1.9},
    "key": {"color": "#fff0dc", "intensity": 1.8, "from": [0.5, 0.8, 0.7], "shadow": True}}})

def cam(pos, target, push=0.1, fov=47):
    p1 = [pos[i] + (target[i] - pos[i]) * push for i in range(3)]
    return {"fov": fov, "keys": [{"u": 0, "pos": pos, "target": target}, {"u": 1, "pos": p1, "target": target, "ease": "linear"}]}
def med(x=0, z=0, h=4.0, d=12): return cam([x + 0.5, 4.3, z + d], [x, h, z], 0.12)
def close(x=0, z=0, d=8): return cam([x, 4.7, z + d], [x, 4.7, z], 0.14, 44)
def A(ch, x, z, yaw=0, face="neutralTalk", faces=None, clips=None, talk=None, **kw):
    a = {"character": ch, "pos": [x, z], "faces": [{"f": 0, "v": face}] + (faces or [])}
    if yaw is not None: a["yaw"] = yaw
    if clips: a["clips"] = clips
    if talk is not None: a["talk"] = talk
    a.update(kw); return a

shots = []
def S(id, cue, scene, camera, actors=None, vfx=None, sound=None, sfx=None, crowds=None, shadow=None):
    s = {"id": id, "cue": cue, **scene, "camera": camera, "actors": actors or []}
    if vfx: s["vfx"] = vfx
    if crowds: s["crowds"] = crowds
    if sound: s["sound"] = sound
    if sfx: s["sfx"] = sfx
    s["shadow"] = shadow or {"focus": [0, 1, -2], "extent": 40}
    shots.append(s)
WIDE = {"focus": [-4, 0, -30], "extent": 80}
n_end = W("Now everyone", 0)

# 1 premise
S("01_world", 0, DUSK, cam([2, 5, 26], [-3, 5, -60], 0.12, 44), shadow=WIDE)
S("02_eat", W("streetlights"), {**DUSK, "setParams": {"flames": True}}, cam([-1.5, 3.6, 7], [-7.6, 2.6, -4], 0.1, 44),
  vfx=[prop([coin(-6.4, -2.5)])], sound="whoosh")
# 2 how it works
S("03_see", W("You see"), {**DUSK, "setParams": {"flames": True}}, cam([-1.5, 3.4, 6.5], [-7.6, 2.4, -4], 0.12, 44),
  vfx=[prop([coin(-6.4, -2.5)])])
S("04_vanish", W("coins"), {**DUSK, "setParams": {"flames": True}}, cam([-1.5, 3.4, 6.2], [-7.6, 2.4, -4], 0.12, 44),
  vfx=[{"type": "embers", "count": 80, "box": [3, 3, 3], "centre": [-6.4, 1.5, -2.5], "size": 0.14}],
  sound="hit", sfx=[{"type": "pop", "word": W("coins")}])
# 3 the rule
S("05_rule", W("And there's"), DUSK, med(0, 0), [A("leaky", 0, 0, 0, "neutralTalk", [{"word": W("only"), "v": "angryTalk"}],
  [{"clip": "pointUp", "word": W("one rule")}], talk=[W("And there's"), W("rule")])])
S("06_never", W("Never"), DUSK, close(0, 0), [A("leaky", 0, 0, 0, "angryTalk", clips=[{"clip": "handUpQuick", "word": W("Never")}], talk=True)],
  sound="hit")
# 4 narrator + cost
S("07_holes", W("My pockets"), DUSK, med(0, 0), [A("leaky", 0, 0, 0, "smug", [{"word": W("holes"), "v": "neutralTalk"}],
  [{"clip": "shrugOut", "word": W("holes")}], talk=[W("My pockets"), W("holes")])],
  vfx=[prop([coin(-2.5, -3.5), coin(1.2, -6), coin(-0.5, -9)])])
S("08_leaky", W("They call"), DUSK, cam([0, 4.4, 12], [0, 3.9, 0], 0.1, 44),
  [A("leaky", -2.4, 0, 20, "deadpan", talk=[W("They call"), W("Leaky")]),
   A("bo", 2.6, 0, -20, "laugh", [{"word": W("Leaky"), "v": "bigHappy"}], [{"clip": "handUpQuick", "word": W("call")}])])
# 5 the clue
S("09_glow", W("My street"), {**DUSK, "setParams": {"flames": False}}, cam([3, 5, 24], [-4, 4, -70], 0.1, 44), shadow=WIDE,
  vfx=flames(LAMP_Z[:4], 2.0, 13) + flames(LAMP_Z[4:], 0.6, 3), sound="whoosh")
# 6 keepsake
S("10_grandpa", W("Grandpa says"), KITCHEN, cam([9, 4.5, 2.5], [-4, 4, -3], 0.1, 40),
  [A("grandpa", -4, -3, 20, "dotSmile", [{"word": W("keeps"), "v": "neutralTalk"}], talk=True)], shadow={"focus": [-4, 3, -3], "extent": 26})
# 7 the turn: fog, lost kids
S("11_fog", W("Then the fog"), NIGHT_FOG, cam([2, 5, 22], [-3, 4, -60], 0.1, 44), shadow=WIDE,
  vfx=flames(LAMP_Z[:3], 0.7, 3), sound="hit")
S("12_lost", W("Thirty"), FIELD, cam([0, 6, 12], [0, 3.5, -18], 0.1, 47), shadow={"focus": [0, 1, -16], "extent": 40},
  crowds=[{"palette": "water", "count": 30, "area": [-14, -30, 14, -4], "facing": 0, "mood": "worried", "seed": 7}], sound="whoosh")
# 8 everyone else fails (three tries)
S("13_bo_on", W("Bo's"), FIELD, med(0, -1), [A("bo", 0, -1, 0, "worried", [{"word": W("flashlight"), "v": "nervous"}])],
  vfx=[prop([{"shape": "cyl", "pos": [-1.5, 3.0, 0.6], "size": [0.3, 1.3], "color": "#9a9aa2", "rotZ": 90},
             {"shape": "cyl", "pos": [-2.2, 3.0, 0.6], "size": [0.42, 0.2], "color": "#fff6c0", "rotZ": 90, "glow": 2.2}])])
S("14_bo_off", W("died"), FIELD, med(0, -1), [A("bo", 0, -1, 0, "hollowShock")],
  vfx=[prop([{"shape": "cyl", "pos": [-1.5, 3.0, 0.6], "size": [0.3, 1.3], "color": "#9a9aa2", "rotZ": 90},
             {"shape": "cyl", "pos": [-2.2, 3.0, 0.6], "size": [0.42, 0.2], "color": "#4a4a50", "rotZ": 90}])], sound="hit")
S("15_pip_on", W("Pip's"), FIELD, med(0, -1), [A("pip", 0, -1, 0, "worried")],
  vfx=[prop([{"shape": "cyl", "pos": [-1.6, 3.0, 0.4], "size": [0.16, 3.4], "color": "#6a4a30"}]),
       {"type": "flame", "pos": [-1.6, 5.0, 0.4], "size": 1.4, "light": 8}])
S("16_pip_off", W("blew"), FIELD, med(0, -1), [A("pip", 0, -1, 0, "hollowShock")],
  vfx=[prop([{"shape": "cyl", "pos": [-1.6, 3.0, 0.4], "size": [0.16, 3.4], "color": "#6a4a30"}])],
  sfx=[{"type": "hiss", "word": W("blew")}])
S("17_jun", W("Jun"), FIELD, close(0, -1), [A("jun", 0, -1, 0, "scream", clips=[{"clip": "armsUp", "word": W("Jun")}])],
  sound="hit")
S("18_nothing", W("Nothing"), FIELD, cam([0, 5, 14], [0, 3.5, -30], 0.08, 47), shadow={"focus": [0, 1, -20], "extent": 50},
  sfx=[{"type": "drip", "word": W("Nothing")}])
# 9 the reframe
S("19_understood", W("I understood"), NIGHT_FOG, close(0, 0), [A("leaky", 0, 0, 0, "hollowShock", [{"word": W("The light keeps", 1), "v": "dotSmile"}], talk=[W("I understood"), W("lose", 1)])],
  vfx=flames([-4, -20], 1.2, 7), sound="hit")
# 10 the act
S("20_empty", W("I emptied"), NIGHT_FOG, med(0, 0), [A("leaky", 0, 0, 0, "neutralTalk", [{"word": W("pockets", 1), "v": "bigHappy"}],
  [{"clip": "shrugOut", "word": W("emptied")}], talk=[W("I emptied"), W("pockets", 1)])], vfx=flames([-4, -20], 1.0, 6))
S("21_clink", W("Clink", 0), NIGHT_FOG, cam([0, 2.6, 5], [0, 0.4, 0], 0.06, 47),
  vfx=[prop([coin(-0.8, 0.5), coin(0.3, 0), coin(1.0, 0.8)])],
  sfx=[{"type": "pop", "word": W("Clink", 0)}, {"type": "drip", "word": W("Clink", 1)}, {"type": "pop", "word": W("Clink", 2)}])
S("22_one", W("One by one"), NIGHT_LIT, cam([1, 5, 14], [-6, 3, -50], 0.08, 44), shadow=WIDE,
  vfx=flames(LAMP_Z[:2] , 1.8, 11) + flames(LAMP_Z[2:], 0.5, 2), sound="whoosh")
S("23_lamps", W("the lamps"), NIGHT_LIT, cam([1, 5, 10], [-4, 3.5, -70], 0.08, 44), shadow=WIDE,
  vfx=flames(LAMP_Z[:5], 1.8, 11) + flames(LAMP_Z[5:], 0.5, 2))
S("24_home", W("lit the way"), NIGHT_LIT, cam([1, 4.6, 14], [0, 3.8, -20], 0.14, 47), shadow={"focus": [0, 1, -16], "extent": 60},
  actors=[A("leaky", 0, -4, None, "happyArcs", clips=[{"clip": "walk", "at": -100}], to=[0, 6])],
  vfx=flames(LAMP_Z, 1.8, 11),
  crowds=[{"palette": "water", "count": 28, "area": [-5, -44, 5, -14], "facing": 0, "walk": 0.7, "walkDir": 0, "mood": "calm", "seed": 3}],
  sound="hit")
# 11 stunned crowd, then the callback
S("25_stared", W("Everyone stood"), NIGHT_LIT, cam([0, 4.8, 13], [0, 3.8, -4], 0.08, 47), [A("leaky", 0, 0, 0, "blank")],
  vfx=flames(LAMP_Z, 1.8, 11),
  crowds=[{"palette": "fire", "count": 26, "area": [-10, -24, 10, -4], "facing": 0, "mood": "stunned", "seed": 5}])
S("26_now", n_end, NIGHT_LIT, close(0, 0, 8.5), [A("leaky", 0, 0, 0, "smug", [{"word": W("pockets", 2), "v": "deadpan"}], talk=True)],
  vfx=flames(LAMP_Z, 1.8, 11),
  crowds=[{"palette": "water", "count": 18, "area": [-8, -14, 8, -7], "facing": 0, "mood": "cheer", "cheer": 0.6, "seed": 9}], sound="hit")

story = {"audio": "audio/streetlights.wav", "names": ["Leaky", "Bo's", "Pip's", "Jun", "Grandpa"], "sfx": [], "shots": shots}
json.dump(story, open(D + "/story.json", "w"), indent=1)
print(len(shots), "shots,", len(toks), "words; wrote story.json")
