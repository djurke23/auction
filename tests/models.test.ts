import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createModel, disposeModel } from '../src/models'
import { items } from '../src/items'

test('every lot has a centered 3D model with depth and finite vertices', () => {
  for (const item of items) {
    const model = createModel(item.name)
    const box = new Box3().setFromObject(model)
    const size = box.getSize(new Vector3())
    assert.ok(size.z > 0.1 && size.y > 0.1 && size.x > 0.1, item.name)
    assert.ok(box.getCenter(new Vector3()).length() < 0.001, item.name)
    assert.ok(Math.abs(Math.max(size.x, size.y, size.z) - 1) < 0.001, item.name)
    assert.ok(model.children.length > 0 && model.children.length <= 3)
    disposeModel(model)
  }
})
