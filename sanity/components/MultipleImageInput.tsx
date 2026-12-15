import {useCallback, useMemo, useState} from 'react'
import {Stack, Button, Flex, Text, Card} from '@sanity/ui'
import {type ArrayOfObjectsInputProps, set, unset} from 'sanity'
import uploadImageToSanityAndGetReference from '../utils/uploadImageToSanity'
import {urlFor} from '../utils/imageBuilder'

type ImageItem = {_key: string; _type: 'image'; asset?: {_type: 'reference'; _ref: string}}

const newKey = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

/** Upload many photos at once; reorder with arrows, delete with one click. */
export function MultipleImageInput(props: ArrayOfObjectsInputProps) {
  const {onChange, readOnly} = props
  const value = useMemo(() => (props.value as ImageItem[] | undefined) ?? [], [props.value])
  const [busy, setBusy] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const commit = useCallback(
    (next: ImageItem[]) => onChange(next.length ? set(next) : unset()),
    [onChange],
  )

  const handleDeleteImage = useCallback(
    (indexToRemove: number) => commit(value.filter((_, index) => index !== indexToRemove)),
    [commit, value],
  )

  const move = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= value.length) return
      const next = [...value]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      commit(next)
    },
    [commit, value],
  )

  const handleChangeFiles = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget
      const files = Array.from(input.files ?? [])
      if (!files.length) return
      setError(null)
      setBusy(files.length)
      try {
        const newImages = await Promise.all(
          files.map(async (file) => {
            const ref = await uploadImageToSanityAndGetReference(file)
            return {
              // unique keys: the old index keys ("0", "1"…) clashed when photos were added twice
              _key: newKey(),
              _type: 'image' as const,
              asset: {_type: 'reference' as const, _ref: ref},
            }
          }),
        )
        commit([...value, ...newImages])
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setBusy(0)
        input.value = ''
      }
    },
    [commit, value],
  )

  return (
    <Stack gap={3}>
      <Flex align="center" gap={3}>
        <input type="file" accept="image/*" multiple disabled={readOnly || busy > 0} onChange={handleChangeFiles} />
        {busy > 0 && <Text size={1}>Загружаю фото: {busy}…</Text>}
      </Flex>
      {error && (
        <Card padding={3} tone="critical" radius={2}>
          <Text size={1}>Не удалось загрузить: {error}</Text>
        </Card>
      )}
      <Text size={1} muted>
        Фото: {value.length}
      </Text>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12}}>
        {value.map((image, index) => (
          // old uploads reused keys "0", "1"…, so the index keeps React keys unique
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <Card key={`${image._key}-${index}`} radius={2} shadow={1} padding={2}>
            <Stack gap={2}>
              {image.asset ? (
                <img
                  alt=""
                  src={urlFor(image).width(400).height(300).fit('crop').auto('format').url()}
                  style={{width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 4}}
                />
              ) : null}
              <Flex gap={1} justify="space-between">
                <Button mode="ghost" text="←" title="Левее" disabled={readOnly || index === 0} onClick={() => move(index, index - 1)} />
                <Button mode="ghost" text="→" title="Правее" disabled={readOnly || index === value.length - 1} onClick={() => move(index, index + 1)} />
                <Button tone="critical" mode="ghost" text="Удалить" disabled={readOnly} onClick={() => handleDeleteImage(index)} />
              </Flex>
            </Stack>
          </Card>
        ))}
      </div>
    </Stack>
  )
}
