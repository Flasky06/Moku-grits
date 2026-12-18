import { useEffect } from 'react'
import { DEFAULT_DESCRIPTION, DEFAULT_IMAGE, SITE_URL, pageTitle } from '@/seo/meta'

// Points a <meta>/<link> tag in <head> at a new value, creating it if needed.
// index.html (and the pre-built product pages) already contain these tags,
// so updating them in place avoids duplicates.
function setTag(tag, keyAttr, key, valueAttr, value) {
  let el = document.head.querySelector(`${tag}[${keyAttr}="${key}"]`)
  if (value == null) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement(tag)
    el.setAttribute(keyAttr, key)
    document.head.appendChild(el)
  }
  el.setAttribute(valueAttr, value)
}

const PAGE_DATA_ID = 'page-structured-data'

/**
 * Sets the page title, description, link preview and (optionally) structured data.
 * `title` without the shop name; `path` like "/products/x" for the canonical address;
 * `noindex` for pages search engines should skip (e.g. not found, search results).
 */
export default function Seo({ title, description = DEFAULT_DESCRIPTION, image = DEFAULT_IMAGE, path, type = 'website', noindex = false, jsonLd }) {
  const fullTitle = pageTitle(title)
  const url = path != null ? `${SITE_URL}${path}` : null
  const data = jsonLd ? JSON.stringify(jsonLd) : null

  useEffect(() => {
    document.title = fullTitle
    setTag('meta', 'name', 'description', 'content', description)
    setTag('meta', 'name', 'robots', 'content', noindex ? 'noindex' : null)
    setTag('link', 'rel', 'canonical', 'href', url)
    setTag('meta', 'property', 'og:title', 'content', fullTitle)
    setTag('meta', 'property', 'og:description', 'content', description)
    setTag('meta', 'property', 'og:image', 'content', image)
    setTag('meta', 'property', 'og:url', 'content', url)
    setTag('meta', 'property', 'og:type', 'content', type)

    document.getElementById(PAGE_DATA_ID)?.remove()
    if (data) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.id = PAGE_DATA_ID
      script.textContent = data
      document.head.appendChild(script)
    }
  }, [fullTitle, description, image, url, type, noindex, data])

  // Leaving a product page shouldn't leave its data behind on the next page.
  useEffect(() => () => document.getElementById(PAGE_DATA_ID)?.remove(), [])

  return null
}
