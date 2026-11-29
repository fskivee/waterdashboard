// The web fixtures must satisfy the same contract the pipeline output is checked against.
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { describe, expect, it } from 'vitest'
import indexSchema from '../../../contract/index.schema.json'
import indexFixture from './fixtures/index.json'

function validator() {
  const ajv = new Ajv2020({ allErrors: true })
  addFormats(ajv)
  return ajv.compile(indexSchema)
}

describe('index contract', () => {
  it('accepts the web fixture', () => {
    const validate = validator()
    expect(validate(indexFixture), JSON.stringify(validate.errors)).toBe(true)
  })

  it('rejects an index with an unknown schema version', () => {
    expect(validator()({ ...indexFixture, schemaVersion: 2 })).toBe(false)
  })
})
