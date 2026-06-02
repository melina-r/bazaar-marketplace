import type { enMessages } from '@/app/i18n/messages/en'

/** Misma forma que `enMessages`, pero hojas como `string` (traducciones por locale). */
type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>
}

export type AppMessages = DeepString<typeof enMessages>

type Join<K extends string, P extends string> = P extends '' ? K : `${K}.${P}`

type NestedKeyOf<T extends object> = {
  [K in keyof T & string]: T[K] extends object ? Join<K, NestedKeyOf<T[K]>> : K
}[keyof T & string]

export type TranslationKey = NestedKeyOf<AppMessages>
