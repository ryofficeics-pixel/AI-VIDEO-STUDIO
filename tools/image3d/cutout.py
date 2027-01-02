"""Character mask on a flat studio backdrop. grabCut alone drops grey clothing on grey, so it is united with a
colour-difference test against the backdrop estimated per row. Always eyeball the result (input.png)."""
import cv2
import numpy as np


def cutout(img, diff_thr=None):
    """diff_thr: set (e.g. 9) only for characters whose clothes are close to the backdrop grey."""
    H, W = img.shape[:2]
    mask = np.zeros((H, W), np.uint8)
    cv2.setRNGSeed(0)                               # grabCut is random otherwise: same image, same cut
    cv2.grabCut(img, mask, (int(W * .02), int(H * .02), int(W * .96), int(H * .96)), np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT)
    lab = cv2.cvtColor(cv2.GaussianBlur(img, (3, 3), 0), cv2.COLOR_BGR2LAB).astype(np.float32)
    e = max(4, W // 25)
    edge = np.concatenate([lab[:, :e], lab[:, -e:]], 1)
    bg = cv2.GaussianBlur(np.median(edge, 1, keepdims=True).astype(np.float32), (1, 31), 0)
    d = lab - bg
    diff = np.sqrt((d[..., 0] * .8) ** 2 + d[..., 1] ** 2 * 2 + d[..., 2] ** 2 * 2)
    # the soft floor shadow also differs from the backdrop, so near the floor trust grabCut alone
    a = (((mask == 1) | (mask == 3)) | ((diff > (diff_thr or 1e9)) & (np.arange(H)[:, None] < H * .86))).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, labels, st, _ = cv2.connectedComponentsWithStats(a)
    a = (labels == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    n, labels, st, _ = cv2.connectedComponentsWithStats(1 - a, connectivity=4)
    for i in range(1, n):  # pinholes inside clothing; real gaps (arm to torso) are much larger
        if st[i, 4] < H * W * .0006:
            a[labels == i] = 1
    return a
