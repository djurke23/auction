import * as runtime from 'react/jsx-dev-runtime'
import { localProps } from './text'
export { Fragment, type JSX } from 'react/jsx-dev-runtime'
export const jsxDEV: typeof runtime.jsxDEV = (type, props, ...rest) =>
  runtime.jsxDEV(type, localProps(type, props), ...rest)
