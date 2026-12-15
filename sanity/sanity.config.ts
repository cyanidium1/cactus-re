import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {ruKZLocale} from '@sanity/locale-ru-kz'
import {schemaTypes} from './schemaTypes'

const SANITY_STUDIO_PROJECT_ID = process.env.SANITY_STUDIO_PROJECT_ID || 'e3a1f8cg'

export default defineConfig({
  name: 'default',
  title: 'Cactus Real Estate',

  projectId: SANITY_STUDIO_PROJECT_ID,
  dataset: 'production',

  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Контент')
          .items([
            S.documentTypeListItem('property').title('Объекты'),
            S.divider(),
            S.documentTypeListItem('city').title('Города'),
            S.documentTypeListItem('typeOfProperty').title('Типы недвижимости'),
            S.documentTypeListItem('sellOrRent').title('Продажа / аренда'),
          ]),
    }),
    visionTool(),
    ruKZLocale({title: 'Русский'}),
  ],

  schema: {
    types: schemaTypes,
  },
})
