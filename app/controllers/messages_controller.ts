import Incident from '#models/incident'
import Message from '#models/message'
import type { HttpContext } from '@adonisjs/core/http'

export default class MessagesController {
  async index({ params, response }: HttpContext) {
    const incident = await Incident.find(params.id)
    if (!incident) {
      return response.notFound({ message: 'Incident not found' })
    }

    const messages = await Message.query()
      .where('incidentId', incident.id)
      .orderBy('createdAt', 'asc')
      .limit(100)

    return messages.map((m) => ({
      id: m.id,
      incidentId: m.incidentId,
      userId: m.userId,
      sender: m.senderName,
      role: m.senderRole,
      text: m.body,
      isUrgent: m.isUrgent,
      createdAt: m.createdAt,
    }))
  }

  async store({ params, request, auth, response }: HttpContext) {
    const user = auth.user!
    const incident = await Incident.find(params.id)

    if (!incident) {
      return response.notFound({ message: 'Incident not found' })
    }

    const { body, isUrgent } = request.only(['body', 'isUrgent'])
    if (!body?.trim()) {
      return response.badRequest({ message: 'Message body is required.' })
    }

    const message = await Message.create({
      incidentId: incident.id,
      userId: user.id,
      senderName: user.fullName || user.email,
      senderRole: user.role,
      body: body.trim(),
      isUrgent: Boolean(isUrgent),
    })

    return response.created({
      id: message.id,
      incidentId: message.incidentId,
      userId: message.userId,
      sender: message.senderName,
      role: message.senderRole,
      text: message.body,
      isUrgent: message.isUrgent,
      createdAt: message.createdAt,
    })
  }
}
