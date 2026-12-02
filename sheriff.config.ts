import { sameTag, SheriffConfig } from '@softarc/sheriff-core';

// Границы модулей по папкам (docs/adr/0007-page-part-stores-and-folder-boundaries.md).
export const config: SheriffConfig = {
  enableBarrelLess: true,
  modules: {
    'src/app/domains/<domain>/data': ['domain:<domain>', 'type:data'],
    // Временно для #318: профильные модалки используют перенесённые формы до #320.
    'src/app/domains/users/feature-profile': ['domain:users', 'type:profile'],
    'src/app/domains/users/feature-settings': ['domain:users', 'type:settings'],
    'src/app/domains/<domain>/feature-<name>': ['domain:<domain>', 'type:feature'],
    'src/app/domains/<domain>/ui': ['domain:<domain>', 'type:ui'],
    'src/app/domains/<domain>/testing': ['domain:<domain>', 'type:testing'],
  },
  depRules: {
    // root - файлы вне модулей (app, core, pages), noTag - модули с index.ts
    // без тегов (shared, корни доменов).
    root: '*',
    noTag: '*',

    // Из users чатам открыт только data: Пользователь, поиск и Текущая сессия.
    'domain:chats': [
      sameTag,
      'noTag',
      'root',
      ({ toTags }) => toTags.includes('domain:users') && toTags.includes('type:data'),
    ],
    'domain:users': [sameTag, 'noTag', 'root'],

    'type:profile': ['type:data', 'type:ui', 'type:settings', 'noTag', 'root'],
    'type:settings': ['type:data', 'type:ui', 'noTag', 'root'],
    'type:feature': ['type:data', 'type:ui', 'noTag', 'root'],
    'type:ui': ['type:data', 'noTag', 'root'],
    'type:data': ['noTag', 'root'],
    'type:testing': '*',
  },
};
