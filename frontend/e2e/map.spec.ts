// Post-build browser check: the built site draws its Stations on the map.
import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

// Must match the Station circle colour in src/components/StationMap.tsx.
const STATION_RGB = [0x2b, 0x6a, 0x99]

// Serve a blank basemap style instead of OpenFreeMap, so the check needs no network
// and only Station dots can produce the Station colour.
const BLANK_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#ffffff' } }],
}

function countPixelsNear(png: PNG, [r, g, b]: number[], tolerance = 24): number {
  let count = 0
  for (let i = 0; i < png.data.length; i += 4) {
    const close =
      Math.abs(png.data[i] - r) <= tolerance &&
      Math.abs(png.data[i + 1] - g) <= tolerance &&
      Math.abs(png.data[i + 2] - b) <= tolerance
    if (close) count++
  }
  return count
}

test('the overview map draws the Stations without errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ json: BLANK_STYLE }))

  await page.goto('./')
  await expect(page.getByText(/Données au/)).toBeVisible()
  const map = page.locator('.overview-map canvas.maplibregl-canvas')
  await expect(map).toBeVisible()

  // A few hundred Stations, each dot a few dozen pixels: well above the threshold
  // once drawn, zero when the map stays blank.
  await expect
    .poll(async () => countPixelsNear(PNG.sync.read(await map.screenshot()), STATION_RGB), {
      timeout: 20_000,
    })
    .toBeGreaterThan(1000)
  expect(errors).toEqual([])
})
