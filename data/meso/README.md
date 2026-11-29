# Groundwater bodies (MESO)

`groundwater_bodies.geojson` is **generated**, not delivered: run

```sh
cd pipeline && uv run fetch-groundwater-bodies
```

to refresh it from SPW's *Masses d'eau souterraine* layer (GeoPackage, EPSG:3812, CC-BY 4.0), then commit it. The normal build reads it and never calls SPW.

The fetcher writes one feature per body in `MESO__DESC` (34). Each feature carries the code, name, Formation, hydrographic district, official area and description-sheet link. Its geometry is the union of the `MESO__LIMITES` polygons where the body appears, simplified to 40 m and reprojected to WGS84.

`MESO__LIMITES` polygons marked *Masse Inférieure* are left out. They place a body under a former body (BERWE017, BERWM015, BERWM016) that is no longer in `MESO__DESC`, and SPW's official areas exclude them too. With that rule every drawn area matches its official area within 2 %, except BERWE013: it is drawn at about 932 km², while `MESO__DESC` gives 70 km².
