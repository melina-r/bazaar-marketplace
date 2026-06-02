import { http, HttpResponse } from 'msw'

import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'

export const adminUserProfileDetailHandler = http.get(
  '/api/gateway/admin/user-profiles/:id',
  ({ params }) => {
    const key = String(params.id)
    const profile = adminUserProfilesListFixture.data.find(
      (item) => String(item.id) === key || ('userId' in item && item.userId === key),
    )
    if (!profile) {
      return HttpResponse.json({ title: 'Not Found', status: 404, detail: 'User profile not found' }, { status: 404 })
    }
    return HttpResponse.json({ data: profile })
  },
)
