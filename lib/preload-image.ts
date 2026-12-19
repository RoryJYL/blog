const preloadedImages = new Set<string>()

export function preloadImage(src?: string | null) {
  if (!src || preloadedImages.has(src)) return

  preloadedImages.add(src)
  const image = new Image()
  image.fetchPriority = 'low'
  image.onerror = () => {
    preloadedImages.delete(src)
  }
  image.src = src
}
