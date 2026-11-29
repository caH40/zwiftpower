export const documentChapters = [
  {
    type: 'public',
    label: 'Справочник пользователя',
    icon: '👤',
    description: 'Руководство по использованию платформы для участников заездов',
    permissions: ['all'],
  },
  {
    type: 'faq',
    label: 'Часто задаваемые вопросы',
    icon: '❓',
    description: 'Ответы на популярные вопросы пользователей',
    permissions: ['all'],
  },
  {
    type: 'organizer',
    label: 'Документация организатора',
    icon: '🎯',
    description: 'Инструкции по созданию и управлению событиями',
    permissions: ['all'],
  },
  {
    type: 'development',
    label: 'Документация разработчика',
    icon: '💻',
    description: 'Техническая документация API и архитектуры системы',
    permissions: ['admin'],
  },
];
