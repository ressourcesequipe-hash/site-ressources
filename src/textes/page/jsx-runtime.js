import * as R from 'react/jsx-runtime'
import { TextePage, envelopper } from '../runtime'

export const Fragment = R.Fragment
export const jsx = (type, props, cle) => R.jsx(type, envelopper(TextePage, type, props, false), cle)
export const jsxs = (type, props, cle) => R.jsxs(type, envelopper(TextePage, type, props, true), cle)
