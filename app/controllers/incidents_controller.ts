import Incident from '#models/incident'
import Task from '#models/task'
import { resolveCityCoordinates } from '#services/geo_helper'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

export default class IncidentsController {
  async index({ request }: HttpContext) {
    const includeResolved = request.input('includeResolved') === 'true'

    const query = Incident.query()
      .preload('assignedVolunteers', (avQuery) => {
        avQuery.preload('volunteer')
      })
      .orderBy('id', 'desc')

    if (!includeResolved) {
      query.where('status', true)
    }

    const data = await query
    const results = []

    for (const incident of data) {
      let lat = incident.latitude
      let lng = incident.longitude
      if (lat === null || lng === null) {
        const coords = await resolveCityCoordinates(incident.city)
        lat = coords.latitude
        lng = coords.longitude
        incident.latitude = lat
        incident.longitude = lng
        await incident.save()
      }

      results.push({
        ...incident.serialize(),
        assignedVolunteers: incident.assignedVolunteers.length,
        assignedList: incident.assignedVolunteers.map((av) => ({
          assignmentId: av.id,
          volunteerId: av.volunteerId,
          fullName: av.volunteer?.fullName || 'Volunteer',
          city: av.volunteer?.city || incident.city,
        })),
      })
    }

    return results
  }

  async store({ request, response }: HttpContext) {
    const payload = request.only(['name', 'city', 'description', 'severity', 'latitude', 'longitude'])

    if (!payload.name?.trim() || !payload.city?.trim()) {
      return response.badRequest({
        message: 'Incident name and city are required.',
      })
    }

    const name = payload.name.trim()
    const city = payload.city.trim()
    const description = payload.description?.trim() || 'No description provided'
    const severity = ['Low', 'Medium', 'High', 'Critical'].includes(payload.severity)
      ? payload.severity
      : 'High'

    const existing = await Incident.query()
      .where('name', name)
      .whereRaw('LOWER(city) = LOWER(?)', [city])
      .first()

    if (existing) {
      return response.conflict({
        message: `This incident is already activated for ${city}.`,
        incident: existing,
      })
    }

    const coords =
      typeof payload.latitude === 'number' && typeof payload.longitude === 'number'
        ? { latitude: payload.latitude, longitude: payload.longitude }
        : await resolveCityCoordinates(city)

    const incident = await Incident.create({
      name,
      city,
      description,
      severity,
      latitude: coords.latitude,
      longitude: coords.longitude,
      status: true,
    })

    await Task.create({
      incidentId: incident.id,
      title: incident.name,
      supervisor: 'District Control Room',
      startTime: new Date(),
    })

    return response.created({
      message: 'Incident and task created successfully',
      incident,
    })
  }

  async resolve({ params, response }: HttpContext) {
    const incident = await Incident.find(params.id)
    if (!incident) {
      return response.notFound({ message: 'Incident not found.' })
    }

    incident.status = false
    incident.resolvedAt = DateTime.now()
    await incident.save()

    return { message: 'Incident marked as resolved.', incident }
  }
}
