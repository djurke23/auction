import { voices } from './season'
import { useState } from 'react'
function persona() {
  try {
    return localStorage.getItem('auction.silas') ?? '0'
  } catch {
    return '0'
  }
}
export function Quality() {
  const [quality, set] = useState(() => {
    try {
      return localStorage.getItem('auction.quality') ?? '1'
    } catch {
      return '1'
    }
  })
  return (
    <>
      <label>
        Silas
        <select
          className="language5"
          defaultValue={persona()}
          onChange={(e) => {
            try {
              localStorage.setItem('auction.silas', e.target.value)
            } catch {}
          }}
        >
          {voices.map((v, i) => (
            <option value={i} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Graphics
        <select
          className="language5"
          value={quality}
          onChange={(e) => {
            const v = e.target.value
            set(v)
            try {
              localStorage.setItem('auction.quality', v)
            } catch {}
            window.dispatchEvent(new Event('quality'))
          }}
        >
          {['Low', 'Medium', 'High', 'Ultra'].map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
