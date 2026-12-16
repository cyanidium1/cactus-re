import {defineType, defineField} from 'sanity'

const sellOrRent = defineType({
  name: 'sellOrRent',
  title: 'Продажа / аренда',
  type: 'document',
  fields: [
    defineField({
      name: 'value',
      title: 'Значение (Sell или Rent)',
      type: 'string',
      description: 'Сайт и XML-выгрузка понимают только Sell и Rent',
      options: {
        list: [
          {title: 'Продажа (Sell)', value: 'Sell'},
          {title: 'Аренда (Rent)', value: 'Rent'},
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required().error('Выберите Sell или Rent'),
    }),
  ],
})

export default sellOrRent
