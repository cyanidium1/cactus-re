import {defineType, defineField} from 'sanity'

const typeOfProperty = defineType({
  name: 'typeOfProperty',
  title: 'Тип недвижимости',
  type: 'document',
  fields: [
    defineField({
      name: 'value',
      title: 'Тип (по-английски: Apartment, Villa, House…)',
      type: 'string',
    }),
  ],
})

export default typeOfProperty
