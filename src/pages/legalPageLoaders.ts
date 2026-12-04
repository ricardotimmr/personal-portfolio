import { createElement, type ReactElement } from 'react'
import { matchRoutes } from 'react-router-dom'

export const privacyPolicyPath = '/privacy-policy'
export const legalNoticePath = '/legal-notice'

export type LegalPageName = 'privacyPolicy' | 'legalNotice'

const legalRoutes = [{ path: privacyPolicyPath }, { path: legalNoticePath }]
const listeners = new Set<() => void>()
let pages: Record<LegalPageName, ReactElement> | 'failed' | undefined
let loading: Promise<void> | undefined

export function subscribeToLegalPages(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getLegalPages() {
  return pages
}

export function preloadLegalPages() {
  if (pages !== undefined) return

  // Both routes share an import so concurrent navigation waits on the same stylesheet load.
  loading ??= import('./LegalPageBundle')
    .then(
      ({ LegalNoticePage, PrivacyPolicyPage }) => {
        pages = {
          legalNotice: createElement(LegalNoticePage),
          privacyPolicy: createElement(PrivacyPolicyPage),
        }
      },
      () => {
        pages = 'failed'
      },
    )
    .then(() => {
      listeners.forEach((listener) => listener())
    })

  return loading
}

export function prepareLegalPageForNavigation(pathname: string) {
  if (matchRoutes(legalRoutes, pathname)) {
    return preloadLegalPages()
  }
}
