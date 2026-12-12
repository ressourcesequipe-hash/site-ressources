import * as R from 'react/jsx-dev-runtime'
import { TexteCommun, envelopper } from '../runtime'

export const Fragment = R.Fragment
export const jsxDEV = (type, props, cle, statique, source, soi) =>
  R.jsxDEV(type, envelopper(TexteCommun, type, props, statique), cle, statique, source, soi)
