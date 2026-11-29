// Post-build browser check: the built site draws its Stations on the map, coloured by Status.
import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

// Every Status colour is far from white; only the few faded Stale dots may fall short.
const MIN_DISTANCE_FROM_WHITE = 60

// Serve a blank basemap style instead of OpenFreeMap, so the check needs no network
// and only Station dots can draw anything but white.
const BLANK_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#ffffff' } }],
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Pixels of the map screenshot clearly not white, outside the legend overlay. */
function dotPixels(png: PNG, legend: Box): { x: number; y: number }[] {
  const pixels = []
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const inLegend =
        x >= legend.x && x <= legend.x + legend.width && y >= legend.y && y <= legend.y + legend.height
      if (inLegend) continue
      const i = (y * png.width + x) * 4
      const distance = Math.max(255 - png.data[i], 255 - png.data[i + 1], 255 - png.data[i + 2])
      if (distance >= MIN_DISTANCE_FROM_WHITE) pixels.push({ x, y })
    }
  }
  return pixels
}

test('the overview map draws the Stations by Status and names them on hover', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ json: BLANK_STYLE }))

  await page.goto('./')
  await expect(page.getByText(/Données au/)).toBeVisible()
  const map = page.locator('.overview-map canvas.maplibregl-canvas')
  await expect(map).toBeVisible()
  const mapBox = (await map.boundingBox())!
  const legendBox = (await page.locator('.overview-legend').boundingBox())!
  const legend = { ...legendBox, x: legendBox.x - mapBox.x, y: legendBox.y - mapBox.y }

  // A few hundred Stations, each dot a few dozen pixels: well above the threshold
  // once drawn, zero when the map stays blank.
  let pixels: { x: number; y: number }[] = []
  await expect
    .poll(
      async () => {
        pixels = dotPixels(PNG.sync.read(await map.screenshot()), legend)
        return pixels.length
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(1000)

  const dot = pixels[Math.floor(pixels.length / 2)]
  await page.mouse.move(mapBox.x + dot.x, mapBox.y + dot.y)
  await expect(page.locator('.station-tooltip')).toContainText(/Dernière mesure le/)
  expect(errors).toEqual([])
})
