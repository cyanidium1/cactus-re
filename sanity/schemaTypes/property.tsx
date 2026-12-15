import {defineType, defineField} from 'sanity'
import {MultipleImageInput} from '../components/MultipleImageInput'
const property = defineType({
  name: 'property',
  title: 'Объект',
  type: 'document',
  fields: [
    defineField({
      name: 'titleEnglish',
      title: 'Заголовок (английский)',
      type: 'string',
    }),

    defineField({
      name: 'titleRussian',
      title: 'Заголовок (русский)',
      type: 'string',
    }),
    defineField({
      name: 'cityName',
      title: 'Город',
      type: 'reference',
      to: [{type: 'city'}],
    }),
    defineField({
      name: 'typeOfProperty',
      title: 'Тип недвижимости',
      type: 'reference',
      to: [{type: 'typeOfProperty'}],
    }),
    defineField({
      name: 'sellOrRent',
      title: 'Продажа или аренда',
      type: 'reference',
      to: [{type: 'sellOrRent'}],
    }),
    defineField({
      name: 'descriptionEnglish',
      title: 'Описание (английский)',
      type: 'text',
    }),
    defineField({
      name: 'descriptionRussian',
      title: 'Описание (русский)',
      type: 'text',
    }),
    defineField({
      name: 'locationGmapsLink',
      title: 'Ссылка на Google Карты',
      type: 'url',
    }),
    defineField({
      name: 'areaActual',
      title: 'Площадь фактическая, м²',
      type: 'number',
    }),
    defineField({
      name: 'areaCertificate',
      title: 'Площадь по сертификату, м²',
      type: 'number',
    }),
    defineField({
      name: 'price',
      title: 'Цена, €',
      type: 'number',
    }),
    defineField({
      name: 'stateEnglish',
      title: 'Состояние (английский)',
      type: 'string',
    }),
    defineField({
      name: 'stateRussian',
      title: 'Состояние (русский)',
      type: 'string',
    }),
    defineField({
      name: 'roomsEnglish',
      title: 'Комнаты (английский, например 1+1)',
      type: 'string',
    }),
    defineField({
      name: 'roomsRussian',
      title: 'Комнаты (русский, например 1+1)',
      type: 'string',
    }),
    defineField({
      name: 'mainPhoto',
      title: 'Главное фото',
      type: 'image',
      description: 'Обложка карточки на сайте',
    }),
    defineField({
      name: 'allPhotos',
      title: 'Все фото',
      type: 'array',
      of: [{type: 'image'}],
      components: {
        input: MultipleImageInput,
      },
    }),
    defineField({
      name: 'youtubeLink',
      title: 'Ссылка на YouTube',
      type: 'url',
    }),
    defineField({
      name: 'bathroomNumber',
      title: 'Количество санузлов',
      type: 'string',
    }),
    defineField({
      name: 'favorite',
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
