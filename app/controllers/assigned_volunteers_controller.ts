import AssignedVolunteer from '#models/assign_volunteer'
import Task from '#models/task'
import TaskAssignment from '#models/task_assignment'
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class AssignedVolunteersController {
  public async index({ request }: HttpContext) {
    const search = request.input('search', '').toLowerCase()

    const assignedVolunteers = await AssignedVolunteer.query()
      .preload('volunteer')
      .preload('incident')
      .orderBy('id', 'desc')

    const filtered = assignedVolunteers.filter((av) => {
      const volunteerName = (av.volunteer?.fullName || '').toLowerCase()
      const volunteerEmail = (av.volunteer?.email || '').toLowerCase()
      const incidentName = (av.incident?.name || '').toLowerCase()
      const city = (av.incident?.city || '').toLowerCase()
      return (
        volunteerName.includes(search) ||
        volunteerEmail.includes(search) ||
        incidentName.includes(search) ||
        city.includes(search)
      )
    })

    return filtered.map((av) => ({
      id: av.id,
      incidentId: av.incidentId,
      volunteerId: av.volunteer?.id,
      fullName: av.volunteer?.fullName || 'Volunteer',
      name: av.volunteer?.fullName || 'Volunteer',
      email: av.volunteer?.email || '-',
      incident: av.incident?.name || '-',
      city: av.incident?.city || '-',
    }))
  }

  public async store({ request, response }: HttpContext) {
    const { incidentId, volunteerId } = request.only(['incidentId', 'volunteerId'])

    if (!incidentId || !volunteerId) {
      return response.badRequest({ message: 'incidentId and volunteerId are required.' })
    }

    const existing = await AssignedVolunteer.query()
      .where('incidentId', incidentId)
      .where('volunteerId', volunteerId)
      .first()

    if (existing) {
      return response.conflict({
        message: 'Volunteer is already assigned to this incident.',
        assigned: existing,
      })
    }

    const assigned = await AssignedVolunteer.create({
      incidentId: Number(incidentId),
      volunteerId: Number(volunteerId),
    })

    const task = await Task.query().where('incidentId', Number(incidentId)).first()
    if (task) {
      await TaskAssignment.updateOrCreate(
        { taskId: task.id, userId: Number(volunteerId) },
        { status: 'Pending' }
      )
    }

    const volunteer = await User.find(Number(volunteerId))
    if (volunteer) {
      volunteer.activeTasks = (volunteer.activeTasks || 0) + 1
      await volunteer.save()
    }

    return response.created({ message: 'Volunteer assigned successfully', assigned })
  }

  public async destroy({ params }: HttpContext) {
    const assigned = await AssignedVolunteer.findOrFail(params.id)
    await assigned.delete()
    return { message: 'Volunteer unassigned successfully' }
  }
}
