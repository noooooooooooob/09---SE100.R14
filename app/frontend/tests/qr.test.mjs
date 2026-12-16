import assert from 'node:assert/strict'
import { test } from 'node:test'
import jsQR from 'jsqr'
import { encodeShareQr } from '../src/modules/citizen/uc08_share_health_record_qr_otp/share/qrCode.ts'

test('doctor scanner reads QR codes generated for citizens', () => {
  const quietZone = 4
  const scale = 8

  for (const value of ['QR-MAU-1', 'ABCDEF0123456789']) {
    const code = encodeShareQr(value)
    const width = (code.length + quietZone * 2) * scale
    const pixels = new Uint8ClampedArray(width * width * 4).fill(255)

    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width; x++) {
        if (code[Math.floor(y / scale) - quietZone]?.[Math.floor(x / scale) - quietZone]) {
          const offset = (y * width + x) * 4
          pixels.fill(0, offset, offset + 3)
        }
      }
    }

    assert.equal(jsQR(pixels, width, width)?.data, value)
  }
})
