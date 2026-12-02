# Lunchpad

Private menu for the five campus spots. The page is unlisted (`noindex`) and is not linked from the site homepage. Kaylee opens it, enters the family PIN, and reads Today plus each spot.

The live menu is `menu.enc` only. Do not commit a plaintext menu.

## Replace the test copy first

`menu.enc` in the repo is encrypted with the throwaway PIN `0000` so the page can be checked. That is not the family PIN. Until you re-encrypt, the real PIN will not open Lunchpad, and `0000` will. Re-encrypt before anyone uses it.

## Update a special or Nom Nom’s meals

1. Keep `menu.json` on your own computer, outside this repo. Start from the plaintext file that was handed off with Lunchpad.
2. Edit only what changed. Set `updated` to the calendar date of the photo, `YYYY-MM-DD`.
3. From the repo root, with the PIN in the environment (not in the command’s arguments):

```bash
LUNCHPAD_PIN=1234 node work-menu/tools/encrypt-menu /absolute/path/to/menu.json
```

That overwrites `work-menu/menu.enc`. A second argument writes somewhere else instead:

```bash
LUNCHPAD_PIN=1234 node work-menu/tools/encrypt-menu /absolute/path/to/menu.json /tmp/menu.enc
```

4. Commit and push `work-menu/menu.enc` only. The phone fetches that file from the network first, so a reload shows the new menu.

The PIN has to be exactly 4 digits. The script checks that the file decrypts with that PIN and does not decrypt with a different one before it writes.

## What the page shows

Tabs, in file order: Nom Nom Kitchen, Grains & Greens, Taqueria, Burger Bar, Cantina Cafe. Short labels are used so the row fits a phone. The spot’s full name is the heading.

The page opens on **Today**: Nom Nom’s three meals, then each spot that has a `special`. A spot with neither is only on its own tab.

| `rotation` | Label        |
|------------|--------------|
| `daily`    | Today        |
| `weekly`   | This week    |
| `biweekly` | Special      |
| missing    | Special      |

Rotating parts with an `updated` date show `Updated Dec 2`. If Nom Nom’s `meals.updated` is not today in America/Chicago, that line becomes `Menu from Wed Dec 2`.

`vegetarian: true` prints Vegetarian. `halal: true` prints Halal. Allergens print as small text, `Contains Milk, Tree Nuts`. A section with `"collapsed": true` (Cantina drinks) stays closed until she taps it. Missing descriptions, prices, hours, allergens, specials, or meals are skipped.

## menu.json

```json
{
  "spots": [
    {
      "id": "example",
      "name": "Example Kitchen",
      "short": "Example",
      "hours": "11:00 am - 2:00 pm",
      "price": "Plate $5.00",
      "meals": {
        "updated": "2026-12-02",
        "items": [
          {
            "name": "Sample plate",
            "description": "rice and beans",
            "allergens": ["Soy"],
            "vegetarian": true
          }
        ]
      },
      "special": {
        "name": "Sample special",
        "description": "soup of the day",
        "allergens": ["Wheat"],
        "rotation": "weekly",
        "updated": "2026-12-02"
      },
      "sections": [
        {
          "name": "Sides",
          "price": "$1",
          "note": "Optional line under the heading",
          "items": [{ "name": "Fruit", "price": "$1" }]
        },
        {
          "name": "Drinks",
          "collapsed": true,
          "sections": [
            { "name": "Cold", "items": [{ "name": "Iced tea", "price": "$1" }] }
          ]
        }
      ]
    }
  ]
}
```

`spots` order is the tab order. `id` is the link hash (`#example`). `hours` may be one string or an array of strings (Taqueria’s breakfast, lunch, and dinner).

Every field except `spots` and each spot’s `name` can be left out. `special.rotation` is `daily`, `weekly`, or `biweekly`. Dates are `YYYY-MM-DD`.

## Crypto

Same building blocks as the family dashboard, arranged so this folder can be re-encrypted from the PIN alone:

- Lock screen from `family-dashboard/pin-gate.js`: 4-digit pad, shake, one-hour remembered key, lock button. Lunchpad keeps that key in its own store (`lunchpad-session`), so locking here does not lock the other apps.
- Cipher from `family-dashboard` `data.enc`: AES-256-GCM, version 1, base64 `iv` (12 bytes) and `ct` (ciphertext with the 16-byte tag appended), plus a `kid`.
- KDF from the old family-dashboard wrap (`PBKDF2-SHA256`, 600000 iterations, 16-byte salt). The data key is derived from the PIN directly. There is no relay and no `wrapped-key.json`.
- Extra authenticated data is the UTF-8 string `lunchpad:menu:v1` (same idea as `family-dashboard:data:v1`).
- The PIN is normalized the same way as the family dashboard: NFKC, trim, collapse spaces, lowercase.

`menu.enc` fields: `v`, `alg`, `kdf`, `iterations`, `salt`, `iv`, `kid`, `ct`.

WebCrypto needs HTTPS (the live site) or localhost.
