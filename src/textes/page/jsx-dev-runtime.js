import * as R from 'react/jsx-dev-runtime'
import { TextePage, envelopper } from '../runtime'

export const Fragment = R.Fragment
export const jsxDEV = (type, props, cle, statique, source, soi) =>
  R.jsxDEV(type, envelopper(TextePage, type, props, statique), cle, statique, source, soi)
