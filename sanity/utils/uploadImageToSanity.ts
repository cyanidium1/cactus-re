import client from '../config/clientConfig'

/** Uploads one image with the studio's token client and returns the asset id for a reference. */
async function uploadImageToSanityAndGetReference(file: File): Promise<string> {
  const uploadResponse = await client.assets.upload('image', file, {filename: file.name})
  return uploadResponse._id
}

export default uploadImageToSanityAndGetReference
