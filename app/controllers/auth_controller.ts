import TaskAssignment from '#models/task_assignment'
import User, { UserRole, UserStatus, UserTier, UserVerification } from '#models/user'
import { resolveCityCoordinates } from '#services/geo_helper'
import type { HttpContext } from '@adonisjs/core/http'

export default class AuthController {
  async index() {
    const users = await User.query().orderBy('id', 'desc')
    const result = []

    for (const u of users) {
      let lat = u.latitude
      let lng = u.longitude
      if (lat === null || lng === null) {
        const coords = await resolveCityCoordinates(u.city)
        lat = coords.latitude
        lng = coords.longitude
        u.latitude = lat
        u.longitude = lng
        await u.save()
      }
      result.push(u)
    }

    return result
  }

  async pendingVolunteers() {
    return User.query()
      .where('role', UserRole.VOLUNTEER)
      .where('verification', UserVerification.UNVERIFIED)
      .orderBy('id', 'desc')
  }

  async verifyVolunteer({ params, request, response }: HttpContext) {
    const volunteer = await User.find(params.id)
    if (!volunteer) {
      return response.notFound({ message: 'Volunteer not found.' })
    }

    const { verification, tier } = request.only(['verification', 'tier'])

    if (verification === UserVerification.VERIFIED || verification === UserVerification.UNVERIFIED) {
      volunteer.verification = verification
    } else {
      volunteer.verification = UserVerification.VERIFIED
    }

    if (tier === UserTier.one || tier === UserTier.two || tier === UserTier.three) {
      volunteer.tier = tier
    }

    await volunteer.save()
    return { message: 'Volunteer verification updated', user: volunteer }
  }

  async updateAvailability({ auth, request, response }: HttpContext) {
    const user = auth.user!
    const { status } = request.only(['status'])

    if (status !== UserStatus.ACTIVE && status !== UserStatus.INACTIVE) {
      return response.badRequest({ message: 'Status must be active or inactive.' })
    }

    user.status = status
    await user.save()

    return { message: 'Availability updated', status: user.status, user }
  }

  async updateOnboarding({ auth, request }: HttpContext) {
    const user = auth.user!
    const { fullName, city, skills, latitude, longitude } = request.only([
      'fullName',
      'city',
      'skills',
      'latitude',
      'longitude',
    ])

    if (fullName?.trim()) user.fullName = fullName.trim()
    if (city?.trim()) user.city = city.trim()
    if (skills?.trim()) user.skills = skills.trim()

    if (typeof latitude === 'number' && typeof longitude === 'number') {
      user.latitude = latitude
      user.longitude = longitude
    } else if (user.city) {
      const coords = await resolveCityCoordinates(user.city)
      user.latitude = coords.latitude
      user.longitude = coords.longitude
    }

    await user.save()
    return { message: 'Onboarding details saved', user }
  }

  async activity({ auth }: HttpContext) {
    const user = auth.user!
    const assignments = await TaskAssignment.query()
      .where('userId', user.id)
      .preload('task', (taskQuery) => {
        taskQuery.preload('incident')
      })
      .orderBy('updatedAt', 'desc')

    return assignments.map((a) => ({
      id: a.id,
      date: (a.updatedAt || a.createdAt)?.toISODate() || new Date().toISOString().slice(0, 10),
      incident: a.task?.incident?.name || a.task?.title || 'Incident',
      city: a.task?.incident?.city || user.city,
      task: a.task?.title || 'Relief Mission',
      status: a.progressStage || a.status || 'Pending',
      feedback: a.notes || (a.status === 'Completed' ? 'Completed in field' : 'Active assignment'),
    }))
  }

  async register({ request }: HttpContext) {
    const { fullName, email, password, city, skills, latitude, longitude } = request.only([
      'fullName',
      'email',
      'password',
      'city',
      'skills',
      'latitude',
      'longitude',
    ])

    const coords =
      typeof latitude === 'number' && typeof longitude === 'number'
        ? { latitude, longitude }
        : await resolveCityCoordinates(city)

    const user = await User.create({
      fullName,
      email,
      password,
      role: UserRole.VOLUNTEER,
      status: UserStatus.ACTIVE,
      tier: UserTier.one,
      activeTasks: 0,
      declineCount: 0,
      city,
      skills,
      latitude: coords.latitude,
      longitude: coords.longitude,
    })

    const token = await User.accessTokens.create(user)

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        status: user.status,
        verification: user.verification,
        tier: user.tier,
        city: user.city,
        skills: user.skills,
        activeTasks: user.activeTasks,
        declineCount: user.declineCount,
      },
      token: token.value!.release(),
    }
  }

  async login({ request }: HttpContext) {
    const { email, password } = request.only(['email', 'password'])

    const user = await User.verifyCredentials(email, password)
    const token = await User.accessTokens.create(user)

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        status: user.status,
        verification: user.verification,
        tier: user.tier,
        city: user.city,
        skills: user.skills,
        activeTasks: user.activeTasks,
        declineCount: user.declineCount,
      },
      token: token.value!.release(),
    }
  }

  async me({ auth }: HttpContext) {
    await auth.use('api').authenticate()
    const u = auth.user!
    return {
      user: {
        id: u.id,
        email: u.email,
        role: u.role,
        fullName: u.fullName,
        status: u.status,
        verification: u.verification,
        tier: u.tier,
        city: u.city,
        skills: u.skills,
        activeTasks: u.activeTasks,
        declineCount: u.declineCount,
        latitude: u.latitude,
        longitude: u.longitude,
      },
    }
  }

  async logout({ auth }: HttpContext) {
    await auth.use('api').authenticate()
    return { message: 'Logged out' }
  }
}
