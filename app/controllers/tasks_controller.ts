import AssignedVolunteer from '#models/assign_volunteer'
import Task from '#models/task'
import TaskAssignment from '#models/task_assignment'
import type { HttpContext } from '@adonisjs/core/http'

const VALID_STAGES = ['Accepted', 'En Route', 'On Site', 'Completed']

export default class TasksController {
  async index({ auth }: HttpContext) {
    return Task.query()
      .whereHas('incident', (q) => {
        q.whereRaw('LOWER(city) = LOWER(?)', [auth.user!.city]).where('status', true)
      })
      .preload('incident')
  }

  async pending({ auth }: HttpContext) {
    const user = auth.user!

    const directAssignments = await AssignedVolunteer.query().where('volunteerId', user.id)
    const assignedIncidentIds = directAssignments.map((a) => a.incidentId)

    const tasks = await Task.query()
      .whereHas('incident', (q) => {
        q.where('status', true).where((sub) => {
          sub.whereRaw('LOWER(city) = LOWER(?)', [user.city])
          if (assignedIncidentIds.length > 0) {
            sub.orWhereIn('id', assignedIncidentIds)
          }
        })
      })
      .preload('incident')
      .orderBy('id', 'desc')

    const assignments = await TaskAssignment.query().where('userId', user.id)
    const assignmentByTask = new Map(assignments.map((a) => [a.taskId, a]))

    return tasks
      .filter((task) => assignmentByTask.get(task.id)?.status !== 'Declined')
      .map((task) => {
        const assignment = assignmentByTask.get(task.id)
        return {
          taskId: task.id,
          incidentId: task.incidentId,
          title: task.title,
          incident: task.incident.name,
          city: task.incident.city,
          severity: task.incident.severity || 'High',
          supervisor: task.supervisor,
          startTime: task.startTime,
          status: assignment?.status || 'Pending',
          progressStage: assignment?.progressStage || assignment?.status || 'Pending',
          notes: assignment?.notes || '',
          declineCount: user.declineCount || 0,
        }
      })
  }

  async acceptPending({ request, auth, response }: HttpContext) {
    const { incidentId, taskId } = request.only(['incidentId', 'taskId'])
    const user = auth.user!

    const task = await Task.query()
      .if(taskId, (q) => q.where('id', taskId))
      .if(!taskId && incidentId, (q) => q.where('incidentId', incidentId))
      .first()

    if (!task) {
      return response.notFound({ message: 'Task not found' })
    }

    const assignment = await TaskAssignment.updateOrCreate(
      { taskId: task.id, userId: user.id },
      { status: 'Accepted', progressStage: 'Accepted', respondedAt: new Date() }
    )

    const existingAssigned = await AssignedVolunteer.query()
      .where('incidentId', task.incidentId)
      .where('volunteerId', user.id)
      .first()

    if (!existingAssigned) {
      await AssignedVolunteer.create({
        incidentId: task.incidentId,
        volunteerId: user.id,
      })
      user.activeTasks = (user.activeTasks || 0) + 1
      await user.save()
    }

    return { message: 'Task accepted', assignment }
  }

  async declinePending({ request, auth, response }: HttpContext) {
    const { incidentId, taskId } = request.only(['incidentId', 'taskId'])
    const user = auth.user!

    if ((user.declineCount || 0) >= 3) {
      return response.forbidden({
        message: 'Maximum decline limit (3) reached. Contact control room.',
      })
    }

    const task = await Task.query()
      .if(taskId, (q) => q.where('id', taskId))
      .if(!taskId && incidentId, (q) => q.where('incidentId', incidentId))
      .first()

    if (!task) {
      return response.notFound({ message: 'Task not found' })
    }

    const assignment = await TaskAssignment.updateOrCreate(
      { taskId: task.id, userId: user.id },
      { status: 'Declined', progressStage: 'Declined', respondedAt: new Date() }
    )

    user.declineCount = (user.declineCount || 0) + 1
    await user.save()

    return { message: 'Task declined', declineCount: user.declineCount, assignment }
  }

  async updateProgress({ params, request, auth, response }: HttpContext) {
    const user = auth.user!
    const { progressStage, notes } = request.only(['progressStage', 'notes'])

    if (!VALID_STAGES.includes(progressStage)) {
      return response.badRequest({
        message: `Stage must be one of: ${VALID_STAGES.join(', ')}`,
      })
    }

    const task = await Task.find(params.id)
    if (!task) {
      return response.notFound({ message: 'Task not found' })
    }

    const existing = await TaskAssignment.query()
      .where('taskId', task.id)
      .where('userId', user.id)
      .first()

    const wasCompleted = existing?.progressStage === 'Completed'

    const assignment = await TaskAssignment.updateOrCreate(
      { taskId: task.id, userId: user.id },
      {
        status: progressStage === 'Completed' ? 'Completed' : 'Accepted',
        progressStage,
        notes: notes?.trim() || existing?.notes || null,
        respondedAt: new Date(),
      }
    )

    if (progressStage === 'Completed' && !wasCompleted) {
      user.activeTasks = Math.max(0, (user.activeTasks || 0) - 1)
      await user.save()
    }

    return { message: 'Mission progress updated', assignment, activeTasks: user.activeTasks }
  }

  async accept({ params, auth, response }: HttpContext) {
    const task = await Task.query()
      .where('id', params.id)
      .whereHas('incident', (q) => {
        q.whereRaw('LOWER(city) = LOWER(?)', [auth.user!.city])
      })
      .first()

    if (!task) {
      return response.unauthorized()
    }

    await TaskAssignment.updateOrCreate(
      { taskId: task.id, userId: auth.user!.id },
      { status: 'Accepted', progressStage: 'Accepted', respondedAt: new Date() }
    )

    return { message: 'Task accepted' }
  }

  async decline({ params, auth }: HttpContext) {
    const assignment = await TaskAssignment.updateOrCreate(
      { taskId: Number(params.id), userId: auth.user!.id },
      { status: 'Declined', progressStage: 'Declined', respondedAt: new Date() }
    )

    return { message: 'Task declined', assignment }
  }
}
