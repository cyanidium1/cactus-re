import {defineType, defineField} from 'sanity'

const city = defineType({
  name: 'city',
  title: 'Город',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Название города (латиницей, как в фильтре сайта)',
      type: 'string',
      validation: (rule) => rule.required().error('Укажите название города'),
    }),
  ],
})

export default city
