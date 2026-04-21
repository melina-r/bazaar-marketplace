export type NotificationCategory = 'moderation' | 'sales' | 'system'

export type NotificationListItem = {
  id: string
  category: NotificationCategory
  title: string
  body: string
  timeLabel: string
}

export const defaultNotificationItems: NotificationListItem[] = [
  {
    id: '1',
    category: 'moderation',
    title: 'Moderación',
    body: "Producto 'Reloj Cerámico' requiere revisión inmediata.",
    timeLabel: 'Hace 5 min',
  },
  {
    id: '2',
    category: 'sales',
    title: 'Ventas',
    body: 'Nueva orden #BZ-9842 recibida.',
    timeLabel: 'Hace 12 min',
  },
  {
    id: '3',
    category: 'system',
    title: 'Sistema',
    body: 'Reporte mensual de métricas listo para descargar.',
    timeLabel: 'Hoy, 09:15',
  },
]
