"""Cinematography helpers for story generators: pick a shot TYPE, get a framed, moving camera for it.

    from cine import Cine
    C = Cine({"remy": (4, 3, 200), "mom": (-3, 5, 160)})        # name -> (x, z, yaw degrees); yaw 0 faces +Z
    cam = C.medium("remy")                                       # waist-up, subject on a third, slow push-in
    cam = C.over_shoulder("remy", "mom")                         # behind remy looking at mom
    cam = C.establish((0, -4), width=60)                         # wide shot of a place
    dof = C.dof("remy")                                          # goes in the shot as "dof": {...}

Every function returns the story.json "camera" dict ({"fov", "keys", "shake"}). Framing is computed from the field of view and the
9:16 frame, so characters are never cropped: a medium shot always shows about 6 studs of width, a close-up 3.4, and so on.
Heights: a character is about 5.2 studs tall, eyes at 4.7, chest 3.8, hands 2.5."""
import math

ASPECT = 9 / 16
EYES, CHEST, HANDS = 4.7, 3.8, 2.5


def _hfov(fov): return 2 * math.atan(math.tan(math.radians(fov) / 2) * ASPECT)
def fit(width, fov, pad=1.0):
    """distance at which `width` studs fill the 9:16 frame's width"""
    return width * pad / (2 * math.tan(_hfov(fov) / 2))
def face_yaw(a, b):
    """yaw in degrees for something at a=(x, z) to face b=(x, z)"""
    return math.degrees(math.atan2(b[0] - a[0], b[1] - a[1]))
def _mix(p, q, t): return [p[i] + (q[i] - p[i]) * t for i in range(3)]


def cam(pos, tgt, pos2=None, tgt2=None, fov=40, ease="linear", shake=None, roll=None):
    c = {"fov": fov, "keys": [{"u": 0, "pos": [round(v, 3) for v in pos], "target": [round(v, 3) for v in tgt]},
                              {"u": 1, "pos": [round(v, 3) for v in (pos2 or pos)], "target": [round(v, 3) for v in (tgt2 or tgt)], "ease": ease}]}
    if shake: c["shake"] = shake
    if roll: c["roll"] = roll
    return c


def handheld(amount=1.0):
    """a gentle, living camera: small random pitch/yaw jitter over the whole shot"""
    return [{"f0": 0, "f1": 999, "ampDeg": [0.08 * amount, 0.06 * amount], "mode": "random"}]
def impact(f0=0, amount=1.0, frames=14):
    """a hit: sharp shake that dies away"""
    return [{"f0": f0, "f1": f0 + frames, "ampDeg": [0.9 * amount, 0.9 * amount], "mode": "alt", "decay": 0.78}]


class Cine:
    def __init__(self, actors=None):
        """actors: name -> (x, z, yaw) or (x, z, yaw, eye_height). Give small things (a gnome: 3.3) their own eye height so framing scales with them."""
        self.a = {k: (v[0], v[1], v[2] if len(v) > 2 else 0.0) for k, v in (actors or {}).items()}
        self.eye = {k: (v[3] if len(v) > 3 else EYES) for k, v in (actors or {}).items()}
    def _k(self, n): return self.eye[n] / EYES                  # size of the subject relative to a normal character

    # -- placement helpers
    def _front(self, name, yaw_off=0.0):
        x, z, yaw = self.a[name]; r = math.radians(yaw + yaw_off); return x, z, math.sin(r), math.cos(r)

    def _around(self, name, dist, h, tgt_y, yaw_off=0.0, side=0.0, fov=40, push=0.06, shake=None, ease="linear"):
        x, z, fx, fz = self._front(name, yaw_off)
        px, pz = -fz, fx                                   # sideways vector (the subject's left)
        tgt = (x + px * side * 0.0, tgt_y, z + pz * side * 0.0)
        pos = (x + fx * dist + px * side, h, z + fz * dist + pz * side)
        # rule of thirds: aim a little to the side opposite the camera offset so the subject sits off-centre
        tgt = (x - px * side * 0.35, tgt_y, z - pz * side * 0.35)
        end = _mix(pos, tgt, push)
        return cam(pos, tgt, end, tgt, fov, ease, shake or handheld(0.6))

    # -- shot types
    def establish(self, center, width=46.0, h=8.0, yaw=0.0, fov=56, move="push", look_y=4.0):
        """wide view of a place: the whole `width` studs fit the frame; move = push | pull | drift"""
        d = fit(width, fov); r = math.radians(yaw)
        pos = (center[0] + math.sin(r) * d, h, center[1] + math.cos(r) * d); tgt = (center[0], look_y, center[1])
        if move == "pull": return cam(_mix(pos, tgt, 0.12), tgt, pos, tgt, fov, shake=handheld(0.4))
        if move == "drift": return cam(pos, tgt, (pos[0] + 6 * math.cos(r), pos[1], pos[2] - 6 * math.sin(r)), tgt, fov, ease="smooth", shake=handheld(0.4))
        return cam(pos, tgt, _mix(pos, tgt, 0.1), tgt, fov, shake=handheld(0.4))

    def establish_along(self, start=(-46.0, 14.5), end=(30.0, -8.0), h=4.6, fov=50, look_y=6.0, push=0.12):
        """the classic neighbourhood view: camera low at one end of the street looking along it, houses and trees receding to the hills"""
        pos = (start[0], h, start[1]); tgt = (end[0], look_y, end[1])
        return cam(pos, tgt, _mix(pos, tgt, push), tgt, fov, ease="smooth", shake=handheld(0.4))

    def at_point(self, tgt, width=3.0, fov=30, yaw=0.0, h=None, push=0.06):
        """frame a point in space (a fruit, a sign, a lantern) so `width` studs fill the frame; camera on the side given by yaw (0 = +Z side)"""
        d = fit(width, fov); r = math.radians(yaw); pos = (tgt[0] + math.sin(r) * d, tgt[1] if h is None else h, tgt[2] + math.cos(r) * d)
        return cam(pos, tgt, _mix(pos, tgt, push), tgt, fov, ease="smooth", shake=handheld(0.25))

    def wide(self, names, h=5.2, fov=48, pad=4.0, yaw=0.0, push=0.05):
        """everyone in `names` fits the frame (use for groups and crowd scenes)"""
        xs = [self.a[n][0] for n in names]; zs = [self.a[n][1] for n in names]
        cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
        d = max(fit(max(xs) - min(xs) + pad, fov), 12) + (max(zs) - min(zs)) / 2; r = math.radians(yaw)
        pos = (cx + math.sin(r) * d, h, cz + math.cos(r) * d); tgt = (cx, 3.6, cz)
        return cam(pos, tgt, _mix(pos, tgt, push), tgt, fov, shake=handheld(0.5))

    def medium(self, name, yaw_off=0.0, side=0.8, fov=38, push=0.07):
        """waist up, about 6 studs of width, subject a little off-centre"""
        k, e = self._k(name), self.eye[name]
        return self._around(name, fit(6.0 * k, fov), e - 0.3, e - 0.8, yaw_off, side, fov, push)

    def closeup(self, name, yaw_off=0.0, side=0.4, fov=34, push=0.08):
        """head and shoulders: emotional reactions"""
        k, e = self._k(name), self.eye[name]
        return self._around(name, fit(3.6 * k, fov), e - 0.1, e - 0.35, yaw_off, side, fov, push)

    def extreme_close(self, name, feature="eyes", yaw_off=0.0, fov=30, push=0.1):
        """eyes, mouth or hands fill the frame"""
        k, e = self._k(name), self.eye[name]
        w, y = {"eyes": (1.9 * k, e + 0.15), "mouth": (1.6 * k, e - 0.35), "hands": (2.4 * k, e - 2.2 * k)}[feature]
        return self._around(name, fit(w, fov), y + 0.1, y, yaw_off, 0.0, fov, push, shake=handheld(0.3))

    def low(self, name, yaw_off=0.0, fov=40, push=0.06):
        """hero angle from near the ground looking up (small things seem big)"""
        x, z, fx, fz = self._front(name, yaw_off); k = self._k(name); d = fit(5.0 * k, fov)
        pos = (x + fx * d, 1.0 * k, z + fz * d); tgt = (x, self.eye[name] * 0.72, z)
        return cam(pos, tgt, _mix(pos, tgt, push), tgt, fov, shake=handheld(0.5))

    def over_shoulder(self, a, b, fov=36, push=0.06):
        """behind `a`, looking at `b`'s face; a's shoulder is in the corner of the frame"""
        ax, az, _ = self.a[a]; bx, bz, _ = self.a[b]
        dx, dz = bx - ax, bz - az; L = math.hypot(dx, dz) or 1; ux, uz = dx / L, dz / L
        pos = (ax - ux * 4.2 - uz * 1.5, 5.0, az - uz * 4.2 + ux * 1.5); tgt = (bx, self.eye[b] - 0.2, bz)
        return cam(pos, tgt, _mix(pos, tgt, push), tgt, fov, shake=handheld(0.6))

    def two_shot(self, a, b, fov=40, push=0.05):
        """both characters in frame, camera across the line between them"""
        ax, az, _ = self.a[a]; bx, bz, _ = self.a[b]
        cx, cz = (ax + bx) / 2, (az + bz) / 2; span = math.hypot(bx - ax, bz - az) + 3.2
        dx, dz = bx - ax, bz - az; L = math.hypot(dx, dz) or 1; nx, nz = -dz / L, dx / L
        if nz < 0: nx, nz = -nx, -nz                                  # camera on the +Z side of the pair
        d = max(fit(span, fov), 9)
        pos = (cx + nx * d, 4.6, cz + nz * d); tgt = (cx, 3.9, cz)
        return cam(pos, tgt, _mix(pos, tgt, push), tgt, fov, shake=handheld(0.5))

    def track(self, name, path, side=7.0, h=4.4, fov=40, lead=1.5):
        """follow a walking character: `path` = [(x, z), ...] in order; the camera glides alongside"""
        keys = []
        for i, (x, z) in enumerate(path):
            nx, nz = path[min(i + 1, len(path) - 1)]; dx, dz = nx - path[max(i - 1, 0)][0], nz - path[max(i - 1, 0)][1]
            L = math.hypot(dx, dz) or 1; ux, uz = dx / L, dz / L
            keys.append({"u": i / max(1, len(path) - 1), "pos": [round(x - uz * side, 3), h, round(z + ux * side, 3)], "target": [round(x + ux * lead, 3), 3.9, round(z + uz * lead, 3)], "ease": "smooth"})
        return {"fov": fov, "keys": keys, "shake": handheld(0.7)}

    def orbit(self, center, radius=9.0, start=200, sweep=70, h=5.0, tgt_y=3.8, fov=38):
        """arc around a point; angles in degrees (0 = camera on the +Z side)"""
        def at(a): r = math.radians(a); return [center[0] + math.sin(r) * radius, h, center[1] + math.cos(r) * radius]
        t = [center[0], tgt_y, center[1]]
        return {"fov": fov, "keys": [{"u": 0, "pos": at(start), "target": t}, {"u": 1, "pos": at(start + sweep), "target": t, "ease": "smooth"}], "shake": handheld(0.3)}

    def push_in(self, pos, tgt, amount=0.35, fov=38):
        return cam(pos, tgt, _mix(pos, tgt, amount), tgt, fov, ease="smooth", shake=handheld(0.4))

    def pull_out(self, pos, tgt, amount=0.35, fov=38):
        return cam(_mix(pos, tgt, amount), tgt, pos, tgt, fov, ease="smooth", shake=handheld(0.4))

    def whip(self, pos_a, tgt_a, pos_b, tgt_b, fov=42):
        """fast swish pan between two views (use as the first shot after a cut for energy)"""
        c = cam(pos_a, tgt_a, pos_b, tgt_b, fov, ease="snap"); c["shake"] = [{"f0": 0, "f1": 8, "ampDeg": [0.5, 0.2], "mode": "random", "decay": 0.8}]; return c

    @staticmethod
    def dof_at(camera, point, strength=1.0):
        """depth of field focused on a fixed point (x, y, z), for shots whose subject is a prop or has no actor entry"""
        p = camera["keys"][0]["pos"]; d = math.dist(p, point)
        return {"aperture": round(0.00022 * strength, 6), "maxblur": round(0.011 * strength, 4), "focus": round(d, 2)}

    # -- depth of field: keep `subject_index` (position in the shot's actors list) sharp
    @staticmethod
    def dof(subject_index=0, strength=1.0):
        return {"aperture": round(0.00022 * strength, 6), "maxblur": round(0.011 * strength, 4), "subject": subject_index}
