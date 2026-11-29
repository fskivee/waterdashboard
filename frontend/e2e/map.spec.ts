// Post-build browser check: the built site draws its Stations and Groundwater bodies.
import { expect, test, type Page } from '@playwright/test'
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
function dotPixels(png: PNG, legend: Box = { x: 0, y: 0, width: -1, height: -1 }): { x: number; y: number }[] {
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

/** Collects page errors, and serves the blank basemap. */
async function prepare(page: Page): Promise<string[]> {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ json: BLANK_STYLE }))
  return errors
}

test('the overview map draws the Stations by Status and names them on hover', async ({ page }) => {
  const errors = await prepare(page)
  // No body areas here: their outlines would pass for Station dots.
  await page.route('**/data/groundwater_bodies.geojson', (route) =>
    route.fulfill({ json: { type: 'FeatureCollection', features: [] } }),
  )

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
  const code = (await page.locator('.station-tooltip-code').textContent())!

  await page.mouse.click(mapBox.x + dot.x, mapBox.y + dot.y)
  await expect(page).toHaveURL(new RegExp(`#/stations/${code}$`))
  await expect(page.getByText('Station', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('hovering a Groundwater body names it, and clicking opens its page', async ({ page }) => {
  const errors = await prepare(page)
  await page.goto('./')
  const map = page.locator('.overview-map canvas.maplibregl-canvas')
  await expect(map).toBeVisible()
  const mapBox = (await map.boundingBox())!

  // The middle of Wallonia lies inside a body, whatever the Formation.
  const middle = { x: mapBox.x + mapBox.width / 2, y: mapBox.y + mapBox.height / 2 }
  await expect(async () => {
    await page.mouse.move(middle.x + 1, middle.y)
    await page.mouse.move(middle.x, middle.y)
    await expect(page.locator('.map-tooltip')).toContainText(/BERW[EMR]\d{3}/, { timeout: 1000 })
  }).toPass({ timeout: 20_000 })
  const code = (await page.locator('.map-tooltip-muted').textContent())!
  await expect(page.locator('.map-tooltip')).toContainText(/centile médian|Données insuffisantes/)

  await page.mouse.click(middle.x, middle.y)
  await expect(page).toHaveURL(new RegExp(`#/masses-d-eau/${code}$`))
  await expect(page.getByText('Masse d’eau souterraine', { exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'État de la masse d’eau' })).toBeVisible()
  expect(errors).toEqual([])
})

test('a Groundwater body page opens from its URL, with its area on a small map', async ({ page }) => {
  const errors = await prepare(page)
  await page.goto('./#/masses-d-eau/BERWM094')
  await expect(page.getByRole('heading', { name: 'Calcaires du Bajocien-Bathonien (Dogger)' })).toBeVisible()
  await expect(page.getByText(/Aucune station du réseau piézométrique/)).toBeVisible()

  const map = page.locator('.body-map canvas.maplibregl-canvas')
  await expect(map).toBeVisible()
  // The highlighted outline is dark, on a blank basemap.
  await expect
    .poll(async () => dotPixels(PNG.sync.read(await map.screenshot())).length, { timeout: 20_000 })
    .toBeGreaterThan(200)
  expect(errors).toEqual([])
})

test('a Station page opens from its URL and charts its Series', async ({ page }) => {
  const errors = await prepare(page)
  const detailRequests: string[] = []
  page.on('request', (request) => request.url().includes('/data/stations/') && detailRequests.push(request.url()))

  await page.goto('./#/stations/PZ1095')
  await expect(page.getByRole('heading', { name: 'BEAUBAN' })).toBeVisible()

  const chart = page.locator('.series-chart canvas')
  await expect(chart).toBeVisible()
  // The Series line and its axes: far from blank once drawn.
  await expect
    .poll(async () => dotPixels(PNG.sync.read(await chart.screenshot())).length, { timeout: 20_000 })
    .toBeGreaterThan(500)
  // Only this Station's detail file is fetched.
  expect(detailRequests).toEqual([expect.stringMatching(/\/data\/stations\/PZ1095\.json$/)])

  await page.getByRole('radio', { name: 'Niveau piézométrique' }).check()
  await expect(page.getByRole('img', { name: /niveau piézométrique/ })).toBeVisible()
  expect(errors).toEqual([])
})
