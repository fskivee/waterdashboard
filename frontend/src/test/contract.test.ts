// The web fixtures must satisfy the same contract the pipeline output is checked against.
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { describe, expect, it } from 'vitest'
import geometrySchema from '../../../contract/groundwater-bodies.schema.json'
import indexSchema from '../../../contract/index.schema.json'
import geometryFixture from './fixtures/groundwater_bodies.geojson?raw'
import indexFixture from './fixtures/index.json'

function validator(schema: object = indexSchema) {
  const ajv = new Ajv2020({ allErrors: true })
  addFormats(ajv)
  return ajv.compile(schema)
}

describe('index contract', () => {
  it('accepts the web fixture', () => {
    const validate = validator()
    expect(validate(indexFixture), JSON.stringify(validate.errors)).toBe(true)
  })

  it('rejects an index from an older schema version', () => {
    expect(validator()({ ...indexFixture, schemaVersion: 2 })).toBe(false)
  })
})

describe('Groundwater body geometry contract', () => {
  it('accepts the web fixture', () => {
    const validate = validator(geometrySchema)
    expect(validate(JSON.parse(geometryFixture)), JSON.stringify(validate.errors)).toBe(true)
  })
})
