import * as R from 'react/jsx-runtime'
import { TexteCommun, envelopper } from '../runtime'

export const Fragment = R.Fragment
export const jsx = (type, props, cle) => R.jsx(type, envelopper(TexteCommun, type, props, false), cle)
export const jsxs = (type, props, cle) => R.jsxs(type, envelopper(TexteCommun, type, props, true), cle)
