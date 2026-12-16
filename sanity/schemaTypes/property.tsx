import {defineType, defineField} from 'sanity'
import {MultipleImageInput} from '../components/MultipleImageInput'
const property = defineType({
  name: 'property',
  title: 'Объект',
  type: 'document',
  // Tabs: the editor sees the main facts first; nothing in the data changes.
  groups: [
    {name: 'main', title: 'Основное', default: true},
    {name: 'photos', title: 'Фото и видео'},
    {name: 'details', title: 'Характеристики'},
    {name: 'texts', title: 'Описание'},
  ],
  fieldsets: [
    {name: 'title', title: 'Заголовок', options: {columns: 2}},
    {name: 'area', title: 'Площадь', options: {columns: 2}},
    {name: 'rooms', title: 'Комнаты', options: {columns: 2}},
    {name: 'state', title: 'Состояние', options: {columns: 2}},
  ],
  fields: [
    defineField({
      name: 'titleEnglish',
      group: 'main',
      fieldset: 'title',
      validation: (rule) => rule.required().warning('Без английского заголовка на /en будет русский'),
      title: 'Заголовок (английский)',
      type: 'string',
    }),

    defineField({
      name: 'titleRussian',
      group: 'main',
      fieldset: 'title',
      validation: (rule) => rule.required().warning('Укажите заголовок'),
      title: 'Заголовок (русский)',
      type: 'string',
    }),
    defineField({
      name: 'cityName',
      group: 'main',
      validation: (rule) => rule.required().warning('Без города объект не попадёт в фильтр по городу'),
      title: 'Город',
      type: 'reference',
      to: [{type: 'city'}],
    }),
    defineField({
      name: 'typeOfProperty',
      group: 'main',
      validation: (rule) => rule.required().warning('Без типа объект не попадёт в фильтр по типу'),
      title: 'Тип недвижимости',
      type: 'reference',
      to: [{type: 'typeOfProperty'}],
    }),
    defineField({
      name: 'sellOrRent',
      group: 'main',
      validation: (rule) => rule.required().warning('Укажите: продажа или аренда'),
      title: 'Продажа или аренда',
      type: 'reference',
      to: [{type: 'sellOrRent'}],
    }),
    defineField({
      name: 'descriptionEnglish',
      group: 'texts',
      rows: 8,
      title: 'Описание (английский)',
      type: 'text',
    }),
    defineField({
      name: 'descriptionRussian',
      group: 'texts',
      rows: 8,
      title: 'Описание (русский)',
      type: 'text',
    }),
    defineField({
      name: 'locationGmapsLink',
      group: 'details',
      title: 'Ссылка на Google Карты',
      type: 'url',
    }),
    defineField({
      name: 'areaActual',
      group: ['main', 'details'],
      fieldset: 'area',
      validation: (rule) => rule.min(0).error('Площадь не может быть отрицательной'),
      title: 'Площадь фактическая, м²',
      type: 'number',
    }),
    defineField({
      name: 'areaCertificate',
      group: 'details',
      fieldset: 'area',
      validation: (rule) => rule.min(0).error('Площадь не может быть отрицательной'),
      title: 'Площадь по сертификату, м²',
      type: 'number',
    }),
    defineField({
      name: 'price',
      group: 'main',
      validation: (rule) => rule.required().warning('Без цены карточка покажет «по запросу»').min(0).error('Цена не может быть отрицательной'),
      title: 'Цена, €',
      type: 'number',
    }),
    defineField({
      name: 'stateEnglish',
      group: 'details',
      fieldset: 'state',
      title: 'Состояние (английский)',
      type: 'string',
    }),
    defineField({
      name: 'stateRussian',
      group: 'details',
      fieldset: 'state',
      title: 'Состояние (русский)',
      type: 'string',
    }),
    defineField({
      name: 'roomsEnglish',
      group: ['main', 'details'],
      fieldset: 'rooms',
      title: 'Комнаты (английский, например 1+1)',
      type: 'string',
    }),
    defineField({
      name: 'roomsRussian',
      group: ['main', 'details'],
      fieldset: 'rooms',
      title: 'Комнаты (русский, например 1+1)',
      type: 'string',
    }),
    defineField({
      name: 'mainPhoto',
      group: ['main', 'photos'],
      validation: (rule) => rule.required().warning('Без главного фото карточка возьмёт первое из «Все фото»'),
      title: 'Главное фото',
      type: 'image',
      description: 'Обложка карточки на сайте',
    }),
    defineField({
      name: 'allPhotos',
      group: 'photos',
      title: 'Все фото',
      type: 'array',
      of: [{type: 'image'}],
      components: {
        input: MultipleImageInput,
      },
    }),
    defineField({
      name: 'youtubeLink',
      group: 'photos',
      title: 'Ссылка на YouTube',
      type: 'url',
    }),
    defineField({
      name: 'bathroomNumber',
      group: ['main', 'details'],
      title: 'Количество санузлов',
      type: 'string',
    }),
    defineField({
      name: 'favorite',
      group: 'details',
      hidden: ({value}) => !value,
      title: 'Избранное',
      type: 'boolean',
      description: 'Отметка «избранное» (на сайте сейчас не используется)',
    }),
  ],

  preview: {
    select: {
      ru: 'titleRussian',
      en: 'titleEnglish',
      price: 'price',
      city: 'cityName.name',
      deal: 'sellOrRent.value',
      media: 'mainPhoto',
    },
    prepare({ru, en, price, city, deal, media}) {
      const money =
        typeof price === 'number'
          ? `€ ${price.toLocaleString('ru-RU')}${deal === 'Rent' ? ' / мес' : ''}`
          : 'без цены'
      const kind = deal === 'Rent' ? 'аренда' : deal === 'Sell' ? 'продажа' : null
      return {
        title: ru || en || 'Без названия',
        subtitle: [city, kind, money].filter(Boolean).join(' · '),
        media,
      }
    },
  },
  orderings: [
    {title: 'Сначала новые', name: 'createdDesc', by: [{field: '_createdAt', direction: 'desc'}]},
    {title: 'Цена по возрастанию', name: 'priceAsc', by: [{field: 'price', direction: 'asc'}]},
    {title: 'Цена по убыванию', name: 'priceDesc', by: [{field: 'price', direction: 'desc'}]},
  ],
})

export default property
