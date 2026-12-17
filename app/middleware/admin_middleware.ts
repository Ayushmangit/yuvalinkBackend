import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class AdminMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    if (!ctx.auth.user || ctx.auth.user.role !== 'admin') {
      return ctx.response.forbidden({
        message: 'Admin privileges are required for this action.',
      })
    }

    return next()
  }
}
