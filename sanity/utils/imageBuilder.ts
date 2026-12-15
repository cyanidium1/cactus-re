import {createImageUrlBuilder} from '@sanity/image-url'
import client from '../config/clientConfig'

const imgBuilder = createImageUrlBuilder(client)

export function urlFor(source: Parameters<typeof imgBuilder.image>[0]) {
  return imgBuilder.image(source)
}
