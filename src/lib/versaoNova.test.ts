import { expect, it } from 'vitest'
import { versaoMaisNova } from './versaoNova'

it('compara versões por número e ignora nomes que não são versões', () => {
  expect(versaoMaisNova('0.18.0', '0.17.9')).toBe(true)
  expect(versaoMaisNova('v0.10.0', '0.9.0')).toBe(true)
  expect(versaoMaisNova('0.18.0', '0.18.0')).toBe(false)
  expect(versaoMaisNova('0.17.9', '0.18.0')).toBe(false)
  expect(versaoMaisNova('teste', '0.18.0')).toBe(false)
})
