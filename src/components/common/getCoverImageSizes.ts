import type { ResponsiveProjectImage } from '../../data/projects'

type CoverSize = {
  media?: string
  width: string
  height: string
}

export function getCoverImageSizes(image: ResponsiveProjectImage, dimensions: CoverSize[], scale = 1) {
  if (!image.aspectRatio) return image.sizes

  return dimensions
    .map(({ media, width, height }) => {
      const coverWidth = `max(${width}, calc(${height} * ${image.aspectRatio}))`
      const size = scale === 1 ? coverWidth : `calc(${coverWidth} * ${scale})`
      return media ? `${media} ${size}` : size
    })
    .join(', ')
}
